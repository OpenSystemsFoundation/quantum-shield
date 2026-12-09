import { PDFDocument, StandardFonts } from 'pdf-lib';
import { FONT, PAGE, paletteFor } from './theme.js';
import { toWinAnsi, type Cursor } from './layout.js';
import {
  drawCbomAppendix,
  drawCoverSection,
  drawExecutiveSummary,
  drawFindingsRegister,
  drawMethodology,
  drawRegulatoryAppendix,
} from './sections.js';
import { QSHIELD_HOMEPAGE, QSHIELD_NAME, QSHIELD_VERSION } from '../version.js';
import { DEFAULT_REPORT_TITLE, type ResolvedBrand } from '../brand/types.js';
import type { Report } from './types.js';

export interface RenderOptions {
  /** White-label the report with a loaded brand pack. */
  brand?: ResolvedBrand;
}

export async function renderReportPdf(report: Report, opts: RenderOptions = {}): Promise<Uint8Array> {
  const brand = opts.brand;
  const reportTitle = brand?.reportTitle ?? DEFAULT_REPORT_TITLE;
  const doc = await PDFDocument.create();
  doc.setTitle(
    brand ? `${reportTitle} — ${report.org.orgName}` : `${QSHIELD_NAME} Report — ${report.org.orgName}`,
  );
  // A branded report is authored by the brand; the generating tool stays
  // QuantumShield in Creator/Producer so provenance is honest.
  doc.setAuthor(brand?.displayName ?? QSHIELD_NAME);
  doc.setSubject(reportTitle);
  doc.setCreator(`${QSHIELD_NAME} v${QSHIELD_VERSION} (${QSHIELD_HOMEPAGE})`);
  doc.setProducer(`${QSHIELD_NAME} pdf-lib renderer`);
  doc.setCreationDate(new Date(report.generatedAt));
  doc.setModificationDate(new Date(report.generatedAt));

  let regular;
  let bold;
  if (brand?.fonts) {
    // Loaded on demand so the browser bundle never pulls in fontkit.
    const { default: fontkit } = await import('@pdf-lib/fontkit');
    doc.registerFontkit(fontkit);
    // Contextual alternates swap glyphs (e.g. a raised hyphen between
    // digits) after pdf-lib has measured the text, which leaves gaps.
    const features = { calt: false, case: false };
    regular = await doc.embedFont(brand.fonts.regular, { features });
    bold = await doc.embedFont(brand.fonts.bold, { features });
  } else {
    regular = await doc.embedFont(StandardFonts.Helvetica);
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  }
  const mono = await doc.embedFont(StandardFonts.Courier);
  const colors = paletteFor(brand?.colors);

  const firstPage = doc.addPage([PAGE.width, PAGE.height]);
  const pageRefs: Array<ReturnType<typeof doc.addPage>> = [firstPage];

  const cursor: Cursor = {
    doc,
    page: firstPage,
    fonts: { regular, bold, mono },
    colors,
    brand,
    x: PAGE.marginX,
    y: PAGE.height - PAGE.marginTop,
    pageIndex: 0,
    totalPages: { value: 1 },
    onNewPage: (page) => {
      pageRefs.push(page);
    },
  };

  await drawCoverSection(cursor, report);
  drawExecutiveSummary(cursor, report);
  drawFindingsRegister(cursor, report);
  drawRegulatoryAppendix(cursor, report);
  drawMethodology(cursor, report);
  drawCbomAppendix(cursor, report);

  // Footer pass — now that we know total pages.
  const total = pageRefs.length;
  pageRefs.forEach((page, idx) => {
    const pageNum = idx + 1;
    const footer = toWinAnsi(
      `${brand?.footer ?? brand?.displayName ?? QSHIELD_NAME}  ·  ${report.org.orgName}  ·  ${report.scanFinishedAt.slice(0, 10)}`,
    );
    page.drawLine({
      start: { x: PAGE.marginX, y: PAGE.marginBottom - 8 },
      end: { x: PAGE.width - PAGE.marginX, y: PAGE.marginBottom - 8 },
      thickness: 0.5,
      color: colors.hairline,
    });
    page.drawText(footer, {
      x: PAGE.marginX,
      y: PAGE.marginBottom - 22,
      size: FONT.micro,
      font: regular,
      color: colors.muted,
    });
    const pageLabel = `${pageNum} / ${total}`;
    const labelWidth = regular.widthOfTextAtSize(pageLabel, FONT.micro);
    page.drawText(pageLabel, {
      x: PAGE.width - PAGE.marginX - labelWidth,
      y: PAGE.marginBottom - 22,
      size: FONT.micro,
      font: regular,
      color: colors.muted,
    });
  });

  return doc.save();
}

export async function renderReportPdfToBlob(report: Report, opts: RenderOptions = {}): Promise<Blob> {
  const bytes = await renderReportPdf(report, opts);
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
