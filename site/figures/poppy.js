/**
 * Poppy: PoppyDesk's own poppy, its four ruffled petals, a crown of stamens round the seed
 * head and a bristly stem, standing in the wind the pointer makes. The stem leans away from
 * the pointer on a spring, and each petal swings round the cup by how near the pointer is
 * to it. At rest the flower leans a little and the seed head's crown is bright; the petal
 * nearest the pointer takes the bright stroke; a quick pass is a gust that flicks them, and
 * the stamens of the crown bend in it, each a little its own way.
 */
const {
  Cam, clamp, fit, proj, facing, rrect, prism, poly, open, seg, rad,
  spring, stepS, mk, solid, pointer, register, disposer,
} = HL;

// The icon's petals, back to front, in its 628 × 500 sketch units; CUP is where they meet.
const PETALS = [
  [306, 256, 300, 210, 290, 140, 306, 100, 318, 76, 354, 70, 384, 84, 400, 92, 412, 88, 430, 96, 480, 112, 530, 150, 560, 200, 580, 232, 594, 262, 590, 284, 560, 300, 500, 300, 450, 290, 390, 280, 340, 268, 306, 256],
  [312, 288, 262, 286, 172, 276, 128, 240, 98, 214, 104, 148, 146, 112, 186, 82, 226, 98, 256, 94, 286, 92, 304, 110, 316, 134, 332, 164, 336, 200, 330, 226, 326, 250, 320, 272, 312, 288],
  [300, 272, 350, 232, 420, 192, 486, 168, 516, 158, 546, 148, 564, 154, 584, 162, 582, 194, 570, 226, 552, 270, 520, 308, 474, 330, 424, 352, 358, 346, 326, 318, 312, 306, 302, 290, 300, 272],
  [318, 290, 266, 280, 150, 262, 96, 258, 66, 258, 42, 272, 24, 294, 44, 318, 72, 330, 104, 342, 150, 372, 212, 400, 272, 408, 322, 414, 358, 404, 382, 414, 400, 422, 406, 436, 398, 450, 386, 444, 376, 432, 368, 418, 378, 380, 372, 340, 346, 312, 336, 302, 328, 294, 318, 290],
];
const CUP = [300, 268], FOOT = 590, SC = 0.5, HW = 6.5, DEPTH = [-9, -9, 5, 9];
const LEAN = -2.5, BLOW = 1.4, MAXB = 16, MAXP = 24, SWAY = { k: 80, c: 10 }, FLUTTER = { k: 100, c: 11 };

