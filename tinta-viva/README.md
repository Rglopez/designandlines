# Tinta viva

Portafolio y configurador de comisiones de Design & Lines. React, GSAP, Lenis y WebGL propio.

- `npm run dev`: desarrollo
- `npm run images`: regenera `public/art` desde `../theme/images/portfolio` (recortes en `scripts/images.mjs`)
- `npm run build`: genera `dist/`, que se sube tal cual al hosting

## Pedidos

El formulario manda los pedidos a Formspree, que los reenvía por correo. La casilla que los recibe se configura solo en formspree.io: este repositorio es público.

La dirección del formulario está en `PEDIDOS_URL`, en `src/data.js`. Para probar sin enviar pedidos reales, define `VITE_PEDIDOS_URL`.
El plan gratuito admite 50 pedidos al mes.

Alternativas sin uso: `google/pedidos.gs` (Google Apps Script) y `public/encargo.php` (hosting con PHP). Cada una espera otro formato de datos: para usarlas hay que adaptar `send` en `src/Order.jsx`.

Dónde cambiar cosas: precios en `src/prices.json`, obras en `src/data.js`, textos en `src/i18n.js`.
`src/vendor/InkReveal.tsx` es un componente MIT de 21st.dev (ryanonline1234/ink-reveal).
