import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import InkCanvas from './InkCanvas.jsx'
import Gallery from './Gallery.jsx'
import About from './About.jsx'
import Order from './Order.jsx'
import { T } from './i18n.js'
import { HERO } from './data.js'
import { useMedia } from './hooks.js'

gsap.registerPlugin(ScrollTrigger)
const firma = import.meta.env.BASE_URL + 'firma.png'
const firstLang = () => {
  const q = new URLSearchParams(location.search).get('lang')
  if (T[q]) return q
  try { const s = localStorage.getItem('lang'); if (T[s]) return s } catch {}
  return (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en'
}

export default function App() {
  const [lang, setLang] = useState(firstLang)
  const [style, setStyle] = useState('tinta')
  const lenis = useRef(null)
  const t = T[lang]

  useEffect(() => {
    document.documentElement.lang = lang; document.title = t.title
    try { localStorage.setItem('lang', lang) } catch {}
    const id = setTimeout(() => ScrollTrigger.refresh(), 60)
    return () => clearTimeout(id)
  }, [lang])

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const l = (lenis.current = new Lenis({ lerp: 0.12 }))
    l.on('scroll', ScrollTrigger.update)
    const tick = (s) => l.raf(s * 1000)
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); l.destroy(); lenis.current = null }
  }, [])

  // Enlaces directos: designandlines.net/#encargar
  useEffect(() => { const id = location.hash.slice(1); if (!['obra', 'sobre', 'encargar'].includes(id)) return; const k = setTimeout(goTo(id), 500); return () => clearTimeout(k) }, [])

  const goTo = (id) => (e) => {
    e?.preventDefault()
    const el = document.getElementById(id)
    if (lenis.current) lenis.current.scrollTo(el, { duration: 1.3 }); else el.scrollIntoView()
    el.focus({ preventScroll: true })
    history.replaceState(null, '', '#' + id)
  }
  const orderLike = (s) => { setStyle(s); setTimeout(goTo('encargar'), 60) }

  return (
    <>
      <a className="skip" href="#obra" onClick={goTo('obra')}>{t.skip}</a>
      <nav className="nav" aria-label="Principal">
        <a href="#obra" onClick={goTo('obra')}>{t.nav.work}</a>
        <a href="#sobre" onClick={goTo('sobre')}>{t.nav.about}</a>
        <a href="#encargar" onClick={goTo('encargar')}>{t.nav.order}</a>
        <button type="button" lang={lang === 'es' ? 'en' : 'es'} aria-label={t.otherLabel} onClick={() => setLang(lang === 'es' ? 'en' : 'es')}>{t.other}</button>
      </nav>
      <main>
        <Hero t={t} lang={lang} goTo={goTo} />
        <Gallery t={t} lang={lang} lenis={lenis} onOrder={orderLike} />
        <About t={t} lang={lang} />
        <Order t={t} lang={lang} style={style} setStyle={setStyle} />
      </main>
      <footer className="foot">
        <img src={firma} alt="R.G. López" width="311" height="227" />
        <div>
          <p>Design &amp; Lines. {t.foot}, Chile.</p>
          <p className="foot-links">
            <a href="mailto:contact@designandlines.net">contact@designandlines.net</a>
            <a href="https://www.instagram.com/rglopez27/" target="_blank" rel="noreferrer">Instagram</a>
            <a href="https://twitter.com/RGLopez098" target="_blank" rel="noreferrer">X</a>
            <a href="#inicio" onClick={goTo('inicio')}>{t.top}</a>
          </p>
          <p>© {new Date().getFullYear()} Rodrigo S. González</p>
        </div>
      </footer>
    </>
  )
}

function Hero({ t, lang, goTo }) {
  const ink = useRef(null)
  const [i, setI] = useState(0)
  const [flat, setFlat] = useState(false)
  const touch = useMedia('(hover: none)')
  const still = useMedia('(prefers-reduced-motion: reduce)')
  const next = (e) => { const n = (i + 1) % HERO.length; setI(n); const k = e.detail !== 0; ink.current?.go(n, k ? e.clientX : undefined, k ? e.clientY : undefined) }
  return (
    <header className="hero" id="inicio" tabIndex={-1}>
      <InkCanvas ref={ink} pieces={HERO} onFail={() => setFlat(true)} />
      <div className="hero-copy">
        <img className="firma" src={firma} alt="Design & Lines, R.G. López" width="311" height="227" />
        <div>
          <h1><span>{t.h1[0]}</span> <span>{t.h1[1]}</span></h1>
          <p className="lead">{t.lead}</p>
          <p className="hero-act">
            <a className="btn" href="#encargar" onClick={goTo('encargar')}>{t.cta}</a>
            <a className="link" href="#obra" onClick={goTo('obra')}>{t.see}</a>
          </p>
        </div>
      </div>
      {!flat && <div className="caption">
        <p aria-live="polite">{HERO[i].t[lang]}</p>
        <button type="button" onClick={next}>{t.next}</button>
      </div>}
      {!flat && !still && <p className="hint">{touch ? t.hintTouch : t.hintMouse}</p>}
    </header>
  )
}
