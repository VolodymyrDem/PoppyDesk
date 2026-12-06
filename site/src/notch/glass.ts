// Clear glass: the wallpaper seen through a pane shaped like the open notch, bent near its edge the
// way a lens bends light, and bent again inside each card and button, which are panes of their own.
// The app's tint and contents lie on top, in its pictures; the panes' rims catch the light above
// those. Drawn here rather than with a backdrop filter so it's the same glass in every browser.
import PANES_JSON from './panes.json';

export type Tab = 'home' | 'shelf' | 'clipboard' | 'battery' | 'sound';
type Pane = [x: number, y: number, width: number, height: number, radius: number];
const PANES = PANES_JSON as Record<Tab, Pane[]>;

/** The open notch's pictures, in points on a 1728 pt screen (from the renders' layout.json). */
export const WINDOW = {x: 395, width: 938, height: 200};
/** The notch's own pane inside them. */
export const PANEL = {x: 433, width: 862, height: 176, radius: 20, above: 40};
const BEZEL = 30, BEND = 32, SPREAD = 0.06;
const PANE_BEZEL = 15, PANE_BEND = 48;

const bends = (() => {
  const out = new Float32Array(128);
  let most = 0;
  for (let i = 0; i < out.length; i++) {
    const t = Math.max(0.001, i / (out.length - 1));
    const surface = (1 - (1 - t) ** 4) ** 0.25;
    const incident = Math.atan((1 - t) ** 3 / surface ** 3);
    const refracted = Math.asin(Math.sin(incident) / 1.5);
    out[i] = Math.tan(incident - refracted) * (0.4 + surface);
    most = Math.max(most, out[i]);
  }
  return out.map(v => v / most);
})();

// How far a point is inside a rounded rectangle, and which way its edge faces there.
const inside = (px: number, py: number, w: number, h: number, r: number) => {
  const qx = Math.abs(px) - w + r, qy = Math.abs(py) - h + r;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const depth = r - outside - Math.min(Math.max(qx, qy), 0);
  let nx = 0, ny = 0;
  if (qx > 0 && qy > 0) { nx = (Math.sign(px) * qx) / outside; ny = (Math.sign(py) * qy) / outside; }
  else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
  return [depth, nx, ny] as const;
};

const sampler = (data: Uint8ClampedArray, width: number, height: number) => (x: number, y: number, c: number) => {
  x = Math.min(Math.max(x, 0), width - 1.001); y = Math.min(Math.max(y, 0), height - 1.001);
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = (y0 * width + x0) * 4 + c, row = width * 4;
  const top = data[i] + (data[i + 4] - data[i]) * fx, bottom = data[i + row] + (data[i + row + 4] - data[i + row]) * fx;
  return top + (bottom - top) * fy;
};

/** The notch's own pane: the wallpaper, bent only near its edge. */
function drawPanel(wallpaper: HTMLImageElement, width: number, height: number, scale: number) {
  const margin = Math.ceil(BEND * (1 + 2 * SPREAD) * scale) + 2;
  const sw = width + 2 * margin, sh = height + margin;
  const source = document.createElement('canvas');
  source.width = sw; source.height = sh;
  const sctx = source.getContext('2d', {willReadFrequently: true})!;
  const k = wallpaper.naturalWidth / 1728;
  sctx.drawImage(wallpaper, (PANEL.x - margin / scale) * k, 0, (sw / scale) * k, (sh / scale) * k, 0, 0, sw, sh);
  const sample = sampler(sctx.getImageData(0, 0, sw, sh).data, sw, sh);
  const image = new ImageData(width, height), out = image.data;
  const w = PANEL.width / 2, h = (PANEL.height + PANEL.above) / 2;
  for (let v = 0; v < height; v++) {
    for (let u = 0; u < width; u++) {
      const [depth, nx, ny] = inside(u / scale - w, v / scale + PANEL.above - h, w, h, PANEL.radius);
      const bend = depth < BEZEL ? bends[Math.round((Math.max(0, depth) / BEZEL) * 127)] * BEND * scale : 0;
      const o = (v * width + u) * 4;
      for (let c = 0; c < 3; c++) {
        const b = bend * (1 + SPREAD * c);
        out[o + c] = sample(u - nx * b + margin, v - ny * b, c);
      }
      const grey = (out[o] + out[o + 1] + out[o + 2]) / 3;
      for (let c = 0; c < 3; c++) out[o + c] = grey + (out[o + c] - grey) * 1.15 + 4;
      out[o + 3] = 255;
    }
  }
  return image;
}

