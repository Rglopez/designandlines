import { useEffect, useState, useSyncExternalStore } from 'react'
export function useMedia(q) {
  return useSyncExternalStore((cb) => { const m = matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }, () => matchMedia(q).matches)
}
export function useNear(ref, margin = '500px') {
  const [near, set] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { set(true); io.disconnect() } }, { rootMargin: margin })
    io.observe(ref.current); return () => io.disconnect()
  }, [])
  return near
}
