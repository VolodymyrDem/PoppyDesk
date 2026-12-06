<p align="center"><img src="assets/icon.png" width="128" alt="PoppyDesk icon"></p>
<h1 align="center">PoppyDesk</h1>
<p align="center">Your notch, finally useful. A free, modular menu bar app for Mac.</p>
<p align="center"><a href="https://github.com/VolodymyrDem/PoppyDesk/releases/latest/download/PoppyDesk.dmg"><b>Download for Mac</b></a> · <a href="https://volodymyrdem.github.io/PoppyDesk/">Website</a> · <a href="https://github.com/VolodymyrDem/PoppyDesk/releases">What's new</a></p>

---

A shelf in the notch, a clipboard wheel, a tidy menu bar and a few small helpers. Turn on only the modules you want; the rest don't run and don't ask for anything.

<p align="center"><img src="assets/notch-home.png" alt="The PoppyDesk notch, open: music, calendar and timers"></p>
<p align="center"><img src="assets/wheel.png" width="360" alt="The clipboard wheel"></p>

| Module | What it does |
|---|---|
| **Notch** | Hover the notch for what's playing, your week, a timer and a stopwatch, a shelf for files and AirDrop. |
| **Clipboard Wheel** | Drag anything, tap Control, and drop on Copy, Cut, Copy Path, AirDrop and more. |
| **Clipboard History** | Everything you copy, a shortcut away, with search and pins. |
| **Menu Bar** | *Beta, off until you turn it on.* Click the poppy to hide the icons left of its divider. |
| **Battery** | How full it is and where the power goes, with the watts coming in by the notch. |
| **Keep Awake** | Keeps the Mac from sleeping for as long as you like, from the notch or the menu bar. |
| **Eye Breaks** | Reminds you to look at something far away now and then. |
| **Sound** | Each app's volume, and where the sound goes. |

**Requires** macOS 14 Sonoma or later, on Apple silicon or Intel.

## Installing

The fastest way is one line in Terminal. It downloads the latest release, puts it in Applications and opens it, with no security prompt ([see the script](install.sh)):

```sh
curl -fsSL https://volodymyrdem.github.io/PoppyDesk/install.sh | bash
```

Or with the download:

1. Download **PoppyDesk.dmg** and drag PoppyDesk into Applications.
2. Open it. macOS says it can't check it, since PoppyDesk isn't notarized yet; click **Done**.
3. Open **System Settings → Privacy & Security**, scroll down and click **Open Anyway** next to PoppyDesk.

After that PoppyDesk updates itself.

## Feedback

[Report a problem](https://github.com/VolodymyrDem/PoppyDesk/issues/new?template=bug_report.yml) or [suggest an idea](https://github.com/VolodymyrDem/PoppyDesk/issues/new?template=feature_request.yml) here, or from **Settings → About** in the app.

## Website

This repository also hosts the site. The home page is built from `site/` with React and [Astryx](https://github.com/meta/astryx), its line figures come from [Hairline](https://github.com/lucasmarkes/hairline), and the build writes `index.html` and `app/` here, prerendered:

```sh
cd site && npm install && npm run build
```

The privacy, licence and 404 pages still use `style.css` and the [glisse](https://github.com/0kzh/glisse) controls in `assets/glisse.js`, built from `web/islands.jsx` with `cd web && npm install && npm run build`.

## License

PoppyDesk is free to use, but not open source: see [LICENSE.md](LICENSE.md). [Privacy](https://volodymyrdem.github.io/PoppyDesk/privacy.html): nothing is collected.
