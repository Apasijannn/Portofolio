import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './kit';
import { glitch, tear, TEAR, type Spot } from './glitch';

/* Zhan's Room at midnight: the owner's own Blender room (assets-source/zhan-room), nearly black, lit by the
   white LED lines, the zhan sign and the screens. The light is baked in four parts (room, sign, screens,
   ceiling lamp), each as soft light and as shine seen from where the visitor stands. */
interface Part { n: string; k: 'a' | 'v' | 'g' | 's'; v: number; i: number; p: number; x: number; u?: number; c?: number; l0?: number; l1?: number; z?: string }
interface Data { q: number; zones: string[]; scales: Record<string, number>; parts: Part[] }
const BASE = 'assets/models/zhan-room/', SC = 2.75, FLOOR = -0.865;
/** Blender coordinates to room coordinates */
const w = (x: number, y: number, z: number) => new THREE.Vector3(x * SC, (z - FLOOR) * SC, -y * SC);

const LIT = /* glsl */ `
  uniform vec4 uD, uS; const vec3 SIGN = vec3(1., .80, .77);
  vec3 lit(vec3 paint, vec4 d, vec4 s){ d *= d * uD; s *= s * uS; return paint * (d.x + d.z + d.w + d.y * SIGN) + s.x + s.z + s.w + s.y * SIGN; }`;
/** the look of the renders: film curve, then the night grade (fitted by tone.py), darker towards the corners. Out come the final screen colours. */
const TONE = /* glsl */ `
  uniform vec2 uR;
  float vig(){ vec2 q = gl_FragCoord.xy / uR - vec2(.5, .58); return 1. - .38 * clamp(length(q * vec2(1.15, 1.25)) * 1.35 - .25, 0., 1.); }
  vec3 night(vec3 c){ float m = max(max(c.r, max(c.g, c.b)), 1e-5), x = clamp((log2(m) + 12.) / 16., 0., 1.);
    float l = 1. / (1. + exp(-((((11.139 * x - 3.093) * x - 16.218) * x + 23.469) * x - 8.615)));
    return pow(c / m, vec3(.4545)) * mix(l * (.17 + .40 * pow(l, 1.2)) * vig(), l, clamp((l - .80) / .14, 0., 1.)); }`;
/** glitch strips, then dither: dark gradients band in 8 bits */
const OUT = 'gl_FragColor.rgb = torn(gl_FragColor.rgb) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }';
/** nothing here opens or moves: drawn as one mesh per material */
const STILL = new Set(['room', 'bed', 'desk', 'keyboard', 'mouse', 'tumbler', 'mini', 'cabinet', 'chair', 'cans', 'peg', 'headset', 'pin', 'cert', 'ipad']);