/** Each card and button bends what's behind it near its own edge, so what lies there looks pulled in and mirrored. */
function drawPanes(base: ImageData, width: number, height: number, scale: number, panes: Pane[]) {
  const image = new ImageData(new Uint8ClampedArray(base.data), width, height), out = image.data;
  const left = WINDOW.x - PANEL.x;
  for (const [x, y, pw, ph, radius] of panes) {
    const w = pw / 2, h = ph / 2, r = Math.min(radius, w, h);
    const bezel = Math.min(PANE_BEZEL, 0.8 * Math.min(w, h)), most = ((PANE_BEND * bezel) / PANE_BEZEL) * scale;
    const sample = sampler(out.slice(), width, height);
    const u0 = Math.max(0, Math.floor((x + left) * scale)), u1 = Math.min(width, Math.ceil((x + pw + left) * scale));
    const v0 = Math.max(0, Math.floor(y * scale)), v1 = Math.min(height, Math.ceil((y + ph) * scale));
    for (let v = v0; v < v1; v++) {
      for (let u = u0; u < u1; u++) {
        const [depth, nx, ny] = inside(u / scale - left - x - w, v / scale - y - h, w, h, r);
        if (depth < 0 || depth >= bezel) continue;
        const bend = bends[Math.round((depth / bezel) * 127)] * most, o = (v * width + u) * 4;
        for (let c = 0; c < 3; c++) {
          const b = bend * (1 + SPREAD * c);
          out[o + c] = sample(u - nx * b, v - ny * b, c);
        }
      }
    }
  }
  return image;
}

/** Draws the bent wallpaper of `tab` into `lens`, keeping each tab's for when it comes back. */
export function makeLens(wallpaperUrl: string) {
  let wallpaper: HTMLImageElement | undefined, panel: ImageData | null = null, drawnWidth = 0, drawnTab: Tab | undefined;
  const tabs: Partial<Record<Tab, ImageData>> = {};
  return async (lens: HTMLCanvasElement, tab: Tab) => {
    const width = Math.round(lens.clientWidth * Math.min(devicePixelRatio || 1, 2));
    if (!width) return;
    if (width !== drawnWidth) { panel = null; for (const key in tabs) delete tabs[key as Tab]; }
    else if (drawnTab === tab) return;
    if (!wallpaper) {
      wallpaper = new Image();
      wallpaper.src = wallpaperUrl;
      await wallpaper.decode();
    }
    drawnWidth = width; drawnTab = tab;
    const scale = width / PANEL.width, height = Math.round(PANEL.height * scale);
    panel ??= drawPanel(wallpaper, width, height, scale);
    tabs[tab] ??= drawPanes(panel, width, height, scale, PANES[tab] ?? []);
    lens.width = width; lens.height = height;
    lens.getContext('2d')!.putImageData(tabs[tab]!, 0, 0);
  };
}

/** A pane's rim: a hairline of light, brightest at the top left corner it faces and along its bottom edge. */
export function drawRims(rims: HTMLCanvasElement, tab: Tab) {
  const width = Math.round(rims.clientWidth * (devicePixelRatio || 1));
  if (!width) return;
  const scale = width / WINDOW.width, height = Math.round(WINDOW.height * scale);
  rims.width = width; rims.height = height;
  const image = new ImageData(width, height), out = image.data;
  for (const [x, y, pw, ph, radius] of PANES[tab] ?? []) {
    const w = pw / 2, h = ph / 2, r = Math.min(radius, w, h);
    const u0 = Math.max(0, Math.floor(x * scale) - 1), u1 = Math.min(width, Math.ceil((x + pw) * scale) + 1);
    const v0 = Math.max(0, Math.floor(y * scale) - 1), v1 = Math.min(height, Math.ceil((y + ph) * scale) + 1);
    for (let v = v0; v < v1; v++) {
      for (let u = u0; u < u1; u++) {
        const [depth, nx, ny] = inside((u + 0.5) / scale - x - w, (v + 0.5) / scale - y - h, w, h, r);
        const pixels = depth * scale;
        if (pixels < -0.5 || pixels > 2) continue;
        const band = Math.max(0, 1 - Math.abs(pixels - 0.5) / 1.1);
        const light = -(nx + ny) / Math.SQRT2;
        const strength = 0.18 + 0.82 * Math.max(light, 0) ** 6 + 0.75 * Math.max(ny, 0) ** 2;
        const o = (v * width + u) * 4, a = Math.min(1, band * strength * 0.7) * 255;
        out[o] = out[o + 1] = out[o + 2] = 255;
        out[o + 3] = Math.max(out[o + 3], a);
      }
    }
  }
  rims.getContext('2d')!.putImageData(image, 0, 0);
}
