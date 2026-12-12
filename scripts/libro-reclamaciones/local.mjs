import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const workDir = process.env.MV_BOOK_TEST_DIR;
if (!workDir) throw new Error('Indica un directorio local privado en MV_BOOK_TEST_DIR para usar datos ficticios.');
const directory = resolve(workDir);
mkdirSync(directory, { recursive: true, mode: 0o700 });
process.umask(0o077);
const db = new DatabaseSync(join(directory, 'libro-pruebas.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS hojas (
    folio INTEGER PRIMARY KEY AUTOINCREMENT,
    solicitud TEXT UNIQUE NOT NULL,
    resumen TEXT NOT NULL,
    fecha TEXT NOT NULL,
    datos TEXT NOT NULL,
    respuesta TEXT,
    fecha_respuesta TEXT
  );
  CREATE TABLE IF NOT EXISTS salidas (
    folio INTEGER NOT NULL REFERENCES hojas(folio),
    clase TEXT NOT NULL,
    destino TEXT NOT NULL,
    fecha TEXT NOT NULL,
    cuerpo TEXT NOT NULL,
    PRIMARY KEY (folio, clase)
  );
`);

const identifier = 'Marianela Trajes de Baño S.A.C. · RUC 20604664927 · Jirón Preciados 145, Santiago de Surco, Lima';
const deadline = 'El proveedor debe dar respuesta al reclamo o queja en un máximo de 15 días hábiles, improrrogables.';
const disclaimer = 'La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el Indecopi.';
const localDate = new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'full', timeStyle: 'short' });
const localYear = new Intl.DateTimeFormat('en', { timeZone: 'America/Lima', year: 'numeric' });
const textFields = [
  ['name', 'Nombre completo', 160], ['address', 'Domicilio', 200],
  ['document', 'Número de documento', 24], ['phone', 'Teléfono (opcional)', 30, true],
  ['email', 'Correo para recibir copia y respuesta', 254], ['guardian', 'Padre, madre o representante (si corresponde)', 160, true],
  ['item', 'Identificación del producto o servicio', 200], ['amount', 'Monto reclamado en soles (si corresponde)', 16, true],
  ['details', 'Detalle de lo ocurrido', 4000], ['request', 'Pedido o solución solicitada', 2000],
];
const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const folioLabel = (row) => `${String(row.folio).padStart(9, '0')}-${localYear.format(new Date(row.fecha))}`;

function page(title, content) {
  return `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>
    *{box-sizing:border-box}body{font:16px/1.5 system-ui;color:#25201b;background:#faf7f2;margin:0}main{margin:auto;max-width:46rem;padding:1.25rem}h1,h2{font-family:Georgia,serif}label{display:block;margin:1rem 0}input,textarea,select{display:block;width:100%;font:inherit;padding:.55rem;border:1px solid #776756;background:#fff;color:#25201b}textarea{min-height:6rem}button{padding:.7rem 1rem;background:#25201b;color:white;border:0;font:inherit;cursor:pointer}fieldset{border:1px solid #bdb0a4;margin:0 0 1rem}aside{color:#743522;padding:.55rem;border:1px solid}dt{font-weight:700}dd{margin:0 0 1rem;white-space:pre-wrap;overflow-wrap:anywhere}@media print{body{background:white}aside,form,button{display:none}main{max-width:none;padding:0}}
  </style><main><aside>Prueba local. Escribe únicamente datos ficticios. El correo se simula en una bandeja local.</aside><h1>${title}</h1><p>${identifier}</p>${content}</main></html>`;
}

function field([key, label, max, optional]) {
  const attrs = `name="${key}" maxlength="${max}"${optional ? '' : ' required'}`;
  return `<label>${label}${max > 250 && key !== 'email' ? `<textarea ${attrs}></textarea>` : `<input ${attrs} type="${key === 'email' ? 'email' : 'text'}">`}</label>`;
}

function select(key, label, options) {
  return `<label>${label}<select name="${key}" required>${options.map((option) => `<option>${option}</option>`).join('')}</select></label>`;
}

function form() {
  return page('Libro de Reclamaciones', `
    <p>${deadline}</p><p><a href="/privacidad">Tratamiento de datos para la atención de solicitudes</a></p>
    <form method="post"><input type="hidden" name="submission" value="${randomUUID()}">
    <fieldset><legend>Identificación de la persona consumidora</legend>
      ${select('documentType', 'Tipo de documento', ['DNI', 'Carné de extranjería', 'Otro'])}
      ${textFields.slice(0, 6).map(field).join('')}
    </fieldset>
    <fieldset><legend>Bien contratado</legend>
      ${select('itemType', 'Tipo de bien', ['Producto', 'Servicio'])}
      ${textFields.slice(6, 8).map(field).join('')}
    </fieldset>
    <fieldset><legend>Detalle y pedido</legend>
      <p><strong>Reclamo</strong> por disconformidad con un producto o servicio. <strong>Queja</strong> por disconformidad con la atención u otro asunto ajeno al producto o servicio.</p>
      ${select('kind', 'Tipo de presentación', ['Reclamo', 'Queja'])}${textFields.slice(8).map(field).join('')}
    </fieldset>
    <p>${disclaimer}</p><button type="submit">Registrar y obtener mi copia</button></form>`);
}

function receiptLines(row) {
  const data = JSON.parse(row.datos);
  return [
    ['Hoja de Reclamación', folioLabel(row)], ['Fecha de presentación', localDate.format(new Date(row.fecha))],
    ['Tipo de presentación', data.kind], ['Tipo de bien', data.itemType], ['Tipo de documento', data.documentType],
    ...textFields.map(([key, label]) => [label, data[key]]),
  ].filter(([, value]) => value);
}

function store(formData) {
  const submission = formData.get('submission') ?? '';
  if (!/^[0-9a-f-]{36}$/.test(submission)) throw new Error('Recarga el formulario y vuelve a enviar.');
  const data = {};
  for (const [key, label, max, optional] of textFields) {
    const value = formData.get(key)?.trim() ?? '';
    if ((!value && !optional) || value.length > max) throw new Error(`Revisa el campo «${label}».`);
    data[key] = value;
  }

  for (const [key, values] of [['documentType', ['DNI', 'Carné de extranjería', 'Otro']], ['kind', ['Reclamo', 'Queja']], ['itemType', ['Producto', 'Servicio']]]) {
    const value = formData.get(key);
    if (!values.includes(value)) throw new Error('Selecciona las opciones indicadas.');
    data[key] = value;
  }
  if (data.documentType === 'DNI' && !/^\d{8}$/.test(data.document)) throw new Error('El DNI debe tener ocho dígitos.');
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(data.email)) throw new Error('Revisa el correo indicado.');
  if (data.amount && !/^\d+(?:[.,]\d{1,2})?$/.test(data.amount)) throw new Error('Indica el monto en soles.');
  const json = JSON.stringify(data);
  const summary = createHash('sha256').update(json).digest('hex');

  db.exec('BEGIN IMMEDIATE');
  try {
    let row = db.prepare('SELECT * FROM hojas WHERE solicitud = ?').get(submission);
    if (row && row.resumen !== summary) throw new Error('Abre una hoja nueva para presentar otra solicitud.');
    if (!row) {
      row = db.prepare('INSERT INTO hojas(solicitud, resumen, fecha, datos) VALUES (?, ?, ?, ?) RETURNING *')
        .get(submission, summary, new Date().toISOString(), json);
      const copy = ['Libro de Reclamaciones', identifier, ...receiptLines(row).map(([label, value]) => `${label}: ${value}`), deadline, disclaimer].join('\n');
      db.prepare('INSERT INTO salidas VALUES (?, ?, ?, ?, ?)').run(row.folio, 'recepción', data.email, row.fecha, copy);
    }
    db.exec('COMMIT');
    return row;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const [, , mode, number, responseFile] = process.argv;
if (mode === 'listar') {
  console.table(db.prepare('SELECT folio, fecha, fecha_respuesta FROM hojas ORDER BY folio DESC').all());
} else if (mode === 'ver') {
  console.log(db.prepare('SELECT clase, destino, fecha, cuerpo FROM salidas WHERE folio = ?').all(Number(number)));
} else if (mode === 'responder') {
  const body = readFileSync(responseFile, 'utf8').trim();
  const row = db.prepare('SELECT * FROM hojas WHERE folio = ?').get(Number(number));
  if (!row || row.respuesta || !body || body.length > 12000) throw new Error('Revisa el folio y el texto de respuesta.');
  db.exec('BEGIN IMMEDIATE');
  try {
    const now = new Date().toISOString();
    db.prepare('UPDATE hojas SET respuesta = ?, fecha_respuesta = ? WHERE folio = ?').run(body, now, row.folio);
    db.prepare('INSERT INTO salidas VALUES (?, ?, ?, ?, ?)').run(row.folio, 'respuesta', JSON.parse(row.datos).email, now, `Hoja ${folioLabel(row)}\n${body}`);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  console.log(`Respuesta registrada en la bandeja local. Hoja ${folioLabel(row)}.`);
} else if (!mode) {
  const port = Number(process.env.PORT ?? 4330);
  createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (req.method === 'GET' && req.url === '/privacidad') return res.end(page('Tratamiento de datos', '<p>En esta prueba los datos ficticios se guardan en un archivo privado del entorno local, para comprobar el registro y la copia. <a href="/">Volver al formulario</a></p>'));
    if (req.url !== '/') return res.writeHead(404).end();
    if (req.method === 'GET') return res.end(form());
    if (req.method !== 'POST') return res.writeHead(405, { Allow: 'GET, POST' }).end();
    if (req.headers.origin !== `http://127.0.0.1:${port}` || !req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) {
      return res.writeHead(403).end();
    }
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 64_000) return res.writeHead(413).end();
        chunks.push(chunk);
      }
      const row = store(new URLSearchParams(Buffer.concat(chunks).toString('utf8')));
      const copy = receiptLines(row).map(([key, value]) => `<dt>${key}</dt><dd>${escape(value)}</dd>`).join('');
      return res.end(page('Copia de tu Hoja de Reclamación', `<p>Recepción registrada. Puedes imprimir o guardar esta copia como PDF desde tu navegador.</p><dl>${copy}</dl><p>${deadline}</p><p>${disclaimer}</p><button type="button" onclick="print()">Imprimir copia</button>`));
    } catch (error) {
      return res.writeHead(400).end(page('Revisa tu solicitud', `<p>${escape(error.code ? 'La solicitud no se pudo guardar.' : error.message)}</p><p>Usa Atrás para revisar los datos.</p>`));
    }
  }).listen(port, '127.0.0.1', () => console.log(`Libro de pruebas en http://127.0.0.1:${port}/`));
} else {
  throw new Error('Opciones válidas: listar, ver FOLIO, responder FOLIO ARCHIVO.');
}
