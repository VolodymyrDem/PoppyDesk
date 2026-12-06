import {useEffect, useRef, useState} from 'react';

type Slot = {start: number; end: number; title: string; pageStep: number};
type Geometry = {size: number; innerRadius: number; pages: Slot[][]};
/** How many frames `<pictures>-in/`, `<pictures>-out/` and each `<pictures>-turn-<from>-<to>-<f|b>/`
 * hold, at `fps` (SiteWheelRender.motion, SiteWheelMotion). */
type Motion = {fps: number; in: number; out: number; turns?: Record<string, number>};
type Frame = {dir: string; i: number};

const frameSrc = (pictures: string, f: Frame) => `assets/${pictures}-${f.dir}/${String(f.i).padStart(4, '0')}.webp`;

/**
 * One of PoppyDesk's wheels. It comes up, goes away and turns its pages playing the app's own
 * motion, frame by frame (`<pictures>-in/`, `<pictures>-out/`, `<pictures>-turn-…/`, rendered by
 * SiteWheelMotion), then settles
 * into its live picture, `<pictures>-<page>-<slot or n>.webp`. The live wheel answers by angle from
 * its own centre, the same test the app makes (WheelGeometry.hit): only the hole in the middle has
 * no slot, with no outer edge, so a slot lights up anywhere in its direction over the mock screen,
 * not only where its wedge is drawn.
 */
export function Wheel({pictures, geometry, what, lit = null, phase, style}: {
  pictures: string; geometry: string; what: string; lit?: number | null; phase: 'in' | 'out'; style: React.CSSProperties;
}) {
  const img = useRef<HTMLImageElement>(null);
  const [wheel, setWheel] = useState<Geometry>();
  const [motion, setMotion] = useState<Motion>();
  const [page, setPage] = useState(0);
  // The page turn playing, by its film's name, and the page it lands on.
  const [turn, setTurn] = useState<{name: string; to: number} | null>(null);
  const [hovered, setHovered] = useState<number | null>(lit);
  // Set while the real coming-up or going-away film plays; null once it's settled and interactive.
  const [frame, setFrame] = useState<Frame | null>({dir: 'in', i: 0});
  const warmed = useRef(false);

  useEffect(() => {
    fetch(`assets/${geometry}`).then(r => r.json()).then(setWheel).catch(() => {});
  }, [geometry]);
  useEffect(() => {
    fetch(`assets/${pictures}-motion.json`).then(r => r.json()).then(setMotion).catch(() => setFrame(null));
  }, [pictures]);

  // The real frames, fetched once so the film plays smoothly instead of waiting on the network.
  useEffect(() => {
    if (!motion) return;
    for (const dir of ['in', 'out'] as const) {
      const n = dir === 'in' ? motion.in : motion.out;
      for (let i = 0; i < n; i++) new Image().src = frameSrc(pictures, {dir, i});
    }
  }, [motion, pictures]);

  // Plays the real film for `phase`: coming up once on mount, then it settles into the live
  // picture; going away when the page picks something else, where it's left for the parent to
  // remove once it's gone. A phase change here cancels whichever film was still playing.
  useEffect(() => {
    if (!motion) return;
    setTurn(null);
    const count = phase === 'in' ? motion.in : motion.out;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFrame(phase === 'in' ? null : {dir: phase, i: count - 1});
      return;
    }
    let raf = 0, start = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const i = Math.min(count - 1, Math.floor(((t - start) / 1000) * motion.fps));
      setFrame({dir: phase, i});
      if (i < count - 1) raf = requestAnimationFrame(step);
      else if (phase === 'in') setFrame(null);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase, motion]);

  // A page turn, the rings going round like a carousel as in the app, then the new page settles.
  useEffect(() => {
    const count = turn && motion?.turns?.[turn.name];
    if (!turn || !motion || !count) return;
    let raf = 0, start = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const i = Math.min(count - 1, Math.floor(((t - start) / 1000) * motion.fps));
      if (i < count - 1) {
        setFrame({dir: turn.name, i});
        raf = requestAnimationFrame(step);
      } else {
        setPage(turn.to); setFrame(null); setTurn(null);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [turn, motion]);

  // The turns this page can make, fetched once it's settled, so the next one plays smoothly.
  const settled = !frame && !turn;
  useEffect(() => {
    if (!settled || !motion?.turns || !wheel) return;
    const n = wheel.pages.length;
    for (const [to, way] of [[(page + 1) % n, 'f'], [(page + n - 1) % n, 'b']] as const) {
      const name = `turn-${page}-${to}-${way}`, count = motion.turns[name] ?? 0;
      for (let i = 0; i < count; i++) new Image().src = frameSrc(pictures, {dir: name, i});
    }
  }, [settled, motion, wheel, page, pictures]);

  // Every state fetched once someone's near, so pointing never waits.
  const warm = () => {
    if (warmed.current || !wheel) return;
    warmed.current = true;
    wheel.pages.forEach((slots, p) => ['n', ...slots.keys()].forEach(h => { new Image().src = `assets/${pictures}-${p}-${h}.webp`; }));
  };

  const slotAt = (clientX: number, clientY: number) => {
    if (!wheel || !img.current) return null;
    const r = img.current.getBoundingClientRect(), k = wheel.size / r.width;
    const dx = (clientX - (r.left + r.width / 2)) * k, dy = (clientY - (r.top + r.height / 2)) * k;
    if (Math.hypot(dx, dy) < wheel.innerRadius) return null;
    let a = Math.atan2(dx, -dy);
    if (a < 0) a += 2 * Math.PI;
    const i = wheel.pages[page].findIndex(s => (a >= s.start && a < s.end) || (a + 2 * Math.PI >= s.start && a + 2 * Math.PI < s.end));
    return i < 0 ? null : i;
  };

  // Once it's settled, the pointer answers by angle anywhere over the mock screen the wheel sits
  // on, the way a real drag can reach a slot well past the drawn wedge, not only over the picture.
  useEffect(() => {
    if (frame) return;
    const stage = img.current?.closest<HTMLElement>('.screen-glass');
    if (!stage) return;
    const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') { warm(); setHovered(slotAt(e.clientX, e.clientY)); } };
    const onLeave = () => setHovered(null);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', onLeave);
    return () => { stage.removeEventListener('pointermove', onMove); stage.removeEventListener('pointerleave', onLeave); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wheel, page, frame]);

  const slot = wheel && hovered != null ? wheel.pages[page][hovered] : null;
  const src = frame ? frameSrc(pictures, frame) : `assets/${pictures}-${page}-${hovered ?? 'n'}.webp`;

  return (
    <img ref={img} className="wheel pic" data-kind="wheel" data-phase={phase} style={style} src={src}
      alt={slot ? `${what}, with ${slot.title} lit` : what}
      data-pointing={(!frame && hovered != null) || undefined}
      onClick={e => {
        if (frame) return;
        warm();
        const h = slotAt(e.clientX, e.clientY);
        if (h == null || !wheel) return;
        const step = wheel.pages[page][h].pageStep;
        if (step) {
          const to = (page + step + wheel.pages.length) % wheel.pages.length;
          const name = `turn-${page}-${to}-${step > 0 ? 'f' : 'b'}`;
          setHovered(null);
          if (motion?.turns?.[name] && !matchMedia('(prefers-reduced-motion: reduce)').matches) setTurn({name, to});
          else setPage(to);
        }
        else setHovered(h);
      }} />
  );
}
