/**
 * Cabinet: a card catalogue of nine drawers, three across and three high, on a
 * plinth. The drawer under the pointer slides out and shows the index cards
 * filed in it; its neighbours come out a little, the farther the less,
 * staggered from it. Each drawer holds what PoppyDesk keeps on the Mac, and
 * the read-out names it. In the open drawer, the card under the pointer
 * rises out of the file. At rest one drawer is left ajar, its pull bright.
 * The slider is the stagger, in ms.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, facing, prism, rings, ringAt, rrect, run,
  tdone, tset, tval, tween, disposer, mk, put, solid, pointer, reflect, register,
} = HL;

const COLS = 3, ROWS = 3, CW = 34, CH = 24, M = 3, PZ = 8, D = 50, PT = 2.4;
const W = COLS * CW + 2 * M, Z = PZ + ROWS * CH + 2 * M, OUT = 42, NEAR = [1, 0.14, 0.05, 0];
const G = 3.4, FG = 5, CARDS = [9, 12, 7, 11, 10, 8, 12, 9, 11];
const NAMES = [["settings", "wheels", "clips"], ["menu bar", "numpad", "shelf"], ["calendar", "timers", "photos"]];
const AJAR = { 7: 9, 0: 3 }, MARK = 7, LIFT = 12;

/** The part of polygon pts at or above height zc, as [x, z] points, from just after its cut edge round to just before it. */
function above(pts, zc) {
  const out = [];
  pts.forEach((a, k) => {
    const b = pts[(k + 1) % pts.length];
    if (a[1] >= zc) out.push(a);
    if (a[1] >= zc !== b[1] >= zc) out.push([a[0] + ((b[0] - a[0]) * (zc - a[1])) / (b[1] - a[1]), zc, 1]);
  });
  const k = out.findIndex((q, n) => q[2] && out[(n + 1) % out.length][2]);
  return k < 0 ? out : [...out.slice(k + 1), ...out.slice(0, k + 1)];
}

/** Drawer i (column-major, bottom up): its cell on the cabinet's front. */
const cell = (i) => {
  const c = Math.floor(i / ROWS), r = i % ROWS;
  return { c, r, xa: M + c * CW, xb: M + (c + 1) * CW, za: PZ + M + r * CH, zb: PZ + M + (r + 1) * CH };
};

