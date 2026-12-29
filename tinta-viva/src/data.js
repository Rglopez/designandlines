import size from './art-size.json'
import prices from './prices.json'
const base = import.meta.env.BASE_URL + 'art/'
const w = (id, cat, es, en) => ({ id, cat, t: { es, en }, w: size[id][0], h: size[id][1], kind: size[id][2], src: `${base}${id}.webp`, alt2: `${base}${id}${size[id][2] === 'color' ? '-k' : '-d'}.webp` })

export const WORKS = [
  w('ink2', 'tinta', 'Poisonous', 'Poisonous'), w('ink3', 'tinta', 'Black Mage', 'Black Mage'), w('ink4', 'tinta', 'Cocatriz', 'Cockatrice'),
  w('ink5', 'tinta', 'Peleador de UFC', 'UFC fighter'), w('ink6', 'tinta', 'Drooling Lady', 'Drooling Lady'), w('ink7', 'tinta', 'Carrie', 'Carrie'),
  w('ink8', 'tinta', 'Shin Godzilla', 'Shin Godzilla'), w('ink9', 'tinta', 'Ash Williams', 'Ash Williams'), w('ink10', 'tinta', 'Poltergeist', 'Poltergeist'),
  w('ink11', 'tinta', 'Hombre lobo de Londres', 'Werewolf of London'), w('ink12', 'tinta', 'Spider-Man de Raimi', 'Raimi’s Spider-Man'), w('ink13', 'tinta', 'Tiburón', 'Jaws'),
  w('ink14', 'tinta', 'Encuentro fantástico', 'Fantasy encounter'), w('ink15', 'tinta', 'Bruja joven', 'Young witch'), w('ink1', 'tinta', 'Retrato', 'Portrait'),
  w('portada', 'digital', 'Portada de Necroverso', 'Necroverso cover'), w('suspiria', 'digital', 'Afiche de Suspiria', 'Suspiria poster'), w('alien', 'digital', 'Afiche de Alien', 'Alien poster'),
  w('oc1', 'digital', 'Personaje original 1', 'Original character 1'), w('oc2', 'digital', 'Personaje original 2', 'Original character 2'), w('cyborg', 'digital', 'Cíborg', 'Cyborg'), w('slime', 'digital', 'Slimeboy', 'Slimeboy'),
  w('cript4', 'comic', 'Criptids, página completa', 'Criptids, full page'), w('necro7', 'comic', 'Necroverso, entintado', 'Necroverso, inks'), w('cript3', 'comic', 'Criptids, doble página', 'Criptids, spread'),
  w('necro8', 'comic', 'Necroverso, doble página', 'Necroverso, spread'), w('necro5', 'comic', 'Necroverso, entintado', 'Necroverso, inks'), w('necro10', 'comic', 'Necroverso, apertura', 'Necroverso, opening'),
  w('necro9', 'comic', 'Necroverso, prólogo', 'Necroverso, prologue'), w('libro1', 'comic', 'Criptids, interior', 'Criptids, interior'), w('libro2', 'comic', 'Necroverso, interior', 'Necroverso, interior'), w('libro3', 'comic', 'Necroverso, edición', 'Necroverso, edition'),
  w('wc1', 'acuarela', 'Paisaje de montaña', 'Mountain landscape'), w('wc4', 'acuarela', 'Loica', 'Loica, long-tailed meadowlark'), w('wc3', 'acuarela', 'Japón', 'Japan'), w('wc2', 'acuarela', 'Catedral, Alemania', 'Cathedral, Germany'),
  w('wc5', 'acuarela', 'Queltehue', 'Queltehue, southern lapwing'), w('wc6', 'acuarela', 'Tagua', 'Tagua, coot'), w('wc7', 'acuarela', 'Chincol', 'Chincol, rufous-collared sparrow'), w('wc8', 'acuarela', 'Peces', 'Fish'),
  w('wc9', 'acuarela', 'Concha', 'Shell'), w('wc10', 'acuarela', 'Paisaje al óleo 1', 'Oil landscape 1'), w('wc11', 'acuarela', 'Paisaje al óleo 2', 'Oil landscape 2'),
  w('caras', 'boceto', 'Expresiones faciales', 'Facial expressions'), w('sk2', 'boceto', 'Fauna alienígena', 'Alien fauna'), w('sk3', 'boceto', 'Demonio interdimensional', 'Interdimensional demon'), w('sk4', 'boceto', 'Teen Titans, nuevo vestuario', 'Teen Titans, new outfits'), w('sk5', 'boceto', 'Diana y Donna', 'Diana and Donna'),
]
export const byId = Object.fromEntries(WORKS.map((x) => [x.id, x]))
export const PICKS = ['suspiria', 'ink4', 'necro7', 'oc1', 'ink2', 'wc1', 'cript4', 'ink9', 'portada', 'ink3', 'necro8', 'oc2', 'ink11', 'alien', 'ink8', 'cyborg']
export const CATS = ['picks', 'tinta', 'digital', 'comic', 'acuarela', 'boceto']
export const BIRDS = ['wc4', 'wc5', 'wc6', 'wc7']
// Qué estilo de encargo corresponde a cada tipo de obra
export const STYLE_OF = { tinta: 'tinta', digital: 'color', comic: 'color', acuarela: 'color', boceto: 'grises' }

const hero = (id, es, en) => ({ color: `${base}${id}.webp`, ink: `${base}${id}-k.webp`, t: { es, en } })
export const HERO = [hero('h5', 'Afiche de Suspiria', 'Suspiria poster'), hero('h3', 'Personaje original', 'Original character'), hero('h2', 'Criptids, cómic', 'Criptids, comic'), hero('h1', 'Portada de Necroverso', 'Necroverso cover'), hero('h4', 'Loica, ave chilena', 'Loica, a Chilean bird')]

// Las tarifas viven en prices.json; encargo.php usa el mismo archivo
export const STYLES = Object.fromEntries(Object.entries(prices.styles).map(([k, sizes]) => [k, { img: `${base}${k === 'color' ? 'portada' : k}.webp`, sizes }]))
export const EXTRA_FACTOR = prices.extraFactor // cada personaje extra: 30 % menos
export const COMPLEX = prices.complex
export const MAIL = 'contact@designandlines.net'
// Pedidos: casilla que los recibe y dirección del programa de Google (google/pedidos.gs).
// Sin dirección, el formulario usa encargo.php.
export const MAIL_PEDIDOS = 'contact@designandlines.net'
export const PEDIDOS_URL = import.meta.env.VITE_PEDIDOS_URL || 'https://script.google.com/macros/s/AKfycbw8Suo-ti5GvxIXwBq-65jKSt_sl8rmYh7ZxzflwaVFBOO8dmg5UHqKP5bgw2OzONpo/exec'
export function quote({ style, size, extra, complex }) {
  const b = STYLES[style].sizes[size]
  const sum = b + extra * b * EXTRA_FACTOR
  return complex ? [sum + COMPLEX[0], sum + COMPLEX[1]] : [sum, sum]
}
