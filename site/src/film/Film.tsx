import {useEffect, useRef, type ReactNode} from 'react';
import {PACE as RENDER_PACE} from './pace';

/**
 * The parts of the rendered film the page plays, in the render's own frame numbers, each at its own
 * speed. Where two parts meet, one cuts to the next. Now the whole film, as it was rendered.
 */
const PARTS: {from: number; to: number; speed?: number}[] = [
  {from: 0, to: 1515},
];
/** How much scroll the cut between two parts gets, as a share of a screen. */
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

/** Bump when the film is rendered or encoded again, so no browser keeps the old one. */
const CUT = 7;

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
    const dpr = Math.min(devicePixelRatio || 1, 2);
    // A tall window gets the film shot for it, framed up and down, else the wide one.
    const tall = innerHeight > innerWidth;
    const size = tall ? (innerWidth * dpr >= 700 ? 'ml' : 'ms') : Math.max(innerWidth, innerHeight) * dpr >= 1400 ? 'l' : 's';
    // How far down the first frame the laptop's top and bottom are.
    const TOP = tall ? 0.31 : 0.11, BOTTOM = tall ? 0.74 : 1;
    // The film is one video in which every frame can be shown on its own; the scroll picks which.
    // It's fetched whole before it's shown, so a seek never waits on the network.
    const FPS = 30;
    const video = document.createElement('video');
    video.muted = true; video.playsInline = true; video.preload = 'auto';
    // In the page, as Safari may not decode a video that isn't, but not seen: the canvas shows it.
    video.setAttribute('aria-hidden', 'true');
    video.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none';
    canvas.after(video);
    // The first frame stands in while the video comes.
    const poster = new Image();
    poster.src = `film/${size}/0000.webp?cut=${CUT}`;
    poster.decode().then(() => { dirty = true; wake(); }, () => {});
    let alive = true, ready = false, seeking = false, shown = -1, asked = -1;
    const fetchVideo = (): void => {
      fetch(`film/${size}.mp4?cut=${CUT}`).then(r => { if (!r.ok) throw r; return r.blob(); }).then(b => {
        if (!alive) return;
        video.src = URL.createObjectURL(b.type === 'video/mp4' ? b : new Blob([b], {type: 'video/mp4'}));
        video.addEventListener('loadeddata', () => { ready = true; seek(); }, {once: true});
        video.load();
      }).catch(() => { if (alive) setTimeout(fetchVideo, 2000); });
    };
    fetchVideo();
    // One seek at a time, always to where the scroll is now, so it never falls behind a queue of them.
    const seek = () => {
      if (!ready || seeking) return;
      const want = SRC[Math.round(target)];
      if (want === shown) return;
      seeking = true; asked = want;
      video.currentTime = (want + 0.5) / FPS;
    };
    video.addEventListener('seeked', () => {
      seeking = false; shown = asked; dirty = true;
      wake(); seek();
    });

    let target = 0, dirty = true;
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
      const t = Math.min(Math.max(target / 20, 0), 1), e = t * t * (3 - 2 * t);
      const z = z0 + (1 - z0) * e, w = iw * s * z, h = ih * s * z;
      return [(cw - w) / 2, Math.max(y0, y1) + (y1 - Math.max(y0, y1)) * e, w, h] as const;
    };
    const draw = () => {
      const img: CanvasImageSource | null = shown >= 0 ? video : poster.complete && poster.naturalWidth ? poster : null;
      if (!img) return;
      const iw = shown >= 0 ? video.videoWidth : poster.naturalWidth, ih = shown >= 0 ? video.videoHeight : poster.naturalHeight;
      const [x, y, w, h] = place(iw, ih);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, x, y, w, h);
      // Where the frame ends inside the window, it fades into the black rather than stopping at a line.
      const fadeEdge = (from: number, to: number) => {
        const g = ctx.createLinearGradient(0, from, 0, to);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
        ctx.fillStyle = g; ctx.fillRect(x, Math.min(from, to), w, Math.abs(to - from));
      };
      if (y > 0.5) fadeEdge(y + h * 0.1, y);
      if (y + h < canvas.height - 0.5) fadeEdge(y + h * 0.9, y + h);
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
    let running = false;
    const tick = () => {
      running = false;
      if (!alive) return;
      const p = progress();
      // No easing: the film is where the scroll is, as on Apple's pages.
      const was = target;
      target = frameAt(p);
      // The start zooms with the scroll, between frames too.
      if (target !== was && Math.min(target, was) < 20) dirty = true;
      seek();
      if (dirty) { dirty = false; draw(); }
      for (const c of caps) {
        const o = fade(target, +c.dataset.from!, +c.dataset.to!);
        c.style.opacity = String(o);
        c.style.transform = `translateY(${(1 - o) * 12}px)`;
        c.toggleAttribute('data-shown', o > 0.5);
      }
      bar.style.transform = `scaleX(${p})`;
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
      if (video.src) URL.revokeObjectURL(video.src);
      video.removeAttribute('src'); video.load(); video.remove();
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
