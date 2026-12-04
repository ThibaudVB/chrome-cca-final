// Champ raymarché plein écran : chrome liquide (metaballs) ⇄ formation cristalline.
// WebGL2 pur, rendu en résolution réduite, réfléchit la texture chrome de la DA CHROME.

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;
uniform float uTime, uMorph, uPulse, uGlow, uCycle, uAlpha, uZoom, uVel;
uniform vec2 uMouse, uShift;
uniform sampler2D uEnv;

#define PI 3.14159265

mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }

float sdHex(vec3 p, float r, float h){
  const vec3 k = vec3(-0.8660254, 0.5, 0.57735);
  p = abs(p);
  p.xz -= 2. * min(dot(k.xy, p.xz), 0.) * k.xy;
  vec2 d = vec2(length(p.xz - vec2(clamp(p.x, -k.z * r, k.z * r), r)) * sign(p.z - r), p.y - h);
  return min(max(d.x, d.y), 0.) + length(max(d, 0.));
}
float crystal(vec3 p, float r, float h){
  float d = sdHex(p, r, h);
  float tip = (p.y - h * .62) * .55 + length(p.xz) * .9 - r * .35;
  return max(d, tip);
}

float metaballs(vec3 p){
  float t = uTime * .35;
  // le curseur n'arrache jamais une goutte : il tire un lobe qui reste soudé à la masse,
  // s'étire vers lui puis se rétracte quand il s'éloigne
  vec2 m = (uMouse * vec2(2.4, 1.5) - uShift) / uZoom;
  float L = length(m);
  vec2 dir = m / max(L, 1e-3);
  float pull = smoothstep(3.4, .4, L);
  float reach = min(L, .55 + .5 * pull);
  float d = length(p - vec3(dir * reach, .35)) - (.26 + .16 * pull);
  d = smin(d, length(p - vec3(dir * reach * .5, .2)) - .3, .5);
  for (int i = 0; i < 6; i++){
    float fi = float(i);
    vec3 c = vec3(sin(t * (.7 + fi * .13) + fi * 1.7) * .85,
                  cos(t * (.9 + fi * .11) + fi * 2.3) * .6,
                  sin(t * (.5 + fi * .17) + fi) * .45);
    d = smin(d, length(p - c) - (.4 + .1 * sin(fi * 3.1 + t)), .6);
  }
  // étoile à quatre branches, signature CHROME, enfouie dans le métal
  vec3 q = p; q.xz *= rot(t * .6);
  // étoile concave à quatre branches (astroïde), comme l'étoile chrome de la DA
  vec2 a2 = abs(q.xy) + .0001;
  float star = (sqrt(a2.x) + sqrt(a2.y) - 1.05) * .28;
  star = max(star, abs(q.z) - .07 - .12 * max(0., 1. - length(q.xy)));
  return smin(d, star, .38);
}

float crystals(vec3 p){
  p.y += .55;
  vec3 q = p; q.xz *= rot(uTime * .05);
  float d = crystal(q, .34, 1.25);
  vec3 a = q - vec3(.55, -.15, .1);  a.xy *= rot(-.42); d = min(d, crystal(a, .24, .95));
  vec3 b = q - vec3(-.5, -.2, -.15); b.xy *= rot(.38);  b.yz *= rot(.15); d = min(d, crystal(b, .2, .8));
  vec3 c = q - vec3(.15, -.3, -.55); c.zy *= rot(-.35); d = min(d, crystal(c, .16, .6));
  vec3 e = q - vec3(-.25, -.35, .5);  e.xy *= rot(.7);   d = min(d, crystal(e, .13, .5));
  return d;
}

float map(vec3 p){
  p.xy -= uShift;
  p /= uZoom;
  // inertie du liquide : la vitesse de défilement fait onduler et traîner la masse
  p.y += uVel * (.18 + .12 * sin(p.x * 2.1 + uTime * 3.));
  p.x += uVel * .08 * sin(p.y * 3. + uTime * 2.);
  float a = uMorph < .999 ? metaballs(p) : 1e3;
  float b = uMorph > .001 ? crystals(p) : 1e3;
  return mix(a, b, smoothstep(0., 1., uMorph)) * uZoom;
}

