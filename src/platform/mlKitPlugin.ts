import { registerPlugin } from '@capacitor/core';
import type { OcrPositionedLine } from './ocrColumnCluster';
import type { ScannerCropRect } from '../types/maxroll';

export interface MlKitRecognizeOptions {
  base64: string;
  crop?: ScannerCropRect;
}

export interface MlKitRecognizeResult {
  ok: boolean;
  lines: OcrPositionedLine[];
  ocrMs: number;
  width: number;
  height: number;
  error?: string;
}

export interface MlKitOcrPlugin {
  recognizeImage(options: MlKitRecognizeOptions): Promise<MlKitRecognizeResult>;
}

export const MlKitOcr = registerPlugin<MlKitOcrPlugin>('MlKitOcr');

/** Crop a dataUrl using an offscreen HTMLCanvasElement for crisp mobile previews */
export async function cropDataUrl(
  dataUrl: string,
  rect?: { x: number; y: number; width: number; height: number }
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const fullW = img.naturalWidth || img.width;
      const fullH = img.naturalHeight || img.height;
      const rx = rect ? Math.max(0, Math.min(1, rect.x)) : 0;
      const ry = rect ? Math.max(0, Math.min(1, rect.y)) : 0;
      const rw = rect ? Math.max(0.02, Math.min(1 - rx, rect.width)) : 1;
      const rh = rect ? Math.max(0.02, Math.min(1 - ry, rect.height)) : 1;
      const sx = Math.round(rx * fullW);
      const sy = Math.round(ry * fullH);
      const sw = Math.max(10, Math.round(rw * fullW));
      const sh = Math.max(10, Math.round(rh * fullH));
      // Cap preview dimension to keep mobile RAM super low
      const maxEdge = 1100;
      const scale = Math.min(1, maxEdge / Math.max(sw, sh));
      const cw = Math.max(1, Math.round(sw * scale));
      const ch = Math.max(1, Math.round(sh * scale));
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ dataUrl, width: fullW, height: fullH });
        return;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
      resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.88), width: fullW, height: fullH });
    };
    img.onerror = () => resolve({ dataUrl, width: 0, height: 0 });
    img.src = dataUrl;
  });
}
