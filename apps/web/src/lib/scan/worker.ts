/// <reference lib="webworker" />
import * as Comlink from 'comlink';
import { runScan } from '@opensf/qshield-engine/scan/engine';
import type { ScanEvent, ScanOptions, ScanWorkerApi } from '@opensf/qshield-engine/scan/types';

const api: ScanWorkerApi = {
  async runScan(options: ScanOptions, listener: (event: ScanEvent) => void) {
    return runScan(options, (event) => {
      void listener(event);
    });
  },
};

Comlink.expose(api);
