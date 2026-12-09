// Saving a stone's picture: the one picture that leaves the app, so it carries its
// label in the pixels (ADR 0024: every stone labelled as drawn; audit 2026-12-08,
// item 4). Drawn on a canvas and saved as a real PNG (a library stone's cut-out is a
// WebP), which also leaves out any metadata.
import { catalogueNo, type MadeStone } from "../data/stones";

const ROOM = "#0b0a09";
const BONE = "#ece4d6";
const ASH = "#a39a8d";
const LAMP = "#f0b866";

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The picture could not be read."));
    img.src = src;
  });
}

/** The emblem's rings, drawn small (as ui/marks.ts emblem, without its animation). */
function rings(g: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const s = size / 24;
  g.save();
  g.lineWidth = 1.1 * s;
  for (let k = 0; k < 5; k++) {
    const r = 10.5 - k * 2.05;
    g.beginPath();
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const wob = 1 + (0.13 - k * 0.018) * Math.cos(3 * a + 0.6) + 0.05 * Math.sin(2 * a + 1.3);
      const x = cx + (r * wob * Math.cos(a)) * s;
      const y = cy + (r * wob * Math.sin(a) * 0.92) * s;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.strokeStyle = `rgba(201, 191, 176, ${(1 - k * 0.12).toFixed(2)})`;
    g.stroke();
  }
  g.beginPath();
  g.arc(cx + 0.4 * s, cy + 0.3 * s, 0.95 * s, 0, Math.PI * 2);
  g.fillStyle = LAMP;
  g.fill();
  g.restore();
}

/** The stone's picture with a strip beneath it: "Drawn by Nodule, not found", its
 * number and name. Returns a PNG blob. */
export async function labelledPicture(s: MadeStone, src: string, name: string): Promise<Blob> {
  const img = await load(src);
  // the label's fonts, when the page has them (else the fallbacks in the stack)
  await Promise.allSettled([
    document.fonts?.load('500 13px "Archivo Variable"'),
    document.fonts?.load('italic 400 20px "Newsreader Variable"'),
  ]);
  const pad = Math.round(Math.max(18, img.naturalWidth * 0.045));
  const w = Math.max(img.naturalWidth + 2 * pad, 480);
  const strip = 78;
  const h = img.naturalHeight + 2 * pad + strip;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = ROOM;
  g.fillRect(0, 0, w, h);
  g.drawImage(img, Math.round((w - img.naturalWidth) / 2), pad);
  const y0 = img.naturalHeight + 2 * pad;
  g.fillStyle = "rgba(236, 226, 210, 0.16)";
  g.fillRect(pad, y0, w - 2 * pad, 1);
  rings(g, pad + 14, y0 + 38, 26);
  g.textBaseline = "alphabetic";
  g.fillStyle = BONE;
  g.font = 'italic 400 20px "Newsreader Variable", Georgia, serif';
  g.fillText(name, pad + 38, y0 + 36, w - 2 * pad - 180);
  g.fillStyle = ASH;
  g.font = '500 11px "Archivo Variable", "Segoe UI", system-ui, sans-serif';
  g.fillText("DRAWN BY NODULE, NOT FOUND · A QUICK PREVIEW", pad + 38, y0 + 56, w - 2 * pad - 50);
  g.textAlign = "right";
  g.fillStyle = BONE;
  g.font = '500 13px "Archivo Variable", "Segoe UI", system-ui, sans-serif';
  g.fillText(catalogueNo(s.id), w - pad, y0 + 36);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("The picture could not be made."))), "image/png"));
}

/** Save the labelled picture as nodule-<id>-preview.png. */
export async function savePicture(s: MadeStone, src: string, name: string): Promise<void> {
  const blob = await labelledPicture(s, src, name);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nodule-${s.id}-preview.png`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
