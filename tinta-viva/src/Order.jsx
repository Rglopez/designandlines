import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import InkReveal from './vendor/InkReveal.tsx'
import { STYLES, INSTAGRAM, PEDIDOS_URL, quote } from './data.js'
import { T } from './i18n.js'

const money = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2))
export default function Order({ t, lang, style, setStyle }) {
  const o = t.o
  const [size, setSize] = useState('medio')
  const [extra, setExtra] = useState(0)
  const [complex, setComplex] = useState(false)
  const [f, setF] = useState({ desc: '', name: '', mail: '' })
  const [err, setErr] = useState({})
  const [done, setDone] = useState(null) // null | 'ok' | 'fail' | 'limit'
  const [busy, setBusy] = useState(false)
  const trap = useRef(null)
  const [copied, setCopied] = useState(null)
  const root = useRef(null), doneRef = useRef(null)
  const prev = useRef(style), shown = useRef(style)
  if (shown.current !== style) { prev.current = shown.current; shown.current = style }
  const sizes = STYLES[style].sizes
  const sz = sizes[size] ? size : Object.keys(sizes)[0] // al cambiar de estilo, el formato puede no existir
  const [lo, hi] = quote({ style, size: sz, extra, complex })

  const text = useMemo(() => [
    `${o.style}: ${o.styles[style][0]}`, `${o.size}: ${o.sizes[sz]}`, `${o.extra}: ${extra || o.none}`, `${o.complex}: ${complex ? o.yes : o.no}`,
    `${o.total}: ${money(lo)}${hi !== lo ? '–' + money(hi) : ''} USD`, '', `${o.brief}:`, f.desc.trim(), '', `${f.name.trim()}, ${f.mail.trim()}`,
  ].join('\n'), [o, style, sz, extra, complex, lo, hi, f])

  const submit = (e) => {
    e.preventDefault()
    const x = {}
    if (!f.desc.trim()) x.desc = o.err.desc
    if (!f.name.trim()) x.name = o.err.name
    if (!/^\S+@\S+\.\S{2,}$/.test(f.mail.trim())) x.mail = o.err.mail
    setErr(x)
    const first = Object.keys(x)[0]
    if (first) { root.current.querySelector(`[name=${first}]`).focus(); return }
    send()
  }
  const send = async () => {
    if (busy) return
    setBusy(true); setCopied(null)
    let result = 'fail', bad = null
    try {
      // Siempre en español, sin importar el idioma de la web: así llega el correo
      const es = T.es.o
      const total = `${money(lo)}${hi !== lo ? '-' + money(hi) : ''} USD`
      const r = await fetch(PEDIDOS_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          _subject: `Encargo: ${es.styles[style][0]}, ${es.sizes[sz]}, ${total}`, _gotcha: trap.current?.value || '',
          name: f.name.trim(), email: f.mail.trim(), Idioma: lang === 'en' ? 'inglés' : 'español', Estilo: es.styles[style][0], Formato: es.sizes[sz],
          'Personajes extra': String(extra), 'Armadura o vestuario complejo': complex ? 'sí' : 'no', 'Total estimado': `${total} (sin comisión de PayPal)`, Idea: f.desc.trim(),
        }),
      })
      const j = await r.json().catch(() => ({ error: true }))
      if (r.status === 429) result = 'limit'
      else if (r.ok && !j.error && !j.errors) result = 'ok'
      else if (j.errors?.some((e) => e.field === 'email')) bad = ['mail']
    } catch {} // sin conexión o respuesta inesperada: se ofrece copiar el pedido y enviarlo por Instagram
    setBusy(false)
    if (bad?.length) { setDone(null); setErr(Object.fromEntries(bad.map((k) => [k, o.err[k]]))); setTimeout(() => root.current?.querySelector(`[name=${bad[0]}]`)?.focus(), 0); return }
    setDone(result)
  }
  const restart = () => { setF({ ...f, desc: '' }); setDone(null) }
  useEffect(() => { if (done) { doneRef.current.focus({ preventScroll: true }); doneRef.current.scrollIntoView({ block: 'start' }) } }, [done])
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true) } catch { setCopied(false) } }
  const field = (k) => ({ name: k, id: 'f-' + k, maxLength: { desc: 5000, name: 100, mail: 254 }[k], value: f[k], onChange: (e) => { setF({ ...f, [k]: e.target.value }); if (err[k]) setErr({ ...err, [k]: undefined }) }, 'aria-invalid': !!err[k], 'aria-describedby': err[k] ? 'e-' + k : undefined })
  const bad = (k) => err[k] && <span className="err" id={'e-' + k}>{err[k]}</span>

  return (
    <section className="order" id="encargar" ref={root} tabIndex={-1} aria-labelledby="enc-t">
      <InkEdge />
      <div className="order-in">
        <div className="order-head"><h2 id="enc-t">{o.h}</h2><p>{o.p}</p></div>
        <div className="preview">
          <InkReveal key={style} src={STYLES[style].img} restSrc={STYLES[prev.current].img} alt={`${o.example}: ${o.styles[style][0]}`} trigger="inView" origin="top" aspectRatio="4 / 5" duration={1300} grain={0} feather={0.07} inkColor="#000" />
        </div>
        {done ? (
          <div className="done" ref={doneRef} tabIndex={-1}>
            <h3>{{ ok: o.doneH, fail: o.failH, limit: o.limitH }[done]}</h3>
            <p>{{ ok: o.doneP, fail: o.failP, limit: o.limitP }[done]}{done !== 'ok' && <> <a className="link" href={INSTAGRAM} target="_blank" rel="noreferrer">Instagram</a>.</>}</p>
            <pre>{text}</pre>
            <p className="done-act">
              {done === 'ok' && <button type="button" className="btn inv" onClick={restart}>{o.again}</button>}
              {done === 'fail' && <button type="button" className="btn inv" disabled={busy} onClick={send}>{busy ? o.sending : o.retry}</button>}
              {done !== 'ok' && <button type="button" className="link" onClick={copy}>{copied ? o.copied : o.copy}</button>}
              {done !== 'ok' && <button type="button" className="link" onClick={() => setDone(null)}>{o.edit}</button>}
            </p>
            <p role="status">{copied === false ? o.copyFail : ''}</p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <fieldset><legend>{o.style}</legend>
              <div className="styles">{Object.keys(STYLES).map((k) => (
                <label key={k} className="opt"><input type="radio" name="style" checked={style === k} onChange={() => setStyle(k)} />
                  <span><strong>{o.styles[k][0]}</strong><em>{o.from} {Math.min(...Object.values(STYLES[k].sizes))} USD</em><small>{o.styles[k][1]}</small></span></label>))}
              </div>
            </fieldset>
            <fieldset><legend>{o.size}</legend>
              <div className="sizes">{Object.entries(sizes).map(([k, p]) => (
                <label key={k} className="opt"><input type="radio" name="size" checked={sz === k} onChange={() => setSize(k)} /><span><strong>{o.sizes[k]}</strong><em>{p} USD</em></span></label>))}
              </div>
            </fieldset>
            <fieldset><legend>{o.extras}</legend>
              <div className="extra"><p id="x-l">{o.extra}<small>{o.extraP}</small></p>
                <div className="step" role="group" aria-labelledby="x-l">
                  <button type="button" aria-label={o.less} disabled={!extra} onClick={() => setExtra(extra - 1)}>−</button><output>{extra}</output><button type="button" aria-label={o.more} disabled={extra === 9} onClick={() => setExtra(extra + 1)}>+</button>
                </div></div>
              <label className="extra"><span>{o.complex}<small>{o.complexP}</small></span><input type="checkbox" checked={complex} onChange={(e) => setComplex(e.target.checked)} /></label>
            </fieldset>
            <fieldset><legend>{o.brief}</legend>
              <label className="fld" htmlFor="f-desc">{o.desc}<textarea rows="4" placeholder={o.descPh} {...field('desc')} />{bad('desc')}</label>
              <div className="two">
                <label className="fld" htmlFor="f-name">{o.name}<input type="text" autoComplete="name" {...field('name')} />{bad('name')}</label>
                <label className="fld" htmlFor="f-mail">{o.mail}<input type="email" autoComplete="email" {...field('mail')} />{bad('mail')}</label>
              </div>
            </fieldset>
            <div className="total"><p>{o.total}</p><Total lo={lo} hi={hi} /><small>{o.fee}</small><input ref={trap} className="trap" type="text" name="web" tabIndex={-1} autoComplete="off" aria-hidden="true" /><button className="btn inv" type="submit" disabled={busy}>{busy ? o.sending : o.send}</button></div>
          </form>
        )}
      </div>
    </section>
  )
}

