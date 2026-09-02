/* ═══════════════════════════════════════════════════════════════════
   CHASKI — Motor de rastreo
   RyC Contratistas Generales SAC · YACUSOL · Huaraz, Áncash

   Se ejecuta en GitHub Actions todos los días a las 06:00 de Perú.
   Lee las fuentes, filtra Áncash, puntúa el encaje y reescribe
   oportunidades.json.

   REGLA DE ORO: si una fuente falla, NO se borra lo que ya había.
   Un archivo vacío es peor que uno viejo. Todo queda anotado en
   el bloque "diagnostico" del propio JSON.
   ═══════════════════════════════════════════════════════════════════ */

import { readFile, writeFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';

const SALIDA = 'oportunidades.json';
const HOY = new Date(); HOY.setHours(0, 0, 0, 0);

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
           '(KHTML, like Gecko) Chrome/125.0 Safari/537.36';

const diagnostico = [];
const log = (...a) => console.log(...a);

/* ─────────────────────────────────────────────────────────────
   1. VOCABULARIO — el corazón del motor

   Cada grupo son sinónimos reales del oficio. El pozo a tierra
   del 01/09 no decía "instalaciones eléctricas": decía
   "mantenimiento del laboratorio de referencia". Y el objeto
   solar era "refrigeradora de vacunas solar horizontal".
   Por eso se busca por OBJETO, no por rubro.
   ───────────────────────────────────────────────────────────── */
const VOCABULARIO = [
  { rubro: 'Pozo a tierra', peso: 20, terminos: [
    'pozo a tierra', 'pozos a tierra', 'puesta a tierra', 'puesto a tierra',
    'sistema de puesta a tierra', 'spat', 'telurometro', 'telurómetro',
    'resistencia de puesta a tierra', 'malla a tierra', 'aterramiento' ] },

  { rubro: 'Solar', peso: 19, terminos: [
    'solar', 'fotovoltaic', 'panel solar', 'paneles solares', 'terma solar',
    'termas solares', 'agua caliente sanitaria', 'colector solar',
    'luminaria solar', 'energia renovable', 'energía renovable' ] },

  { rubro: 'Eléctrico', peso: 17, terminos: [
    'electric', 'eléctric', 'electrific', 'tablero', 'acometida',
    'subestacion', 'subestación', 'media tension', 'media tensión',
    'baja tension', 'baja tensión', 'redes primarias', 'redes secundarias',
    'grupo electrogeno', 'grupo electrógeno', 'ups', 'estabilizador',
    'transformador', 'alumbrado', 'luminaria', 'iluminacion', 'iluminación' ] },

  { rubro: 'Electromecánico', peso: 16, terminos: [
    'electromecanic', 'electromecánic', 'bombeo', 'motor', 'arrancador',
    'arranque', 'faja transportadora', 'compresor', 'camara frigorifica',
    'cámara frigorífica', 'cadena de frio', 'cadena de frío', 'refrigerador',
    'aire acondicionado', 'climatizacion', 'climatización', 'ascensor' ] },

  { rubro: 'Seguridad', peso: 12, terminos: [
    'luces de emergencia', 'contra incendio', 'contraincendio', 'extintor',
    'alarma', 'pararrayo', 'descargas atmosfericas', 'descargas atmosféricas' ] },

  { rubro: 'Consultoría', peso: 11, terminos: [
    'supervision de obra', 'supervisión de obra', 'expediente tecnico',
    'expediente técnico', 'consultoria de obra', 'consultoría de obra',
    'residencia de obra', 'peritaje', 'liquidacion de obra' ] },

  { rubro: 'Infraestructura', peso: 7, terminos: [
    'mantenimiento', 'data center', 'laboratorio', 'centro de salud',
    'posta medica', 'posta médica', 'quirofano', 'quirófano', 'hospital',
    'agua potable', 'alcantarillado', 'saneamiento', 'planta de tratamiento',
    'valorizacion de residuos', 'valorización de residuos', 'losa deportiva',
    'complejo deportivo', 'local comunal', 'aula', 'cerco perimetrico' ] }
];

/* Provincias: cercanía al Callejón de Huaylas */
const PROVINCIAS = {
  'huaraz': 15, 'recuay': 14, 'carhuaz': 15, 'yungay': 14, 'huaylas': 13,
  'huari': 6, 'bolognesi': 5, 'aija': 8, 'corongo': 4,
  'mariscal luzuriaga': 4, 'carlos fermin fitzcarrald': 4,
  'carlos fermín fitzcarrald': 4, 'asuncion': 4, 'asunción': 4,
  'pomabamba': 3, 'sihuas': 3, 'pallasca': 3, 'santa': 4,
  'casma': 3, 'huarmey': 3, 'ocros': 4, 'antonio raimondi': 3
};

/* Pistas de que algo es de Áncash aunque no lo diga */
const PISTAS_ANCASH = [
  'ancash', 'áncash', 'huaraz', 'recuay', 'carhuaz', 'yungay', 'caraz',
  'huaylas', 'huari', 'san marcos', 'chavin', 'chavín', 'independencia',
  'chimbote', 'casma', 'huarmey', 'pomabamba', 'sihuas', 'corongo',
  'bolognesi', 'aija', 'ocros', 'pallasca', 'marcara', 'marcará',
  'unasam', 'antunez de mayolo', 'antúnez de mayolo', 'diresa'
];

/* ─────────────────────────────────────────────────────────────
   2. UTILIDADES
   ───────────────────────────────────────────────────────────── */

const norm = s => (s || '')
  .toString()
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

const limpiar = s => (s || '').toString().replace(/\s+/g, ' ').trim();

async function traer(url, intentos = 3) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'es-PE,es;q=0.9' },
        signal: AbortSignal.timeout(30000)
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } catch (e) {
      if (i === intentos) throw e;
      await new Promise(r => setTimeout(r, 1500 * i));
    }
  }
}

