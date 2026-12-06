import {useEffect, useMemo, useRef} from 'react';
import {at, fromNotch, type Phase} from '../parts/Screen';
import {WINDOW, PANEL, makeLens, drawRims, type Tab} from './glass';

export type Look = 'black' | 'glass';
export const TABS: {value: Tab; label: string}[] = [
  {value: 'home', label: 'Home'},
  {value: 'shelf', label: 'Shelf'},
  {value: 'clipboard', label: 'Clipboard'},
  {value: 'battery', label: 'Battery'},
  {value: 'sound', label: 'Sound'},
];

/** Where the shut notch's picture, with music, a timer and Keep Awake beside it, sits on the screen. */
const CLOSED = {x: 506.5, width: 715, height: 33};
/** How far in from its pictures' edges the open notch's sides are. */
const SIDES = 38;

/**
 * The real notch, drawn by PoppyDesk: shut with what's going on beside it, and open on `tab` in
 * black or clear glass. It opens from the notch's own shape, as it does on a Mac.
 */
export function LiveNotch({tab, look, isOpen, phase, onPoint, onLeave}: {
  tab: Tab; look: Look; isOpen: boolean; phase: Phase;
  onPoint: () => void; onLeave: () => void;
}) {
  const lens = useRef<HTMLCanvasElement>(null), rims = useRef<HTMLCanvasElement>(null);
  const drawLens = useMemo(() => makeLens('assets/desktop.jpg'), []);

  useEffect(() => {
    if (look !== 'glass') return;
    const draw = () => { if (lens.current) drawLens(lens.current, tab); if (rims.current) drawRims(rims.current, tab); };
    draw();
    const resized = new ResizeObserver(() => requestAnimationFrame(draw));
    resized.observe(lens.current!);
    return () => resized.disconnect();
  }, [look, tab, drawLens]);

  const lensBox = {
    left: `${((PANEL.x - WINDOW.x) / WINDOW.width) * 100}%`,
    width: `${(PANEL.width / WINDOW.width) * 100}%`,
    height: `${(PANEL.height / WINDOW.height) * 100}%`,
  };

  return (
    <div className="live-notch" data-open={isOpen || undefined} data-look={look} data-phase={phase}>
      <img className="ln-closed" src="assets/notch-bubbles.png"
        alt="The shut notch with music playing, a timer and Keep Awake beside it"
        style={fromNotch({x: CLOSED.x, y: 0, width: CLOSED.width, height: CLOSED.height})} />
      <div className="ln-open" style={fromNotch({x: WINDOW.x, y: 0, width: WINDOW.width, height: WINDOW.height}, SIDES)} onPointerEnter={onPoint} onPointerLeave={onLeave}>
        <canvas ref={lens} className="ln-lens" style={lensBox} aria-hidden="true" />
        <img className="ln-shape" src="assets/notch-home.png" alt="" />
        {(['black', 'glass'] as Look[]).map(l => TABS.map(t => (
          <img key={`${l}-${t.value}`} hidden={l !== look}
            data-active={(t.value === tab) || undefined}
            src={`assets/notch-${l === 'glass' ? 'glass-' : ''}${t.value}.png`}
            loading={l === 'black' && t.value === 'home' ? 'eager' : 'lazy'}
            alt={t.value === tab && l === look ? `The open notch's ${t.label} tab${l === 'glass' ? ', in clear glass' : ''}` : ''} />
        )))}
        <canvas ref={rims} className="ln-rims" aria-hidden="true" />
      </div>
      <button className="ln-zone" type="button" aria-label={isOpen ? 'Shut the notch' : 'Open the notch'} aria-expanded={isOpen}
        style={at(864 - 110, 0, 220, 40)} onPointerEnter={onPoint} onClick={onPoint} />
    </div>
  );
}