vec3 normal(vec3 p){
  const vec2 e = vec2(.0015, -.0015);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

vec3 env(vec3 r){
  vec2 uv = vec2(atan(r.z, r.x) / (2. * PI) + .5, asin(clamp(r.y, -1., 1.)) / PI + .5);
  vec3 c = texture(uEnv, uv).rgb;
  return pow(c, vec3(1.25)) * 1.25;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec3 ro = vec3(0., 0., 6.4);
  vec3 rd = normalize(vec3(uv, -1.7));
  ro.xy += uMouse * vec2(.12, .08);

  float t = 0., d, glow = 0., minD = 1e3;
  bool hit = false;
  for (int i = 0; i < 128; i++){
    vec3 p = ro + rd * t;
    d = map(p);
    minD = min(minD, d);
    glow += exp(-d * 9.) * .02;
    if (d < .0015 * t) { hit = true; break; }
    t += d * .8;
    if (t > 12.) break;
  }

  float beat = pow(.5 + .5 * sin(uTime * 2. * PI / uCycle), 6.);
  vec3 green = mix(vec3(.36, 1., .69), vec3(.5, .96, 1.), .5 + .5 * sin(uTime * .3));
  vec3 col = vec3(0.); float a = 0.;

  if (hit){
    vec3 p = ro + rd * t;
    vec3 n = normal(p);
    vec3 r = reflect(rd, n);
    float fr = pow(1. - max(dot(n, -rd), 0.), 3.);
    vec3 chrome = env(r) * (.65 + .55 * fr);
    chrome += pow(max(dot(r, normalize(vec3(.4, .8, .6))), 0.), 40.) * 1.2;
    // cristal : verre émissif, cœur lumineux pulsé
    vec3 refr = refract(rd, n, .7);
    float inner = pow(max(dot(refr, -n), 0.), 2.);
    vec3 cr = env(r) * .35 + green * (.35 + inner * .9) * (.55 + beat * 1.2 + uPulse * 2.) + fr * vec3(.8, 1., .95);
    col = mix(chrome, cr, smoothstep(.2, .9, uMorph));
    a = 1.;
  }
  // lumière du cristal uniquement : le chrome n'a pas de halo
  float g = glow * smoothstep(.3, 1., uMorph) * (.6 + beat * 1.4 + uPulse * 3.) * uGlow;
  col += green * g;
  a = max(a, clamp(g, 0., 1.));
  // compression douce des hautes lumières du cristal : il pulse sans jamais brûler au blanc
  col = mix(col, 1. - exp(-col * 1.15), smoothstep(.3, 1., uMorph));
  // vignettage et fondu
  col *= 1. - .25 * dot(uv, uv);
  o = vec4(col * uAlpha, a * uAlpha);
}`;

export class Field {
  constructor(canvas, { envSrc, scale = 0.6 } = {}) {
    this.canvas = canvas;
    this.scale = scale;
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'high-performance' });
    this.ok = !!gl;
    if (!gl) return;
    this.gl = gl;
    this.state = { morph: 0, pulse: 0, glow: 1, cycle: 47, alpha: 1, shiftX: 0, shiftY: 0, zoom: 1 };
    this.vel = 0; this.velT = 0;
    this.target = { ...this.state };
    this.mouse = [0, 0];
    this.mouseT = [0, 0];
    this.running = true;
    this.t0 = performance.now();

    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    this.prog = prog;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.u = {};
    for (const n of ['uRes', 'uTime', 'uMorph', 'uPulse', 'uGlow', 'uCycle', 'uAlpha', 'uZoom', 'uVel', 'uMouse', 'uShift', 'uEnv'])
      this.u[n] = gl.getUniformLocation(prog, n);

    // texture d'environnement : chrome liquide de la planche DA
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([180, 185, 190, 255]));
    this.envReady = new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        res();
      };
      img.onerror = res;
      img.src = envSrc;
    });
    gl.uniform1i(this.u.uEnv, 0);

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    window.addEventListener('pointermove', (e) => {
      this.mouseT = [(e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1)];
    }, { passive: true });
    this.resize();
  }

  resize() {
    if (!this.ok) return;
    const big = innerWidth * innerHeight > 1600 * 900;
    const s = Math.min(devicePixelRatio, 2) * this.scale * (big ? 0.8 : 1);
    this.canvas.width = Math.round(innerWidth * s);
    this.canvas.height = Math.round(innerHeight * s);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  set(o) { Object.assign(this.target, o); }
  velocity(v) { this.velT = Math.max(-1, Math.min(1, v / 60)); }
  pulse(v = 1) { this.state.pulse = Math.max(this.state.pulse, v); }

  frame(now) {
    if (!this.ok || !this.running) return;
    const { gl, u, state: s, target: t } = this;
    const k = 0.06;
    for (const key of ['morph', 'glow', 'alpha', 'shiftX', 'shiftY', 'cycle', 'zoom']) s[key] += (t[key] - s[key]) * k;
    s.pulse *= 0.94;
    this.mouse[0] += (this.mouseT[0] - this.mouse[0]) * 0.05;
    this.mouse[1] += (this.mouseT[1] - this.mouse[1]) * 0.05;
    if (s.alpha < 0.005) {
      if (!this.cleared) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.cleared = true; }
      return;
    }
    this.cleared = false;
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.uTime, (now - this.t0) / 1000);
    gl.uniform1f(u.uMorph, s.morph);
    gl.uniform1f(u.uPulse, s.pulse);
    gl.uniform1f(u.uGlow, s.glow);
    gl.uniform1f(u.uCycle, s.cycle);
    gl.uniform1f(u.uAlpha, s.alpha);
    gl.uniform1f(u.uZoom, s.zoom);
    this.vel += (this.velT - this.vel) * 0.08;
    this.velT *= 0.93;
    gl.uniform1f(u.uVel, this.vel);
    gl.uniform2f(u.uMouse, this.mouse[0], this.mouse[1]);
    gl.uniform2f(u.uShift, s.shiftX, s.shiftY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
