// Motor de tinta del hero: una simulación pequeña guarda la "humedad" y el sombreado
// decide qué se ve. Sobre el papel la tinta es negra; sobre la obra, revela el color.
import { useEffect, useImperativeHandle, useRef, forwardRef, useState } from 'react'
import gsap from 'gsap'

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`
const NOISE = `
float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return n(p)*.55+n(p*2.1+7.3)*.28+n(p*4.3+2.1)*.17; }`
const SIM = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D m; uniform vec2 px; uniform float asp,t; uniform vec4 seg[8]; uniform vec2 ink[8]; uniform int cnt;
${NOISE}
float sd(vec2 a,vec2 b,vec2 c){ vec2 pa=a-b,ba=c-b; return length(pa-ba*clamp(dot(pa,ba)/max(dot(ba,ba),1e-7),0.,1.)); }
void main(){
  vec2 q=vec2(v.x*asp,v.y);
  float up=texture(m,v+vec2(0.,px.y*3.)).r;
  float col=smoothstep(.62,.92,n(vec2(q.x*46.,1.7)));
  vec2 d=(vec2(n(q*26.+t*.04),n(q*26.+31.-t*.04))-.5)*px*2.4+vec2(0.,px.y*col*2.2*smoothstep(.5,1.1,up));
  vec2 c=v+d;
  float a=(texture(m,c+vec2(px.x,0.)).r+texture(m,c-vec2(px.x,0.)).r+texture(m,c+vec2(0.,px.y)).r+texture(m,c-vec2(0.,px.y)).r)*.25;
  float w=mix(texture(m,c).r,a,.55)-.0014;
  for(int i=0;i<8;i++){ if(i>=cnt) break;
    float r=ink[i].x*(.72+.56*n(q*15.+float(i)));
    w+=ink[i].y*smoothstep(r,r*.15,sd(q,vec2(seg[i].x*asp,seg[i].y),vec2(seg[i].z*asp,seg[i].w))); }
  o=vec4(clamp(w,0.,1.5),0.,0.,1.);
}`
const SHOW = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D m,cA,kA,cB,kB; uniform vec2 res; uniform vec4 reg; uniform vec2 aA,aB,org; uniform float prog,mob;
${NOISE}
vec2 cover(vec2 u,float ia){ float ra=reg.z/reg.w; return ra>ia ? vec2(u.x,(u.y-.5)*ia/ra+.5) : vec2((u.x-.5)*ra/ia+.5,u.y); }
void main(){
  vec2 p=v*res; float H=min(res.x,res.y); vec2 q=p/H;
  float w=texture(m,v).r;
  float e=w+(fbm(q*9.)-.5)*.34+(n(q*70.)-.5)*.07;
  float wet=smoothstep(.33,.355,e);
  float rim=smoothstep(.285,.33,e)*(1.-smoothstep(.36,.45,e));
  vec2 g=q*34.; vec2 id=floor(g); vec2 cp=fract(g)-.5-(vec2(h(id),h(id+9.))-.5)*.6;
  float dot_=step(length(cp),.34*h(id+4.)*smoothstep(.05,.24,w))*step(.45,h(id+2.));
  vec2 u=(p-reg.xy)/reg.zw;
  vec2 ua=cover(u,aA.x),ub=cover(u,aB.x);
  float dist=length((p-org)/H)+(fbm(q*5.+3.)-.5)*.5;
  float f=prog*2.6-dist;
  float nx=smoothstep(0.,.012,f); float nr=smoothstep(-.03,0.,f)*(1.-smoothstep(.0,.035,f))*step(.001,prog)*step(prog,.999);
  vec3 C=mix(texture(cA,ua).rgb,texture(cB,ub).rgb,nx);
  vec3 K=mix(vec3(texture(kA,ua).r),vec3(texture(kB,ub).r),nx);
  float along=mob>.5?q.x:q.y, across=mob>.5?(p.y-reg.y)/H:(p.x-reg.x)/H;
  float ed=across+(fbm(vec2(along*7.,across*2.))-.5)*.2+(n(vec2(along*60.,across*5.))-.5)*.05-.055;
  float art=smoothstep(0.,.004,ed);
  vec3 onArt=mix(K,C,wet); onArt=mix(onArt,vec3(0.),max(rim*.96,nr)); onArt=mix(onArt,C,dot_*(1.-wet)*(1.-rim));
  vec3 onPaper=vec3(1.-max(max(wet,step(.4,rim)),dot_));
  o=vec4(mix(onPaper,onArt,art),1.);
}`

const load = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src })

const InkCanvas = forwardRef(function InkCanvas({ pieces, start = 0, onFail }, ref) {
  const cv = useRef(null)
  const api = useRef({})
  const [dead, setDead] = useState(false)
  useImperativeHandle(ref, () => ({ go: (i, x, y) => api.current.go?.(i, x, y) }), [])

  useEffect(() => {
    const canvas = cv.current
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setDead(true); onFail?.(); return } // sin animación: la obra en color
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
    if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) { setDead(true); onFail?.(); return }
    let alive = true, raf = 0, visible = true
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const prog = (fs) => {
      const P = gl.createProgram()
      for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
        const S = gl.createShader(k); gl.shaderSource(S, s); gl.compileShader(S)
        if (!gl.getShaderParameter(S, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(S))
        gl.attachShader(P, S)
      }
      gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P)
      const U = {}; return { P, u: (n) => (U[n] ??= gl.getUniformLocation(P, n)) }
    }
    let sim, show
    try { sim = prog(SIM); show = prog(SHOW) } catch (e) { console.error(e); setDead(true); onFail?.(); return }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t }
    let W = 1, H = 1, mw = 1, mh = 1, buf = [], reg = [0, 0, 1, 1], mob = 0
    const size = () => {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.75)
      const nw = Math.max(1, Math.round(r.width * dpr)), nh = Math.max(1, Math.round(r.height * dpr))
      if (nw === W && nh === H) return
      W = canvas.width = nw; H = canvas.height = nh
      mob = r.width < 900 ? 1 : 0
      const top = (Math.max(330, innerHeight * 0.5) + 14) * dpr
      reg = mob ? [0, H - top, W, top] : [W * 0.47, 0, W * 0.53, H]
      const k = 300 / Math.min(W, H); mw = Math.round(W * k); mh = Math.round(H * k)
      buf.forEach((b) => { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f) })
      buf = [0, 1].map(() => {
        const t = tex(), f = gl.createFramebuffer()
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, mw, mh, 0, gl.RGBA, gl.HALF_FLOAT, null)
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
        gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f }
      })
    }
    const cache = {}
    const piece = (i) => (cache[i] ??= Promise.all([load(pieces[i].color), load(pieces[i].ink)]).then(([a, b]) => {
      const mk = (img) => { const t = tex(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); return t }
      return { c: mk(a), k: mk(b), a: a.naturalWidth / a.naturalHeight }
    }))
    let A = null, B = null, T = { p: 0 }, org = [0, 0], queue = [], last = null, prev = 0, tl
    const drop = (x0, y0, x1, y1, r, a) => { if (queue.length < 24) queue.push([x0, y0, x1, y1, r, a]) }
    const step = (time) => {
      const s = queue.splice(0, 8)
      gl.useProgram(sim.P); gl.viewport(0, 0, mw, mh); gl.bindFramebuffer(gl.FRAMEBUFFER, buf[1].f)
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, buf[0].t)
      gl.uniform1i(sim.u('m'), 0); gl.uniform2f(sim.u('px'), 1 / mw, 1 / mh); gl.uniform1f(sim.u('asp'), W / H); gl.uniform1f(sim.u('t'), time / 1000); gl.uniform1i(sim.u('cnt'), s.length)
      if (s.length) { const a = new Float32Array(32), b = new Float32Array(16); s.forEach((q, i) => { a.set(q.slice(0, 4), i * 4); b.set(q.slice(4), i * 2) }); gl.uniform4fv(sim.u('seg[0]'), a); gl.uniform2fv(sim.u('ink[0]'), b) }
      gl.drawArrays(gl.TRIANGLES, 0, 3); buf.reverse()
    }
    const paint = () => {
      if (!A) return
      const b = B || A
      gl.useProgram(show.P); gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      ;[['m', buf[0].t], ['cA', A.c], ['kA', A.k], ['cB', b.c], ['kB', b.k]].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(show.u(n), i) })
      gl.uniform2f(show.u('res'), W, H); gl.uniform4f(show.u('reg'), ...reg); gl.uniform2f(show.u('aA'), A.a, 0); gl.uniform2f(show.u('aB'), b.a, 0)
      gl.uniform2f(show.u('org'), ...org); gl.uniform1f(show.u('prog'), B ? T.p : 0); gl.uniform1f(show.u('mob'), mob)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const frame = (now) => { raf = 0; if (!alive || !visible) return; if (now - prev > 13) { prev = now; step(now); paint() } raf = requestAnimationFrame(frame) }
    const wake = () => { if (!raf && visible && !still && alive) raf = requestAnimationFrame(frame) }
    // Trazo de bienvenida: un solo gesto que enseña qué hace la tinta
    const welcome = () => {
      tl?.kill(); const s = { t: 0 }; let ox = null, oy
      const x0 = (reg[0] + reg[2] * (mob ? 0.12 : 0.02)) / W, y0 = (reg[1] + reg[3] * 0.66) / H, w = (reg[2] * 0.74) / W, h = (reg[3] * 0.3) / H
      tl = gsap.to(s, { t: 1, duration: 1.9, ease: 'power2.inOut', onUpdate: () => { const x = x0 + w * s.t, y = y0 + h * Math.sin(s.t * 7.5) * (0.35 + s.t * 0.65); if (ox !== null) drop(ox, oy, x, y, 0.075 + 0.05 * Math.sin(s.t * 3.1), 0.3); ox = x; oy = y } })
    }
    const at = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height] }
    const move = (e) => {
      const [x, y] = at(e); if (x < 0 || x > 1 || y < 0 || y > 1) { last = null; return }
      if (last) { const v = Math.hypot((x - last[0]) * W / H, y - last[1]); if (v > 0.0008) drop(last[0], last[1], x, y, Math.min(0.1, 0.045 + v * 0.55), 0.24) }
      last = [x, y]
    }
    const down = (e) => { if (e.target.closest('a,button')) return; const [x, y] = at(e); last = [x, y]; for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, d = i ? 0.05 + Math.random() * 0.13 : 0; const px = x + Math.cos(a) * d * H / W, py = y + Math.sin(a) * d; drop(px, py, px, py, i ? 0.02 + Math.random() * 0.035 : 0.15, i ? 1 : 1.4) } }
    const out = () => { last = null }
    const host = canvas.parentElement
    if (!still) { host.addEventListener('pointermove', move); host.addEventListener('pointerdown', down); host.addEventListener('pointerleave', out); host.addEventListener('pointerup', out) }
    const ro = new ResizeObserver(() => { size(); paint() }); ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake() }); io.observe(canvas)
    let cur = start
    api.current.go = async (i, cx, cy) => {
      const next = await piece(i); if (!alive) return
      const r = canvas.getBoundingClientRect()
      if (B) { A = B; B = null }
      cur = i
      if (still) { A = next; paint(); return }
      org = [((cx ?? r.left + r.width * 0.75) - r.left) / r.width * W, (1 - ((cy ?? r.top + r.height * 0.5) - r.top) / r.height) * H]
      B = next; T.p = 0; gsap.killTweensOf(T)
      gsap.to(T, { p: 1, duration: 1.5, ease: 'power2.inOut', onComplete: () => { A = next; B = null; welcome() } })
    }
    size()
    piece(start).then((x) => { if (!alive) return; A = x; paint(); canvas.dataset.ready = '1'; if (!still) { wake(); setTimeout(welcome, 350) } setTimeout(() => pieces.forEach((_, i) => alive && piece(i).catch(() => {})), 2500) }).catch(() => { setDead(true); onFail?.() })
    const lost = (e) => { e.preventDefault(); setDead(true) }
    canvas.addEventListener('webglcontextlost', lost)
    return () => {
      alive = false; cancelAnimationFrame(raf); tl?.kill(); gsap.killTweensOf(T); ro.disconnect(); io.disconnect(); canvas.removeEventListener('webglcontextlost', lost)
      host.removeEventListener('pointermove', move); host.removeEventListener('pointerdown', down); host.removeEventListener('pointerleave', out); host.removeEventListener('pointerup', out)
    }
  }, []) // eslint-disable-line

  if (dead) return <img className="hero-fallback" src={pieces[start].color} alt="" />
  return <canvas ref={cv} className="hero-canvas" aria-hidden="true" />
})
export default InkCanvas
