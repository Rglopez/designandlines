# Tinta viva

Portafolio y configurador de comisiones de Design & Lines. React, GSAP, Lenis y WebGL propio.

- `npm run dev`: desarrollo
- `npm run images`: regenera `public/art` desde `../theme/images/portfolio` (recortes en `scripts/images.mjs`)
- `npm run build`: genera `dist/`, que se sube tal cual al hosting

Los pedidos los envía `public/encargo.php` con `mail()` de PHP (7.2 o superior). El destinatario se cambia al inicio del archivo.

Dónde cambiar cosas: precios en `src/prices.json`, obras en `src/data.js`, textos en `src/i18n.js`.
`src/vendor/InkReveal.tsx` es un componente MIT de 21st.dev (ryanonline1234/ink-reveal).
