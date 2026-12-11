/**
 * Motor do polimento: WebGL 1 puro (sem three.js) para pesar poucos KB.
 *
 * Estado: uma grade de "quanto já foi polido" (0..1) por célula. A grade vira
 * textura e o shader decide, pixel a pixel, quanto de risco, névoa e
 * micro-risco circular (holograma) ainda aparece, e quão nítido é o reflexo
 * das barras de luz da cabine.
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.0,1.0); }
`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMask;
uniform sampler2D uScratch;
uniform vec3 uPaint;
uniform float uMetal;
uniform vec2 uRes;
uniform vec2 uTilt;
uniform vec2 uPointer;
uniform float uDown;
uniform float uTime;
uniform float uCeleb;
uniform float uPadR;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y);
}

// Altura do painel: porta levemente convexa com um vinco (linha de caráter)
float panelH(vec2 uv){
  float h = -0.42*pow(uv.y-0.5,2.0) - 0.10*pow(uv.x-0.5,2.0);
  h += 0.010*smoothstep(0.655,0.675,uv.y);
  h -= 0.004*smoothstep(0.30,0.33,uv.y)*(1.0-smoothstep(0.33,0.36,uv.y));
  return h;
}

float band(float x, float c, float w, float soft){
  return smoothstep(c-w-soft, c-w+soft, x) * (1.0 - smoothstep(c+w-soft, c+w+soft, x));
}

// Cabine de inspeção: barras de LED horizontais + um softbox vertical
vec3 env(vec3 R, float rough){
  vec2 q = R.xy / max(R.z, 0.25) + uTilt*0.55;
  float soft = 0.004 + rough*0.22;
  float k = 1.0 - 0.55*rough;
  float e = 0.012 + 0.035*smoothstep(-1.2, 0.8, q.y) + 0.05*exp(-pow((q.y+0.95)/0.25,2.0));
  float span = smoothstep(-1.6,-1.25,q.x)*(1.0-smoothstep(1.25,1.6,q.x));
  e += 2.4*k*band(q.y, 0.62, 0.035, soft)*span;
  e += 1.7*k*band(q.y, 0.18, 0.022, soft)*span;
  e += 1.1*k*band(q.y,-0.42, 0.018, soft)*span;
  e += 0.9*k*band(q.x, 0.95, 0.06, soft)*band(q.y,0.1,0.9,soft+0.05);
  e += 0.35*k*band(q.x,-1.05, 0.03, soft)*band(q.y,0.0,1.2,soft+0.05);
  return vec3(e)*vec3(0.94,0.98,1.06);
}

void main(){
  vec2 uv = vUv;
  float aspect = uRes.x/uRes.y;
  vec2 px = 1.0/uRes;

  float m = texture2D(uMask, uv).r;
  vec3 sc = texture2D(uScratch, uv).rgb;

  // Risco some conforme o polimento passa da profundidade dele
  float depth = sc.g;
  float vis = 1.0 - smoothstep(depth*0.75-0.05, depth*0.75+0.25, m);
  float sx = texture2D(uScratch, uv+vec2(px.x*1.5,0.)).r - texture2D(uScratch, uv-vec2(px.x*1.5,0.)).r;
  float sy = texture2D(uScratch, uv+vec2(0.,px.y*1.5)).r - texture2D(uScratch, uv-vec2(0.,px.y*1.5)).r;

  // Normal do painel
  float e = 0.002;
  float hx = (panelH(uv+vec2(e,0.))-panelH(uv-vec2(e,0.)))/(2.0*e);
  float hy = (panelH(uv+vec2(0.,e))-panelH(uv-vec2(0.,e)))/(2.0*e);
  vec3 n = normalize(vec3(-hx*aspect*0.9, -hy*0.9, 1.0));
  n.xy += vec2(sx, sy)*0.45*vis;
  // casca de laranja e névoa da pintura sem polimento
  vec2 ou = uv*vec2(aspect,1.0);
  vec2 orange = vec2(noise(ou*55.0), noise(ou*55.0+17.3)) - 0.5 + 0.5*(vec2(noise(ou*120.0+5.1), noise(ou*120.0+9.7)) - 0.5);
  n.xy += orange*0.035*(1.0-m);
  n = normalize(n);

  vec3 P = vec3((uv-0.5)*vec2(aspect,1.0), panelH(uv));
  vec3 eye = vec3(uTilt*0.25, 2.4);
  vec3 I = normalize(P-eye);
  vec3 R = reflect(I, n); // aponta de volta para o lado do observador, onde estão as luzes

  float rough = mix(0.30, 0.0, smoothstep(0.0,1.0,m));
  vec3 refl = env(R, rough);

  // Cor da pintura (difuso) com luz de cima
  float lam = 0.35 + 0.65*clamp(dot(n, normalize(vec3(0.0,0.7,0.7))),0.0,1.0);
  vec3 base = uPaint*uPaint*lam*0.85;
  // metálico: brilho de flocos
  float fl = hash(floor(uv*uRes/1.6) + floor(uTilt*20.0));
  base += uMetal*smoothstep(0.985,1.0,fl)*0.35*(0.4+uPaint);

  float F = 0.04 + 0.96*pow(1.0-abs(dot(-I,n)),5.0);
  vec3 col = base + refl*(0.55+0.45*F);

  // névoa leitosa + riscos que pegam luz
  col += vec3(0.05)*(1.0-m);
  col += vec3(0.30)*sc.r*vis*(0.45+0.55*smoothstep(0.0,0.4,length(refl)));

  // hologramas: micro-riscos circulares onde está meio polido
  vec2 d = (uv-0.5)*vec2(aspect,1.0) - vec2(0.25, 0.2) - uTilt*0.15;
  float r = length(d);
  float a = atan(d.y, d.x);
  float holo = smoothstep(0.7, 1.0, noise(vec2(r*240.0, a*1.5 + noise(uv*7.0)*3.0)));
  holo *= smoothstep(0.45, 0.85, noise(uv*vec2(aspect,1.0)*5.0 + 3.0));
  float half_ = clamp(m*(1.0-m)*4.0, 0.0, 1.0);
  vec3 rainbow = 0.5+0.5*cos(6.2831*(r*3.0+vec3(0.0,0.33,0.67)));
  col += holo*half_*0.12*mix(vec3(1.0), rainbow, 0.6)*(0.3+0.7*smoothstep(0.0,0.5,length(refl)+0.2));

  // composto úmido sob a boina
  vec2 pd = (uv-uPointer)*vec2(aspect,1.0);
  float pr = length(pd);
  float film = uDown*(1.0-smoothstep(uPadR*0.85, uPadR*1.25, pr));
  float streak = 0.5+0.5*sin(atan(pd.y,pd.x)*18.0 - uTime*38.0 + pr*80.0);
  col = mix(col, col*0.8+vec3(0.10)*(0.6+0.4*streak), film*0.5);

  // comemoração: faixa de luz varrendo o espelho
  float sweep = exp(-pow((uv.x + uv.y*0.4 - (uCeleb*2.2-0.5))/0.06, 2.0));
  col += vec3(1.0,0.95,0.7)*sweep*step(0.001,uCeleb)*(1.0-uCeleb)*1.4;

  // borda escurecida como canto de painel
  float vig = smoothstep(0.0,0.08,uv.x)*smoothstep(1.0,0.92,uv.x)*smoothstep(0.0,0.08,uv.y)*smoothstep(1.0,0.92,uv.y);
  col *= 0.55+0.45*vig;

  col = col/(1.0+col*0.85);
  col = pow(col, vec3(0.86));
  gl_FragColor = vec4(col, 1.0);
}
`;

export const GW = 96;
export const GH = 60;

export type EngineCallbacks = {
  onProgress?: (pct: number) => void;
  onComplete?: () => void;
};

function makeScratchCanvas(seed: number, aspect: number) {
  const w = aspect >= 1 ? 1024 : Math.round(1024 * aspect);
  const h = aspect >= 1 ? Math.round(1024 / aspect) : 1024;
  const area = (w * h) / (1024 * 640);
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = "round";
  // R = intensidade, G = profundidade (precisa de mais polimento)
  const line = (depth: number, alpha: number, width: number, draw: () => void) => {
    ctx.strokeStyle = `rgba(255,${Math.round(depth * 255)},0,${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    draw();
    ctx.stroke();
  };
  const dom = rnd() * Math.PI;
  // riscos finos de lavagem
  for (let i = 0; i < Math.round(150 * area); i++) {
    const x = rnd() * w,
      y = rnd() * h,
      ang = dom + (rnd() - 0.5) * 0.9,
      len = 20 + rnd() * 200;
    line(0.15 + rnd() * 0.3, 0.2 + rnd() * 0.5, 0.5 + rnd() * 0.8, () => {
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    });
  }
  // marcas circulares de esponja
  for (let i = 0; i < Math.round(36 * area); i++) {
    const x = rnd() * w,
      y = rnd() * h,
      r = 30 + rnd() * 220,
      a0 = rnd() * Math.PI * 2;
    line(0.25 + rnd() * 0.3, 0.15 + rnd() * 0.4, 0.5 + rnd() * 0.7, () => ctx.arc(x, y, r, a0, a0 + 0.3 + rnd() * 1.1));
  }
  // riscos de chave / galho: mais fundos
  for (let i = 0; i < 4; i++) {
    const x = rnd() * w * 0.8,
      y = h * 0.15 + rnd() * h * 0.7;
    const x2 = x + 160 + rnd() * 420,
      y2 = y + (rnd() - 0.5) * 120;
    line(0.8 + rnd() * 0.2, 1, 1.4 + rnd() * 0.8, () => {
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo((x + x2) / 2, y + (rnd() - 0.5) * 60, x2, y2);
    });
  }
  return c;
}

export class PolishEngine {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private maskTex: WebGLTexture;
  private scratchTex: WebGLTexture;
  private maskBytes = new Uint8Array(GW * GH);
  readonly mask = new Float32Array(GW * GH);
  private dirty = true;
  private raf = 0;
  private start = performance.now();
  private last = performance.now();
  private tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  private pointer = { x: 0.5, y: 0.5, down: 0 };
  private paint: [number, number, number] = [0.05, 0.05, 0.06];
  private metal = 0.6;
  private celeb = 0;
  private celebrating = false;
  private completed = false;
  private lastPct = -1;
  private autoTarget = -1; // "Polir tudo": posição da frente de polimento
  padR = 0.085; // raio da boina em unidades de altura do painel
  cb: EngineCallbacks;

  constructor(private canvas: HTMLCanvasElement, cb: EngineCallbacks = {}) {
    this.cb = cb;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no-webgl");
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    this.prog = p;
    gl.useProgram(p);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ["uMask", "uScratch", "uPaint", "uMetal", "uRes", "uTilt", "uPointer", "uDown", "uTime", "uCeleb", "uPadR"])
      this.u[n] = gl.getUniformLocation(p, n);

    const tex = () => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    this.maskTex = tex();
    this.scratchTex = tex();
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.rescratch();
  }

  setPaint(rgb: [number, number, number], metal: number) {
    this.paint = rgb;
    this.metal = metal;
  }

  /** Inclinação do reflexo (-1..1), a partir do ponteiro ou do giroscópio. */
  setTilt(x: number, y: number) {
    this.tilt.tx = x;
    this.tilt.ty = y;
  }

  setPointer(x: number, y: number, down: boolean) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.down = down ? 1 : 0;
  }

  /** Aplica polimento em (x,y) em uv. `amount` ~ quanto a boina trabalhou. */
  polishAt(x: number, y: number, amount: number) {
    const aspect = this.canvas.width / this.canvas.height || 1.6;
    const cx = x * GW,
      cy = y * GH;
    const ry = this.padR * GH;
    const rx = (this.padR * GW) / aspect;
    const x0 = Math.max(0, Math.floor(cx - rx)),
      x1 = Math.min(GW - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry)),
      y1 = Math.min(GH - 1, Math.ceil(cy + ry));
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const dx = (i + 0.5 - cx) / rx,
          dy = (j + 0.5 - cy) / ry;
        const d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const k = j * GW + i;
        const fall = 1 - d2 * 0.6;
        this.mask[k] = Math.min(1, this.mask[k] + amount * fall);
      }
    this.dirty = true;
  }

  polishAll() {
    if (this.completed) return;
    this.autoTarget = 0;
  }

  private seed = 1;
  private scratchAspect = 0;

  /** Gera os riscos na proporção atual do painel (sem esticar no celular). */
  private buildScratches() {
    const gl = this.gl;
    this.scratchAspect = this.canvas.width / this.canvas.height || 1.6;
    const c = makeScratchCanvas(this.seed, this.scratchAspect);
    gl.bindTexture(gl.TEXTURE_2D, this.scratchTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
  }

  rescratch(seed = (Math.random() * 1e9) | 0) {
    this.seed = seed;
    this.buildScratches();
    this.mask.fill(0);
    this.completed = false;
    this.autoTarget = -1;
    this.celeb = 0;
    this.celebrating = false;
    this.dirty = true;
  }

  progress() {
    let s = 0;
    for (let i = 0; i < this.mask.length; i++) s += Math.min(1, this.mask[i] / 0.95);
    return s / this.mask.length;
  }

  private uploadMask() {
    const gl = this.gl;
    for (let i = 0; i < this.mask.length; i++) this.maskBytes[i] = Math.round(this.mask[i] * 255);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, GW, GH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, this.maskBytes);
    this.dirty = false;
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const gl = this.gl;
    const c = this.canvas;

    // "Polir tudo": frente diagonal varrendo o painel
    if (this.autoTarget >= 0) {
      this.autoTarget += dt * 0.75;
      for (let j = 0; j < GH; j++)
        for (let i = 0; i < GW; i++) {
          const f = i / GW + (j / GH) * 0.35;
          const k = j * GW + i;
          if (f < this.autoTarget * 1.4) this.mask[k] = Math.min(1, this.mask[k] + dt * 2.2);
        }
      this.dirty = true;
      if (this.autoTarget > 1.2) this.autoTarget = -1;
    }

    if (this.dirty) {
      const pct = this.progress();
      // Últimas células nas bordas são chatas de pegar: a 99% fecha o serviço
      if (pct >= 0.99 && !this.completed) {
        this.mask.fill(1);
        this.completed = true;
        this.celebrating = true;
        this.celeb = 0;
        this.cb.onProgress?.(100);
        this.cb.onComplete?.();
      } else {
        const p = Math.floor(pct * 100);
        if (p !== this.lastPct) {
          this.lastPct = p;
          this.cb.onProgress?.(this.completed ? 100 : p);
        }
      }
      this.uploadMask();
    }

    if (this.celebrating) {
      this.celeb += dt / 1.3;
      if (this.celeb >= 1) {
        this.celeb = 0;
        this.celebrating = false;
      }
    }

    const t = this.tilt;
    t.x += (t.tx - t.x) * Math.min(1, dt * 6);
    t.y += (t.ty - t.y) * Math.min(1, dt * 6);

    gl.viewport(0, 0, c.width, c.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.uniform1i(this.u.uMask, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.scratchTex);
    gl.uniform1i(this.u.uScratch, 1);
    gl.uniform3fv(this.u.uPaint, this.paint);
    gl.uniform1f(this.u.uMetal, this.metal);
    gl.uniform2f(this.u.uRes, c.width, c.height);
    gl.uniform2f(this.u.uTilt, t.x, t.y);
    gl.uniform2f(this.u.uPointer, this.pointer.x, this.pointer.y);
    gl.uniform1f(this.u.uDown, this.pointer.down);
    gl.uniform1f(this.u.uTime, (now - this.start) / 1000);
    gl.uniform1f(this.u.uCeleb, this.celebrating ? this.celeb : 0);
    gl.uniform1f(this.u.uPadR, this.padR);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.raf = requestAnimationFrame(this.tick);
  };

  resize(w: number, h: number, dpr: number) {
    const d = Math.min(dpr, 1.75);
    this.canvas.width = Math.max(2, Math.round(w * d));
    this.canvas.height = Math.max(2, Math.round(h * d));
    const a = this.canvas.width / this.canvas.height;
    if (Math.abs(a / this.scratchAspect - 1) > 0.15) this.buildScratches();
  }

  play() {
    if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  pause() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy() {
    // Não chamar loseContext(): o mesmo <canvas> pode ser remontado (StrictMode)
    // e getContext() devolveria um contexto perdido.
    this.pause();
    const gl = this.gl;
    gl.deleteTexture(this.maskTex);
    gl.deleteTexture(this.scratchTex);
    gl.deleteProgram(this.prog);
  }
}
