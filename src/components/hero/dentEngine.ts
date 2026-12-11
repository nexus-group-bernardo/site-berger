/**
 * Abertura: uma porta amassada. Cada amassado é uma gaussiana negativa no
 * mapa de altura; o reflexo das barras de luz entorta em volta dele. Tocar
 * faz o amassado "estalar" de volta com uma pequena sobra (mola), como no
 * martelinho de ouro.
 */

const VERT = `attribute vec2 aPos; varying vec2 vUv;
void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.,1.); }`;

export const MAX_DENTS = 8;
const DEPTH = 0.075;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform vec4 uDents[${MAX_DENTS}]; // x, y (uv*aspect), raio, profundidade
uniform vec2 uPointer;
uniform float uHover;
uniform vec2 uTilt;
uniform float uTime;

float height(vec2 p){
  float h = -0.30*pow(p.y-0.55,2.0) - 0.05*pow(p.x-0.9,2.0);
  h += 0.012*smoothstep(0.585,0.6,p.y);
  for (int i=0;i<${MAX_DENTS};i++){
    vec4 d = uDents[i];
    vec2 q = p - d.xy;
    h -= d.w * exp(-dot(q,q)/(d.z*d.z));
  }
  return h;
}

float band(float x, float c, float w, float s){ return smoothstep(c-w-s,c-w+s,x)*(1.0-smoothstep(c+w-s,c+w+s,x)); }

