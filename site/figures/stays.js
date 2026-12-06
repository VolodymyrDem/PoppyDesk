/**
 * Stays: a laptop, open, with three files stacked on its palm rest, and above
 * them a cloud drawn only as a dashed outline: there is no server. Moving the
 * pointer over the figure throws the files up, the top one first; the higher
 * the pointer, the harder. Thrown hard enough they knock against the cloud's
 * floor, bounce off it and fall back onto the stack, with a small hop as they
 * land. Nothing gets in, so the read-out counts what was sent: none. At rest the stack lies on the laptop, its top file bright. The slider
 * is how much a file bounces off the cloud.
 *
 * The pattern: a throw, then a fall. Each file has a height and a speed
 * under gravity; the cloud's floor and the stack are the two things it can
 * hit. The pointer's height over a fixed band sets how hard a throw is, and
 * a throw only starts when the pointer moves, so a pointer held still lets
 * everything land and rest.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, rrect, run, seg,
  mk, place, pointer, put, register, disposer, solid, reducedMotion,
} = HL;

const W = 150, D = 106, HB = 4, T = 2.4, HZ = HB + T / 2, R = 7, B = 1.1, TH = 104;
const BZ = 4.2, CHIN = 7.5, KU = 8.6, KY = 6;
const FX = 7, FY = D - 41, FW = 26, FD = 32, FT = 1.8, FILES = 3;
// The cloud, a plate facing the viewer above the files: a flat-bottomed bar and three puffs on it,
// as [across, up, radius], merged into one smooth outline. Its floor is the ceiling the files hit.
const CX = FX + FW / 2, CY = FY + FD / 2, CZ = 148;
// Each puff sits on the floor, so the bottom runs flat and its ends are the side puffs' own curves.
const BAR = {u0: -26, u1: 20, v0: -15, v1: -3, r: 2}, PUFFS = [[-27, -4, 11], [-5, 4, 19], [19, -2, 13]], MELT = 1.4;
const FLOOR = BAR.v0 + 1.5, CEIL = CZ + FLOOR;
const G = 980, FLOOR_BOUNCE = 0.28, STAGGER = 90, AGAIN = 260;

/** The lid at th degrees from shut: lid space (u across, v from the hinge, w through it) to world. */
const lidAt = (th) => {
  const c = Math.cos(rad(th)), s = Math.sin(rad(th));
  return (u, v, w) => [u, v * c - w * s, HZ + v * s + w * c];
};

/** How far a point of the cloud's plane is outside it: the bar and the puffs, melted together where they meet. */
function outside(u, v) {
  const qx = Math.abs(u - (BAR.u0 + BAR.u1) / 2) - (BAR.u1 - BAR.u0) / 2 + BAR.r;
  const qy = Math.abs(v - (BAR.v0 + BAR.v1) / 2) - (BAR.v1 - BAR.v0) / 2 + BAR.r;
  const bar = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - BAR.r;
  let sum = Math.exp(-bar / MELT);
  for (const [a, b, r] of PUFFS) sum += Math.exp(-(Math.hypot(u - a, v - b) - r) / MELT);
  // Cut flat along the floor, the cut's two corners softened, so the melt can't make it wave.
  const merged = -MELT * Math.log(sum), floor = FLOOR - v;
  return Math.log(Math.exp(merged) + Math.exp(floor));
}