/** the bake is eight grey tiles; pack them once into two RGBA maps, so a pixel costs two reads, not eight */
function packLight(r: THREE.WebGLRenderer, tL: THREE.Texture) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cam = new THREE.Camera();
  const out = [1, 0].map((row) => {
    const rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false });
    quad.material = new THREE.ShaderMaterial({ uniforms: { tL: { value: tL } }, depthTest: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D tL; float L(float i){ return texture2D(tL, vec2((i + vUv.x) * .25, (${row}. + vUv.y) * .5)).r; } void main(){ gl_FragColor = vec4(L(0.), L(1.), L(2.), L(3.)); }` });
    r.setRenderTarget(rt); r.render(quad, cam); (quad.material as THREE.Material).dispose(); return rt.texture;
  });
  r.setRenderTarget(null); quad.geometry.dispose(); tL.dispose();
  return out;
}

/** Soft light around every lamp: camera-facing capsules in one draw call, instead of a full-screen bloom. */
function halos(list: { a: THREE.Vector3; b?: THREE.Vector3; r: number; c: number }[], colors: THREE.Color[]) {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3));
  const put = (n: string, k: number, f: (h: (typeof list)[0]) => number[]) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), k));
  put('a', 3, (h) => h.a.toArray()); put('b', 3, (h) => (h.b ?? h.a).toArray()); put('rc', 2, (h) => [h.r, h.c]);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uC: { value: colors } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,
    vertexShader: `attribute vec3 a, b; attribute vec2 rc; uniform vec3 uC[${colors.length}]; varying vec3 vC, vQ; void main(){
      vec3 A = (modelViewMatrix * vec4(a, 1.)).xyz, B = (modelViewMatrix * vec4(b, 1.)).xyz;
      if (A.z > -.15 && B.z < -.15) A = mix(A, B, (A.z + .15) / (A.z - B.z)); else if (B.z > -.15 && A.z < -.15) B = mix(B, A, (B.z + .15) / (B.z - A.z));
      float L = distance(A, B); vec3 d = L > .001 ? (B - A) / L : vec3(1., 0., 0.), s = normalize(cross(d, L > .001 ? (A + B) * .5 : vec3(0., 0., -1.)));
      float x = position.x < .5 ? -rc.x : L + rc.x, y = position.y * rc.x; vec3 p = A + d * x + s * y; p -= normalize(p) * .14;
      vQ = vec3(x, y, L) / rc.x; vC = uC[int(rc.y + .5)]; gl_Position = projectionMatrix * vec4(p, 1.); }`,
    fragmentShader: 'varying vec3 vC, vQ; void main(){ float d = min(1., length(vec2(max(0., max(-vQ.x, vQ.x - vQ.z)), vQ.y))); gl_FragColor = vec4(vC * exp(-d * d * 5.) * (1. - d), 1.); }',
  }));
  m.frustumCulled = false; m.renderOrder = 5; m.raycast = () => {};
  return m;
}

export async function build(renderer: THREE.WebGLRenderer, high: boolean, reduced: boolean): Promise<K.Room> {
  const tl = new THREE.TextureLoader();
  const [data, bin, alb, lit, wide, pad, cert] = await Promise.all([
    fetch(`${BASE}room.json`).then((r) => r.json() as Promise<Data>), fetch(`${BASE}room.bin`).then((r) => r.arrayBuffer()),
    ...['albedo', 'light', 'wide', 'pad', 'cert'].map((n) => tl.loadAsync(`${BASE}${n}.webp`)),
  ] as [Promise<Data>, Promise<ArrayBuffer>, ...Promise<THREE.Texture>[]]);
  alb.colorSpace = THREE.SRGBColorSpace;
  for (const t of [alb, wide, pad, cert]) t.anisotropy = high ? 8 : 2;
  lit.generateMipmaps = false; lit.minFilter = THREE.LinearFilter;
  const [tL, tM] = packLight(renderer, lit);

  const scene = new THREE.Scene(); scene.background = new THREE.Color('#070708');
  const shared = { ...tear, uR: { value: new THREE.Vector2(1, 1) }, uD: { value: new THREE.Vector4() }, uS: { value: new THREE.Vector4() } };
  const atlas = new THREE.ShaderMaterial({
    uniforms: { ...shared, tA: { value: alb }, tL: { value: tL }, tM: { value: tM } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tA, tL, tM; ${LIT} ${TONE} ${TEAR}
      void main(){ gl_FragColor = vec4(night(lit(texture2D(tA, vUv).rgb, texture2D(tL, vUv), texture2D(tM, vUv))), 1.0); ${OUT}`,
  });
  const vert = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: `attribute vec4 color, l0, l1; varying vec3 vC; ${LIT} void main(){ vC = lit(pow(color.rgb, vec3(2.2)), l0, l1); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vC; ${TONE} ${TEAR} void main(){ gl_FragColor = vec4(night(vC), 1.0); ${OUT}`,
  });
  /** a flat picture: a screen, or the certificate behind its glass */
  const picture = (map: THREE.Texture) => new THREE.ShaderMaterial({
    uniforms: { ...shared, map: { value: map }, k: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D map; uniform float k; ${TONE} ${TEAR} void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb * k * vig(), 1.0); ${OUT}`,
  });

  /* parts: one group per thing, pivoted at the middle of its base */
  const groups = new Map<string, THREE.Group>(), glows: Record<string, THREE.MeshBasicMaterial> = {}, still = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const desk = K.projectDesk(), pics = { s_monitor: picture(wide), s_ipad: picture(pad), s_cert: picture(cert) };
  const screens: Record<string, THREE.Material> = { ...pics, s_laptop: desk.mat };
  for (const p of data.parts) {
    const pos = new Int16Array(bin, p.p, p.v * 4), g = new THREE.BufferGeometry(), f = new Float32Array(p.v * 3), s = (data.q / 32767) * SC;
    for (let i = 0; i < p.v; i++) { f[i * 3] = pos[i * 4] * s; f[i * 3 + 1] = pos[i * 4 + 1] * s - FLOOR * SC; f[i * 3 + 2] = pos[i * 4 + 2] * s; }
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, p.x, p.i), 1)); g.computeBoundingBox();
    const bb = g.boundingBox!; let m: THREE.Material;
    if (p.k === 'a') { g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bin, p.u!, p.v * 2), 2, true)); m = atlas; }
    else if (p.k === 'v') { for (const [n, o] of [['color', p.c], ['l0', p.l0], ['l1', p.l1]] as const) g.setAttribute(n, new THREE.BufferAttribute(new Uint8Array(bin, o!, p.v * 4), 4, true)); m = vert; }
    else if (p.k === 's') {
      const uv = new Float32Array(p.v * 2), side = bb.max.x - bb.min.x > bb.max.z - bb.min.z; // on the bed wall it runs along x, on the desk wall along z
      for (let i = 0; i < p.v; i++) { uv[i * 2] = side ? (f[i * 3] - bb.min.x) / (bb.max.x - bb.min.x) : (bb.max.z - f[i * 3 + 2]) / (bb.max.z - bb.min.z); uv[i * 2 + 1] = (f[i * 3 + 1] - bb.min.y) / (bb.max.y - bb.min.y); }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m = screens[p.z!];
    } else m = glows[p.z!] ??= new THREE.MeshBasicMaterial();
    if (STILL.has(p.n)) { still.set(m, [...(still.get(m) ?? []), g]); continue; }
    let grp = groups.get(p.n);
    if (!grp) { grp = new THREE.Group(); grp.name = p.n; grp.position.set((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2); groups.set(p.n, grp); scene.add(grp); }
    g.translate(-grp.position.x, -grp.position.y, -grp.position.z);
    const o = new THREE.Mesh(g, m); o.name = p.z ?? ''; grp.add(o);
  }
  for (const [m, gs] of still) scene.add(new THREE.Mesh(mergeGeometries(gs), m));
  const G = (n: string) => groups.get(n)!;
  /* what is behind the visitor, never in view: a dark sheet, so a gap could only ever show black */
  const shell = new THREE.Mesh(new THREE.BoxGeometry(4.9, 3.8, 4.9), new THREE.MeshBasicMaterial({ color: '#0b0b0c', side: THREE.BackSide }));
  shell.position.set(0.03, 1.79, 0.03); shell.raycast = () => {}; scene.add(shell);

  /* halo colours: LED lines, sign */
  const hc = [new THREE.Color(), new THREE.Color()], X = -0.8;
  const seg = (a: number[], b: number[], r: number, c: number) => ({ a: w(a[0], a[1], a[2]), b: w(b[0], b[1], b[2]), r, c });
  scene.add(halos([
    seg([X + 0.025, -0.87, 0.4285], [X + 0.025, 0.775, 0.4285], 0.26, 0), seg([X + 0.024, 0.775, 0.4285], [0.87, 0.775, 0.4285], 0.26, 0),
    seg([X + 0.027, -0.86, -0.446], [X + 0.027, -0.01, -0.446], 0.16, 0), seg([-0.38, 0.032, -0.858], [0.35, 0.032, -0.858], 0.2, 0), seg([0.355, 0.035, -0.858], [0.355, 0.76, -0.858], 0.2, 0),
    seg([-0.62, 0.765, 0.165], [-0.18, 0.765, 0.165], 0.75, 1),
  ], hc));
  const dust = K.dust(high ? 50 : 20, new THREE.Vector3(4, 3, 4), new THREE.Vector3(0, 1.7, 0), '#dcdcdc', 0.01, 0.16); scene.add(dust);

  /* where the picture may tear: walls, ceiling, floor, cabinet, screens */
  const spot = (x: number, y: number, z: number, wd: number, h: number): Spot => ({ at: w(x, y, z), w: wd, h });
  const tears = glitch([
    spot(-0.79, -0.5, 0.31, 250, 60), spot(-0.71, -0.43, 0, 220, 80), spot(-0.79, 0.4, -0.27, 180, 60), spot(-0.77, 0.4, 0.03, 190, 80),
    spot(-0.45, 0.79, -0.12, 240, 80), spot(-0.4, 0.76, 0.17, 220, 60), spot(0.07, 0.79, -0.19, 230, 90), spot(0.15, 0.79, 0.34, 240, 50),
    spot(0.55, 0.55, -0.05, 110, 170), spot(0.55, 0.55, -0.5, 110, 170), spot(-0.2, 0.2, 0.44, 330, 60), spot(0.12, -0.2, -0.865, 170, 80), spot(-0.45, -0.88, 0.05, 90, 220), spot(0, 0.35, -0.62, 230, 60),
    { ...spot(-0.77, -0.325, -0.27, 110, 90), near: 1.6 }, { ...spot(-0.77, -0.775, -0.33, 110, 90), near: 1.6 }, // beside the laptop
  ], reduced);
  scene.add(tears.mesh);

  /* ------------------------------------------------------------- hotspots */
  const hotspots: K.Hotspot[] = [];
  const reg = (h: Omit<K.Hotspot, 'k'>) => { const x = { ...h, k: 0 }; hotspots.push(x); return x; };
  const both = new THREE.Group(); scene.add(both); both.add(G('laptop'), G('monitor'));
  const work = reg({ group: both, id: 'laptop', label: 'Laptop', anchor: new THREE.Vector3(-2.08, 1.86, 1.515), shot: { pos: new THREE.Vector3(-1.06, 1.559, 1.515), look: new THREE.Vector3(-2.09, 1.559, 1.515) }, screen: [new THREE.Vector3(-2.09, 1.8, 1.94), new THREE.Vector3(-2.09, 1.3185, 1.081)] });
  let main = 0; const hop: Record<string, number> = {};
  reg({ group: G('switch'), id: 'switch', label: 'Lights', anchor: w(0.39, 0.78, -0.115), act: () => { main = 1 - main; } });
  for (const [on, label, a] of [['pad', 'Controller', [0.3, -0.5, -0.82]], ['bean', 'Beanbag', [0.6, -0.1, -0.7]], ['basket', 'Laundry', [0.47, 0.35, -0.68]], ['bin', 'Bin', [0.43, 0.17, -0.74]]] as [string, string, number[]][]) reg({ group: G(on), id: on, label, quiet: true, anchor: w(a[0], a[1], a[2]), act: () => { hop[on] = 1; } });

  /* ---------------------------------------------------------------- frame */
  const grey = (m: THREE.MeshBasicMaterial | undefined, k: number, c = '#ffffff') => m?.color.set(c).multiplyScalar(k);
  const S = (n: string) => data.scales[n], sq = (x: number) => x ** 2.2, ghost = G('neon').children.find((o) => o.name === 'ghost')!;
  let mk = 0, started = 0;
  return {
    scene, hotspots,
    rig: { pos: w(0.8, -0.62, -0.06), yaw: 1.036, tall: 1.19, wide: 94, pitch: [-0.1, -0.6, 0.1], fov: 62 },
    update(t, dt) {
      const e = dt ? 1 - Math.exp(-3 * dt) : 1; started += dt; mk += (main - mk) * e;
      /* the sign stutters on, then the odd flicker, when its red ghost jumps */
      const odd = dt && Math.sin(t * 0.37) > 0.99, on = dt ? Math.min(1, started / 1.4) : 1, neon = on < 1 ? (Math.sin(started * 47) > 0.2 - on ? on : 0.12) : odd ? 0.45 + 0.5 * Math.abs(Math.sin(t * 60)) : 1;
      ghost.position.x = odd ? 0.022 * Math.sign(Math.sin(t * 31)) : 0;
      shared.uD.value.set(S('base'), S('neon') * neon, S('screen'), S('main') * mk); shared.uS.value.set(S('shine_base'), S('shine_neon') * neon, S('shine_screen'), S('shine_main') * mk);
      grey(glows.strip, 1); grey(glows.pc, sq(0.8)); grey(glows.neon, sq(0.12 + 0.88 * neon)); grey(glows.slash, sq(0.1 + 0.56 * neon)); grey(glows.ghost, 0.1 + 0.9 * neon, '#e2433d'); grey(glows.chair, sq(0.74)); grey(glows.chair2, sq(0.4)); grey(glows.legend, sq(0.45));
      hc[0].setScalar(0.16); hc[1].set('#ff6a62').multiplyScalar(0.05 * neon);
      desk.dim.value = 0.55 + 0.4 * work.k; pics.s_monitor.uniforms.k.value = 0.62 + 0.2 * work.k; pics.s_ipad.uniforms.k.value = 0.6; pics.s_cert.uniforms.k.value = 0.5 + 0.2 * mk;
      desk.update(t); dust.tick(t);
      for (const n in hop) { const k = (hop[n] = Math.max(0, hop[n] - dt * 1.6)), g = G(n), a = Math.sin((1 - k) * Math.PI * 2) * k; g.scale.set(1 + a * 0.12, 1 - a * 0.2, 1 + a * 0.12); g.rotation.y = a * 0.35; }
    },
    place(cam, dt) { renderer.getDrawingBufferSize(shared.uR.value); tears.place(cam, dt, shared.uR.value.x, shared.uR.value.y); },
  };
}
