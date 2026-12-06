import {Button} from '@astryxdesign/core/Button';
import {DOWNLOAD, PRICE} from '../content';

/** Keys as keycaps, one per symbol: "⌥⌘N" is three. Always the Mac's symbols, whoever's reading. */
export function Keys({keys}: {keys: string}) {
  const caps = [...keys];
  return (
    <span className="keys" aria-label={caps.join(' ')}>
      {caps.map((k, i) => <kbd key={i}>{k}</kbd>)}
    </span>
  );
}

/** One of the app's own icons, drawn by it as a black shape and coloured by the text around it. */
export function AppIcon({file}: {file: string}) {
  // Inline, so the url is read from the page's folder rather than the stylesheet's.
  const mask = `url(assets/${file}) center / contain no-repeat`;
  return <i className="app-glyph" style={{mask, WebkitMask: mask}} aria-hidden="true" />;
}

/** The one primary action: download while it's free, buy once it's sold. */
export function GetButton({size = 'lg', label}: {size?: 'sm' | 'md' | 'lg'; label?: string}) {
  return PRICE
    ? <Button variant="primary" size={size} label={label ?? `Buy for ${PRICE.amount}`} href={PRICE.buyUrl} />
    : <Button variant="primary" size={size} label={label ?? 'Download for Mac'} href={DOWNLOAD} />;
}

/** Quiet facts under a button, in mono. */
export function Meta({children}: {children: React.ReactNode}) {
  return <p className="meta">{children}</p>;
}
