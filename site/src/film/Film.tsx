import {useEffect, useRef, type ReactNode} from 'react';
import {PACE as RENDER_PACE} from './pace';

/**
 * The parts of the rendered film the page plays, in the render's own frame numbers, each at its own
 * speed. Where two parts meet, one dissolves into the next. Now the whole film, as it was rendered.
 */
const PARTS: {from: number; to: number; speed?: number}[] = [
  {from: 0, to: 1515},
];
/** How much scroll a dissolve between two parts gets, as a share of a screen. */
const DISSOLVE = 0.22;
/** How much scroll the whole render got before it was cut, in screens. */
const FULL_SCREENS = 9;

const SRC: number[] = [];
const PACE: number[] = [];
const FULL = RENDER_PACE.reduce((a, b) => a + b, 0);
for (const [n, part] of PARTS.entries()) {
  if (n > 0) PACE.push((DISSOLVE / FULL_SCREENS) * FULL);
  for (let f = part.from; f <= part.to; f++) {
    if (SRC.length && SRC[SRC.length - 1] === f) continue;
    SRC.push(f);
    if (f < part.to) PACE.push(RENDER_PACE[f] / (part.speed ?? 1));
  }
}
const FRAMES = SRC.length;
/** The page's frame number for a frame of the render. */
export const frameOf = (render: number) => {
  const i = SRC.indexOf(render);
  return i >= 0 ? i : SRC.findIndex(f => f > render);
};
export const LAST_FRAME = FRAMES - 1;
const SCREENS = (PACE.reduce((a, b) => a + b, 0) / FULL) * FULL_SCREENS;

/** Bump when the frames are rendered again, so no browser mixes in ones it kept from before. */
const CUT = 5;

/**
 * Rendered frames of a MacBook, scrubbed by scrolling, with words for each scene. Children are the
 * captions: each has `data-from` and `data-to`, in the page's frame numbers, and shows between them.
 */