// Sketch units → the flower's plane: u to the right of the stem, w up from the ground.
const uw = (x, y) => [(x - 316) * SC, (FOOT - y) * SC];

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** A petal's outline, evenly sampled, its rim made wavy the further it is from the cup. */
function petal(c) {
  const pts = [];
  for (let i = 0; i + 7 < c.length; i += 6)
    for (let k = 0; k < 24; k++) {
      const t = k / 24, s = 1 - t, f = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
      pts.push([0, 1].map((a) => f[0] * c[i + a] + f[1] * c[i + 2 + a] + f[2] * c[i + 4 + a] + f[3] * c[i + 6 + a]));
    }
  const even = [pts[0]];
  let carry = 0;
  for (let i = 1; i <= pts.length; i++) {
    let a = pts[i - 1]; const b = pts[i % pts.length];
    let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (carry + d >= 5 && d > 0) {
      const t = (5 - carry) / d;
      a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      even.push(a); d = Math.hypot(b[0] - a[0], b[1] - a[1]); carry = 0;
    }
    carry += d;
  }
  const n = even.length, ph = [rnd() * 6.3, rnd() * 6.3];
  const area = even.reduce((s, a, i) => s + a[0] * even[(i + 1) % n][1] - even[(i + 1) % n][0] * a[1], 0);
  return even.map(([x, y], i) => {
    const a = even[(i + n - 3) % n], b = even[(i + 3) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const sg = area > 0 ? -1 : 1, nx = ((b[1] - a[1]) / l) * sg, ny = (-(b[0] - a[0]) / l) * sg;
    const r = Math.hypot(x - CUP[0], y - CUP[1]), wgt = clamp((r - 110) / 130, 0, 1);
    const off = wgt * wgt * (5.5 * Math.sin(i * 0.39 + ph[0]) + 2.2 * Math.sin(i * 0.93 + ph[1]));
    return uw(x + nx * off, y + ny * off);
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.04);
  // The plane faces the camera: u along the screen's right, d toward the viewer.
  const W = (u, w, d = 0) => [(u + d) / Math.SQRT2, (d - u) / Math.SQRT2, w];
  const [cu, cw] = uw(...CUP);
  fit(C, [W(-160, 0), W(160, 0), W(-150, 250), W(150, 250), W(0, 0, 9)], 200, 160);
  const P0 = proj(C), P = (u, w, d) => P0(...W(u, w, d)), front = facing(C);
  let A = value, over = null;

  seed = 7;
  const g = mk("g", {}, svg);
  const stemEl = mk("path", { class: "sil" }, g), hairs = mk("path", { class: "nf lo" }, g);
  const parts = PETALS.map((c, i, _, pts = petal(c)) => ({ i, pts, d: DEPTH[i], sp: spring(0, FLUTTER),
    m: pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]) }));
  // Back petals, then the crown of stamens and the seed head, then the front petals over them.
  parts.slice(0, 2).forEach((p) => (p.el = solid(g)));
  const crown = mk("path", { class: "nf lo" }, g);
  const anthers = Array.from({ length: 21 }, () => mk("ellipse", { rx: 1.4, ry: 1.4, class: "dot m" }, g));
  const pod = solid(g);
  parts.slice(2).forEach((p) => (p.el = solid(g)));
  const stamens = anthers.map((_, k) => {
    const a = rad(-172 + (k * 164) / 20 + (rnd() - 0.5) * 5), r = (30 + rnd() * 18) * SC;
    return [Math.cos(a) * r * 1.15, -Math.sin(a) * r * 0.85 + 2, 0.6 + rnd() * 0.8];
  });
  // The petals' order, left to right, names them in the read-out; their rest centres are the hit test.
  [...parts].sort((a, b) => a.m[0] - b.m[0]).forEach((p, n) => { p.name = n + 1; p.at = P(p.m[0], p.m[1], p.d); });
  const bend = spring(LEAN, SWAY), fluff = spring(0, { k: 55, c: 4 });
  let lit = null, drawn = "";

  function draw() {
    const b = rad(clamp(bend.x, -MAXB, MAXB)), L = cw, tu = L * Math.sin(b) * 0.9, tw = L * Math.cos(b * 0.6);
    const key = bend.x.toFixed(3) + fluff.x.toFixed(3) + parts.map((p) => p.sp.x.toFixed(3)).join() + (lit ? lit.i : "-");
    if (key === drawn) return;
    drawn = key;
    // The stem, a bezier from its upright foot to the cup, and its head turned with it.
    const L1 = [], R1 = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12, s = 1 - t;
      const u = 2 * s * t * 0 + t * t * tu, w = 2 * s * t * (L * 0.5) + t * t * tw;
      const du = 2 * t * tu, dw = 2 * s * (L * 0.5) + 2 * t * (tw - L * 0.5), l = Math.hypot(du, dw);
      L1.push(P(u - (dw / l) * HW, w + (du / l) * HW, 0)); R1.push(P(u + (dw / l) * HW, w - (du / l) * HW, 0));
    }
    const base = Array.from({ length: 9 }, (_, k, a = rad(180 - k * 22.5)) => P0(...W(0, 0, 0)).map((v, j) => v + (j ? Math.sin(a) * HW * 0.5 : -Math.cos(a) * HW) * C.S));
    stemEl.setAttribute("d", poly([...L1.slice().reverse(), ...base, ...R1]));
    hairs.setAttribute("d", Array.from({ length: 7 }, (_, k, side = k % 2 ? 1 : -1, q = (side > 0 ? R1 : L1)[Math.round((0.12 + k * 0.11) * 12)]) =>
      seg(q, [q[0] + side * 5, q[1] - 2 + (k % 3)])).join(""));
    const turn = (u, w, extra) => {
      const a = b + extra, du = u - cu, dw = w - cw;
      return [tu + du * Math.cos(a) + dw * Math.sin(a), tw - du * Math.sin(a) + dw * Math.cos(a)];
    };
    for (const p of parts) {
      const e = rad(clamp(p.sp.x, -MAXP, MAXP));
      const q = p.pts.map(([u, w]) => { const [ru, rw] = turn(u, w, e); return P(ru, rw, p.d); });
      p.el.sil.setAttribute("d", poly(q));
      const v0 = turn(cu + (p.m[0] - cu) * 0.35, cw + (p.m[1] - cw) * 0.35, e), v1 = turn(cu + (p.m[0] - cu) * 1.25, cw + (p.m[1] - cw) * 1.25, e);
      p.el.cr.setAttribute("d", open([P(v0[0], v0[1], p.d), P((v0[0] + v1[0]) / 2 + 3, (v0[1] + v1[1]) / 2 + 3, p.d), P(v1[0], v1[1], p.d)]));
      p.el.sil.classList.toggle("hi", p === lit);
    }
    const head = turn(cu, cw, 0), fa = rad(clamp(fluff.x, -40, 40));
    let cr = "";
    stamens.forEach(([su, sw, j], k) => {
      const f = fa * j, du = su * 0.85, dw = sw + 1, ru = cu + su * 0.15, rw = cw - 1, root = turn(ru, rw, 0);
      const tip = turn(ru + du * Math.cos(f) + dw * Math.sin(f), rw - du * Math.sin(f) + dw * Math.cos(f), 0), z = P(tip[0], tip[1], 0);
      cr += seg(P(root[0], root[1], 0), z);
      anthers[k].setAttribute("cx", z[0].toFixed(2)); anthers[k].setAttribute("cy", z[1].toFixed(2));
    });
    crown.setAttribute("d", cr);
    const [hx, hy] = W(head[0], 0, 0), R = 6.5;
    const ring = rrect(hx - R, hy - R, hx + R, hy + R, R, 5), inner = rrect(hx - R + 1.8, hy - R + 1.8, hx + R - 1.8, hy + R - 1.8, R - 1.8, 5);
    const pr = prism(P0, front, ring, inner, head[1] - 7, head[1] + 2);
    pod.sil.setAttribute("d", pr.sil); pod.cr.setAttribute("d", pr.crease);
    pod.sil.classList.toggle("hi", !lit);
  }

  const B = register(stage, (dt) => {
    let m = stepS(bend, dt) | stepS(fluff, dt);
    for (const p of parts) if (stepS(p.sp, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  // The pointer is read against the rest pose: its distance to each petal's resting centre.
  function retarget() {
    lit = null;
    if (!over) {
      bend.t = LEAN; fluff.t = 0;
      parts.forEach((p) => (p.sp.t = 0));
      read.textContent = "rest";
      return B.wake();
    }
    const head = P(cu, cw, 0), dx = over[0] - head[0];
    const near = clamp(1 - Math.hypot(dx, over[1] - head[1]) / 280, 0.2, 1);
    bend.t = clamp(-Math.sign(dx || 1) * A * near, -A, A);
    fluff.t = bend.t * 1.2;
    let best = null, bd = 70;
    for (const p of parts) {
      const dd = Math.hypot(over[0] - p.at[0], over[1] - p.at[1]);
      if (dd < bd) { bd = dd; best = p; }
      const ru = p.m[0] - cu, rw = p.m[1] - cw, side = Math.sign(rw * (p.at[0] - over[0]) + ru * (p.at[1] - over[1])) || 1;
      p.sp.t = clamp(side * A * BLOW * clamp(1 - dd / 240, 0.15, 1), -A * BLOW, A * BLOW);
    }
    lit = best;
    read.textContent = best ? `petal ${best.name}` : `wind ${Math.round(near * 4) + 1}`;
    B.wake();
  }

  // A gust: the pointer's speed kicks the stem and the petals near it, and loose springs sway them back.
  let last = null;
  function gust(p) {
    const now = performance.now(), dt = last ? Math.max(now - last.t, 8) : 0, k = A / 12;
    const vx = dt ? ((p[0] - last.p[0]) / dt) * 1000 : 0, vy = dt ? ((p[1] - last.p[1]) / dt) * 1000 : 0, head = P(cu, cw, 0);
    const prox = clamp(1 - Math.hypot(p[0] - head[0], p[1] - head[1]) / 300, 0, 1);
    bend.v = clamp(bend.v + vx * 0.02 * k * prox, -60, 60);
    fluff.v = clamp(fluff.v + vx * 0.04 * k * prox, -120, 120);
    for (const q of parts)
      q.sp.v = clamp(q.sp.v + (vx - vy * Math.sign(cu - q.m[0])) * 0.025 * k * clamp(1 - Math.hypot(p[0] - q.at[0], p[1] - q.at[1]) / 180, 0, 1), -90, 90);
    last = { p, t: now };
  }

  bag.add(pointer(stage, {
    move: (p) => { gust(p); over = p; retarget(); },
    leave: () => { over = null; last = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";

  return { set: (v) => { A = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "poppy",
  means: "PoppyDesk's poppy in a breeze: the stem leans away from the pointer and the petals nearest it swing.",
  rules: [1, 3, 5, 8],
  range: [5, 10, 15],
  tour: [[300, 120], [96, 150], [210, 70], null],
  mount,
});
