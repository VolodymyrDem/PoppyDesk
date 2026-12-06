import {Button} from '@astryxdesign/core/Button';
import {DOWNLOAD, PRICE} from '../content';

const LINKS = [
  ['#modules', 'Modules'],
  ['#privacy', 'Privacy'],
  ['#install', 'Install'],
  ['#faq', 'FAQ'],
] as const;

/** The page's navigation, shaped like the notch it's about: black, flush with the top, its lower corners round. */
export function NotchNav() {
  return (
    <header className="notch-nav" id="nav">
      <a className="notch-brand" href="./" aria-label="PoppyDesk home">
        <img src="assets/icon.png" alt="" width={22} height={22} />
        <span>PoppyDesk</span>
      </a>
      <nav className="notch-links" aria-label="Main">
        {LINKS.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
      </nav>
      <Button variant="primary" size="sm" label={PRICE ? 'Buy' : 'Download'} href={PRICE ? PRICE.buyUrl : DOWNLOAD} />
    </header>
  );
}