export function Film({children, label}: {children: ReactNode; label: string}) {
  const section = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const film = section.current!, canvas = canvasRef.current!, bar = barRef.current!;
    const ctx = canvas.getContext('2d')!;
    const caps = [...film.querySelectorAll<HTMLElement>('[data-from]')];
    const hero = film.querySelector<HTMLElement>('[data-hero]')!;
    const nav = document.getElementById('nav');
    const AT = [0];
    for (const w of PACE) AT.push(AT[AT.length - 1] + w);
    const TOTAL = AT[AT.length - 1];
    // The frame at a point of the scroll, 0 to 1, and back.
    const frameAt = (p: number) => {
      const x = p * TOTAL;
      let lo = 0, hi = PACE.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (AT[m] <= x) lo = m; else hi = m - 1; }
      return Math.min(lo + (x - AT[lo]) / PACE[lo], FRAMES - 1);
    };
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    // A tall window gets the film shot for it, framed up and down, else the wide one.
    const tall = innerHeight > innerWidth;
    const size = tall ? (innerWidth * dpr >= 700 ? 'ml' : 'ms') : Math.max(innerWidth, innerHeight) * dpr >= 1400 ? 'l' : 's';
    // How far down the first frame the laptop's top and bottom are.
    const TOP = tall ? 0.31 : 0.11, BOTTOM = tall ? 0.74 : 1;
    const name = (i: number) => `film/${size}/${String(SRC[i]).padStart(4, '0')}.webp?cut=${CUT}`;
    // Every frame is fetched, but only those near where you are are decoded and kept ready to draw.
    const blobs: (Blob | undefined)[] = new Array(FRAMES);
    const ready = new Map<number, ImageBitmap>(), decoding = new Set<number>();
    // Most of them ahead, the way you're scrolling, a few behind for turning back.
    const KEEP = size === 'l' || size === 'ml' ? 40 : 64, BEHIND = 8;
    let alive = true;

    // A sketch of the whole film first (every 64th, then 32nd, 16th), so it can be scrubbed early on;
    // then every frame, nearest to where you are first, ahead the way you're going before behind.
    const sketch: number[] = [], asked = new Set<number>();
    for (const step of [64, 32, 16])
      for (let i = 0; i < FRAMES; i += step) if (!asked.has(i)) { asked.add(i); sketch.push(i); }
    asked.clear();
    let next = 0;
    const pick = () => {
      while (next < sketch.length) { const i = sketch[next++]; if (!asked.has(i)) return i; }
      const c = Math.round(current);
      for (let d = 0; d < FRAMES; d++) {
        const ahead = c + dir * d, back = c - dir * (d >> 2);
        if (ahead >= 0 && ahead < FRAMES && !asked.has(ahead)) return ahead;
        if (back >= 0 && back < FRAMES && !asked.has(back)) return back;
      }
      return -1;
    };
    const load = (): void => {
      if (!alive) return;
      const i = pick();
      if (i < 0) return;
      asked.add(i);
      fetch(name(i)).then(r => (r.ok ? r.blob() : null)).then(b => {
        if (b) { blobs[i] = b; if (Math.abs(i - current) < KEEP) decode(); }
        return true;
      }).catch(() => false).then(ok => {
        // One that failed is asked for again later, after a pause, rather than hammered or given up on.
        if (ok) load(); else { asked.delete(i); setTimeout(load, 1000); }
      });
    };
    // Frames are small and the server takes many at once, so the wait between them, not the bytes, sets the pace.
    for (let n = 0; n < 12; n++) load();

    let target = 0, current = 0, drawn = -1, dirty = true, dir = 1, last = 0, speed = 0;
    // Neighbouring frames are only a few pixels apart, so when scrolling fast it may go past up to
    // this many that aren't decoded yet, rather than wait for each.
    const SKIP = 12;
    // How many frames apart the ones it decodes are: every one when slow, fewer when fast, as only
    // one per screen refresh can show anyway. Only 1, 2, 4 or 8, and slow to change, so each grid
    // holds the coarser ones and the frames already decoded stay of use when the speed changes.
    let k = 1;
    const pace = () => {
      const want = speed * 12;
      while (k < 8 && want > k * 1.5) k *= 2;
      while (k > 1 && want < k * 0.6) k /= 2;
    };
    // The fetched frames to have decoded, the most needed first: on from here the way you're going, then back.
    const wanted = () => {
      const out: number[] = [], c = dir > 0 ? Math.floor(current) : Math.ceil(current);
      if (blobs[c]) out.push(c);
      // On a grid of k, so the same frames stay wanted as it moves.
      let i = dir > 0 ? Math.floor(c / k) * k : Math.ceil(c / k) * k;
      while (out.length < KEEP - BEHIND) {
        i += dir * k;
        if (i < 0 || i >= FRAMES) break;
        if (blobs[i]) out.push(i);
      }
      for (let d = 1; d <= BEHIND; d++) if (blobs[c - dir * d]) out.push(c - dir * d);
      return out;
    };
    // Decoding happens off the page's own thread where it can (Safari's would hold up the scroll),
    // in a few workers at once.
    const workers: Worker[] = [];
    try {
      const src = 'onmessage = e => createImageBitmap(e.data.blob).then(bmp => postMessage({ i: e.data.i, bmp }, [bmp]), () => postMessage({ i: e.data.i, failed: true }));';
      const url = URL.createObjectURL(new Blob([src], {type: 'text/javascript'}));
      for (let n = 0; n < Math.min(4, Math.max(2, (navigator.hardwareConcurrency || 4) - 2)); n++) {
        const w = new Worker(url);
        w.onmessage = e => {
          // A browser that can't decode in a worker does it here instead.
          if (e.data.failed) { workers.length = 0; decoding.delete(e.data.i); decode(); return; }
          decoded(e.data.i, e.data.bmp);
        };
        workers.push(w);
      }
    } catch { workers.length = 0; }
    let turn = 0;
    // The wanted ones, and those already decoded among them that are off its grid, the nearest
    // first, so a change of speed doesn't throw away what's ready.
    const kept = (want: number[]) => {
      const keep = new Set(want);
      if (!want.length) return keep;
      const lo = Math.min(...want), hi = Math.max(...want);
      [...ready.keys()].filter(i => !keep.has(i) && i >= lo && i <= hi)
        .sort((a, b) => Math.abs(a - current) - Math.abs(b - current))
        .slice(0, KEEP >> 1).forEach(i => keep.add(i));
      return keep;
    };
    const decoded = (i: number, bmp: ImageBitmap) => {
      decoding.delete(i);
      if (!alive) { bmp.close(); return; }
      if (kept(wanted()).has(i) || !ready.size) { ready.set(i, bmp); dirty = true; } else bmp.close();
      decode(); wake();
    };
    const decode = () => {
      const want = wanted(), keep = kept(want);
      for (const [i, bmp] of ready) if (!keep.has(i)) { bmp.close(); ready.delete(i); }
      for (const i of want) {
        if (decoding.size >= (workers.length ? workers.length * 2 : 4)) break;
        if (ready.has(i) || decoding.has(i)) continue;
        decoding.add(i);
        if (workers.length) workers[turn++ % workers.length].postMessage({i, blob: blobs[i]});
        else createImageBitmap(blobs[i]!).then(bmp => decoded(i, bmp), () => decoding.delete(i));
      }
    };
    // A frame it can stand on: decoded, or not fetched yet (then the nearest one stands in for it).
    const passable = (i: number) => ready.has(i) || !blobs[i];
    // How far the film may go from `from` towards `to`, stepping over at most SKIP frames that aren't decoded yet.
    const reach = (from: number, to: number) => {
      const s = Math.sign(to - from);
      if (!s) return to;
      const end = s > 0 ? Math.ceil(to) : Math.floor(to);
      let i = s > 0 ? Math.floor(from) : Math.ceil(from);
      while (i !== end) {
        let j = i + s;
        while (!passable(j) && j !== end && Math.abs(j - i) < SKIP) j += s;
        if (!passable(j)) break;
        i = j;
      }
      return s > 0 ? Math.min(to, Math.max(from, i)) : Math.max(to, Math.min(from, i));
    };
    const settled = () => {
      for (let d = 0; d <= SKIP; d++) if (ready.has(Math.floor(current) - d) || ready.has(Math.ceil(current) + d)) return true;
      return false;
    };
    const nearest = (i: number) => {
      for (let d = 0; d < FRAMES; d++) {
        if (ready.has(i - d)) return i - d;
        if (ready.has(i + d)) return i + d;
      }
      return -1;
    };
    const resize = () => {
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      dirty = true;
    };
    // Where on the canvas the frame goes.
    const place = (iw: number, ih: number) => {
      const cw = canvas.width, ch = canvas.height;
      // Fills the window. The tall shot is 2:3: a narrower window shows all its width with black
      // above and below, a wider one loses some of its bottom, where the words go anyway.
      const s = cw >= ch ? Math.max(cw / iw, ch / ih) : cw / iw;
      // At the start it stands smaller under the words, then grows into the frame as you scroll on.
      const r = canvas.height / canvas.clientHeight, cr = canvas.getBoundingClientRect();
      // On a tall one it sits just under the menu, if there's room for that.
      const under = ((nav?.getBoundingClientRect().bottom ?? 0) - cr.top + 12) * r, gap = ch - ih * s;
      const y1 = cw >= ch ? gap / 2 : gap > 0 ? Math.min(gap, under) : 0;
      const words = (hero.getBoundingClientRect().bottom - cr.top + 24) * r, room = ch - words, H = ih * s;
      const z0 = Math.min(1, room / ((BOTTOM - TOP) * H)), y0 = words - TOP * H * z0;
      const t = Math.min(Math.max(current / 20, 0), 1), e = t * t * (3 - 2 * t);
      const z = z0 + (1 - z0) * e, w = iw * s * z, h = ih * s * z;
      return [(cw - w) / 2, Math.max(y0, y1) + (y1 - Math.max(y0, y1)) * e, w, h] as const;
    };
    const draw = () => {
      // The decoded frames either side of where it is, and how far between them.
      const f = Math.floor(current);
      let a = f;
      while (!ready.has(a) && f - a < SKIP && a > 0) a--;
      if (!ready.has(a)) a = nearest(Math.round(current));
      if (a < 0) return;
      let b = a + 1;
      while (!ready.has(b) && b - a < SKIP && b < FRAMES - 1) b++;
      const B = a <= current && b > current && ready.get(b), t = B ? (current - a) / (b - a) : 0;
      const A = ready.get(a)!;
      const [x, y, w, h] = place(A.width, A.height);
      // Neighbouring frames are a few pixels apart, so the next one simply fades in over this one.
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      ctx.drawImage(A, x, y, w, h);
      if (B && t > 0.02) { ctx.globalAlpha = t; ctx.drawImage(B, x, y, w, h); ctx.globalAlpha = 1; }
      // Where the frame ends inside the window, it fades into the black rather than stopping at a line.
      const fadeEdge = (from: number, to: number) => {
        const g = ctx.createLinearGradient(0, from, 0, to);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
        ctx.fillStyle = g; ctx.fillRect(x, Math.min(from, to), w, Math.abs(to - from));
      };
      if (y > 0.5) fadeEdge(y + h * 0.1, y);
      if (y + h < canvas.height - 0.5) fadeEdge(y + h * 0.9, y + h);
      drawn = a === current || (B && a === f && b === f + 1) ? current : -1;
    };
    const progress = () => {
      const r = film.getBoundingClientRect();
      return Math.min(Math.max(-r.top / (r.height - innerHeight), 0), 1);
    };
    // How far into the scroll a frame is, in the same units as PACE.
    const along = (f: number) => {
      const a = Math.min(Math.max(Math.floor(f), 0), FRAMES - 2);
      return AT[a] + Math.min(Math.max(f - a, 0), 1) * PACE[a];
    };
    // In and out within its own frames, so two never show at once. The first and last stay in at the ends.
    const fade = (f: number, from: number, to: number) => {
      const e = 2.8, x = along(f), i = from > 0 ? (x - along(from)) / e : 1, o = to < FRAMES - 1 ? (along(to) - x) / e : 1;
      return Math.min(Math.max(Math.min(i, o), 0), 1);
    };
    let prevTarget = 0, running = false;
    const tick = (now: number) => {
      if (!alive) return;
      const p = progress();
      // The frames are close enough that it may rest between two, the next one half faded in.
      target = frameAt(p);
      const before = current, dt = Math.min(now - (last || now), 50);
      last = now;
      if (target !== current) dir = target > current ? 1 : -1;
      // Frames a millisecond the scroll is going through, smoothed.
      speed += (Math.abs(target - prevTarget) / Math.max(dt, 1) - speed) * 0.3;
      prevTarget = target;
      pace();
      // Eases towards the scroll at the same pace on any screen's refresh rate.
      let nextFrame = still ? target : current + (target - current) * (1 - Math.exp(-dt / 70));
      if (Math.abs(target - nextFrame) < 0.01) nextFrame = target;
      // Never far past frames that aren't decoded yet: it plays on as they come, rather than
      // jumping. Only a long leap (a link, the end key), or having none decoded near, jumps.
      current = Math.abs(target - current) > 300 || !settled() ? nextFrame : reach(current, nextFrame);
      if (Math.floor(before) !== Math.floor(current) || dirty) decode();
      if (dirty || drawn !== current) { dirty = false; draw(); }
      for (const c of caps) {
        const o = fade(current, +c.dataset.from!, +c.dataset.to!);
        c.style.opacity = String(o);
        c.style.transform = `translateY(${(1 - o) * 12}px)`;
        c.toggleAttribute('data-shown', o > 0.5);
      }
      bar.style.transform = `scaleX(${p})`;
      if (current !== target || dirty) requestAnimationFrame(tick);
      else {
        running = false; last = 0;
        // At rest, every frame around it is wanted again, so it stands sharp.
        if (speed) { speed = 0; k = 1; decode(); }
      }
    };
    const wake = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
    const onResize = () => { resize(); wake(); };
    addEventListener('scroll', wake, {passive: true});
    addEventListener('resize', onResize);
    // The laptop stands under the words, so it moves when they change size (as the font arrives).
    const words = new ResizeObserver(() => { dirty = true; wake(); });
    words.observe(hero);
    resize();
    wake();
    return () => {
      alive = false;
      removeEventListener('scroll', wake);
      removeEventListener('resize', onResize);
      words.disconnect();
      workers.forEach(w => w.terminate());
      ready.forEach(b => b.close());
    };
  }, []);

  return (
    <section ref={section} className="film" aria-label={label} style={{height: `calc(100svh + ${SCREENS * 100}svh)`}}>
      <div className="film-stage">
        <canvas ref={canvasRef} aria-hidden="true" />
        <div className="film-scrim" aria-hidden="true" />
        {children}
        <div className="film-progress" aria-hidden="true"><i ref={barRef} /></div>
      </div>
    </section>
  );
}