function Total({ lo, hi }) {
  const el = useRef(null), v = useRef({ lo, hi })
  const text = (a, b) => `$${money(a)}${b !== a ? '–' + money(b) : ''}`
  useEffect(() => {
    const fast = matchMedia('(prefers-reduced-motion: reduce)').matches
    const tw = gsap.to(v.current, { lo, hi, duration: fast ? 0 : 0.5, ease: 'power2.out', onUpdate: () => { if (el.current) el.current.textContent = text(Math.round(v.current.lo), Math.round(v.current.hi)) }, onComplete: () => { if (el.current) el.current.textContent = text(lo, hi) } })
    return () => tw.kill()
  }, [lo, hi])
  return <><span className="sum" ref={el} aria-hidden="true" /><span className="sr" role="status">{text(lo, hi)} USD</span></>
}

// El papel gotea sobre la sección negra a medida que se baja
function InkEdge() {
  const ref = useRef(null)
  const drips = useMemo(() => { let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const a = []; let x = -10; while (x < 1610) { const w = 9 + r() * r() * 46; a.push([x, w, 14 + r() * r() * 190]); x += w + 8 + r() * 44 } return a }, [])
  useEffect(() => {
    const c = gsap.context(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.utils.toArray('path').forEach((p, i) => gsap.fromTo(p, { y: (_, el) => -el.dataset.h * 0.9 }, { y: 0, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 100%', end: () => `top ${10 + (i % 5) * 9}%`, scrub: true } }))
    }, ref)
    return () => c.revert()
  }, [])
  return (
    <svg ref={ref} className="edge" viewBox="0 0 1600 240" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      {drips.map(([x, w, h], i) => <path key={i} data-h={h} d={`M${x - 14} -240 L${x - 14} 0 Q${x} 2 ${x} 18 L${x} ${h} A${w / 2} ${w / 2} 0 0 0 ${x + w} ${h} L${x + w} 18 Q${x + w} 2 ${x + w + 14} 0 L${x + w + 14} -240Z`} />)}
    </svg>
  )
}
