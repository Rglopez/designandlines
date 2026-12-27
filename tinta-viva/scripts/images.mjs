// Genera public/art: versión en color, versión entintada (XDoG + trama) y detalle de línea.
import sharp from 'sharp'
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
const SRC = path.resolve('../theme/images/portfolio')
const OUT = path.resolve('public/art')
await mkdir(OUT, { recursive: true })
const A = '1500x1000/', D = 'digital/', C = 'commissions/'
// id: [archivo, tipo, recorte?]  tipo: color -> genera entintado | line -> genera detalle
// Los 1500x1000 son presentaciones (marcos, revistas); el recorte [x,y,w,h] deja solo la obra.
const M = {
  libro1: [A + 'COMIC_01.jpg', 'color'], libro2: [A + 'COMIC_02.jpg', 'color'], libro3: [A + 'COMIC_06.jpg', 'color'],
  cript3: [A + 'COMIC_03.jpg', 'color', [200, 76, 1155, 836]], cript4: [A + 'COMIC_04.jpg', 'color', [756, 80, 546, 826]],
  necro5: [A + 'COMIC_05.jpg', 'line', [150, 76, 1208, 836]], necro7: [A + 'COMIC_07.jpg', 'line', [150, 76, 1208, 836]],
  necro8: [A + 'COMIC_08.jpg', 'color', [156, 76, 1198, 836]], necro9: [A + 'COMIC_09.jpg', 'color', [150, 76, 1208, 836]], necro10: [A + 'COMIC_10.jpg', 'color', [150, 76, 1208, 836]],
  suspiria: [D + 'suspiria.jpg', 'color', [14, 14, 572, 748]], alien: [D + 'alien.jpg', 'color', [18, 18, 566, 712]],
  oc1: [A + 'DIG_04.jpg', 'color', [354, 0, 776, 1000]], oc2: [A + 'DIG_05.jpg', 'color', [374, 0, 772, 1000]],
  cyborg: [D + 'cyborg.png', 'color'], slime: [D + 'Slimeboy.jpg', 'color'],
  portada: [C + '04.jpg', 'color'], plano: [C + '03.jpg', 'color'], grises: [C + '01.jpg', 'line'], tinta: [C + '02.jpg', 'line'],
  ink1: [A + 'INK_01.jpg', 'line', [880, 66, 390, 566]], ink2: [A + 'INK_02.jpg', 'line', [394, 54, 684, 886]], ink3: [A + 'INK_03.jpg', 'line', [390, 18, 720, 960]],
  ink4: [A + 'INK_04.jpg', 'line', [350, 0, 810, 1000]], ink5: [A + 'INK_05.jpg', 'line', [400, 0, 740, 1000]], ink6: [A + 'INK_06.jpg', 'line', [390, 40, 720, 940]],
  ink7: [A + 'INK_07.jpg', 'line', [446, 82, 566, 836]], ink8: [A + 'INK_08.jpg', 'line', [446, 82, 566, 836]], ink9: [A + 'INK_09.jpg', 'line', [438, 82, 578, 836]], ink10: [A + 'INK_10.jpg', 'line', [446, 82, 566, 836]],
  ink11: [A + 'INK_11.jpg', 'line', [350, 0, 790, 1000]], ink12: [A + 'INK_12.jpg', 'line', [230, 0, 1150, 1000]], ink13: [A + 'INK_13.jpg', 'line', [446, 82, 566, 836]],
  ink14: [A + 'INK_14.jpg', 'line', [336, 0, 800, 1000]], ink15: [A + 'INK_15.jpg', 'line', [400, 30, 680, 960]],
  caras: [D + 'facial_expressions_challenge.jpg', 'line'], sk2: [A + 'SK_02.jpg', 'line', [340, 50, 800, 900]], sk3: [A + 'SK_03.jpg', 'line', [406, 0, 650, 1000]], sk4: [A + 'SK_04.jpg', 'line', [310, 0, 860, 1000]], sk5: [A + 'SK_05.jpg', 'line', [290, 0, 950, 1000]],
  wc1: [A + 'WC_01.jpg', 'color'], wc2: [A + 'WC_02.jpg', 'color', [390, 20, 680, 970]], wc3: [A + 'WC_03.jpg', 'color', [370, 0, 880, 1000]],
  wc4: [A + 'WC_04.jpg', 'color', [420, 130, 640, 700]], wc5: [A + 'WC_05.jpg', 'color', [440, 190, 660, 680]], wc6: [A + 'WC_06.jpg', 'color', [480, 130, 580, 740]], wc7: [A + 'WC_07.jpg', 'color', [390, 180, 660, 650]],
  wc8: [A + 'WC_08.jpg', 'color', [130, 180, 1240, 500]], wc9: [A + 'WC_09.jpg', 'color'], wc10: [A + 'WC_10.jpg', 'color', [294, 182, 856, 624]], wc11: [A + 'WC_11.jpg', 'color', [298, 178, 860, 632]],
  // Encuadres del hero
  h1: [C + '04.jpg', 'color', [330, 420, 1500, 1500]], h2: [A + 'COMIC_04.jpg', 'color', [770, 262, 520, 600]], h3: [A + 'DIG_04.jpg', 'color', [354, 60, 720, 760]], h4: [A + 'WC_04.jpg', 'color', [440, 120, 560, 620]], h5: [D + 'suspiria.jpg', 'color', [80, 230, 490, 520]],
}
const HERO = /^h\d$/
const BIRD = /^(wc[4-7]|h4)$/

