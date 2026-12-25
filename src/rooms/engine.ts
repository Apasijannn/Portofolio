import * as THREE from 'three';
import type { Hotspot, Room } from './kit';

/* Click-to-explore engine: a look-around camera at eye level,
   hotspots with hover + focus shots, and the frame loop. */

const clamp = THREE.MathUtils.clamp;
const smooth = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);

export interface EngineEvents {
  onHover(h: Hotspot | null): void;
  onPick(h: Hotspot | null): void;
}

export function createEngine(canvas: HTMLCanvasElement, high: boolean, reduced: boolean, ev: EngineEvents) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.info.autoReset = false;
  const cam = new THREE.PerspectiveCamera(40, 1, 0.05, 120);

  let room: Room | null = null, W = 1, H = 1;
  /* input state */
  let yaw = 0, pitch = 0, sy = 0, sp = 0, zoom = 1, sz = 1;
  let px = 0, py = 0, spx = 0, spy = 0, hasPointer = false;
  const ndc = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
  let down: { x: number; y: number; moved: boolean; id: number } | null = null;
  const touches = new Map<number, { x: number; y: number }>();
  let pinch = 0;
  /* camera state */
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), fromP = new THREE.Vector3(), fromL = new THREE.Vector3(), toP = new THREE.Vector3(), toL = new THREE.Vector3(), tmp = new THREE.Vector3();
  let blend = 1, glide = 1.15, focus: Hotspot | null = null, hover: Hotspot | null = null;
  let offX = 0, offY = 0, wantX = 0, wantY = 0, introT = 9;
  const hoverMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  let glowMeshes: THREE.Mesh[] = [];

  const setHover = (h: Hotspot | null) => {
    if (h === hover) return;
    hover = h;
    for (const m of glowMeshes) m.removeFromParent();
    glowMeshes = [];
    hoverMat.opacity = 0;
    if (h) h.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && !m.userData.noHover && !(m.material as THREE.Material).transparent) { const c = new THREE.Mesh(m.geometry, hoverMat); c.userData.fx = true; glowMeshes.push(c); c.userData.host = m; } });
    for (const c of glowMeshes) (c.userData.host as THREE.Object3D).add(c);
    ev.onHover(h);
  };

  /** boxes, not triangles: this runs every frame and also makes small things easier to hit */
  const boxes: { h: Hotspot; b: THREE.Box3 }[] = [], hit = new THREE.Vector3();
  function cast(): Hotspot | null {
    ray.setFromCamera(ndc, cam);
    let best: Hotspot | null = null, bd = Infinity;
    for (const x of boxes) if (ray.ray.intersectBox(x.b, hit)) { const d = hit.distanceTo(pos); if (d < bd) { bd = d; best = x.h; } }
    return best;
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    down = { x: e.clientX, y: e.clientY, moved: touches.size > 1, id: e.pointerId };
    if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    if (e.pointerType === 'mouse') { hasPointer = true; px = ndc.x; py = ndc.y; }
    const t = touches.get(e.pointerId);
    if (!t || !room) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    t.x = e.clientX; t.y = e.clientY;
    if (touches.size === 2) { const [a, b] = [...touches.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); zoom = clamp(zoom * (pinch / d), 0.6, 1.12); pinch = d; return; }
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
    if (!down?.moved || focus) return;
    const g = room.rig;
    const k = ((cam.fov * Math.PI) / 180 / H) * 1.15; yaw = clamp(yaw + dx * k, 0, Math.PI / 2); pitch = clamp(pitch + dy * k, g.pitch[1], g.pitch[2]);
  });
  const up = (e: PointerEvent) => {
    touches.delete(e.pointerId);
    if (!down || down.id !== e.pointerId) return;
    const click = !down.moved && e.type === 'pointerup';
    down = null;
    if (!click || !room || introT < 0.5) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ev.onPick(cast());
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (!down) { ndc.set(9, 9); setHover(null); } });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (!focus) zoom = clamp(zoom * (1 + e.deltaY * 0.0006), 0.6, 1.12); }, { passive: false });

  /** where the free camera wants to be */
  function rigPose(p: THREE.Vector3, l: THREE.Vector3) {
    const y = sy - spx * 0.05, q = sp + spy * 0.03;
    p.copy(room!.rig.pos); l.set(-Math.sin(y) * Math.cos(q), Math.sin(q), -Math.cos(y) * Math.cos(q)).add(p);
  }
  const RAD = Math.PI / 180;
  /** never wider than rig.wide across, so there is always room left to turn */
  const freeFov = () => Math.min(W < H ? 82 : room!.rig.fov, (2 * Math.atan(Math.tan((room!.rig.wide * RAD) / 2) / (W / H))) / RAD) * (0.55 + 0.45 * sz);
  /** The wall behind you (x = OPEN) is a plain sheet and stays out of view; of the wall on the left (z = OPEN) only a
      strip shows. So headings run from 0 (-z) to 90 degrees (-x) plus LEFT. Runs on every frame, whatever moved the
      camera: turns it back, and narrows the lens when turning is not enough. Returns the turn. */
  const OPEN = 2.44, WALL = 2.2, CEIL = 3.5, LEFT = 0.28;
  function guard() {
    dir.subVectors(look, pos).normalize();
    const y = Math.atan2(-dir.x, -dir.z), c = Math.hypot(dir.x, dir.z), s = dir.y, ox = (2 * offX) / W, oy = (2 * offY) / H; let turn = 0;
    for (let n = 0; n < 40; n++) {
      const t = Math.tan((fov * RAD) / 2), a = t * (W / H); let L = -9, R = -9;
      for (let i = -4; i <= 4; i++) {
        const v = t * (i / 4 - oy), f = c - v * s, u = s + v * c;
        const over = (side: number, open: number, back: number) => { const h = Math.hypot(f, side), flat = ((u < 0 ? pos.y : CEIL - pos.y) * h) / Math.max(Math.abs(u), 1e-3), gap = OPEN - open; return Math.atan2(side, f) - Math.max(Math.atan(gap / back), Math.asin(Math.min(1, gap / flat))); }; // the ray may pass the corner if it meets the wall, or the floor, first
        L = Math.max(L, over(a * (1 - ox), pos.z, pos.x + WALL)); R = Math.max(R, over(a * (1 + ox), pos.x, pos.z + WALL));
      }
      L += y - Math.PI / 2 - LEFT; R += 0.012 - y;
      if (L + R > 0) { fov *= 0.97; continue; }
      turn = L > 0 ? -L : R > 0 ? R : 0; break;
    }
    if (turn) look.copy(pos).add(dir.applyAxisAngle(UP, turn));
    return turn;
  }

  /* Keep the frame rate, give up sharpness: when two runs of 45 frames in a row miss
     the target (one could be a lone hitch), go one step down. 72 fps, or whatever the display tops out at.
     ponytail: only ever steps down; reload to get the sharpness back */
  const STEPS = [1.75, 1.35, 1, 0.8, 0.62];
  const looks = (l: number) => Math.min(devicePixelRatio, STEPS[l]);
  let level = high ? 0 : 1, goal = 1000 / 72, sum = 0, n = 0, rest = 1.2, first = 0, bad = 0, done = false;
  const top = level;
  function govern(raw: number) {
    if (done) return;
    if (raw > 1 || (rest -= raw) > 0) { sum = n = 0; return; }
    sum += raw; if (++n < 45) return;
    const ms = (sum / n) * 1000, was = looks(level); sum = n = 0;
    first ||= ms;
    if (ms < goal * 1.08) { bad = 0; return; }
    if (++bad < 2) return;
    bad = 0;
    if (level === STEPS.length - 1) { done = true; if (ms > first * 0.9) { level = top; resize(); } return; } // pixels were not the problem (power saving): keep it sharp
    while (level < STEPS.length - 1 && looks(level) === was) level++;
    rest = 0.4; resize();
  }
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, STEPS[level])); renderer.setSize(W, H, false);
  }
  addEventListener('resize', resize);

  /** where a shot puts the camera, with room for a panel x / y pixels aside; returns the lens */
  function aim(h: Pick<Hotspot, 'shot' | 'screen'>, p: THREE.Vector3, l: THREE.Vector3, x: number, y: number, wide = 1.28, back = 2.9) {
    p.copy(h.shot!.pos); l.copy(h.shot!.look);
    const fit = Math.max(h.screen && H < 500 ? 0.7 : 1, wide / ((W - Math.abs(x) * 2) / (H - (h.screen ? 0 : Math.abs(y) * 2))));
    tmp.subVectors(p, l); p.copy(l).addScaledVector(tmp, Math.min(fit, back)); const far = p.distanceTo(l); p.clamp(IN, OUT);
    return Math.min(80, (2 * Math.atan((Math.tan(19 * RAD) * far) / p.distanceTo(l))) / RAD); // no room to step back: widen instead
  }
  const IN = new THREE.Vector3(-2, 0.25, -2), OUT = new THREE.Vector3(2.2, 3.2, 2.2), dir = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let raf = 0, last = 0, time = 0, fps = 60, fov = 40;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const raw = Math.max(0, now - last) / 1000; last = now; // the first rAF stamp can predate start()
    const dt = Math.min(0.05, raw);
    fps += (1 / Math.max(raw, 0.001) - fps) * 0.05;
    govern(raw); step(dt);
  }
  function step(dt: number) {
    if (!room) return;
    time += dt; introT += dt;
    renderer.info.reset();
    const e = (l: number) => 1 - Math.exp(-l * dt);
    sy += (yaw - sy) * e(8); sp += (pitch - sp) * e(8); sz += (zoom - sz) * e(7);
    spx += ((focus ? 0 : px) - spx) * e(3); spy += ((focus ? 0 : py) - spy) * e(3);
    for (const h of room.hotspots) h.k += ((h === focus ? 1 : 0) - h.k) * (reduced ? 1 : e(5));
    room.update(reduced ? 2 : time, reduced ? 0 : dt);

    /* camera */
    let lens = 38;
    if (focus) {
      lens = aim(focus, toP, toL, wantX, wantY);
      if (hasPointer && !focus.screen) { tmp.normalize(); toP.x += tmp.z * px * 0.05; toP.y += py * 0.03; }
    } else rigPose(toP, toL);
    blend = reduced ? 1 : Math.min(1, blend + dt / glide);
    const k = smooth(blend);
    pos.lerpVectors(fromP, toP, k); look.lerpVectors(fromL, toL, k);
    const ff = focus ? lens : freeFov(); fov = reduced ? ff : fov + (ff - fov) * e(4);
    offX += (wantX - offX) * (reduced ? 1 : e(5)); offY += (wantY - offY) * (reduced ? 1 : e(5));
    const turned = guard(); if (turned && !focus && blend === 1) { yaw += turned; sy += turned; }
    cam.fov = fov; cam.aspect = W / H; cam.position.copy(pos); cam.lookAt(look);
    cam.setViewOffset(W, H, offX, offY, W, H);
    cam.updateMatrixWorld();

    /* pointer */
    if (hasPointer && !down) { const c = focus ? null : cast(); setHover(c); canvas.style.cursor = c ? 'pointer' : focus ? 'default' : 'grab'; }
    else if (down?.moved) canvas.style.cursor = 'grabbing';
    hoverMat.opacity += ((hover ? 0.09 : 0) - hoverMat.opacity) * e(14);

    room.place(cam, reduced ? 0 : dt);
    renderer.render(room.scene, cam);
  }

  return {
    renderer, cam,
    get room() { return room; },
    get focus() { return focus; },
    /** the camera has reached the focus shot */
    get settled() { return blend >= 0.9; },
    stats: () => ({ fps: Math.round(fps), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, level, goal: Math.round(1000 / goal) }),
    resize,
    setRoom(r: Room) {
      setHover(null); focus = null;
      room = r;
      const g = r.rig; resize();
      yaw = sy = W < H ? g.tall : g.yaw; pitch = sp = g.pitch[0]; zoom = 1; sz = reduced ? 1 : 1.1;
      wantX = wantY = offX = offY = 0; introT = 0; blend = 1; fov = freeFov();
      boxes.length = 0; r.scene.updateMatrixWorld(true);
      for (const h of r.hotspots) for (const o of (h.group.children[0] as THREE.Group).isGroup ? h.group.children : [h.group]) boxes.push({ h, b: new THREE.Box3().setFromObject(o).expandByScalar(0.02) });
      rigPose(pos, look); fromP.copy(pos); fromL.copy(look);
    },
    async warm(r: Room) { await renderer.compileAsync(r.scene, cam); },
    /** display refresh rate, measured while the room loads */
    pace(hz: number) { goal = 1000 / Math.min(72, hz); },
    open(h: Hotspot | null, panelX: number, panelY: number, seconds = 1.15) {
      if (h === focus) { wantX = panelX; wantY = panelY; return; }
      fromP.copy(pos); fromL.copy(look); blend = 0; glide = seconds; focus = h; setHover(null);
      wantX = h ? panelX : 0; wantY = h ? panelY : 0;
    },
    /** turn the free camera so a hotspot is in view (keyboard + dots) */
    reveal(h: Hotspot) {
      const g = room!.rig, d = Math.atan2(-(h.anchor.x - g.pos.x), -(h.anchor.z - g.pos.z));
      yaw = clamp(Math.atan2(Math.sin(d), Math.cos(d)), 0, Math.PI / 2);
    },
    screen(p: THREE.Vector3, out: { x: number; y: number; on: boolean }) {
      tmp.copy(p).project(cam);
      out.x = (tmp.x * 0.5 + 0.5) * W; out.y = (-tmp.y * 0.5 + 0.5) * H; out.on = tmp.z < 1 && Math.abs(tmp.x) < 0.98 && Math.abs(tmp.y) < 0.98;
      return out;
    },
    step,
    stop() { cancelAnimationFrame(raf); },
    start() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); },
  };
}
