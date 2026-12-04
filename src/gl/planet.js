// Kepler-452c en temps réel : textures de la photothèque Blender de la cellule,
// projection triplanaire, terminateur doux et atmosphère dorée comme dans les rendus.
import * as THREE from 'three';

const vert = /* glsl */ `
varying vec3 vPos; varying vec3 vN; varying vec3 vWorldN; varying vec3 vView;
void main(){
  vPos = position; vN = normal;
  vec4 wp = modelMatrix * vec4(position, 1.);
  vWorldN = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const frag = /* glsl */ `
uniform sampler2D uA, uB; uniform vec3 uSun; uniform float uTime, uMarker;
varying vec3 vPos; varying vec3 vN; varying vec3 vWorldN; varying vec3 vView;
vec3 tri(sampler2D t, vec3 p, vec3 n, float s){
  vec3 w = pow(abs(n), vec3(4.)); w /= dot(w, vec3(1.));
  return texture2D(t, p.yz * s).rgb * w.x + texture2D(t, p.zx * s).rgb * w.y + texture2D(t, p.xy * s).rgb * w.z;
}
float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float noise(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main(){
  vec3 n = normalize(vN);
  vec3 a = tri(uA, vPos, n, .55);
  vec3 b = tri(uB, vPos * 1.3 + 2., n, .5);
  float m = smoothstep(.35, .7, noise(vPos * 2.2) * .7 + noise(vPos * 6.) * .3);
  vec3 alb = mix(a, b, m * .6);
  alb = pow(alb, vec3(1.1)) * 1.15;
  vec3 N = normalize(vWorldN);
  float d = dot(N, normalize(uSun));
  float day = smoothstep(-.18, .45, d);
  float rim = pow(1. - max(dot(N, vView), 0.), 2.5);
  vec3 col = alb * day + vec3(.79, .81, .85) * rim * smoothstep(-.2, .5, d) * .55;
  col += alb * .02;
  // vallée d'Aurélia : la source du signal (secteur 07), visible quand uMarker > 0
  vec3 valley = normalize(vec3(.35, .25, .9));
  float v = smoothstep(.9985, 1., dot(normalize(vPos), valley));
  float ping = .5 + .5 * sin(uTime * 4.);
  col += vec3(.36, 1., .69) * v * uMarker * (1.5 + ping);
  gl_FragColor = vec4(col, 1.);
}`;

const atmoFrag = /* glsl */ `
uniform vec3 uSun; varying vec3 vWorldN; varying vec3 vView;
void main(){
  vec3 N = normalize(vWorldN);
  // limbe argent très fin, sans halo : juste la tranche éclairée de l'atmosphère
  float f = pow(smoothstep(0., .3, -dot(N, vView)), 5.);
  float l = smoothstep(-.2, .7, dot(N, normalize(uSun)));
  gl_FragColor = vec4(vec3(.79, .81, .85) * f * l * .7, f * l * .7);
}`;

export class Planet {
  constructor(canvas, { surface, fractures }) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    this.camera.position.set(0, 0, 9);

    const loader = new THREE.TextureLoader();
    const tex = (src) => {
      const t = loader.load(src);
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    this.uniforms = {
      uA: { value: tex(surface) }, uB: { value: tex(fractures) },
      uSun: { value: new THREE.Vector3(-1, 0.35, 0.6) }, uTime: { value: 0 }, uMarker: { value: 0 },
    };
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.globe = new THREE.Mesh(new THREE.SphereGeometry(1.6, 160, 120),
      new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vert, fragmentShader: frag }));
    this.group.add(this.globe);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.66, 96, 64),
      new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vert, fragmentShader: atmoFrag, transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false }));
    this.group.add(atmo);

    // champ d'étoiles
    const N = 2400, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(40 + Math.random() * 40);
      pos.set([v.x, v.y, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdce1e7, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.8 }));
    this.scene.add(this.stars);

    // traînées de vitesse : chaque étoile s'étire vers l'extérieur quand on défile vite (saut en vitesse lumière)
    const M = 900, lp = new Float32Array(M * 6), le = new Float32Array(M * 2);
    for (let i = 0; i < M; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(14 + Math.random() * 30);
      if (v.z > 4) v.z *= -1;
      lp.set([v.x, v.y, v.z, v.x, v.y, v.z], i * 6);
      le.set([0, 1], i * 2);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    lg.setAttribute('aEnd', new THREE.BufferAttribute(le, 1));
    this.warpU = { uStretch: { value: 0 } };
    this.streaks = new THREE.LineSegments(lg, new THREE.ShaderMaterial({
      uniforms: this.warpU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aEnd; uniform float uStretch; varying float vA; void main(){ vec3 p = position; p.xy *= 1. + aEnd * uStretch * .9; p.z += aEnd * uStretch * 6.; vA = mix(.9, 0., aEnd); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
      fragmentShader: 'uniform float uStretch; varying float vA; void main(){ gl_FragColor = vec4(vec3(.86,.88,.91), vA * min(1., uStretch * 3.)); }',
    }));
    this.scene.add(this.streaks);
    this.warp = 0; this.warpT = 0;
    this._v = new THREE.Vector3();

    this.rot = { x: 0.25, y: -0.6, vx: 0, vy: 0.0012 };
    this.target = { x: 1.4, y: 0, z: 0, marker: 0 };
    this.cur = { ...this.target };
    this.running = false;

    this.resize = this.resize.bind(this);
    addEventListener('resize', this.resize);
    this.resize();
  }

  bindDrag(el) {
    let down = false, lx = 0, ly = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a,button,figure,.doc,.orbit__fiche,.note')) return;
      down = true; lx = e.clientX; ly = e.clientY; el.setPointerCapture?.(e.pointerId);
      el.classList.add('is-dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!down) return;
      this.rot.vy = (e.clientX - lx) * 0.0006; this.rot.vx = (e.clientY - ly) * 0.0004;
      lx = e.clientX; ly = e.clientY;
    });
    const up = () => { down = false; el.classList.remove('is-dragging'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  set(o) { Object.assign(this.target, o); }
  velocity(v) { this.warpT = Math.min(1, Math.abs(v) / 45); }
  // position écran (px) et profondeur d'un point exprimé dans le repère de la planète (non tourné)
  project(x, y, z) {
    const v = this._v.set(x, y, z).add(this.group.position).project(this.camera);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.mobile = w < 900;
  }

  frame(now) {
    if (!this.running) return;
    const c = this.cur, t = this.target;
    for (const k of ['x', 'y', 'z', 'marker']) c[k] += (t[k] - c[k]) * 0.05;
    this.rot.y += this.rot.vy; this.rot.x += this.rot.vx;
    this.rot.vy += (0.0012 - this.rot.vy) * 0.02; this.rot.vx *= 0.94;
    this.rot.x = Math.max(-0.9, Math.min(0.9, this.rot.x));
    this.globe.rotation.set(this.rot.x, this.rot.y, 0);
    this.group.position.set(this.mobile ? 0 : c.x, this.mobile ? c.y - 0.6 : c.y, c.z);
    this.uniforms.uTime.value = now / 1000;
    this.uniforms.uMarker.value = c.marker;
    this.stars.rotation.y = now * 0.000004;
    this.warp += (this.warpT - this.warp) * 0.1; this.warpT *= 0.9;
    this.warpU.uStretch.value = this.warp;
    this.streaks.visible = this.warp > 0.01;
    this.renderer.render(this.scene, this.camera);
  }
}