async function inked(buf, w, h) {
  const g = sharp(buf).flatten({ background: '#fff' }).greyscale().normalise()
  const base = await g.clone().raw().toBuffer({ resolveWithObject: true })
  const ch = base.info.channels
  const L = base.data
  const s = Math.max(0.6, w / 1300)
  const one = async (r) => (await sharp(L, { raw: { width: w, height: h, channels: ch } }).blur(r).extractChannel(0).raw().toBuffer())
  const [a, b, big] = await Promise.all([one(0.9 * s), one(1.7 * s), one(38 * s)])
  const out = Buffer.alloc(w * h)
  const p = 5.2 * s
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    const xd = a[i] + 14 * (a[i] - b[i])                 // línea (XDoG)
    const thr = 62 + (big[i] - 110) * 0.32                // umbral local
    let v = 1 / (1 + Math.exp(-(xd - thr) / 7))
    const tone = b[i] - thr
    if (tone < 62) {                                      // trama diagonal en medios tonos
      const wob = Math.sin(x * 0.021 / s + y * 0.013 / s) * 1.6 * s
      const t = Math.abs((((x + y) * 0.7071 + wob) / p) % 1 - 0.5) * 2
      const width = Math.max(0, 1 - tone / 62) * 0.72
      v = Math.min(v, Math.min(1, Math.max(0, (t - width) * p * 0.55 + 0.5)))
    }
    out[i] = Math.round(v * 255)
  }
  return sharp(out, { raw: { width: w, height: h, channels: 1 } })
}
const meta = {}
async function run([id, [file, kind, crop]]) {
  const hero = HERO.test(id), W = hero ? 1400 : 1000
  let src = sharp(path.join(SRC, file)).flatten({ background: '#fff' })
  if (crop) src = src.extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] })
  if (BIRD.test(id)) src = src.linear(1.07, -8) // el papel escaneado pasa a blanco puro
  let { data, info } = await src.resize({ width: W, height: 1400, fit: 'inside', withoutEnlargement: !hero, kernel: 'lanczos3' }).png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true })
  meta[id] = [info.width, info.height, kind]
  await sharp(data).webp({ quality: 82 }).toFile(`${OUT}/${id}.webp`)
  if (kind === 'color') await (await inked(data, info.width, info.height)).webp({ quality: 78 }).toFile(`${OUT}/${id}-k.webp`)
  else {
    const m = { width: info.width, height: info.height }, o = sharp(data), k = 0.42
    await o.extract({ left: Math.round(m.width * 0.32), top: Math.round(m.height * (m.height > m.width ? 0.1 : 0.22)), width: Math.round(m.width * k), height: Math.round(m.height * k) }).resize({ width: 800 }).webp({ quality: 78 }).toFile(`${OUT}/${id}-d.webp`)
  }
}
const q = Object.entries(M)
await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) await run(q.shift()) }))
// Firma: solo el trazo negro, como máscara alfa
const sg = await sharp('../theme/images/sign.png').flatten({ background: '#fff' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const px = sg.data
for (let i = 0; i < px.length; i += 4) { const m = Math.max(px[i], px[i + 1], px[i + 2]); px[i + 3] = Math.max(0, Math.min(255, (150 - m) * 2.2)); px[i] = px[i + 1] = px[i + 2] = 255 }
const sig = await sharp(px, { raw: { width: sg.info.width, height: sg.info.height, channels: 4 } }).png().toBuffer()
await sharp(sig).trim().toFile('public/firma.png')
await writeFile('src/art-size.json', JSON.stringify(meta))
let t = 0; for (const f of await readdir(OUT)) t += (await stat(`${OUT}/${f}`)).size
console.log(Object.keys(meta).length, 'obras', Math.round(t / 1024), 'KB'); console.log(JSON.stringify(meta), await sharp('public/firma.png').metadata().then(m => [m.width, m.height]))
