import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import InkReveal from './vendor/InkReveal.tsx'
import { BIRDS, byId } from './data.js'
import { useNear } from './hooks.js'

export default function About({ t, lang }) {
  const root = useRef(null), track = useRef(null)
  const a = t.about
  useLayoutEffect(() => {
    const mm = gsap.matchMedia(root)
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      root.current.classList.add('pinned')
      const dist = () => track.current.scrollWidth - innerWidth
      const tw = gsap.to(track.current, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: true, invalidateOnRefresh: true } })
      // Las aves avanzan a otro ritmo que el texto
      gsap.utils.toArray('.bird').forEach((b, i) => gsap.fromTo(b, { xPercent: 14 }, { xPercent: -14, ease: 'none', scrollTrigger: { trigger: b, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } }))
      return () => root.current?.classList.remove('pinned')
    })
    return () => mm.revert()
  }, [])
  return (
    <section className="about" id="sobre" ref={root} tabIndex={-1} aria-label={a.region}>
      <div className="track" ref={track}>
        <div className="say wide"><h2>{a.h}</h2><p>{a.p1}</p></div>
        <Bird id={BIRDS[0]} lang={lang} />
        <Bird id={BIRDS[1]} lang={lang} low />
        <div className="say"><h3>{a.h2}</h3><p>{a.p2}</p></div>
        <Bird id={BIRDS[2]} lang={lang} />
        <div className="say"><h3>{a.h3}</h3><p>{a.p3}</p><p><a className="link" href="https://www.instagram.com/rglopez27/" target="_blank" rel="noreferrer">{a.ig}</a></p></div>
        <Bird id={BIRDS[3]} lang={lang} low />
      </div>
    </section>
  )
}
function Bird({ id, lang, low }) {
  const ref = useRef(null), near = useNear(ref, '900px')
  const it = byId[id]
  return (
    <figure ref={ref} className={'bird' + (low ? ' low' : '')} style={{ aspectRatio: `${it.w}/${it.h}` }}>
      {near && <InkReveal src={it.src} restSrc={it.alt2} alt={it.t[lang]} trigger="inView" origin="left" aspectRatio="auto" className="fill" duration={1800} grain={0} feather={0.07} inkColor="#000" />}
      <figcaption>{it.t[lang]}</figcaption>
    </figure>
  )
}
