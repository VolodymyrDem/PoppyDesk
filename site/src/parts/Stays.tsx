import {useEffect, useRef, useState} from 'react';
// The figure is written for hairline-create's bench (`figures/stays.js`), on its kernel, unchanged;
// both are run here as they are, so the bench and the page draw the same thing.
import kernel from '../../figures/kernel.js?raw';
import stays from '../../figures/stays.js?raw';
import poppy from '../../figures/poppy.js?raw';

type Figure = {
  name: string; means: string; range: [number, number, number]; tour: ([number, number] | null)[] | null;
  mount: (ctx: {stage: HTMLElement; svg: SVGSVGElement; read: {textContent: string}}, value: number) => {destroy: () => void};
};

let HL: any;
const figures = new Map<string, Figure>();
const load = (source: string) => {
  HL ??= new Function(`${kernel}\nreturn HL;`)();
  if (!figures.has(source)) new Function('HL', 'hairline', source)(HL, (f: Figure) => { figures.set(source, f); });
  return {HL, figure: figures.get(source)!};
};

/**
 * Stays: files rise from a laptop toward a cloud that isn't there, stop short and fall back. Under a
 * finger, where nothing hovers, an unseen pointer walks its tour until someone touches it.
 */
export function Stays() {
  return <HairlineFigure source={stays} name="stays"
    label="A laptop with three files on it, and a cloud drawn only as a dashed outline. The files rise toward it, stop short and fall back: nothing leaves your Mac." />;
}

/** PoppyDesk's poppy in a breeze: the stem leans away from the pointer and the nearest petals swing. */
export function Poppy() {
  return <HairlineFigure source={poppy} name="poppy"
    label="The PoppyDesk poppy drawn in fine lines: four ruffled petals, a crown of stamens and a bristly stem, swaying in the wind of the pointer." />;
}

function HairlineFigure({source, name, label}: {source: string; name: string; label: string}) {
  const stage = useRef<HTMLDivElement>(null);
  const [read, setRead] = useState('');

  useEffect(() => {
    const {HL, figure} = load(source);
    const el = stage.current!;
    HL.inject(document);
    const svg = HL.mk('svg', {viewBox: '0 0 400 320', 'aria-hidden': 'true'}, el);
    const handle = figure.mount({stage: el, svg, read: {set textContent(v: string) { setRead(v === 'rest' ? '' : v); }, get textContent() { return ''; }}}, figure.range[1]);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lap = !still && matchMedia('(hover: none)').matches ? HL.tour(el, figure.tour ?? HL.LAP, () => {}) : null;
    return () => { lap?.stop(); handle.destroy(); el.replaceChildren(); };
  }, [source]);

  return (
    <div className="stays">
      <div ref={stage} data-hairline={name} data-hairline-theme="dark" role="img" aria-label={label} />
      <p className="meta stays-read" aria-hidden="true">{read}</p>
    </div>
  );
}
