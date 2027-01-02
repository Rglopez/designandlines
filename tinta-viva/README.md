# Tinta viva

Portafolio y configurador de comisiones de Design & Lines. React, GSAP, Lenis y WebGL propio.

- `npm run dev`: desarrollo
- `npm run images`: regenera `public/art` desde `../theme/images/portfolio` (recortes en `scripts/images.mjs`)
- `npm run build`: genera `dist/`, que se sube tal cual al hosting

## Pedidos

El formulario manda los pedidos a un programa de Google Apps Script (`google/pedidos.gs`), que los envía por correo. La casilla que los recibe (`DESTINO`) se escribe solo en script.google.com: este repositorio es público.

1. Con tu cuenta de Google, crea un proyecto en script.google.com y pega `google/pedidos.gs` y `google/appsscript.json`. Cambia `TU_CORREO` por tu correo.
2. Ejecuta `probar` y autoriza el permiso de enviar correos. Llega un pedido de prueba.
3. Implementar > Nueva implementación > Aplicación web. Ejecutar como: tú. Acceso: cualquier usuario.
4. Copia la dirección terminada en `/exec` a `PEDIDOS_URL` en `src/data.js` y compila.

Si cambias `src/prices.json`, cambia también `PRECIOS` en `google/pedidos.gs` y publica una versión nueva de la implementación.
Sin `PEDIDOS_URL`, el formulario usa `public/encargo.php`, para un hosting con PHP 7.2 o superior.

Dónde cambiar cosas: precios en `src/prices.json`, obras en `src/data.js`, textos en `src/i18n.js`.
`src/vendor/InkReveal.tsx` es un componente MIT de 21st.dev (ryanonline1234/ink-reveal).
