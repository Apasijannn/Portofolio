import { AnimationMixer, BackSide, DoubleSide, FrontSide, Group, LoopOnce, LoopRepeat, Mesh, OrthographicCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, SkinnedMesh, SRGBColorSpace, TextureLoader, WebGLRenderer, type AnimationAction, type MeshStandardMaterial, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/* Kuro the shinobi, painted in ink. The model and its moves come from assets-source/kuro-shinobi/build.mjs; the shader below lays the brush strokes. */
const time = { value: 0 }, line = { value: 0 }, clock = { value: 0 }; // seconds, the width of his outline, and how far the present move has got

const VERT = `
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
uniform float line;
varying vec3 vN, vRest, vAt, vView; varying vec2 vUv;
void main() {
  #include <beginnormal_vertex>
  #include <morphinstance_vertex>
  #include <morphnormal_vertex>
  vRest = objectNormal; vAt = position; vUv = uv;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  vN = normalize(normalMatrix * objectNormal);
  #ifdef HULL
    transformed += normalize(objectNormal) * line * (.7 + .6 * sin(position.x * 3.1 + position.y * 2.3));
  #endif
  #include <project_vertex>
  vView = mvPosition.xyz;
}`;
const FRAG = `
uniform float time, clock;
varying vec3 vN, vRest, vAt, vView; varying vec2 vUv;
float h(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1)), f.x), f.y), f.z); }
const vec3 INK = vec3(.068, .062, .056), PAPER = vec3(.94, .925, .89), RED = vec3(.74, .215, .175), EYE = vec3(.40, .80, .82);
void main() {
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  #ifdef HULL
    gl_FragColor = vec4(INK, 1.);
  #else
    // bristles run round the form like the painted strokes do: long along its outline, hair-thin towards the middle
    vec3 r = normalize(vRest); vec3 v = normalize(vec3(-.04, .06, 1.)); float up = dot(r, v); vec3 ring = r - v * up; ring /= max(length(ring), .02);
    float across = up * 3.4 + dot(vAt, vec3(.21, .34, .12));
    float hair = vUv.x > .5 ? noise(vec3(vUv.x * 5., vUv.y * 13., 1.)) * .5 + noise(vec3(vUv.x * 9., vUv.y * 31., 5.)) * .5 // cloth and tail: strokes run lengthwise
      : noise(vec3(ring.xy * 1.7 + ring.z, across * 26.)) * .5 + noise(vec3(ring.xy * 3.1, across * 64.)) * .5;
    float wash = noise(vAt * 2.3) * .6 + noise(vAt * 6.1) * .4, dry = noise(vec3(ring.xy * 1.3, across * 3.));
    float face = abs(n.z), lit = dot(n, normalize(vec3(-.45, .75, .45)));
    float unit = length(vec2(dFdx(vView.x), dFdy(vView.x))), slope = length(vec2(dFdx(face), dFdy(face))), rim = slope < 1e-5 ? 9. : .5 * face / slope * unit; // how far inside his outline this point is, in his own units
    float ragged = rim + .035 * (hair - .5), edge = smoothstep(.045, .07, ragged) * (1. - smoothstep(.12, .175, ragged));
    float streak = smoothstep(.56, .74, hair);
    vec3 c;
    #if KIND == 0 || KIND == 8 // black ink; 8: his ears, with only a few glints on the rim
      c = INK + .15 * streak * smoothstep(.25, .6, dry) + .025 * (wash - .5);
      float gloss = smoothstep(.62, .92, lit) * smoothstep(.60, .70, hair) * smoothstep(.50, .64, dry);
      float bare = edge * smoothstep(.22, .42, hair + .18 * lit + .5 * (dry - .5)) * smoothstep(-.85, -.35, n.y);
      #if KIND == 8
        bare *= smoothstep(.50, .62, noise(vAt * 1.9 + 7.));
      #endif
      c = mix(c, PAPER, clamp(bare * .95 + gloss * .75, 0., 1.));
    #elif KIND == 1 // seal red
      c = RED * (.80 + .28 * wash + .10 * lit); if (vUv.x > .5) c *= .70 + .36 * smoothstep(-.35, .55, lit + .5 * (wash - .5)); c = mix(c, vec3(.92, .66, .60), .6 * smoothstep(.64, .78, hair) * smoothstep(.45, .68, dry));
      c = mix(INK, c, smoothstep(.10, .34, face));
    #elif KIND == 2 // grey wash: the tail
      c = mix(vec3(.13), vec3(.52, .51, .49), clamp(.18 + .62 * smoothstep(-.3, .9, lit) + .5 * (wash - .5), 0., 1.)); c = mix(c, INK, .55 * smoothstep(.55, .75, hair));
      c = mix(c, PAPER, .7 * smoothstep(.72, .92, lit) * smoothstep(.45, .6, hair)); c = mix(INK, c, smoothstep(.18, .48, face));
    #elif KIND == 3 // light: eyes, glyph, ring
      c = EYE * (.92 + .16 * wash);
    #elif KIND == 5 // cloth wound round his wrists
      c = mix(vec3(.13), vec3(.47, .46, .44), clamp(.18 + .6 * smoothstep(-.3, .9, lit) + .5 * (wash - .5), 0., 1.)) * smoothstep(.10, .45, face); c = mix(c, PAPER, .35 * smoothstep(.7, .9, lit) * smoothstep(.55, .7, hair));
    #elif KIND == 6 // the wake of the blade and of the star: drawn as they pass (u is that second), then it dries out hair by hair
      float age = clock - vUv.x; if (age < 0. || age > .62) discard; float old = age / .62, y = vUv.y;
      float brush = noise(vec3(y * 30., vUv.x * 9., 2.)) * .6 + noise(vec3(y * 70., vUv.x * 16., 7.)) * .4;
      if (brush < .16 + .72 * old * old + .30 * (1. - y) * smoothstep(.04, .3, old)) discard;
      c = mix(vec3(.07, .30, .40), vec3(.36, .78, .84), smoothstep(.35, .75, brush + .25 * y)); c = mix(c, vec3(.93, .97, .95), (1. - smoothstep(0., .22, old)) * smoothstep(.35, .95, y)); c = mix(c, INK, .75 * smoothstep(.22, .0, y + .3 * (brush - .5)));
    #elif KIND == 7 // plain ink
      c = INK;
    #else // steel
      c = mix(vec3(.36), vec3(.93, .92, .89), smoothstep(-.35, .7, lit)) * (.84 + .3 * wash); c = mix(INK, c, smoothstep(.12, .3, face));
    #endif
    gl_FragColor = vec4(c, 1.);
  #endif
}`;
const paint = (kind: number, side: typeof FrontSide | typeof DoubleSide = FrontSide) => new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { time, line, clock }, defines: { KIND: kind }, side });
/* what each material of the model is painted with: 0 black ink, 1 seal red, 2 grey wash, 3 light, 4 steel, 5 cloth, 6 a loose stroke, 7 plain ink, 8 the ears */
const KINDS: Record<string, number> = { '01': 0, '02': 0, '03': 0, '09': 0, '04': 1, '05': 1, '10': 1, '11': 1, '20': 1, '08': 2, '06': 3, '07': 3, V2: 3, '21': 4, '22': 5, '23': 6, '24': 7, '25': 8 };
const LOOPS = ['Hover', 'Focus', 'Sleep'];