/** An open box from y0 to y1 between heights z0 and z1: `far` goes behind its cards, `near` in front. */
function box(P, front, x0, x1, y0, y1, z0, z1) {
  const outer = rrect(x0, y0, x1, y1, 1.4, 4), inner = rrect(x0 + 1.1, y0 + 1.1, x1 - 1.1, y1 - 1.1, 0.4, 4);
  const LR = (p) => (p[0][0] <= p[p.length - 1][0] ? p : p.slice().reverse());
  const iF = LR(ringAt(P, run(inner, front), z1)), oT = LR(ringAt(P, run(outer, front), z1)), oB = LR(ringAt(P, run(outer, front), z0));
  return {
    far: [poly(hull(ringAt(P, outer, z0).concat(ringAt(P, outer, z1)))), poly(ringAt(P, inner, z1))],
    near: [poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), open(iF), open([oT[0], ...oB, oT[oT.length - 1]])],
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  const C = Cam(45, 0.5, 1.9);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D + OUT + PT, PZ], [W, D + OUT + PT, PZ], [0, 0, Z + 3], [W, D, Z + 3], [0, D + OUT, Z]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [foot] = rings(2, 2, W - 2, D - 2, 2, 1);
  reflect(svg, g, P, front, foot, 0, 12);
  put(solid(g), prism(P, front, ...rings(2, 2, W - 2, D - 2, 2, 1), 0, PZ));
  put(solid(g), prism(P, front, ...rings(0, 0, W, D, 2.5, 1.2), PZ, Z));
  // where each drawer runs into the cabinet, on its front face
  const onFace = (pts, y) => pts.map((q) => P(q.u, y, q.v));
  for (let i = 0; i < COLS * ROWS; i++) {
    const { xa, xb, za, zb } = cell(i);
    mk("path", { d: poly(onFace(rrect(xa + 2.6, za + 2, xb - 2.6, zb - 3.6, 1, 3), D)), class: "nf lo" }, g);
  }
  put(solid(g), prism(P, front, ...rings(-1.6, -1.6, W + 1.6, D + 1.6, 3, 1), Z, Z + 3));

  const drawers = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    const k = cell(i), grp = mk("g", {}, g);
    const far = [mk("path", { class: "sil" }, grp), mk("path", { class: "nf lo" }, grp)];
    const z0 = k.za + 2.5, z1 = k.zb - 5.5, x0 = k.xa + 5.5, x1 = k.xb - 5.5, zt = z1 + 2;
    const cards = [];
    for (let j = 0; j < CARDS[i]; j++) {
      const t0 = x0 + 2 + ((j * 5 + i) % 3) * 6.5;
      const shape = fillet([[x0, z0 + 1], [x1, z0 + 1], [x1, zt], [t0 + 7, zt], [t0 + 7, zt + 2.4], [t0, zt + 2.4], [t0, zt], [x0, zt]], [0.4, 0.4, 0.8, 0.6, 0.8, 0.8, 0.6, 0.8]);
      cards.push({ shape, el: mk("path", {}, grp), l: tween(0) });
    }
    cards.slice().reverse().forEach((cd) => grp.appendChild(cd.el)); // back cards first, the front one over them
    const near = [mk("path", { class: "fo" }, grp), mk("path", { class: "nf" }, grp), mk("path", { class: "nf sil" }, grp)];
    const panel = solid(grp), label = mk("path", { class: "nf lo" }, grp), pull = mk("path", { class: "nf" }, grp);
    drawers.push({ ...k, z0, z1, far, cards, near, panel, label, pull, o: tween(AJAR[i] ?? 0), last: "" });
  }

  // the risen card's top, over the drawer above it once it stands in front of that drawer's panel
  let act = -1, card = -1;
  const over = [mk("path", { class: "fo" }, g), mk("path", { class: "nf" }, g)];
  function drawOver(now) {
    let best = null, bl = 0.3;
    drawers.forEach((d) => d.cards.forEach((cd, j) => { const l = tval(cd.l, now); if (l > bl) { bl = l; best = [d, j]; } }));
    const [d, j] = best ?? [], y = d && D + tval(d.o, now) - FG - j * G, upper = d && d.r < ROWS - 1 ? drawers[d.c * ROWS + d.r + 1] : null;
    const show = d && y > D + 1 && (!upper || y > D + tval(upper.o, now) + PT + 0.5);
    const top = show ? above(d.cards[j].shape.map((q) => [q[0], q[1] + bl]), d.zb - 1.2).map((q) => P(q[0], y, q[1])) : null;
    over[0].setAttribute("d", top ? poly(top) : "");
    over[1].setAttribute("d", top ? open(top) : "");
    over[1].classList.toggle("sil", !!show && d === drawers[act] && j === card);
  }

  /** Draws drawer i out by `out`; the part still inside the cabinet is never drawn. */
  function draw(i, out, now) {
    const d = drawers[i], yF = D + out, lifts = d.cards.map((cd) => tval(cd.l, now)), key = out + "," + lifts.join();
    if (key === d.last) return;
    d.last = key;
    const shown = out > 1.2, b = shown ? box(P, front, d.xa + 3, d.xb - 3, D, yF, d.z0, d.z1) : null;
    d.far.forEach((el, j) => el.setAttribute("d", shown ? b.far[j] : ""));
    d.near.forEach((el, j) => el.setAttribute("d", shown ? b.near[j] : ""));
    d.cards.forEach((cd, j) => {
      const y = yF - FG - j * G;
      cd.el.setAttribute("d", y > D + 1 ? poly(cd.shape.map((p) => P(p[0], y, p[1] + lifts[j]))) : "");
    });
    put(d.panel, prism(P, front, ...rings(d.xa + 1.2, yF, d.xb - 1.2, yF + PT, 1, 0.6), d.za + 1.2, d.zb - 1.2));
    const xm = (d.xa + d.xb) / 2, f = (pts) => poly(onFace(pts, yF + PT));
    d.label.setAttribute("d", f(rrect(xm - 7, d.zb - 9, xm + 7, d.zb - 4.5, 0.8, 3)));
    d.pull.setAttribute("d", f(rrect(xm - 6, d.za + 6, xm + 6, d.za + 9.5, 1.75, 4)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    drawers.forEach((d, i) => { draw(i, tval(d.o, now), now); if (!tdone(d.o, now) || d.cards.some((cd) => !tdone(cd.l, now))) moving = true; });
    drawOver(now);
    return moving;
  });
  bag.add(B.unregister);

  // hit test: the pointer on the drawers' resting front plane, or on the plane of the one pulled out, where it is headed
  const o = P(0, 0, 0), ex = P(1, 0, 0), ez = P(0, 0, 1);
  const a = [ex[0] - o[0], ex[1] - o[1]], c = [ez[0] - o[0], ez[1] - o[1]], det = a[0] * c[1] - a[1] * c[0];
  const onPlane = ([sx, sy], y) => {
    const q = P(0, y, 0), qx = sx - q[0], qy = sy - q[1];
    return [(qx * c[1] - qy * c[0]) / det, (a[0] * qy - a[1] * qx) / det];
  };
  function hit(p) {
    if (act >= 0) {
      const d = drawers[act], [x, z] = onPlane(p, D + OUT + PT);
      if (x >= d.xa && x <= d.xb && z >= d.za && z <= d.zb + 0.82 * OUT) return act;
    }
    const [x, z] = onPlane(p, D + PT);
    const ci = Math.floor((x - M) / CW), ri = Math.floor((z - PZ - M) / CH);
    return ci >= 0 && ci < COLS && ri >= 0 && ri < ROWS ? ci * ROWS + ri : -1;
  }

  // a card in the open drawer: front first, on each card's plane where the drawer is headed, the risen one by its risen top
  function hitCard(p) {
    if (act < 0) return -1;
    const d = drawers[act], [px, pz] = onPlane(p, D + OUT + PT);
    if (px >= d.xa && px <= d.xb && pz <= d.zb) return -1;
    for (let j = 0; j < d.cards.length; j++) {
      const [x, z] = onPlane(p, D + OUT - FG - j * G);
      if (x >= d.xa + 5.5 && x <= d.xb - 5.5 && z >= d.z1 - 2 && z <= d.z1 + 4.4 + (j === card ? LIFT : 0)) return j;
    }
    return -1;
  }
  function setCard(j) {
    if (j === card || act < 0) return;
    const now = performance.now(), d = drawers[act];
    card = j;
    d.cards.forEach((cd, k) => {
      tset(cd.l, j < 0 ? 0 : k === j ? LIFT : Math.abs(k - j) === 1 ? 2 : 0, now, 0);
      cd.el.classList.toggle("sil", k === j);
    });
    read.textContent = NAMES[d.c][d.r] + (j < 0 ? "" : `, card ${j + 1}`);
    B.wake();
  }

  function setActive(n) {
    if (n === act) return;
    setCard(-1);
    const now = performance.now(), from = drawers[n >= 0 ? n : act];
    act = n;
    drawers.forEach((d, i) => {
      const dist = Math.abs(d.c - from.c) + Math.abs(d.r - from.r);
      const to = n < 0 ? AJAR[i] ?? 0 : OUT * NEAR[clamp(dist, 0, 3)];
      tset(d.o, to, now, dist * stag);
      d.pull.classList.toggle("hi", n < 0 ? i === MARK : i === n);
      d.panel.sil.classList.toggle("hi", i === n);
    });
    read.textContent = n < 0 ? "rest" : NAMES[drawers[n].c][drawers[n].r];
    B.wake();
  }
  drawers[MARK].pull.classList.add("hi");

  bag.add(pointer(stage, { move: (p) => { const j = hitCard(p); if (j < 0) setActive(hit(p)); setCard(j); }, leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cabinet",
  means: "A card catalogue of what PoppyDesk keeps: the drawer under the pointer slides out, its neighbours a little, and all stay in the cabinet.",
  rules: [1, 2, 3, 5],
  range: [0, 40, 90],
  tour: [[147, 95], [239, 180], [147, 174], null],
  mount,
});
