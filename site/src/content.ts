// Everything the page says that isn't layout: links, the price, the modules and the questions.

export const DOWNLOAD = 'https://github.com/VolodymyrDem/PoppyDesk/releases/latest/download/PoppyDesk.dmg';
export const RELEASES = 'https://github.com/VolodymyrDem/PoppyDesk/releases';
export const FEEDBACK = 'https://github.com/VolodymyrDem/PoppyDesk/issues/new/choose';
export const INSTALL_LINE = 'curl -fsSL https://volodymyrdem.github.io/PoppyDesk/install.sh | bash';

/**
 * What PoppyDesk costs. While it's `null` the app is free and the page says so; once it's sold,
 * fill it in and the pricing card, the buttons and the questions follow.
 */
export const PRICE = null as null | {
  /** As shown, like "$12". */
  amount: string;
  /** Under the figure, like "once, for every module and every update". */
  terms: string;
  /** Where Buy goes. */
  buyUrl: string;
  /** Days the download runs before it asks for a licence. */
  trialDays: number;
};

export type ModuleId =
  | 'notch' | 'clipboard-wheel' | 'quick-wheel' | 'numpad' | 'camera'
  | 'history' | 'battery' | 'awake' | 'eyes' | 'sound';

export type Module = {
  id: ModuleId;
  name: string;
  /** One line in the list. */
  line: string;
  /** The paragraph beside its picture. */
  more: string;
  /** Its default shortcut, one keycap per symbol. */
  keys?: string;
  /** How it's opened, when that isn't a shortcut. */
  gesture?: string;
  isBeta?: boolean;
  icon: string;
};

export const MODULES: Module[] = [
  {
    id: 'notch', name: 'Notch', icon: 'icon-notch.png', gesture: 'Point at the notch',
    line: 'A dashboard where the notch is',
    more: 'Point at the notch and it opens: what’s playing, your week, a timer and a stopwatch. Its other tabs hold a shelf for files and AirDrop, your clipboard and the battery. In black, Liquid Glass or clear glass, on every display.',
  },
  {
    id: 'clipboard-wheel', name: 'Clipboard Wheel', icon: 'icon-wheel.png', gesture: 'Drag, then tap Control',
    line: 'Copy, cut or AirDrop what you drag',
    more: 'Drag files or anything else, tap Control, and let go over Copy, Cut, Copy Path, AirDrop or the shelf. The arrows turn the page. Point at the wheel to try it.',
  },
  {
    id: 'quick-wheel', name: 'Quick Wheel', icon: 'icon-quickwheel.png', keys: '⌃⌥⌘', isBeta: true,
    line: 'Media, volume and shortcuts',
    more: 'Hold ⌃⌥⌘, or double tap the trackpad with two fingers, for a wheel of brightness, volume, media, Mission Control and your own shortcuts, apps and links. Swipe to turn the page, or point at the wheel to try it.',
  },
  {
    id: 'numpad', name: 'NumPad', icon: 'icon-numpad.png', keys: '⌥⌘N', isBeta: true,
    line: 'Half the trackpad becomes a keypad',
    more: 'Press ⌥⌘N or double tap a corner of the trackpad, and keys come out of the notch for its right half to type. Lay out your own: digits, apps, media and shortcuts, on pages you swipe between.',
  },
  {
    id: 'camera', name: 'Camera', icon: 'icon-camera.png', keys: '⌥Space', isBeta: true,
    line: 'A mirror right under the lens',
    more: 'Press ⌥Space and your camera slides out of the notch, right under the lens, so you look at whoever you’re talking to. Pinch to zoom and take a photo with the screen as a flash. It stays out of screen sharing.',
  },
  {
    id: 'history', name: 'Clipboard History', icon: 'icon-history.png', keys: '⇧⌘V',
    line: 'The last 50 things you copied',
    more: 'Everything you copy, a shortcut away, with search and pins, pasted right where you were. It’s in the notch too.',
  },
  {
    id: 'battery', name: 'Battery', icon: 'icon-battery.png', gesture: 'Plug in',
    line: 'Charge, health and the watts coming in',
    more: 'How full it is and where the power goes. Plug in and a bubble by the notch tells you how many watts are really coming in.',
  },
  {
    id: 'awake', name: 'Keep Awake', icon: 'icon-awake.png', gesture: 'From the menu bar',
    line: 'Stops the Mac sleeping, for a while',
    more: 'Keeps the Mac from sleeping for as long as you like, with a little cup counting down by the notch or in the menu bar.',
  },
  {
    id: 'eyes', name: 'Eye Breaks', icon: 'icon-eyes.png', gesture: 'Every 20 minutes',
    line: 'A reminder to look far away',
    more: 'Every so often a blinking eye by the notch asks you to look at something far away for a few seconds. It can cover the screens until the break’s over, with a Skip button always there.',
  },
  {
    id: 'sound', name: 'Sound', icon: 'icon-sound.png', gesture: 'Menu bar or notch',
    line: 'A volume for every app',
    more: 'Turn each app up, down or off, and pick where the sound goes, from the menu bar or a tab in the notch.',
  },
];

export const FAQ: {q: string; a: string}[] = [
  PRICE
    ? {q: 'What does it cost?', a: `${PRICE.amount}, ${PRICE.terms}. The download runs for ${PRICE.trialDays} days before it asks for a licence.`}
    : {q: 'Is PoppyDesk free?', a: 'Yes, every module, while PoppyDesk is in early access. There’s no account to make.'},
  {q: 'Why does macOS warn about it?', a: 'Apps from outside the App Store need to be checked by Apple to open without a question. PoppyDesk isn’t yet, so macOS asks you to confirm once, unless you install it from Terminal. Updates install without asking again.'},
  {q: 'How does it update?', a: 'PoppyDesk checks for a new version once a day and offers to install it in a click. Turn that off, or have updates install on their own, in Settings → About.'},
  {q: 'Does it work on Macs without a notch?', a: 'Yes. Macs without one get a black notch at the top of the screen that works the same way.'},
  {q: 'Which permissions does it ask for?', a: 'Only what the modules you turn on need, the first time you use them: Accessibility to paste and to open the Quick Wheel from any app, Calendar to show your events, the camera for the Camera module, audio for the Sound mixer, and Finder to move files you cut. Each is explained before macOS asks.'},
  {q: 'How do I uninstall it?', a: 'Quit it from the poppy in the menu bar and drag PoppyDesk from Applications to the Trash.'},
  {q: 'Found a bug or have an idea?', a: 'Use Settings → About → Report a Problem in the app, which fills in your versions for you, or tell me on'},
];
