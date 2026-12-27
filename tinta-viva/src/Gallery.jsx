import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import InkReveal from './vendor/InkReveal.tsx'
import { WORKS, PICKS, CATS, STYLE_OF, byId } from './data.js'
import { useMedia, useNear } from './hooks.js'

const GAP = 10
// Filas justificadas, como las tiras de una página de cómic
function rows(items, W) {
  const target = W < 600 ? W * 0.62 : W < 1100 ? 340 : 440
  const out = {}; let y = 0, row = [], sum = 0
  const flush = (last) => {
    const gaps = GAP * (row.length - 1)
    let h = (W - gaps) / sum
    if (last && h > target * 1.35) h = target
    let x = 0
    row.forEach((it) => { const w = h * (it.w / it.h); out[it.id] = [x, y, w, h]; x += w + GAP })
    y += h + GAP; row = []; sum = 0
  }
  items.forEach((it) => { row.push(it); sum += it.w / it.h; if ((W - GAP * (row.length - 1)) / sum <= target) flush() })
  if (row.length) flush(true)
  return [out, y - GAP]
}

export default function Gallery({ t, lang, lenis, onOrder }) {
  const [cat, setCat] = useState('picks')
  const [open, setOpen] = useState(null)
  const [W, setW] = useState(0)
  const box = useRef(null)
  const touch = useMedia('(hover: none)')
  const items = useMemo(() => (cat === 'picks' ? PICKS.map((i) => byId[i]) : WORKS.filter((x) => x.cat === cat)), [cat])
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width))); ro.observe(box.current); return () => ro.disconnect()
  }, [])
  const [pos, H] = useMemo(() => (W ? rows(items, W) : [{}, 0]), [items, W])
  useEffect(() => { const id = setTimeout(() => ScrollTrigger.refresh(), 120); return () => clearTimeout(id) }, [H])
  return (
    <section className="work" id="obra" tabIndex={-1} aria-labelledby="obra-t">
      <div className="work-head">
        <h2 id="obra-t">{t.workT}</h2>
        <p>{touch ? t.workPT : t.workP}</p>
      </div>
      <div className="filters" role="group" aria-label={t.filter}>
        {CATS.map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>{t.cats[c]} <span>{c === 'picks' ? PICKS.length : WORKS.filter((x) => x.cat === c).length}</span></button>)}
      </div>
      <ul className="page" ref={box} style={{ height: H || '100vh' }}>
        {items.map((it, i) => pos[it.id] && (
          <li key={it.id} style={{ transform: `translate(${pos[it.id][0]}px,${pos[it.id][1]}px)`, width: pos[it.id][2], height: pos[it.id][3] }}>
            <Card it={it} title={it.t[lang]} onOpen={() => setOpen(i)} />
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox items={items} i={open} setI={setOpen} t={t} lang={lang} lenis={lenis} onOrder={onOrder} />}
    </section>
  )
}

function Card({ it, title, onOpen }) {
  const ref = useRef(null)
  const near = useNear(ref)
  const hover = useMedia('(hover: hover) and (pointer: fine)')
  const still = useMedia('(prefers-reduced-motion: reduce)')
  // Obras a color: descansan en tinta y revelan el color. Obras en línea: revelan un detalle del trazo.
  const swap = it.kind === 'line' && hover && !still
  const src = swap ? it.alt2 : it.src
  const rest = it.kind === 'color' ? it.alt2 : swap ? it.src : undefined
  return (
    <button ref={ref} type="button" className="card" onClick={onOpen}>
      {near && <InkReveal key={src} src={src} restSrc={rest} alt="" aspectRatio="auto" className="fill" duration={1000} grain={0} feather={0.07} inkColor="#000" dprCap={1.5} />}
      <span className="card-t">{title}</span>
    </button>
  )
}

function Lightbox({ items, i, setI, t, lang, lenis, onOrder }) {
  const dlg = useRef(null)
  const [ink, setInk] = useState(false)
  const it = items[i]
  const move = (d) => { setInk(false); setI((i + d + items.length) % items.length) }
  useEffect(() => {
    dlg.current.showModal(); lenis.current?.stop(); document.documentElement.classList.add('locked')
    return () => { lenis.current?.start(); document.documentElement.classList.remove('locked') }
  }, [])
  const close = () => dlg.current.close()
  const key = (e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1) }
  const x0 = useRef(0)
  return (
    <dialog ref={dlg} className="lb" aria-label={it.t[lang]} onClose={() => setI(null)} onKeyDown={key} onClick={(e) => e.target === dlg.current && close()}>
      <div className="lb-img" onPointerDown={(e) => { x0.current = e.clientX }} onPointerUp={(e) => { const d = e.clientX - x0.current; if (e.pointerType === 'touch' && Math.abs(d) > 50) move(d < 0 ? 1 : -1) }}>
        <img key={it.id + ink} src={ink ? it.alt2 : it.src} alt={it.t[lang]} width={it.w} height={it.h} draggable="false" />
      </div>
      <div className="lb-bar">
        <p aria-live="polite"><strong>{it.t[lang]}</strong> <span>{i + 1} {t.lb.of} {items.length}</span></p>
        <div className="lb-act">
          <button type="button" onClick={() => move(-1)}>{t.lb.prev}</button>
          <button type="button" onClick={() => move(1)}>{t.lb.next}</button>
          {it.kind === 'color' && <button type="button" onClick={() => setInk(!ink)}>{ink ? t.lb.color : t.lb.ink}</button>}
          <button type="button" className="solid" onClick={() => { close(); onOrder(it.id === 'plano' ? 'plano' : STYLE_OF[it.cat]) }}>{t.lb.order}</button>
          <button type="button" onClick={close}>{t.lb.close}</button>
        </div>
      </div>
    </dialog>
  )
}