/** the black line around a part that is not black itself */
function outline(o: Mesh, hull: ShaderMaterial) {
  const m = o instanceof SkinnedMesh ? new SkinnedMesh(o.geometry, hull) : new Mesh(o.geometry, hull);
  if (o instanceof SkinnedMesh && m instanceof SkinnedMesh) m.bind(o.skeleton, o.bindMatrix);
  m.frustumCulled = false; o.add(m);
}

/** a painted flame that always faces the reader, licking at its tip */
function flame(url: string, late: number, redraw: () => void) {
  const map = new TextureLoader().load(url, redraw); map.colorSpace = SRGBColorSpace;
  const m = new Mesh(new PlaneGeometry(1, 1.65, 1, 12), new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time, map: { value: map } },
    vertexShader: `uniform float time; varying vec2 vUv; void main() { vUv = uv; float t = time * 3.1 + ${late.toFixed(1)}; vec3 p = position; float k = uv.y * uv.y; p.x += k * (.11 * sin(t) + .05 * sin(t * 2.3 + uv.y * 4.)); p.y += k * .10 * sin(t * 1.7); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = texture2D(map, vUv); if (gl_FragColor.a < .02) discard;\n#include <colorspace_fragment>\n}' }));
  m.renderOrder = 2; return m;
}

/** `span`: world units across the shorter side of the canvas. `lift`: how far above his feet the picture is centred. */
export async function createKuro(canvas: HTMLCanvasElement, glb: ArrayBuffer, { still = false, span = 10.4, lift = 4.35, fires = [] as string[], onClip = (_: string) => {} } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0.2, 180);
  cam.position.set(-1, lift - 1.4, 30); cam.lookAt(1.05, lift, 0); // straight at him, as in the drawings

  const gltf = await new GLTFLoader().parseAsync(glb, ''), model = gltf.scene, rig = new Group();
  model.scale.setScalar(100); rig.add(model); scene.add(rig);
  const hull = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { time, line }, defines: { KIND: 0, HULL: '' }, side: BackSide });
  const inks = new Map<number, ShaderMaterial>(), parts: Mesh[] = [], spots: Object3D[] = [];
  model.traverse((o) => { if (o instanceof Mesh) parts.push(o); if (o.name.startsWith('Fire_')) spots.push(o); });
  for (const o of parts) {
    const kind = KINDS[(o.material as MeshStandardMaterial).name.slice(0, 2)] ?? 0;
    if (!inks.has(kind)) inks.set(kind, paint(kind, kind === 6 ? DoubleSide : FrontSide));
    o.material = inks.get(kind)!; o.frustumCulled = false; if ([1, 2, 4, 5].includes(kind)) outline(o, hull);
  }
  const flames = fires.map((url, i) => { const f = flame(url, i * 2, () => { if (!raf) draw(0); }); f.visible = false; scene.add(f); return f; }), turned = new Quaternion();

  const mixer = new AnimationMixer(model), act: Record<string, AnimationAction> = Object.fromEntries(gltf.animations.map((a) => [a.name, mixer.clipAction(a)]));
  let now = act.Hover, clip = 'Hover', visible = false, raf = 0, last = 0, x = 0, y = 0, tx = 0, ty = 0, yaw = 0, pitch = 0, until = 0; now.play();

  function play(name: string) {
    const next = act[name]; if (!next || (next === now && LOOPS.includes(name))) return false;
    if (next === now && now.time < 0.17) return false; // the last greeting has only just begun
    const from = now; next.reset().setLoop(LOOPS.includes(name) ? LoopRepeat : LoopOnce, Infinity); next.clampWhenFinished = true; next.setEffectiveWeight(1).play();
    if (from !== next) next.crossFadeFrom(from, name === 'Hover' ? 0.35 : 0.16, false);
    now = next; clip = name; until = performance.now() + (name === 'Hover' ? 0.6 : next.getClip().duration + 0.5) * 1000; onClip(name); if (!raf) last = performance.now(); wake(); return true;
  }
  function draw(dt: number) {
    if (!LOOPS.includes(clip) && now.time >= now.getClip().duration - 0.02) play('Hover');
    mixer.update(dt); time.value += dt; clock.value = now.time;
    const k = 1 - Math.exp(-dt * 4); x += (tx - x) * k; y += (ty - y) * k;
    rig.rotation.set(y * 0.05 + pitch, x * 0.13 + yaw, 0, 'XYZ');
    rig.updateMatrixWorld(true); flames.forEach((f, i) => { const s = spots[i]; f.visible = !!s && s.scale.x > 0.02; if (!f.visible) return; s.getWorldPosition(f.position); f.scale.setScalar(s.scale.x * (i ? 0.85 : 1.05)); f.quaternion.copy(cam.getWorldQuaternion(turned)); });
    renderer.render(scene, cam);
  }

  /* Always sharp: drawn at twice the size and scaled down. When the graphics chip is busy he is drawn every other frame
     (level 1); only if that is not enough at the screen's own resolution (level 2), never below it. */
  let level = 0, sum = 0, n = 0, odd = false, owed = 0;
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const s = Math.min(w, h), u = span / s, own = Math.max(1, devicePixelRatio);
    cam.left = -w * u / 2; cam.right = w * u / 2; cam.top = h * u / 2; cam.bottom = -h * u / 2; cam.updateProjectionMatrix();
    line.value = Math.max(0.05, 1.4 * u); renderer.setPixelRatio(level === 2 ? Math.min(own, 2) : Math.max(Math.min(own, 2), Math.min(2, 2048 / Math.max(w, h)))); renderer.setSize(w, h, false); draw(0);
  }
  function pace(ms: number) {
    if (ms > 100) return; sum += ms; if (++n < 60) return;
    const mean = sum / n; sum = n = 0;
    if (mean > 19 && level === 0) level = 1; else if (mean > 26 && level === 1) { level = 2; size(); } else if (mean < 10 && level === 1) level = 0;
  }

  /* with reduced motion he holds still, and only moves for as long as a move takes */
  const moving = () => visible && (!still || performance.now() < until);
  function loop(t: number) { raf = 0; const ms = Math.max(0, t - last); last = t; owed = Math.min(0.08, owed + ms / 1000); odd = !odd; if (!level || odd) { draw(owed); owed = 0; } pace(ms); wake(); }
  function wake() { if (!raf && moving()) raf = requestAnimationFrame(loop); }

  mixer.update(0); await renderer.compileAsync(scene, cam);
  const fit = new ResizeObserver(size); fit.observe(canvas); size();

  return {
    renderer, play, clips: gltf.animations.map((a) => a.name),
    get level() { return level; },
    get clip() { return clip; },
    get running() { return raf !== 0; },
    /** flames alight right now */
    get fire() { return flames.filter((f) => f.visible).length; },
    look(a: number, b: number) { tx = a; ty = b; },
    /** turn him by hand, in radians */
    turn(a: number, b: number) { yaw += a; pitch = Math.max(-0.5, Math.min(0.7, pitch + b)); if (!raf) draw(0); },
    face() { yaw = pitch = 0; if (!raf) draw(0); },
    /** one still moment of a move, for checking */
    at(name: string, t: number) { mixer.stopAllAction(); now = act[name]; clip = name; now.reset().setEffectiveWeight(1).play(); now.time = t; draw(0); },
    run(on: boolean) { visible = on; if (on) { if (level === 2) { level = 1; size(); } last = performance.now(); wake(); } else { cancelAnimationFrame(raf); raf = 0; } },
    stop() { visible = false; cancelAnimationFrame(raf); fit.disconnect(); renderer.dispose(); },
  };
}

/** What a click brings out, in turn. The blue fire only comes with Slash, Focus and Punch. */
const TURNS = ['Wave', 'Wow', 'Slash', 'Wink', 'Focus', 'Throw', 'Punch', 'Flip', 'Bow'];

/** One Kuro for the whole page: his canvas moves to whichever box is in view, he looks where the mouse goes, and waves when he gets there.
    ponytail: two boxes on screen at once would leave one empty; they are three screens apart. */
export async function startKuro(boxes: HTMLElement[], glb: ArrayBuffer, fires: string[]) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, canvas = boxes[0].querySelector('canvas')!, kuro = await createKuro(canvas, glb, { still, span: 13.4, fires });
  let turn = 0; const seen = new Set<Element>(), met = new Set<Element>();
  for (const b of boxes) b.querySelector('button')!.addEventListener('click', () => { if (kuro.play(TURNS[turn % TURNS.length])) turn++; });
  if (!still) {
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') kuro.look(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => kuro.look(0, 0));
  }
  const watch = new IntersectionObserver((es) => {
    for (const { target: b, isIntersecting: on, intersectionRatio: much } of es) {
      if (!on) { seen.delete(b); met.delete(b); continue; }
      if (!seen.has(b)) { seen.add(b); if (canvas.parentElement !== b) { b.prepend(canvas); kuro.turn(0, 0); } }
      if (much >= 0.5 && !met.has(b)) { met.add(b); if (!still) setTimeout(() => { if (met.has(b)) kuro.play('Wave'); }, 500); }
    }
    kuro.run(seen.size > 0);
  }, { threshold: [0, 0.5] });
  for (const b of boxes) { b.classList.add('is-3d'); watch.observe(b); }
  if (import.meta.env.DEV) Object.assign(window, { __kuro: kuro });
}