void main(){
  float aspect = uRes.x/uRes.y;
  vec2 p = vec2(vUv.x*aspect, vUv.y);
  float e = 1.5/uRes.y;
  float hx = (height(p+vec2(e,0.))-height(p-vec2(e,0.)))/(2.0*e);
  float hy = (height(p+vec2(0.,e))-height(p-vec2(0.,e)))/(2.0*e);
  vec3 n = normalize(vec3(-hx, -hy, 1.0));
  vec3 P = vec3(p - vec2(aspect*0.5, 0.5), height(p));
  vec3 I = normalize(P - vec3(uTilt*0.3, 2.2));
  vec3 R = reflect(I, n);
  vec2 q = R.xy/max(R.z,0.3) + uTilt*0.4;

  float soft = 0.006;
  float span = smoothstep(-2.2,-1.8,q.x)*(1.0-smoothstep(1.8,2.2,q.x));
  float env = 0.015 + 0.04*smoothstep(-1.0,1.0,q.y);
  env += 2.6*band(q.y, 0.70, 0.030, soft)*span;
  env += 1.6*band(q.y, 0.30, 0.018, soft)*span;
  env += 1.1*band(q.y,-0.18, 0.014, soft)*span;
  env += 0.6*band(q.y,-0.62, 0.010, soft)*span;
  env += 0.7*band(q.x, 1.35, 0.05, soft)*band(q.y,0.0,1.2,0.05);
  vec3 col = vec3(0.012,0.012,0.014) + env*vec3(0.95,0.98,1.04);

  // amarelo da marca vazando de baixo, como luz de piso
  col += vec3(0.95,0.78,0.08)*0.10*band(q.y,-0.95,0.05,0.06)*span;

  // anel de mira no amassado sob o ponteiro
  vec2 pp = vec2(uPointer.x*aspect, uPointer.y);
  float ring = 0.0;
  for (int i=0;i<${MAX_DENTS};i++){
    vec4 d = uDents[i];
    if (d.w < 0.002) continue;
    float dist = length(p - d.xy);
    float near = 1.0 - smoothstep(d.z*1.2, d.z*1.8, length(pp - d.xy));
    float r = d.z*1.35 + 0.004*sin(uTime*4.0);
    ring += near*uHover*(1.0 - smoothstep(0.0, 0.0025, abs(dist - r)));
    // marca de giz da avaliação
    float tick = (1.0 - smoothstep(0.0, 0.002, abs(dist - d.z*1.6))) * step(0.5, fract(atan(p.y-d.y, p.x-d.x)*3.0/3.1416));
    ring += tick*0.35;
  }
  col += vec3(0.96,0.82,0.1)*ring;

  float vig = smoothstep(0.0,0.35,vUv.y)*0.6+0.4;
  col *= vig;
  col = col/(1.0+col*0.8);
  col = pow(col, vec3(0.88));
  gl_FragColor = vec4(col,1.0);
}`;

type Dent = { x: number; y: number; r: number; depth: number; v: number; target: number };

export class DentEngine {
  private gl: WebGLRenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private raf = 0;
  private last = 0;
  private start = performance.now();
  dents: Dent[] = [];
  pointer = { x: -1, y: -1, hover: 0 };
  tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  onFix?: (remaining: number) => void;
  private dentData = new Float32Array(MAX_DENTS * 4);

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) throw new Error("no-webgl");
    this.gl = gl;
    const mk = (t: number, src: string) => {
      const s = gl.createShader(t)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p);
    gl.useProgram(p);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ["uRes", "uDents", "uPointer", "uHover", "uTilt", "uTime"]) this.u[n] = gl.getUniformLocation(p, n);
  }

  layout(mobile: boolean) {
    const a = this.canvas.width / this.canvas.height;
    // posições em fração da largura/altura; ficam à direita no desktop, para não brigar com o título
    const spots = mobile
      ? [
          [0.22, 0.84, 0.05],
          [0.62, 0.8, 0.065],
          [0.84, 0.88, 0.04],
          [0.82, 0.66, 0.05],
          [0.42, 0.7, 0.04],
        ]
      : [
          [0.6, 0.86, 0.05],
          [0.76, 0.74, 0.075],
          [0.9, 0.86, 0.045],
          [0.88, 0.56, 0.055],
          [0.67, 0.6, 0.04],
          [0.48, 0.8, 0.04],
        ];
    this.dents = spots.map(([x, y, r]) => ({ x: x * a, y, r, depth: r * DEPTH, v: 0, target: r * DEPTH }));
  }

  /** Conserta o amassado mais próximo de (u,v) em uv; devolve se acertou. */
  hit(u: number, v: number) {
    const a = this.canvas.width / this.canvas.height;
    const px = u * a;
    let best = -1,
      bd = Infinity;
    this.dents.forEach((d, i) => {
      if (d.target === 0) return;
      const dist = Math.hypot(px - d.x, v - d.y);
      if (dist < d.r * 1.8 && dist < bd) {
        bd = dist;
        best = i;
      }
    });
    if (best < 0) return false;
    const d = this.dents[best];
    d.target = 0;
    d.v = -d.depth * 9; // impulso: estala para fora
    this.onFix?.(this.remaining());
    return true;
  }

  remaining() {
    return this.dents.filter((d) => d.target > 0).length;
  }

  reset() {
    this.dents.forEach((d) => {
      d.target = d.r * DEPTH;
    });
    this.onFix?.(this.remaining());
  }

  resize(w: number, h: number, dpr: number) {
    const d = Math.min(dpr, 1.5);
    this.canvas.width = Math.max(2, Math.round(w * d));
    this.canvas.height = Math.max(2, Math.round(h * d));
  }

  private visible = false;
  private idleFrames = 0;

  /** Pede quadros até a cena assentar (molas paradas, reflexo parado). */
  wake() {
    this.idleFrames = 0;
    if (this.visible && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  private tick = (now: number) => {
    const dt = Math.min(0.04, (now - this.last) / 1000);
    this.last = now;
    const gl = this.gl;
    let moving = this.pointer.hover > 0;
    // mola amortecida: chega ao alvo com uma sobra pequena
    this.dents.forEach((d, i) => {
      const k = 160,
        c = 14;
      const acc = -k * (d.depth - d.target) - c * d.v;
      d.v += acc * dt;
      d.depth += d.v * dt;
      if (Math.abs(d.v) > 1e-4 || Math.abs(d.depth - d.target) > 1e-4) moving = true;
      this.dentData.set([d.x, d.y, d.r, d.depth], i * 4);
    });
    for (let i = this.dents.length; i < MAX_DENTS; i++) this.dentData.set([0, 0, 1, 0], i * 4);
    const t = this.tilt;
    t.x += (t.tx - t.x) * Math.min(1, dt * 4);
    t.y += (t.ty - t.y) * Math.min(1, dt * 4);
    if (Math.abs(t.tx - t.x) > 1e-3 || Math.abs(t.ty - t.y) > 1e-3) moving = true;

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform4fv(this.u.uDents, this.dentData);
    gl.uniform2f(this.u.uPointer, this.pointer.x, this.pointer.y);
    gl.uniform1f(this.u.uHover, this.pointer.hover);
    gl.uniform2f(this.u.uTilt, t.x, t.y);
    gl.uniform1f(this.u.uTime, (now - this.start) / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.idleFrames = moving ? 0 : this.idleFrames + 1;
    // depois de alguns quadros parados, dorme até o próximo toque/movimento
    this.raf = this.idleFrames > 3 ? 0 : requestAnimationFrame(this.tick);
  };

  play() {
    this.visible = true;
    this.wake();
  }
  pause() {
    this.visible = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
