import {useEffect, useRef, useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Layout';
import {Heading, Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {MODULES, type ModuleId} from '../content';
import {Screen, at, fromNotch, type Box, type Kind, type Phase} from './Screen';
import {AppIcon, Keys} from './bits';
import {LiveNotch, TABS, type Look} from '../notch/LiveNotch';
import {Wheel} from '../notch/Wheel';
import {CameraControls} from '../notch/CameraControls';
import type {Tab} from '../notch/glass';
import {SPRINGS} from '../spring';

/** Where the camera's picture sits on the screen, out of the notch. */
const CAMERA: Box = {x: 695, y: 0, width: 338, height: 261};
/** How far in from their pictures' edges the shapes' own sides are. */
const CAMERA_SIDES = 37.5;

/** Each module's picture, drawn by PoppyDesk, where it sits on a 1728 pt screen. */
const PICTURES: Partial<Record<ModuleId, {src: string; alt: string; box: Box; kind: Kind; sides: number; pill?: number}>> = {
  numpad: {src: 'numpad-notch.png', alt: 'The NumPad out of the notch: Messages, Music, Notes and Calendar, media keys and digits', box: {x: 742, y: 0, width: 244, height: 308}, kind: 'notch', sides: 29.5},
  history: {src: 'notch-clipboard.png', alt: 'Clipboard history in the open notch', box: {x: 395, y: 0, width: 938, height: 200}, kind: 'notch', sides: 38},
  battery: {src: 'notch-battery.png', alt: 'The battery in the open notch: charge, power coming in and health', box: {x: 395, y: 0, width: 938, height: 200}, kind: 'notch', sides: 38},
  awake: {src: 'notch-bubbles-awake.png', alt: 'Beside the notch: awake until a time, with a little cup counting down', box: {x: 506.5, y: 0, width: 715, height: 33}, kind: 'bubble', sides: 0, pill: 232.5},
  eyes: {src: 'notch-eyebreak.png', alt: 'Beside the notch: look far away, with 19 seconds to go and an eye', box: {x: 597, y: 0, width: 534, height: 33}, kind: 'bubble', sides: 0, pill: 174.5},
  sound: {src: 'notch-sound.png', alt: 'The notch’s Sound tab: the speakers at 62% and a fader for each app playing', box: {x: 395, y: 0, width: 938, height: 200}, kind: 'notch', sides: 38},
};
const WHEEL: Box = {x: 730, y: 120, width: 268, height: 268};
/** How long each wheel's own going-away film runs (wheel-black-motion.json, quickwheel-motion.json: out/fps), so the swap waits for it instead of cutting it off. */
const WHEEL_OUT_MS: Partial<Record<ModuleId, number>> = {'clipboard-wheel': (40 / 60) * 1000, 'quick-wheel': (38 / 60) * 1000};

export function Modules() {
  const [id, setId] = useState<ModuleId>('notch');
  // What the screen shows, which follows `id` once the last picture has gone back.
  const [shown, setShown] = useState<ModuleId>('notch');
  const [phase, setPhase] = useState<Phase>('in');
  const [tab, setTab] = useState<Tab>('home');
  const [look, setLook] = useState<Look>('black');
  const [isOpen, setOpen] = useState(false);
  const touched = useRef(false), shut = useRef<number>(undefined), openNow = useRef(isOpen), swap = useRef<number>(undefined);
  openNow.current = isOpen;
  const module = MODULES.find(m => m.id === id)!;
  const picture = PICTURES[shown];

  // Until someone tries it, the notch shows its tabs off on its own, while it's on screen.
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (shown !== 'notch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let step = 0, seen = false;
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, {threshold: 0.4});
    watch.observe(stage.current!);
    const timer = setInterval(() => {
      if (touched.current || !seen || document.hidden) return;
      if (openNow.current) setOpen(false);
      else { setTab(TABS[step++ % TABS.length].value); setOpen(true); }
    }, 2600);
    return () => { clearInterval(timer); watch.disconnect(); };
  }, [shown]);
  const touch = () => { touched.current = true; };
  const point = () => { touch(); clearTimeout(shut.current); setOpen(true); };
  const leave = () => { shut.current = window.setTimeout(() => setOpen(false), 300); };

  /** The picture on screen goes back where it came from, the notch shutting first if it's open, then the next one comes out. */
  const pick = (next: ModuleId) => {
    setId(next);
    // On a phone the list is under the screen: bring the screen back into view to watch it change.
    const r = stage.current?.getBoundingClientRect();
    if (r && (r.bottom < 80 || r.top > innerHeight - 80)) stage.current!.scrollIntoView({block: 'start', behavior: 'smooth'});
    if (next === 'notch') touch();
    clearTimeout(swap.current);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || next === shown) { setShown(next); setPhase('in'); return; }
    const closing = shown === 'notch' && openNow.current;
    if (closing) setOpen(false);
    // The next picture comes out as soon as the last one has mostly gone back, not once it's settled:
    // a spring covers most of its way in its first half.
    const out = () => {
      setPhase('out');
      swap.current = window.setTimeout(() => { setShown(next); setPhase('in'); }, WHEEL_OUT_MS[shown] ? WHEEL_OUT_MS[shown]! * 0.8 : SPRINGS.out.near);
    };
    if (closing) swap.current = window.setTimeout(out, SPRINGS.close.near * 0.5);
    else out();
  };

  return (
    <section className="block" id="modules" aria-labelledby="modules-title">
      <VStack gap={10} className="wrap">
        <VStack gap={3} className="lede">
          <Heading level={2} id="modules-title">Ten modules, all optional</Heading>
          <Text type="large" color="secondary" as="p">
            Your Mac already has a notch, a trackpad and a menu bar. PoppyDesk gives each of them more to do. A module you leave off doesn&rsquo;t run and never asks for a permission.
          </Text>
        </VStack>
        <div className="modules">
          <div className="module-pick">
            <List density="balanced" className="module-list" header={<span className="visually-hidden">Modules</span>}>
              {MODULES.map(m => (
                <ListItem key={m.id} label={m.name} description={m.line} isSelected={m.id === id}
                  startContent={<AppIcon file={m.icon} />}
                  endContent={m.isBeta ? <span className="beta">Beta</span> : undefined}
                  onClick={() => pick(m.id)} />
              ))}
            </List>
          </div>
          <VStack gap={6} className="module-view">
            <div ref={stage}>
              <Screen label={`${module.name}, as it looks on a Mac`}>
                {shown === 'notch' && <LiveNotch tab={tab} look={look} isOpen={isOpen} phase={phase} onPoint={point} onLeave={leave} />}
                {shown === 'clipboard-wheel' && <Wheel key={shown} pictures="wheel-black" geometry="wheel.json" lit={2} phase={phase}
                  what="The Clipboard Wheel around three dragged files" style={at(WHEEL.x, WHEEL.y, WHEEL.width, WHEEL.height)} />}
                {shown === 'quick-wheel' && <Wheel key={shown} pictures="quickwheel" geometry="quickwheel.json" lit={3} phase={phase}
                  what="The Quick Wheel: play, next, louder, quieter and previous around the ⌘ key" style={at(WHEEL.x, WHEEL.y, WHEEL.width, WHEEL.height)} />}
                {shown === 'camera' && (
                  <div key={shown} className="pic" data-kind="notch" data-phase={phase} style={fromNotch(CAMERA, CAMERA_SIDES)}>
                    <img className="pic-shape" src="assets/camera-wave.webp" alt="" />
                    <div className="pic-body">
                      <img className="cam-wave" src="assets/camera-wave.webp" alt="The camera out of the notch, with a person waving in it" />
                      <CameraControls />
                    </div>
                  </div>
                )}
                {picture && (
                  <div key={shown} className="pic" data-kind={picture.kind} data-phase={phase} style={fromNotch(picture.box, picture.sides, picture.pill)}>
                    <img className="pic-shape" src={`assets/${picture.src}`} alt="" />
                    <div className="pic-body"><img src={`assets/${picture.src}`} alt={picture.alt} /></div>
                  </div>
                )}
              </Screen>
            </div>
            <VStack gap={3} className="module-text" key={id}>
              <HStack gap={3} vAlign="center" wrap="wrap">
                <Heading level={3}>{module.name}</Heading>
                {module.keys && <Keys keys={module.keys} />}
                {module.gesture && <span className="gesture">{module.gesture}</span>}
              </HStack>
              <Text color="secondary" as="p">{module.more}</Text>
              {id === 'notch' && (
                <HStack gap={3} wrap="wrap" className="notch-controls">
                  <SegmentedControl label="Notch tab" size="sm" value={tab} onChange={v => { touch(); setTab(v as Tab); setOpen(true); }}>
                    {TABS.map(t => <SegmentedControlItem key={t.value} value={t.value} label={t.label} />)}
                  </SegmentedControl>
                  <SegmentedControl label="Look" size="sm" value={look} onChange={v => { touch(); setLook(v as Look); setOpen(true); }}>
                    <SegmentedControlItem value="black" label="Black" />
                    <SegmentedControlItem value="glass" label="Clear glass" />
                  </SegmentedControl>
                </HStack>
              )}
            </VStack>
          </VStack>
        </div>
      </VStack>
    </section>
  );
}
