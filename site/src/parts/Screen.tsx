import {useEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react';

/**
 * The top of a Mac's screen: the wallpaper, the menu bar and the notch, with what's drawn on it
 * placed in the screen's own points (1728 pt across, the notch in the middle), so every picture
 * of PoppyDesk sits where it would on a real Mac. Only the middle `width` points show.
 */
export const SCREEN = {width: 1728, notch: {width: 185, height: 32}};
export const VIEW = {width: 1000, height: 440};
const X0 = (SCREEN.width - VIEW.width) / 2;

/** A box in screen points, made a style in the view's. */
export const at = (x: number, y: number, width: number, height?: number): CSSProperties => ({
  left: `calc(${x - X0} * var(--pt))`,
  top: `calc(${y} * var(--pt))`,
  width: `calc(${width} * var(--pt))`,
  ...(height != null ? {height: `calc(${height} * var(--pt))`} : {}),
});

/**
 * How a picture comes and goes, as it does on a Mac: out of the notch's own shape and back into it,
 * growing sideways from the notch like the bubbles beside it, or budding out of a wheel's middle.
 */
export type Kind = 'notch' | 'bubble' | 'wheel';
export type Phase = 'in' | 'out';
export type Box = {x: number; y: number; width: number; height: number};

/** The notch's ears: how its top corners curve into the screen's top edge, as on the shut notch. */
const EAR = {x: 3.5, y: 3};
const pt = (v: number) => `calc(${v} * var(--pt))`;

/**
 * A black notch shape in a box, its sides `side` pt in from the box's edges, `height` pt tall (or
 * the whole box) with `radius` pt bottom corners, and the notch's small ears at the top. Its top
 * runs above the box, so no edge or antialiasing ever sits on the screen's top row, and every
 * shape has the same commands, so one animates into another.
 */
export function notchShape(side: number, height: number | null, radius: number): string {
  const h = height == null ? '100%' : pt(height);
  const bottom = height == null ? `calc(100% - ${radius} * var(--pt))` : pt(height - radius);
  const right = (v: number) => `calc(100% - ${v} * var(--pt))`;
  const ear = `of ${pt(EAR.x)} ${pt(EAR.y)} cw`, round = `of ${pt(radius)} ccw`;
  return `shape(from ${pt(side - EAR.x)} ${pt(-2)}, line to ${pt(side - EAR.x)} 0, arc to ${pt(side)} ${pt(EAR.y)} ${ear}, ` +
    `line to ${pt(side)} ${bottom}, arc to ${pt(side + radius)} ${h} ${round}, line to ${right(side + radius)} ${h}, ` +
    `arc to ${right(side)} ${bottom} ${round}, line to ${right(side)} ${pt(EAR.y)}, arc to ${right(side - EAR.x)} 0 ${ear}, ` +
    `line to ${right(side - EAR.x)} ${pt(-2)}, close)`;
}

/**
 * The notch itself, in the picture's own box: where a picture starts from and goes back to, and the
 * shape it opens to, `sides` pt in from the box's edges. The picture's top is backed in solid black
 * from `solid` pt in (its own black top, ears and all), as a scaled-down picture's top row comes out
 * part see-through; the clip trims that to the shape as it opens and shuts. Without `solid`, it's
 * the shape's own top, ears and all.
 */
export function fromNotch(box: Box, sides = 0, solid?: number): CSSProperties {
  const n = SCREEN.notch, left = (SCREEN.width - n.width) / 2;
  const pct = (v: number, of: number) => `${Math.max(0, (v / of) * 100).toFixed(3)}%`;
  const inset = `inset(0 ${pct(box.x + box.width - left - n.width, box.width)} ${pct(box.height - n.height, box.height)} ${pct(left - box.x, box.width)} round 0 0 calc(10 * var(--pt)) calc(10 * var(--pt)))`;
  return {
    ...at(box.x, box.y, box.width, box.height),
    ['--closed-i' as string]: inset,
    ['--closed-s' as string]: notchShape(left - box.x, n.height, 10),
    ['--open-s' as string]: notchShape(sides, null, 0),
    ['--solid' as string]: pt(solid ?? sides - EAR.x),
  };
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(id);
  }, []);
  const day = now.toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'}).replace(',', '');
  const time = now.toLocaleTimeString('en-GB', {hour: 'numeric', minute: '2-digit'});
  return <span className="mb-clock" suppressHydrationWarning>{day}&nbsp;&nbsp;{time}</span>;
}

/**
 * Moves the screen down by under a device pixel so its top edge lands on a whole one. Laid out
 * where it falls, its top is a fraction into a pixel, and that pixel is shared: part black above
 * the screen, part the shapes over it. Black over black should stay black, but a browser blends
 * each layer's edge on its own, so the wallpaper under a shape leaks into that one row as a faint
 * line wherever a shape is drawn on a layer of its own (animating, or a playing video).
 */
function useWholePixelTop() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const figure = ref.current;
    if (!figure) return;
    const snap = () => {
      figure.style.paddingTop = '';
      const dpr = devicePixelRatio || 1;
      const top = (figure.getBoundingClientRect().top + scrollY) * dpr;
      const nudge = (Math.ceil(top - 0.001) - top) / dpr;
      if (nudge > 0.001) figure.style.paddingTop = `${nudge}px`;
    };
    snap();
    const watch = new ResizeObserver(snap);
    watch.observe(document.body);
    addEventListener('resize', snap);
    return () => { watch.disconnect(); removeEventListener('resize', snap); };
  }, []);
  return ref;
}

export function Screen({children, label}: {children: ReactNode; label: string}) {
  const ref = useWholePixelTop();
  return (
    <figure ref={ref} className="screen" aria-label={label} style={{['--view-w' as string]: VIEW.width, ['--view-h' as string]: VIEW.height, ['--x0' as string]: X0}}>
      <div className="screen-glass" style={{backgroundImage: 'url(assets/desktop.jpg)'}}>
        <div className="menubar" aria-hidden="true">
          <span className="mb-left">
            <b>Finder</b><span>File</span><span>Edit</span><span>View</span>
          </span>
          <span className="mb-right">
            <img src="assets/menubar-poppy.png" alt="" />
            <img className="mb-battery" src="assets/menubar-battery.png" alt="" />
            <img src="assets/menubar-wifi.png" alt="" />
            <img src="assets/menubar-controls.png" alt="" />
            <Clock />
          </span>
        </div>
        <i className="hw-notch" style={at((SCREEN.width - SCREEN.notch.width) / 2, 0, SCREEN.notch.width, SCREEN.notch.height)} aria-hidden="true" />
        {children}
      </div>
    </figure>
  );
}