/** The cloud's outline, found along rays from its middle, which every ray leaves once. */
function cloud() {
  const pts = [], c = [0, 0];
  for (let k = 0; k < 160; k++) {
    const t = (k / 160) * 2 * Math.PI, du = Math.cos(t), dv = Math.sin(t);
    let lo = 0, hi = 80;
    for (let n = 0; n < 30; n++) { const m = (lo + hi) / 2; if (outside(c[0] + du * m, c[1] + dv * m) < 0) lo = m; else hi = m; }
    pts.push([c[0] + du * lo, c[1] + dv * lo]);
  }
  return pts;
}
const across = (u, v) => [CX + u / Math.SQRT2, CY - u / Math.SQRT2, CZ + v];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let give = value, share = 0, over = false;
  const lid = lidAt(TH), outline = cloud().map(([u, v]) => across(u, v));

  const C = Cam(45, 0.5, 1.12), pts = [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], ...outline];
  for (const u of [0, W]) for (const v of [0, D]) pts.push(lid(u, v, 0));
  fit(C, pts, 200, 160);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);

  // The base: a thin slab, its keyboard well and trackpad. It never moves.
  const [br, bi] = rings(0, 0, W, D, R, B);
  put(solid(g), prism(P, front, br, bi, 0, HB));
  const top = (q) => poly(q.map((s) => P(s.u, s.v, HB)));
  const x0 = (W - 14.5 * KU) / 2;
  mk("path", { class: "nf lo", d: [0, 1, 2, 3, 4, 5].map((r) => top(rrect(x0, KY + r * KU, W - x0, KY + (r + 1) * KU - 1, 1.1, 2))).join("") }, g);
  mk("path", { class: "nf", d: top(rrect(x0 - 1.6, KY - 1.6, W - x0 + 1.6, KY + 6 * KU + 1.6, 3, 4)) }, g);
  mk("path", { class: "nf", d: top(rrect(W / 2 - 32, D - 44, W / 2 + 32, D - 6, 3.2, 4)) }, g);

  // The lid, standing open, its face to the viewer: a plate, its edge, the screen and its camera.
  const [lr, li] = rings(0, 0, W, D, R, B), lidS = solid(g);
  const plane = (q, w) => q.map((p) => P(...lid(p.u, p.v, w)));
  // The direction toward the viewer, read off the projection, says which of the lid's edges face it.
  const o = P(0, 0, 0), ex = P(1, 0, 0), ey = P(0, 1, 0), ez = P(0, 0, 1);
  const r1 = [ex[0] - o[0], ey[0] - o[0], ez[0] - o[0]], r2 = [ex[1] - o[1], ey[1] - o[1], ez[1] - o[1]];
  let eye = [r1[1] * r2[2] - r1[2] * r2[1], r1[2] * r2[0] - r1[0] * r2[2], r1[0] * r2[1] - r1[1] * r2[0]];
  if (eye[2] < 0) eye = eye.map((n) => -n);
  const c = Math.cos(rad(TH)), s = Math.sin(rad(TH));
  const wall = (q) => q.nu * eye[0] + q.nv * c * eye[1] + q.nv * s * eye[2] > 0;
  put(lidS, { sil: poly(hull(plane(lr, -T / 2).concat(plane(lr, T / 2)))), crease: open(plane(run(li, wall), -T / 2)) });
  const on = (u, v) => P(...lid(u, v, -T / 2));
  mk("path", { class: "nf", d: poly(rrect(BZ, CHIN, W - BZ, D - BZ, 3, 4).map((p) => on(p.u, p.v))) }, g);
  mk("path", { class: "nf lo", d: seg(on(BZ + 1.5, D - BZ - 4), on(W - BZ - 1.5, D - BZ - 4)) }, g);
  place(mk("circle", { r: 0.8, class: "dot off" }, g), on(W / 2, D - BZ / 2));

  // The files, from the bottom of the stack up: a corner folded on each, the top one bright. Each
  // lies on the one below, and is painted after whichever files are lower than it right now.
  const layer = mk("g", {}, g);
  const files = Array.from({ length: FILES }, (_, k) => {
    const dx = k * 2.2, dy = -k * 1.6, [ring, inner] = rings(FX + dx, FY + dy, FX + dx + FW, FY + dy + FD, 2.4, 0.8);
    const el = solid(layer), fold = mk("path", { class: "nf lo" }, el.g);
    if (k === FILES - 1) el.sil.classList.add("hi");
    const z0 = HB + k * (FT + 0.6);
    return { k, z0, z: z0, v: 0, flying: false, landed: 0, ring, inner, dx, dy, el, fold, drawn: NaN };
  });
  // The cloud: a dashed guide, nothing behind it to stand for.
  mk("path", { class: "nf dash", d: poly(outline.map((p) => P(...p))) }, g);

  function draw(file) {
    const z = file.z;
    if (z === file.drawn) return;
    file.drawn = z;
    put(file.el, prism(P, front, file.ring, file.inner, z, z + FT));
    const x1 = FX + file.dx + FW, y0 = FY + file.dy, at = (x, y) => P(x, y, z + FT);
    file.fold.setAttribute("d", open([at(x1 - 8, y0 + 0.8), at(x1 - 8, y0 + 8), at(x1 - 0.8, y0 + 8)]));
  }
  function order() {
    const sorted = [...files].sort((a, b) => a.z - b.z || a.k - b.k);
    if (sorted.some((f, i) => layer.children[i] !== f.el.g)) sorted.forEach((f) => layer.appendChild(f.el.g));
  }
  const say = () => { read.textContent = over || files.some((f) => f.flying) ? "sent 0" : "rest"; };

  /** Up from where it lies, fast enough to rise `h` above the stack, after `delay` ms. */
  function toss(file, h, now, delay) {
    file.at = now + delay;
    file.v = Math.sqrt(2 * G * h);
    file.flying = true;
  }
  // The pointer's share of the band sets how high a throw would go: from a hop to well past the cloud.
  const high = (f) => (share * 1.35) * (CEIL - FT - f.z0);
  function throwAll(now) {
    if (reducedMotion()) return;
    for (const f of files) if (!f.flying && now - f.landed > AGAIN) toss(f, high(f), now, (FILES - 1 - f.k) * STAGGER);
    Bk.wake();
  }

  // A file meets the cloud with its far edge, which stands higher on screen than its middle: it
  // knocks when that edge reaches the cloud's floor line, so it never seems to pass into it.
  const perZ = P(0, 0, 0)[1] - P(0, 0, 1)[1], lift = (P(CX, CY, 0)[1] - P(FX, FY, 0)[1]) / perZ;
  const hit = CEIL - FT - lift;

  const Bk = register(stage, (dt, now) => {
    let moving = false;
    for (const f of files) {
      if (!f.flying) { draw(f); continue; }
      moving = true;
      if (now < f.at) continue;
      f.v -= G * dt;
      f.z += f.v * dt;
      // The cloud's floor: it knocks, and comes back down with what the slider lets it keep.
      if (f.z > hit && f.v > 0) { f.z = hit; f.v = -f.v * give; }
      // The stack: a small hop, then it lies where it was.
      if (f.z < f.z0) {
        f.z = f.z0;
        if (Math.abs(f.v) > 60) f.v = -f.v * FLOOR_BOUNCE;
        else { f.v = 0; f.flying = false; f.landed = now; }
      }
      draw(f);
    }
    order();
    if (!moving) say();
    return moving;
  });
  bag.add(Bk.unregister);
  files.forEach(draw);

  // A fixed band, from the cloud's floor down to the base's front: the higher the pointer, the harder the throw.
  const yTop = P(...across(0, FLOOR))[1], yBot = P(W / 2, D, 0)[1];
  bag.add(pointer(stage, {
    move: (p) => {
      over = true;
      share = clamp((yBot - p[1]) / (yBot - yTop), 0, 1);
      throwAll(performance.now());
      say();
    },
    leave: () => { over = false; share = 0; say(); },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { give = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "stays",
  means: "Files thrown from a laptop knock against a cloud that isn't there and fall back: nothing leaves.",
  rules: [2, 4, 5, 6],
  range: [0.2, 0.4, 0.6],
  tour: [[150, 120], [200, 230], [140, 90], null],
  mount,
});
