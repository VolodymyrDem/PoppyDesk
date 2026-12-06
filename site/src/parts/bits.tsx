import {useEffect, useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {DOWNLOAD, PRICE} from '../content';

/** Keys as keycaps, one per symbol and one per named key: "⌥⌘N" is three, "⌥Space" two. Always the Mac's symbols, whoever's reading. */
export function Keys({keys}: {keys: string}) {
  const caps = keys.match(/[A-Z][a-z]+|./gu) ?? [];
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

/** A phone or tablet: no Mac to install on, so the page is sent to one instead. False while prerendered. */
function useOnPhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => setPhone(matchMedia('(hover: none) and (pointer: coarse)').matches), []);
  return phone;
}

/** On a phone, hands this page to the share sheet (AirDrop it to the Mac), or copies its link where there's none. */
function SendToMac({size, label}: {size: 'sm' | 'md' | 'lg'; label: string}) {
  const [copied, setCopied] = useState(false);
  const send = async () => {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      await navigator.share({title: 'PoppyDesk', text: 'PoppyDesk, for my Mac', url}).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(url).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return <Button variant="primary" size={size} label={copied ? 'Link copied' : label} onClick={send} />;
}

/** The one primary action: download while it's free, buy once it's sold; on a phone, send the page to a Mac. */
export function GetButton({size = 'lg', label, short}: {size?: 'sm' | 'md' | 'lg'; label?: string; short?: boolean}) {
  const phone = useOnPhone();
  if (phone && !PRICE) return <SendToMac size={size} label={short ? 'Send to Mac' : 'Send to your Mac'} />;
  return PRICE
    ? <Button variant="primary" size={size} label={label ?? `Buy for ${PRICE.amount}`} href={PRICE.buyUrl} />
    : <Button variant="primary" size={size} label={label ?? 'Download for Mac'} href={DOWNLOAD} />;
}

/** Quiet facts under a button, in mono. */
export function Meta({children}: {children: React.ReactNode}) {
  return <p className="meta">{children}</p>;
}