const pausa = ms => new Promise(r => setTimeout(r, ms));

/* Fechas: acepta DD/MM/AAAA y AAAA-MM-DD */
function aISO(txt) {
  if (!txt) return null;
  let m = txt.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = txt.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

function diasRestantes(iso) {
  if (!iso) return null;
  const [a, m, d] = iso.split('-').map(Number);
  return Math.round((new Date(a, m - 1, d) - HOY) / 86400000);
}

/* Hora en 24h. Acepta "14:00", "2:00 p.m.", "10:00 AM".
   Si no hay hora clara devuelve null: MÁS VALE NINGUNA QUE UNA MAL.
   Una hora equivocada hace llegar tarde creyendo que se va a tiempo. */
function horaDe(txt) {
  const m = (txt || '').match(/(\d{1,2}):(\d{2})\s*([AaPp])?\.?\s*\.?[Mm]?\.?/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const suf = (m[3] || '').toLowerCase();
  if (suf === 'p' && h < 12) h += 12;
  if (suf === 'a' && h === 12) h = 0;
  if (h > 23) return null;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

/* ─────────────────────────────────────────────────────────────
   3. PUNTAJE DE ENCAJE — los siete factores, sobre 100
   Es guía de priorización, no garantía. Igual que siempre.
   ───────────────────────────────────────────────────────────── */
function puntuar(o) {
  const txt = norm(o.titulo + ' ' + (o.oficial.entidad || '') + ' ' +
                   (o.analisis?.detalle || ''));

  /* Afinidad: el mejor grupo de vocabulario que aparece */
  let afinidad = 0;
  const rubros = [];
  for (const g of VOCABULARIO) {
    if (g.terminos.some(t => txt.includes(t))) {
      rubros.push(g.rubro);
      afinidad = Math.max(afinidad, g.peso);
    }
  }
  /* Dos rubros distintos suman: un objeto que junta solar y eléctrico
     calza mejor que uno que solo toca uno */
  if (rubros.length >= 2) afinidad = Math.min(20, afinidad + 2);

  /* Distancia al Callejón */
  const prov = norm(o.oficial.provincia);
  let distancia = PROVINCIAS[prov] ?? 4;

  /* Plazo: ni tan justo que no alcance, ni tan lejos que se olvide */
  const d = diasRestantes(o.oficial.cierra);
  let plazo = 0;
  if (d === null) plazo = 5;
  else if (d < 0) plazo = 0;
  else if (d === 0) plazo = 3;
  else if (d === 1) plazo = 5;
  else if (d <= 3) plazo = 8;
  else if (d <= 7) plazo = 12;
  else if (d <= 20) plazo = 15;
  else plazo = 13;

  /* Vía de entrada: los menores y servicios se cotizan directo */
  const menor = /menor/i.test(o.oficial.modalidad || '');
  const tipo = norm(o.oficial.tipo);
  let subcontrato = 10;
  if (menor) subcontrato = 15;
  else if (tipo.includes('servicio')) subcontrato = 14;
  else if (tipo.includes('consultor')) subcontrato = 11;
  else if (tipo.includes('obra')) subcontrato = 12;
  else if (tipo.includes('bien')) subcontrato = 12;

  /* Competencia: más alto = menos rivales.
     Distrito chico y lejano espanta a las empresas de Lima. */
  let competencia = 5;
  if (menor) competencia += 2;
  if (distancia <= 6) competencia += 2;
  if (/distrital/i.test(o.oficial.entidad || '')) competencia += 1;
  competencia = Math.min(10, competencia);

  /* Monto: casi nunca se publica. 6 es el punto neutro. */
  let monto = 6;
  if (tipo.includes('obra')) monto = 8;
  if (menor) monto = 4;

  /* Requisitos acreditables: alto si es del rubro con historial */
  let requisitos = 7;
  if (rubros.includes('Pozo a tierra')) requisitos = 13;
  else if (rubros.includes('Eléctrico') || rubros.includes('Electromecánico')) requisitos = 10;
  else if (rubros.includes('Solar')) requisitos = 10;
  if (menor) requisitos += 2;
  requisitos = Math.min(15, requisitos);

  return {
    encaje: { afinidad, distancia, monto, subcontrato, competencia, plazo, requisitos },
    rubros: rubros.length ? rubros : ['Por clasificar']
  };
}

/* ─────────────────────────────────────────────────────────────
   4. FUENTE — Contrataciones menores del OECE
   Es la que más produce. Se abre la ficha de cada candidato
   porque el listado miente: muestra "1 día más" / "2 días" y
   se contradice entre cargas. Solo la ficha trae la HORA.
   ───────────────────────────────────────────────────────────── */
async function fuenteMenores() {
  const nombre = 'Contrataciones menores ≤ 8 UIT';
  const encontradas = [];
  const ids = new Set();

  try {
    /* Listado ordenado por publicación, primeras páginas */
    for (let p = 1; p <= 4; p++) {
      const url = `https://licitacionesperu.pe/contrataciones-menores/` +
                  `?status=Vigente&year=${HOY.getFullYear()}&cotizable=1` +
                  `&sort=published_at+DESC&page=${p}`;
      const html = await traer(url);
      for (const m of html.matchAll(/\/contrataciones-menores\/(\d{4,7})\/?["'#]/g)) {
        ids.add(m[1]);
      }
      await pausa(600);
    }
    log(`  · ${ids.size} fichas candidatas en el listado`);

    /* Se abre cada ficha y se filtra por Áncash */
    let leidas = 0;
    for (const id of ids) {
      try {
        const html = await traer(`https://licitacionesperu.pe/contrataciones-menores/${id}/`, 2);
        const $ = cheerio.load(html);
        const texto = limpiar($('body').text());
        leidas++;

        if (!/ANCASH|ÁNCASH/i.test(texto)) { await pausa(250); continue; }

        const titulo = limpiar($('h1').first().text()) ||
                       limpiar($('title').text()).split('·')[0];

        /* "Fin cotización" es el único campo que manda.
           La hora SOLO se toma de la ventana de texto que sigue a esa
           etiqueta. Nunca del resto de la página: ahí hay relojes de
           publicación y de servidor que darían una hora falsa. */
        let cierra = null, hora = null;
        const iFin = texto.search(/Fin\s*(?:de\s*)?cotizaci[oó]n/i);
        if (iFin >= 0) {
          const ventana = texto.slice(iFin, iFin + 90);
          cierra = aISO(ventana);
          hora = horaDe(ventana.replace(/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/, ''));
        }
        if (!cierra) {
          const f = texto.match(/(\d{1,2}\/\d{1,2}\/\d{4})/g) || [];
          cierra = aISO(f[f.length - 1]);
        }

        const entidad = limpiar(
          texto.match(/Gobierno Regional de [A-Za-zÁÉÍÓÚáéíóúñÑ\- ]{3,60}/)?.[0] ||
          texto.match(/Municipalidad [A-Za-zÁÉÍÓÚáéíóúñÑ\- ]{3,60}/)?.[0] ||
          texto.match(/Universidad [A-Za-zÁÉÍÓÚáéíóúñÑ\- ]{3,60}/)?.[0] || ''
        );

        /* ANCASH / PROVINCIA / DISTRITO */
        const ubi = texto.match(/ANCASH\s*\/\s*([A-ZÁÉÍÓÚÑ ]{3,30})\s*\/\s*([A-ZÁÉÍÓÚÑ ]{3,30})/i);

        const nomen = texto.match(/CM-\s*\d+\s*-\s*\d{4}\s*-[A-ZÁÉÍÓÚÑ0-9 \-\."]{3,60}/i)?.[0];

        encontradas.push({
          _id: 'cm' + id,
          titulo: titulo || 'Contratación menor ' + id,
          oficial: {
            entidad: entidad || 'No verificada',
            unidad: 'No verificada',
            nomenclatura: limpiar(nomen) || 'No publicada',
            contrato: id,
            tipo: /bien/i.test(texto) && !/servicio/i.test(texto) ? 'Bien' : 'Servicio',
            modalidad: 'Contratación menor ≤ 8 UIT · cotizable',
            provincia: limpiar(ubi?.[1]) || 'No verificada',
            distrito: limpiar(ubi?.[2]) || 'No verificado',
            cierra, hora, cui: null, monto: null,
            fuente: 'OECE — contrataciones menores',
            fuente_url: `https://licitacionesperu.pe/contrataciones-menores/${id}/`,
            verificado: HOY.toISOString().slice(0, 10)
          }
        });
        await pausa(250);
      } catch { /* una ficha caída no tumba el barrido */ }
    }
    diagnostico.push({ fuente: nombre, estado: 'ok', fichas_leidas: leidas, de_ancash: encontradas.length });
  } catch (e) {
    diagnostico.push({ fuente: nombre, estado: 'FALLÓ', error: String(e.message || e) });
  }
  return encontradas;
}

/* ─────────────────────────────────────────────────────────────
   5. FUENTE — Registro formal de Áncash (PerúLicitaciones)
   Se leen TODAS las páginas. Las intermedias son las que se
   pierden, y son las que sacaron a Carhuaz del anonimato.
   Las columnas se detectan por contenido, no por posición:
   así el parser no se rompe si el sitio reordena la tabla.
   ───────────────────────────────────────────────────────────── */
async function fuenteRegistro() {
  const nombre = 'PerúLicitaciones — Áncash';
  const encontradas = [];
  try {
    let filas = 0;
    for (let p = 1; p <= 4; p++) {
      const html = await traer(`https://www.perulicitaciones.com/departamento/ancash/${p}.html`);
      const $ = cheerio.load(html);
      const trs = $('table tr').toArray();
      if (trs.length <= 1) break;

      for (const tr of trs) {
        const celdas = $(tr).find('td').toArray().map(td => limpiar($(td).text()));
        if (celdas.length < 3) continue;
        filas++;

        const fechas = celdas.map(aISO).filter(Boolean);
        if (!fechas.length) continue;
        const cierra = fechas[fechas.length - 1];      /* la última es el límite */
        if (diasRestantes(cierra) < 0) continue;        /* vencido: no se reporta */

        const entidad = celdas.find(c => /municipalidad|gobierno|universidad|servicio de agua|empresa/i.test(c)) || '';
        const tipo = celdas.find(c => /^(obra|bien|servicio|consultor)/i.test(c)) || '';

        /* La provincia se busca en TODO el texto de la fila, no en una
           celda exacta: suele venir pegada al distrito o al objeto. */
        const filaTxt = ' ' + norm(celdas.join(' ')) + ' ';
        const provincia = Object.keys(PROVINCIAS)
          .filter(p => filaTxt.includes(' ' + p + ' ') || filaTxt.includes(' ' + p + ','))
          .sort((x, y) => y.length - x.length)[0] || '';
        const titulo = celdas
          .filter(c => c !== entidad && c !== tipo && c !== provincia && !aISO(c) && c.length > 25)
          .sort((a, b) => b.length - a.length)[0] || '';

        if (!titulo) continue;

        encontradas.push({
          _id: 'pl' + norm(titulo).slice(0, 40).replace(/[^a-z0-9]+/g, '-'),
          titulo: titulo.slice(0, 160),
          oficial: {
            entidad: entidad || 'No verificada',
            unidad: 'No verificada',
            nomenclatura: 'No publicada',
            tipo: tipo || 'No verificado',
            modalidad: 'No verificada',
            provincia: provincia || 'No verificada',
            distrito: 'No verificado',
            cierra, hora: null, cui: null, monto: null,
            fuente: 'PerúLicitaciones',
            fuente_url: `https://www.perulicitaciones.com/departamento/ancash/${p}.html`,
            verificado: HOY.toISOString().slice(0, 10)
          }
        });
      }
      await pausa(700);
    }
    diagnostico.push({ fuente: nombre, estado: 'ok', filas_leidas: filas, vigentes: encontradas.length });
  } catch (e) {
    diagnostico.push({ fuente: nombre, estado: 'FALLÓ', error: String(e.message || e) });
  }
  return encontradas;
}

/* ─────────────────────────────────────────────────────────────
   6. FUENTE — PerúContrata
   Detecta lo nuevo antes que el registro. Dos veces esta semana
   trajo procesos que PerúLicitaciones no tenía.
   ───────────────────────────────────────────────────────────── */
async function fuentePerucontrata() {
  const nombre = 'PerúContrata — Áncash';
  const encontradas = [];
  try {
    const html = await traer('https://www.perucontrata.com.pe/licitaciones-peru/ancash/');
    const $ = cheerio.load(html);

    $('article, .card, li, tr, div').each((_, el) => {
      const t = limpiar($(el).text());
      if (t.length < 60 || t.length > 700) return;
      const fechas = (t.match(/\d{1,2}\/\d{1,2}\/\d{4}/g) || []).map(aISO);
      if (fechas.length < 2) return;

      const cierra = fechas.sort()[fechas.length - 1];
      if (diasRestantes(cierra) < 0) return;
      if (!PISTAS_ANCASH.some(p => norm(t).includes(p))) return;

      const titulo = t.replace(/\d{1,2}\/\d{1,2}\/\d{4}/g, '').slice(0, 160);
      const id = 'pc' + norm(titulo).slice(0, 40).replace(/[^a-z0-9]+/g, '-');
      if (encontradas.some(x => x._id === id)) return;

      encontradas.push({
        _id: id,
        titulo: limpiar(titulo),
        oficial: {
          entidad: limpiar(t.match(/(Municipalidad|Gobierno|Universidad)[^,\.]{3,60}/)?.[0]) || 'No verificada',
          unidad: 'No verificada', nomenclatura: 'No publicada',
          tipo: (t.match(/\b(Obra|Bien|Servicio|Consultor[ií]a)\b/i)?.[0]) || 'No verificado',
          modalidad: (t.match(/(Licitaci[oó]n P[uú]blica[^\.,]{0,12}|Concurso P[uú]blico[^\.,]{0,12}|Adjudicaci[oó]n[^\.,]{0,20})/i)?.[0]) || 'No verificada',
          provincia: 'No verificada', distrito: 'No verificado',
          cierra, hora: null, cui: null, monto: null,
          fuente: 'PerúContrata',
          fuente_url: 'https://www.perucontrata.com.pe/licitaciones-peru/ancash/',
          verificado: HOY.toISOString().slice(0, 10)
        }
      });
    });
    diagnostico.push({ fuente: nombre, estado: 'ok', vigentes: encontradas.length });
  } catch (e) {
    diagnostico.push({ fuente: nombre, estado: 'FALLÓ', error: String(e.message || e) });
  }
  return encontradas;
}

/* ─────────────────────────────────────────────────────────────
   7. ARMADO
   ───────────────────────────────────────────────────────────── */
async function main() {
  log('CHASKI — barrido del', HOY.toISOString().slice(0, 10));

  const previo = JSON.parse(await readFile(SALIDA, 'utf8'));

  log('▸ Contrataciones menores…');   const a = await fuenteMenores();
  log('▸ Registro de Áncash…');       const b = await fuenteRegistro();
  log('▸ PerúContrata…');             const c = await fuentePerucontrata();

  const crudas = [...a, ...b, ...c];
  const vistos = new Set();
  const oportunidades = [];

  for (const o of crudas) {
    const clave = norm(o.titulo).slice(0, 55);
    if (vistos.has(clave)) continue;
    vistos.add(clave);

    const d = diasRestantes(o.oficial.cierra);
    if (d === null || d < 0) continue;

    const { encaje, rubros } = puntuar(o);
    const total = Object.values(encaje).reduce((x, y) => x + y, 0);

    /* Umbral: por debajo de 45 es ruido, no oportunidad */
    if (total < 45) continue;

    const id = o._id; delete o._id;
    oportunidades.push({
      id,
      titulo: o.titulo,
      oficial: o.oficial,
      analisis: {
        resumen: `${rubros.join(' · ')} · cierra en ${d} día${d === 1 ? '' : 's'}.`,
        detalle: 'Detectado automáticamente por el motor. Abre la ficha de origen ' +
                 'para confirmar alcance, valor referencial y requisitos antes de cotizar.',
        rubros,
        via: /menor/i.test(o.oficial.modalidad) || /servicio/i.test(o.oficial.tipo)
             ? 'directa' : 'subcontrato',
        certeza: 'hipotesis'
      },
      porverificar: [
        o.oficial.hora
          ? `Confirmar en la ficha que la hora de cierre es ${o.oficial.hora}`
          : 'ABRIR LA FICHA Y VER LA HORA DE CIERRE — el motor trae la fecha, no la hora',
        'Valor referencial y plazo de ejecución',
        'Requisitos de experiencia y si admiten consorcio'
      ],
      encaje
    });
  }

  oportunidades.sort((x, y) =>
    (x.oficial.cierra || '9999').localeCompare(y.oficial.cierra || '9999') ||
    Object.values(y.encaje).reduce((a, b) => a + b, 0) -
    Object.values(x.encaje).reduce((a, b) => a + b, 0));

  /* ── Salvaguarda: nunca publicar vacío ────────────────────── */
  const fallaron = diagnostico.filter(d => d.estado === 'FALLÓ').length;
  if (!oportunidades.length) {
    log('‼ CERO resultados. Se conserva el archivo anterior intacto.');
    diagnostico.push({ nota: 'Barrido sin resultados: se conservó el JSON previo.' });
    previo.diagnostico = { fecha: HOY.toISOString().slice(0,10), fuentes: diagnostico, publicado: false };
    await writeFile(SALIDA, JSON.stringify(previo, null, 2) + '\n');
    return;
  }

  const salida = {
    ...previo,
    actualizado: HOY.toISOString().slice(0, 10),
    hora: new Date().toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' }),
    oportunidades,
    diagnostico: {
      fecha: HOY.toISOString().slice(0, 10),
      fuentes: diagnostico,
      publicado: true,
      total: oportunidades.length,
      fuentes_caidas: fallaron
    }
  };

  await writeFile(SALIDA, JSON.stringify(salida, null, 2) + '\n');
  log(`✔ ${oportunidades.length} oportunidades · ${fallaron} fuente(s) caída(s)`);
  console.table(diagnostico);
}

main().catch(e => { console.error('Error fatal:', e); process.exit(1); });
