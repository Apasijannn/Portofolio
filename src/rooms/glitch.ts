import * as THREE from 'three';

/* Glitch lines: the room stays whole. Up to three spots at a time, far from each other and spread over
   walls, ceiling, floor, cabinet and screens, tear into a few thin lines, hold, and heal line by line.
   A strip redraws the room behind it in red and cream dots (TEAR, inside the room's own shaders);
   a bar is a plain thin line, all of them in one draw call. No extra pass, so it costs next to nothing. */

export const STRIPS = 6;
const BARS = 15;
/** strips as left, right, bottom, top, in drawing pixels, and the size of one dot */
export const tear = { uT: { value: Array.from({ length: STRIPS }, () => new THREE.Vector4(-1, -1, -1, -1)) }, uDot: { value: 6 } };
/** GLSL: vec3 torn(vec3 shown colour) */
export const TEAR = /* glsl */ `
  uniform vec4 uT[${STRIPS}]; uniform float uDot;
  vec3 torn(vec3 c){
    vec2 q = gl_FragCoord.xy; bool on = false;
    for (int i = 0; i < ${STRIPS}; i++) if (q.x > uT[i].x && q.x < uT[i].y && q.y > uT[i].z && q.y < uT[i].w) on = true;
    if (!on) return c;
    float l = max(c.r, max(c.g, c.b)); vec2 a = fract(mat2(.866, .5, -.5, .866) * q / uDot) - .5;
    vec3 r = mix(vec3(.045, .04, .05), vec3(.88, .07, .12), smoothstep(.035, .11, l));
    return mix(r, vec3(.96, .95, .90), smoothstep(-.06, .06, sqrt(clamp((l - .13) * 1.9, 0., 1.)) * .72 - (.72 - length(a)))); }`;

/** where a tear can happen: a point on a surface, and the size of its patch in a picture 675 high */
export interface Spot { at: THREE.Vector3; w: number; h: number; /** only from this close by */ near?: number }
interface Line { x: number; y: number; w: number; h: number; strip: boolean; c: THREE.Color; a: number }

const R = (a: number, b: number) => a + Math.random() * (b - a);
const one = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];
const INK = ['#f4f4f4', '#f4f4f4', '#e0121f', '#8a8a8a'].map((c) => new THREE.Color(c).convertLinearToSRGB());

function make({ w, h }: Spot): Line[] {
  const cy = R(-0.25, 0.25) * h, cx = R(-0.2, 0.2) * w;
  return Array.from({ length: Math.round(R(3, 6)) }, (_, i) => {
    const far = i ? -Math.log(1 - Math.random() * 0.92) * h * 0.22 * one([-1, 1]) : 0, strip = !i || (i === 1 && Math.random() < 0.6);
    return { x: cx + R(-0.22, 0.22) * w, y: Math.max(-h / 2, Math.min(h / 2, cy + far)), w: w * (i ? R(0.12, 0.6) : R(0.6, 1)), h: strip ? (i ? R(2, 5) : R(5, 10)) : one([1, 1.4, 2, 2.6]), strip, c: one(INK), a: R(0.45, 1) };
  });
}

export function glitch(spots: Spot[], still: boolean) {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 2, 1, 3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3));
  const box = new THREE.InstancedBufferAttribute(new Float32Array(BARS * 4), 4), ink = new THREE.InstancedBufferAttribute(new Float32Array(BARS * 4), 4);
  g.setAttribute('box', box); g.setAttribute('ink', ink); g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'attribute vec4 box, ink; varying vec4 vC; void main(){ vC = ink; gl_Position = vec4(box.xy + position.xy * box.zw, 0., 1.); }',
    fragmentShader: 'varying vec4 vC; void main(){ gl_FragColor = vC; }',
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.raycast = () => {};
  const slots = [0, 0.42, 0.84].map((t) => ({ next: t, spot: null as Spot | null, quick: 0, lines: [] as Line[] }));
  const at = spots.map(() => new THREE.Vector3());
  let clock = 0, first = true;

  /** a spot in view, away from the other two */
  const pick = () => {
    const taken = slots.flatMap((s) => (s.spot && s.lines.length ? [at[spots.indexOf(s.spot)]] : []));
    const ok = spots.filter((_, i) => at[i].z < 1 && Math.abs(at[i].x) < 0.92 && Math.abs(at[i].y) < 0.95 && taken.every((t) => Math.hypot(t.x - at[i].x, (t.y - at[i].y) * 0.8) > 0.45));
    return ok.length ? one(ok) : null;
  };
  return {
    mesh,
    /** W, H: drawing pixels */
    place(cam: THREE.PerspectiveCamera, dt: number, W: number, H: number) {
      spots.forEach((s, i) => { at[i].copy(s.at).project(cam); if (s.near && cam.position.distanceTo(s.at) > s.near) at[i].z = 2; });
      clock += dt;
      for (const s of slots) {
        if (still ? !first : clock < s.next) continue;
        if (!s.lines.length) { s.spot = pick(); if (!s.spot) { s.next = clock + 0.5; continue; } s.quick = Math.round(R(2, 4)); s.lines = make(s.spot); s.next = clock + 0.083; } // tears: two to four quick pictures
        else if (s.quick-- > 0) { s.lines = make(s.spot!); s.next = clock + (s.quick ? 0.083 : R(0.5, 1.5)); } // then it holds
        else { s.lines.splice(Math.floor(R(0, s.lines.length)), 1); s.next = clock + (s.lines.length ? R(0.05, 0.17) : R(0.4, 1.9)); } // and heals
      }
      first = false;
      const k = H / 675; let bars = 0, strips = 0;
      tear.uDot.value = 6 * k;
      for (const s of slots) {
        const c = s.lines.length ? at[spots.indexOf(s.spot!)] : null; if (!c || c.z > 1) continue;
        const px = (c.x * 0.5 + 0.5) * W, py = (c.y * 0.5 + 0.5) * H;
        for (const l of s.lines) {
          const x = px + (l.x - l.w / 2) * k, y = Math.round(py + l.y * k), w = l.w * k, h = Math.max(1, Math.round(l.h * k));
          if (l.strip) { if (strips < STRIPS) tear.uT.value[strips++].set(x, x + w, y, y + h); }
          else if (bars < BARS) { box.setXYZW(bars, (x / W) * 2 - 1, (y / H) * 2 - 1, (w / W) * 2, (h / H) * 2); ink.setXYZW(bars++, l.c.r, l.c.g, l.c.b, l.a); }
        }
      }
      while (strips < STRIPS) tear.uT.value[strips++].set(-1, -1, -1, -1);
      g.instanceCount = bars; mesh.visible = bars > 0; box.needsUpdate = ink.needsUpdate = true;
    },
  };
}
