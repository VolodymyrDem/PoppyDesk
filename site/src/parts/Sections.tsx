import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Heading, Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {CodeBlock} from '@astryxdesign/core/CodeBlock';
import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {Link} from '@astryxdesign/core/Link';
import {Cabinet, Poppy} from './Figures';
import {FAQ, FEEDBACK, INSTALL_LINE, MODULES, PRICE, RELEASES, DOWNLOAD} from '../content';
import {GetButton, Meta} from './bits';

export function Privacy() {
  return (
    <section className="block" id="privacy" aria-labelledby="privacy-title">
      <div className="wrap split">
        <VStack gap={6}>
          <VStack gap={3}>
            <Heading level={2} id="privacy-title">Your data stays on your Mac</Heading>
            <Text type="large" color="secondary" as="p">No accounts, no analytics, no tracking. What you copy, play and plug in never leaves your Mac.</Text>
          </VStack>
          <dl className="points">
            <dt>Nothing collected</dt>
            <dd>PoppyDesk doesn&rsquo;t send anything about you or how you use it. There&rsquo;s no server to send it to.</dd>
            <dt>Asks only when needed</dt>
            <dd>A permission is asked for the first time you use what needs it, never for modules that are off.</dd>
            <dt>The camera stays yours</dt>
            <dd>The camera turns on only when you open it from the notch, and off as soon as you put it away. Nothing is recorded but the photos you take.</dd>
          </dl>
          <Link href="privacy.html">Read the privacy policy</Link>
        </VStack>
        <figure className="figure">
          <Cabinet />
        </figure>
      </div>
    </section>
  );
}

const STEPS = [
  ['Download', <>Open <b>PoppyDesk.dmg</b> and drag PoppyDesk into Applications.</>],
  ['Open it', <>Open PoppyDesk from Applications. macOS says it can&rsquo;t check it; click <b>Done</b>.</>],
  ['Allow it', <>At the bottom of <b>Privacy &amp; Security</b>, click <b>Open Anyway</b> next to PoppyDesk.</>],
  ['Pick your modules', <>From then on PoppyDesk updates itself, without asking again.</>],
] as const;

export function Install() {
  return (
    <section className="block" id="install" aria-labelledby="install-title">
      <div className="wrap split split-wide">
        <VStack gap={8}>
          <VStack gap={3}>
            <Heading level={2} id="install-title">Install in one line</Heading>
            <Text type="large" color="secondary" as="p">PoppyDesk isn&rsquo;t from the App Store yet, so a downloaded copy needs your OK once. Paste this into Terminal and that step is skipped.</Text>
          </VStack>
          <VStack gap={2}>
            <CodeBlock code={INSTALL_LINE} language="bash" title="Terminal" hasLanguageLabel={false} width="100%" size="sm" />
            <Text type="supporting" color="secondary" as="p">
              It downloads the latest PoppyDesk from GitHub, puts it in Applications and opens it. <Link href="install.sh">See what it does</Link>
            </Text>
          </VStack>
          <VStack gap={4}>
            <Heading level={3}>Or with the download</Heading>
            <ol className="steps">
              {STEPS.map(([title, text], i) => (
                <li key={title}>
                  <span className="step-n">{i + 1}</span>
                  <span><b className="step-title">{title}</b><span className="step-text">{text}</span></span>
                </li>
              ))}
            </ol>
            <HStack gap={3} wrap="wrap">
              <Button variant="secondary" size="sm" label="Open Privacy & Security" href="x-apple.systempreferences:com.apple.settings.PrivacySecurity.extension" />
            </HStack>
          </VStack>
        </VStack>
        <figure className="figure">
          <Poppy />
        </figure>
      </div>
    </section>
  );
}

/** The price: free while it's in early access, a figure and Buy once `PRICE` is filled in. */
export function Get({version}: {version: string | null}) {
  return (
    <section className="block" id="get" aria-labelledby="get-title">
      <div className="wrap">
        <Card padding={8} className="get-card">
          <div className="get">
            <VStack gap={5}>
              <img className="get-icon" src="assets/icon.png" alt="" width={72} height={72} />
              <VStack gap={2}>
                <Heading level={2} id="get-title">Get PoppyDesk</Heading>
                <Text type="large" color="secondary" as="p">One app, ten modules. For macOS 14 Sonoma or later, on Apple silicon and Intel.</Text>
              </VStack>
              <HStack gap={3} vAlign="center" wrap="wrap">
                <GetButton />
                {PRICE
                  ? <Button variant="ghost" size="lg" label={`Try free for ${PRICE.trialDays} days`} href={DOWNLOAD} />
                  : <Button variant="ghost" size="lg" label="Install from Terminal" href="#install" />}
              </HStack>
              <Meta>{version ? `Version ${version}` : 'Latest version'} · <a href={RELEASES}>What&rsquo;s new</a></Meta>
            </VStack>
            <VStack gap={4} className="price">
              <p className="price-figure">{PRICE ? PRICE.amount : 'Free'}</p>
              <Text color="secondary" as="p">{PRICE ? PRICE.terms : 'Every module, while PoppyDesk is in early access. No account to make.'}</Text>
              <ul className="included">
                <li>All {MODULES.length} modules, on as many as you like</li>
                <li>Updates in a click, from the app</li>
                <li>Nothing leaves your Mac</li>
              </ul>
            </VStack>
          </div>
        </Card>
      </div>
    </section>
  );
}

export function Questions() {
  return (
    <section className="block" id="faq" aria-labelledby="faq-title">
      <div className="wrap faq">
        <VStack gap={6}>
          <Heading level={2} id="faq-title">Questions</Heading>
          <CollapsibleGroup>
            {FAQ.map(({q, a}) => (
              <Collapsible key={q} value={q} defaultIsOpen={false} trigger={<Text type="large" weight="medium">{q}</Text>}>
                <Text color="secondary" as="p">{a}{q.startsWith('Found a bug') && <> <Link href={FEEDBACK}>GitHub</Link></>}</Text>
              </Collapsible>
            ))}
          </CollapsibleGroup>
        </VStack>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <HStack gap={6} hAlign="between" wrap="wrap" vAlign="center">
          <Text type="supporting" color="secondary">&copy; 2026 Volodymyr Demianchuk</Text>
          <HStack gap={5} wrap="wrap">
            <Link href="privacy.html" color="secondary" type="supporting">Privacy</Link>
            <Link href="license.html" color="secondary" type="supporting">License</Link>
            <Link href={RELEASES} color="secondary" type="supporting">Releases</Link>
            <Link href={FEEDBACK} color="secondary" type="supporting">Feedback</Link>
          </HStack>
        </HStack>
        <p className="credit">
          MacBook model: <a href="https://sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4">&ldquo;macbook pro M3 16 inch 2024&rdquo;</a> by jackbaeten, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, lid made to open. Line figures by <a href="https://github.com/lucasmarkes/hairline">Hairline</a>. PoppyDesk isn&rsquo;t made by or affiliated with Apple. Mac and MacBook are trademarks of Apple Inc.
        </p>
      </div>
    </footer>
  );
}
