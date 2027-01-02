/**
 * Recibe los pedidos de designandlines.net y los envía por correo.
 * Se instala en script.google.com con tu cuenta de Google. Pasos en README.md.
 */

// ---- Configuración ----
const DESTINO = 'TU_CORREO'; // quién recibe los pedidos. Escríbelo solo en script.google.com: este archivo es público
const MAX_POR_CLIENTE = 5;                    // por hora y correo de cliente
const MAX_TOTAL = 40;                         // por hora, entre todos
// Las mismas tarifas que src/prices.json. Si cambias unas, cambia las otras.
const PRECIOS = {
  styles: {
    grises: { linea: 10, medio: 15, completo: 20 },
    tinta: { busto: 40, medio: 50, completo: 80 },
    plano: { busto: 20, medio: 25, completo: 40 },
    color: { busto: 100, medio: 180, completo: 250 },
  },
  extraFactor: 0.7,
  complex: [10, 15],
};
// -----------------------

const ESTILOS = { grises: 'Grises', tinta: 'Tinta', plano: 'Color plano', color: 'Color completo' };
const FORMATOS = { linea: 'Solo línea', busto: 'Busto', medio: 'Medio cuerpo', completo: 'Cuerpo completo' };

/** Abrir la dirección en el navegador solo confirma que funciona. No envía nada. */
function doGet() {
  return responder({ ok: true, servicio: 'pedidos' });
}

function doPost(e) {
  try {
    return responder(procesar(e && e.postData ? e.postData.contents : ''));
  } catch (error) {
    console.error(error);
    return responder({ error: 'envio' });
  }
}

/** Ejecútala una vez desde el editor: pide el permiso y te manda un pedido de prueba. */
function probar() {
  const r = procesar(JSON.stringify({
    style: 'tinta', size: 'medio', extra: 1, complex: true, lang: 'es',
    name: 'PRUEBA', mail: DESTINO, desc: 'Pedido de prueba. No es un cliente real.', web: '',
  }));
  console.log(JSON.stringify(r));
}

function procesar(crudo) {
  if (!crudo || crudo.length > 40000) return { error: 'formato' };
  let d;
  try { d = JSON.parse(crudo); } catch (error) { return { error: 'formato' }; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { error: 'formato' };

  const texto = (k) => (typeof d[k] === 'string' ? d[k] : '');
  // Campo trampa: las personas no lo ven; si viene lleno, es un robot.
  if (texto('web') !== '') return { ok: true };

  const nombre = texto('name').replace(/[\u0000-\u001F\u007F]+/g, ' ').trim();
  const correo = texto('mail').trim();
  const idea = texto('desc').replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  const mal = [];
  if (!idea || idea.length > 5000) mal.push('desc');
  if (!nombre || nombre.length > 100) mal.push('name');
  if (correo.length > 254 || !/^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\].]{2,}$/.test(correo)) mal.push('mail');

  // El precio se calcula aquí: nunca se acepta el que envía el navegador.
  const tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const estilo = texto('style');
  const formato = texto('size');
  const extra = d.extra === undefined ? 0 : d.extra;
  const complejo = d.complex === true;
  const valido = tiene(PRECIOS.styles, estilo) && tiene(PRECIOS.styles[estilo], formato);
  if (!valido || !Number.isInteger(extra) || extra < 0 || extra > 9) mal.push('opciones');
  if (mal.length) return { error: 'campos', campos: mal };

  const base = PRECIOS.styles[estilo][formato];
  const min = base + extra * base * PRECIOS.extraFactor + (complejo ? PRECIOS.complex[0] : 0);
  const max = base + extra * base * PRECIOS.extraFactor + (complejo ? PRECIOS.complex[1] : 0);
  const total = dinero(min) + (max > min ? '-' + dinero(max) : '') + ' USD';

  const freno = hayCupo(correo);
  if (freno) return { error: freno };

  MailApp.sendEmail({
    to: DESTINO,
    replyTo: correo,
    name: 'Design & Lines',
    subject: 'Encargo: ' + ESTILOS[estilo] + ', ' + FORMATOS[formato] + ', ' + total,
    body: [
      'Nuevo pedido desde designandlines.net', '',
      'Nombre: ' + nombre, 'Correo: ' + correo, 'Idioma: ' + (texto('lang') === 'en' ? 'inglés' : 'español'), '',
      'Estilo: ' + ESTILOS[estilo], 'Formato: ' + FORMATOS[formato], 'Personajes extra: ' + extra,
      'Armadura o vestuario complejo: ' + (complejo ? 'sí' : 'no'), 'Total estimado: ' + total + ' (sin comisión de PayPal)', '',
      'Idea:', idea, '', 'Responde a este correo para escribirle directamente al cliente.',
    ].join('\n'),
  });
  return { ok: true };
}

/** Devuelve '' si se puede enviar, o el motivo para no hacerlo. */
function hayCupo(correo) {
  const lock = LockService.getScriptLock();
  lock.waitLock(8000);
  try {
    const cache = CacheService.getScriptCache();
    const hora = Math.floor(Date.now() / 3600000);
    const kCliente = 'c' + hora + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, correo.toLowerCase()));
    const kTotal = 't' + hora;
    const cliente = Number(cache.get(kCliente) || 0);
    const total = Number(cache.get(kTotal) || 0);
    if (cliente >= MAX_POR_CLIENTE) return 'limite';
    if (total >= MAX_TOTAL) return 'envio';
    cache.put(kCliente, String(cliente + 1), 3600);
    cache.put(kTotal, String(total + 1), 3600);
    return '';
  } finally {
    lock.releaseLock();
  }
}

function dinero(n) {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : r.toFixed(2);
}

function responder(datos) {
  return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON);
}
