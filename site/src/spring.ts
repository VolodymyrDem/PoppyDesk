// The app's own springs, as CSS can play them: SwiftUI's spring(duration:bounce:) is a mass on a
// spring of period `duration` and damping 1 − bounce. Its step response, sampled, is a linear()
// easing, and the time it takes to settle is the animation's length.

/** A spring as a linear() easing, how long it takes to settle and to get 90% of the way, in ms. */
export function spring(duration: number, bounce: number) {
  const w = (2 * Math.PI) / duration, zeta = 1 - bounce, dt = 1 / 1200;
  const xs: number[] = [];
  let x = 0, v = 0, t = 0, still = 0;
  while (t < 4 * duration) {
    xs.push(x);
    const a = -w * w * (x - 1) - 2 * zeta * w * v;
    v += a * dt; x += v * dt; t += dt;
    // Settled once it has stayed within a hair of the end for a while.
    still = Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.02 ? still + dt : 0;
    if (still > 0.05) break;
  }
  // Most of the way is covered early: sample finely enough there that the curve stays round.
  const n = 96, points = Array.from({length: n + 1}, (_, i) => xs[Math.round((i / n) * (xs.length - 1))].toFixed(4));
  const near = xs.findIndex(v => v > 0.9);
  return {easing: `linear(${points.join(', ')})`, ms: Math.round(t * 1000), near: Math.round(near * dt * 1000)};
}

/** The notch's springs, after PoppyNotch, PoppyCamera and PoppyNumpad, a touch quicker and livelier
 * on the page, where they're watched rather than used. */
export const SPRINGS = {
  open: spring(0.38, 0.3),
  close: spring(0.32, 0.12),
  out: spring(0.26, 0),
  bubble: spring(0.4, 0.32),
  morph: spring(0.34, 0),
  // The site's own: the words under the screen rising in.
  words: spring(0.34, 0.25),
};

/** Puts them on the page as --spring-<name> and --spring-<name>-ms, for the stylesheet. */
export function installSprings() {
  const root = document.documentElement.style;
  for (const [name, s] of Object.entries(SPRINGS)) {
    root.setProperty(`--spring-${name}`, s.easing);
    root.setProperty(`--spring-${name}-ms`, `${s.ms}ms`);
  }
}
