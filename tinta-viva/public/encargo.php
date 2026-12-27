<?php
// Recibe los pedidos del formulario y los envía por correo. Requiere PHP 7.2 o superior con mail() activo.
// ---- Configuración ----
const DESTINO   = 'rglopez27@gmail.com';         // quién recibe los pedidos
const REMITENTE = 'contact@designandlines.com'; // debe ser una casilla de tu propio dominio
const MAX_POR_HORA = 5;                         // pedidos por visitante
// -----------------------

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function responder($codigo, $datos) {
    http_response_code($codigo);
    echo json_encode($datos);
    exit;
}
function largo($s) { return preg_match_all('/./us', $s); }
function linea($s) { return trim(preg_replace('/[\x00-\x1F\x7F]+/', ' ', $s)); }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { header('Allow: POST'); responder(405, ['error' => 'metodo']); }
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) responder(415, ['error' => 'formato']);
$origen = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origen !== '') {
    $o = parse_url($origen);
    $host = ($o['host'] ?? '') . (isset($o['port']) ? ':' . $o['port'] : '');
    if (strcasecmp($host, $_SERVER['HTTP_HOST'] ?? '') !== 0) responder(403, ['error' => 'origen']);
}
$crudo = file_get_contents('php://input', false, null, 0, 40001);
if (strlen($crudo) > 40000) responder(413, ['error' => 'tamano']);
$d = json_decode($crudo, true);
if (!is_array($d)) responder(400, ['error' => 'formato']);

$texto = function ($k) use ($d) { return isset($d[$k]) && is_string($d[$k]) ? $d[$k] : ''; };
// Campo trampa: las personas no lo ven; si viene lleno, es un robot.
if ($texto('web') !== '') responder(200, ['ok' => true]);

$nombre = linea($texto('name'));
$correo = trim($texto('mail'));
$idea   = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', str_replace("\r\n", "\n", $texto('desc'))));
$mal = [];
if ($idea === '' || largo($idea) > 5000) $mal[] = 'desc';
if ($nombre === '' || largo($nombre) > 100) $mal[] = 'name';
if (strlen($correo) > 254 || !filter_var($correo, FILTER_VALIDATE_EMAIL)) $mal[] = 'mail';

// El precio se calcula aquí: nunca se acepta el que envía el navegador.
$precios = json_decode((string) @file_get_contents(__DIR__ . '/precios.json'), true);
if (!is_array($precios)) { error_log('encargo.php: falta precios.json'); responder(500, ['error' => 'config']); }
$estilo  = $texto('style');
$formato = $texto('size');
$extra   = $d['extra'] ?? 0;
$complejo = ($d['complex'] ?? false) === true;
if (!isset($precios['styles'][$estilo][$formato]) || !is_int($extra) || $extra < 0 || $extra > 9) $mal[] = 'opciones';
if ($mal) responder(422, ['error' => 'campos', 'campos' => $mal]);

$base = $precios['styles'][$estilo][$formato];
$min = $max = $base + $extra * $base * $precios['extraFactor'];
if ($complejo) { $min += $precios['complex'][0]; $max += $precios['complex'][1]; }
$dinero = function ($n) { return round($n, 2) == round($n) ? (string) round($n) : number_format($n, 2, '.', ''); };
$total = $dinero($min) . ($max > $min ? '-' . $dinero($max) : '') . ' USD';

// Límite por visitante. Se guarda un hash de la IP, no la IP.
$archivo = sys_get_temp_dir() . '/encargo_' . hash('sha256', __DIR__ . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''));
$f = @fopen($archivo, 'c+');
if ($f) {
    flock($f, LOCK_EX);
    $veces = array_filter(array_map('intval', explode(',', (string) stream_get_contents($f))), function ($t) { return $t > time() - 3600; });
    if (count($veces) >= MAX_POR_HORA) { fclose($f); responder(429, ['error' => 'limite']); }
    $veces[] = time();
    ftruncate($f, 0); rewind($f); fwrite($f, implode(',', $veces)); fclose($f);
}

$estilos  = ['grises' => 'Grises', 'tinta' => 'Tinta', 'plano' => 'Color plano', 'color' => 'Color completo'];
$formatos = ['linea' => 'Solo línea', 'busto' => 'Busto', 'medio' => 'Medio cuerpo', 'completo' => 'Cuerpo completo'];
$nEstilo  = $estilos[$estilo] ?? $estilo;
$nFormato = $formatos[$formato] ?? $formato;
$cuerpo = implode("\n", [
    'Nuevo pedido desde designandlines.com', '',
    "Nombre: $nombre", "Correo: $correo", 'Idioma: ' . ($texto('lang') === 'en' ? 'inglés' : 'español'), '',
    "Estilo: $nEstilo", "Formato: $nFormato", 'Personajes extra: ' . $extra,
    'Armadura o vestuario complejo: ' . ($complejo ? 'sí' : 'no'), "Total estimado: $total (sin comisión de PayPal)", '',
    'Idea:', $idea, '', 'Responde a este correo para escribirle directamente al cliente.',
]);
$utf8 = function ($s) { return '=?UTF-8?B?' . base64_encode($s) . '?='; };
$cabeceras = implode("\r\n", [
    'From: Design & Lines <' . REMITENTE . '>', 'Reply-To: <' . $correo . '>', 'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64',
]);
$ok = @mail(DESTINO, $utf8("Encargo: $nEstilo, $nFormato, $total"), chunk_split(base64_encode($cuerpo)), $cabeceras, '-f' . REMITENTE);
if (!$ok) { error_log('encargo.php: mail() no pudo entregar el pedido'); responder(502, ['error' => 'envio']); }
responder(200, ['ok' => true]);
