import * as THREE from 'three';
import { DOCK } from './card';

/* ---------------------------------------------------------------- contract */
export interface Shot { pos: THREE.Vector3; look: THREE.Vector3 }
export interface Hotspot {
  id: string;
  label: string;
  /** corners (top left, bottom right) of the screen the portfolio sits on */
  screen?: [THREE.Vector3, THREE.Vector3];
  /** no dot until hovered or focused */
  quiet?: boolean;
  group: THREE.Group;
  /** where the dot sits */
  anchor: THREE.Vector3;
  shot?: Shot;
  /** toggles and toys: run instead of moving the camera */
  act?(): void;
  /** eased 0..1 while this hotspot is open, driven by the engine */
  k: number;
}
export interface Rig { pos: THREE.Vector3; /** heading at the start, and on a portrait screen */ yaw: number; tall: number; /** widest view across, in degrees */ wide: number; pitch: [number, number, number]; fov: number }
export interface Room {
  scene: THREE.Scene;
  rig: Rig;
  hotspots: Hotspot[];
  update(t: number, dt: number): void;
  /** the camera is set: lay the glitch lines over this picture */
  place(cam: THREE.PerspectiveCamera, dt: number): void;
}

const imgs = new Map<string, Promise<HTMLImageElement | null>>();
export const image = (src: string) => {
  if (!src) return Promise.resolve(null);
  let p = imgs.get(src);
  if (!p) imgs.set(src, (p = new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; })));
  return p;
};
const cover = (g: CanvasRenderingContext2D, im: HTMLImageElement, x: number, y: number, w: number, h: number) => {
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, x + (w - iw) / 2, y + (h - ih) * 0.08, iw, ih); g.restore();
};


/** The laptop's desktop: a live wallpaper and a dock, where the open panel puts its own (rooms.css .card--screen; none on upright phones).
    The motion follows the owner's Wallpaper Engine scene: dark flakes drifting down with a sway, and shreds of
    smoke blown along both swords. It all happens in the shader, in the scene's own 1920 x 1080 units. */
export function projectDesk(w = 1600, h = 900) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d')!, map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; g.fillStyle = '#6f6f6f'; g.fillRect(0, 0, w, h);
  const items = innerWidth > innerHeight ? DOCK : [], n = items.length, bw = n * 84 + (n - 1) * 12 + 20, x0 = (1280 - bw) / 2, y0 = 720 - 24 - 72;
  void Promise.all(['assets/images/wallpaper.webp', ...items.map((d) => d.img ?? '')].map(image)).then(([wall, ...pics]) => {
    if (wall) cover(g, wall, 0, 0, w, h);
    g.scale(w / 1280, h / 720); g.fillStyle = 'rgba(16,17,19,.78)'; g.beginPath(); if (n) g.roundRect(x0, y0, bw, 72, 20); g.fill();
    pics.forEach((im, i) => {
      const x = x0 + 10 + i * 96, y = y0 + 10; g.save(); g.beginPath(); g.roundRect(x, y, 84, 52, 10); g.clip();
      const d = items[i]; g.fillStyle = '#2f3339'; g.fillRect(x, y, 84, 52);
      if (im) cover(g, im, x, y, 84, 52);
      else if (d.logo) { g.translate(x + 42 - 15, y + 13); g.scale(30 / 344, 30 / 344); g.translate(-333, -220); g.fillStyle = '#f2f3f5'; g.fill(new Path2D(d.logo[0])); g.fillStyle = '#ea3625'; g.fill(new Path2D(d.logo[1])); }
      else { g.translate(x + 30, y + 14); g.strokeStyle = '#f2f3f5'; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d.icon)); }
      g.restore();
    });
    map.needsUpdate = true;
  });
  const t = { value: 0 }, dim = { value: 0.95 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, t, dim },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D map; uniform float t, dim;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      float smoke(vec2 p, vec2 at, float a){
        p -= at; p = vec2(cos(a) * p.x + sin(a) * p.y, cos(a) * p.y - sin(a) * p.x); float far = smoothstep(350., -650., p.x), wide = mix(13., 62., far);
        p.y += sin(p.x * .009 + t * 2.6) * wide * .35 - far * 6.;
        float e = smoothstep(390., 120., p.x) * smoothstep(-760., -240., p.x) * exp(-p.y * p.y / (wide * wide)); if (e < .02) return 0.;
        float s = n(vec2(p.x * .034 + t * 9.4, p.y * .30)) * .6 + n(vec2(p.x * .085 + t * 21., p.y * .62 + 7.)) * .4;
        return min(1., e * 1.5) * smoothstep(.30, .60, s); }
      float flakes(vec2 p, float size, vec2 v, float k){
        p -= v * t; vec2 c = floor(p / size); float r = h(c + k); if (r > .62) return 0.;
        vec2 at = (c + .3 + .4 * vec2(h(c + k + 3.1), h(c + k + 5.7))) * size; float ph = r * 40.; at += vec2(sin(t * .9 + ph), .5 * cos(t * .9 + ph)) * size * .16;
        float d = 1.4 + 4.4 * r * r * 2.6; return smoothstep(d, d * .35, distance(p, at)) * (.45 + .5 * h(c + k + 9.)); }
      void main(){
        vec3 c = texture2D(map, vUv).rgb; vec2 p = vUv * vec2(1920., 1080.), q = abs(vUv * vec2(1280., 720.) - vec2(640., 60.));
        if (q.x > ${(bw / 2).toFixed(1)} || q.y > 36.) {
          c = mix(c, vec3(.022), .9 * max(smoke(p, vec2(819., 212.), .21), smoke(p, vec2(1038., 115.), .346)));
          c = mix(c, vec3(.012), max(flakes(p, 210., vec2(-17., -58.), 1.), max(flakes(p, 160., vec2(-26., -72.), 20.), flakes(p, 260., vec2(-34., -88.), 40.))));
        }
        gl_FragColor = vec4(c * dim, 1.);\n#include <colorspace_fragment>\n}`,
  });
  return { mat, dim, update(s: number) { t.value = s % 3600; } };
}

/** Floating dust: a handful of points drifting in a box. */
export function dust(n: number, box: THREE.Vector3, at: THREE.Vector3, color: string, size = 0.018, k = 0.5) {
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, b: { value: box }, c: { value: new THREE.Color(color) }, s: { value: size }, k: { value: k }, h: { value: 900 } },
    vertexShader: 'uniform float t,s,h; uniform vec3 b; varying float a; void main(){ vec3 q = fract(position + vec3(sin(t*.07+position.y*9.)*.05, t*(.006+position.x*.01), cos(t*.06+position.x*8.)*.05)); a = sin(q.y*3.1416)*(.5+.5*sin(t*1.3+position.x*60.)); vec4 p = modelViewMatrix*vec4((q-.5)*b,1.); gl_PointSize = s*h/-p.z; gl_Position = projectionMatrix*p; }',
    fragmentShader: 'uniform vec3 c; uniform float k; varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(c, smoothstep(.5,.1,d)*a*k); }',
  });
  const o = new THREE.Points(g, m); o.position.copy(at); o.frustumCulled = false;
  return Object.assign(o, { tick: (t: number) => { m.uniforms.t.value = t; } });
}
