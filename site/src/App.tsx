import {useEffect, useState} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {Heading, Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {poppyTheme} from './theme/poppy';
import {Film, frameOf, LAST_FRAME} from './film/Film';
import {NotchNav} from './parts/NotchNav';
import {Modules} from './parts/Modules';
import {Privacy, Install, Get, Questions, Footer} from './parts/Sections';
import {GetButton, Keys, Meta} from './parts/bits';
import {PRICE} from './content';

/** The latest version, from the update feed, so the page never needs editing for a release. */
function useVersion() {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    fetch('appcast.xml').then(r => r.text()).then(xml => {
      const item = new DOMParser().parseFromString(xml, 'application/xml').querySelector('item');
      const v = item?.getElementsByTagNameNS('http://www.andymatuschak.org/xml-namespaces/sparkle', 'shortVersionString')[0];
      if (v?.textContent) setVersion(v.textContent);
    }).catch(() => {});
  }, []);
  return version;
}

export function App() {
  const version = useVersion();
  const terms = PRICE ? `${PRICE.amount}, ${PRICE.trialDays}-day trial` : 'Free in early access';
  return (
    <Theme theme={poppyTheme} mode="dark">
      <a className="skip" href="#main">Skip to content</a>
      <NotchNav />
      <main id="main">
        <Film label="PoppyDesk on a MacBook, as you scroll">
          <div className="cap cap-hero" data-hero data-from={0} data-to={35}>
            <Heading level={1} type="display-1" justify="center" textWrap="balance">The notch, put to work</Heading>
            <Text type="large" color="secondary" justify="center" textWrap="balance" as="p">
              A dashboard in the notch, a numpad on the trackpad and a wheel of actions under the pointer. Ten modules in one Mac app, and you turn on only the ones you want.
            </Text>
            <div className="cap-actions">
              <GetButton />
              <Button variant="ghost" size="lg" label="See the modules" href="#modules" />
            </div>
            <Meta>{terms} · macOS 14 or later{version ? ` · Version ${version}` : ''}</Meta>
          </div>
          <div className="cap" data-from={165} data-to={380}>
            <Heading level={2} justify="center">The notch opens into a dashboard</Heading>
            <Text type="large" color="secondary" justify="center" textWrap="balance" as="p">Point at it for what&rsquo;s playing, your week and a timer. Its tabs hold a shelf for files, your clipboard, the battery and every app&rsquo;s volume.</Text>
          </div>
          <div className="cap" data-from={frameOf(470)} data-to={frameOf(590)}>
            <Heading level={2} justify="center">A numpad on the trackpad</Heading>
            <Text type="large" color="secondary" justify="center" textWrap="balance" as="p">
              Press <Keys keys="⌥⌘N" /> or double tap a corner. Keys come out of the notch, and the trackpad&rsquo;s right half types them.
            </Text>
          </div>
          <div className="cap" data-from={frameOf(675)} data-to={frameOf(770)}>
            <Heading level={2} justify="center">The Quick Wheel, right where you are</Heading>
            <Text type="large" color="secondary" justify="center" textWrap="balance" as="p">
              Hold <Keys keys="⌃⌥⌘" /> or double tap with two fingers: media, volume, and your own shortcuts, apps and links. Swipe to turn the page.
            </Text>
          </div>
          <div className="cap" data-from={frameOf(855)} data-to={frameOf(980)}>
            <Heading level={2} justify="center">Drag, tap Control, drop</Heading>
            <Text type="large" color="secondary" justify="center" textWrap="balance" as="p">The Clipboard Wheel copies, cuts, AirDrops or shelves whatever you&rsquo;re dragging.</Text>
          </div>
          <div className="cap" data-from={frameOf(1065)} data-to={frameOf(1230)}>
            <Heading level={2} justify="center">A mirror in the notch</Heading>
            <Text type="large" color="secondary" justify="center" textWrap="balance" as="p">
              Press <Keys keys="⌥Space" /> to check yourself before a call. The camera is on only while you look.
            </Text>
          </div>
          <div className="cap" data-from={frameOf(1300)} data-to={frameOf(1385)}>
            <Heading level={2} justify="center">The screen is your flash</Heading>
            <Text type="large" color="secondary" justify="center" textWrap="balance" as="p">Take a photo and it lights up white, so you&rsquo;re never in the dark.</Text>
          </div>
          <div className="cap cap-end" data-from={frameOf(1485)} data-to={LAST_FRAME}>
            <Heading level={2} justify="center">Only what you need</Heading>
            <Button variant="secondary" size="lg" label="See all ten modules" href="#modules" />
          </div>
        </Film>
        <Modules />
        <Privacy />
        <Install />
        <Get version={version} />
        <Questions />
      </main>
      <Footer />
    </Theme>
  );
}
