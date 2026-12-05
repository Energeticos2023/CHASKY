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
import {pathToFileURL} from 'node:url';
import {parseMenor} from './parse-menor.mjs';
import {fechaPeru,fechaValida,normalizar,idEstable,urlSegura,combinar,generarIndice} from './radar-core.mjs';
const config = JSON.parse(await readFile(new URL('../radar.config.json',import.meta.url),'utf8'));
const FECHA = fechaPeru();
let REGION = config.regiones[0];
const slug = s => normalizar(s).replace(/ /g,'-');

const SALIDA = 'oportunidades.json';
const HOY = new Date(FECHA + 'T00:00:00-05:00');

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

async function traer(url, intentos = 2) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'es-PE,es;q=0.9' },
        signal: AbortSignal.timeout(12000)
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
  const txt = norm(o.titulo);

  /* Afinidad: el mejor grupo de vocabulario que aparece */
  let afinidad = 0;
  const rubros = [];
  for (const g of VOCABULARIO) {
    if (g.terminos.some(t => txt.includes(norm(t)))) {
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
  let requisitos = 0; /* Solo se acredita leyendo bases y respaldos. */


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
  const nombre = 'LicitacionesPerú — contratos menores';
  const encontradas = [];
  const ids = new Set();

  try {
    /* Listado ordenado por publicación, primeras páginas */
    for (let p = 1; p <= config.paginasPorFuente; p++) {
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
    let leidas = 0, fichasFallidas = 0;
    for (const id of [...ids].slice(0,config.maxFichasMenores)) {
      try {
        const html = await traer(`https://licitacionesperu.pe/contrataciones-menores/${id}/`, 2);
        const resultado=parseMenor(html,id,config.regiones,FECHA);
        if(resultado.reconocida) leidas++;
        if(resultado.oportunidad) encontradas.push(resultado.oportunidad);
        await pausa(250);
      } catch { fichasFallidas++; }
    }
    diagnostico.push({ fuente: nombre, estado: leidas > 0 && fichasFallidas === 0 ? 'ok' : 'FALLÓ', fichas_fallidas:fichasFallidas, fichas_leidas: leidas, coincidencias_regiones: encontradas.length });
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
  const nombre = 'PerúLicitaciones — ' + REGION;
  const encontradas = [];
  try {
    let filas = 0;
    for (let p = 1; p <= config.paginasPorFuente; p++) {
      const html = await traer(`https://www.perulicitaciones.com/departamento/${slug(REGION)}/${p}.html`);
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
          _id: 'pl' + idEstable(entidad + '|' + titulo),
          titulo,
          oficial: {
            entidad: entidad || 'No verificada',
            unidad: 'No verificada',
            nomenclatura: 'No publicada',
            tipo: tipo || 'No verificado',
            modalidad: 'No verificada',
            region:REGION, sector:'publico',
            provincia: provincia || 'No verificada',
            distrito: 'No verificado',
            cierra, hora: null, cui: null, monto: null,
            fuente: 'PerúLicitaciones',
            fuente_url: urlSegura(new URL($(tr).find('a[href]').last().attr('href') || '',`https://www.perulicitaciones.com/departamento/${slug(REGION)}/${p}.html`).href),
            verificado: FECHA
          }
        });
      }
      await pausa(700);
    }
    diagnostico.push({ fuente: nombre, estado: filas > 0 ? 'ok' : 'FALLÓ', filas_leidas: filas, vigentes: encontradas.length });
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
  const nombre = 'PerúContrata — ' + REGION;
  const encontradas = [];
  try {
    const html = await traer(`https://www.perucontrata.com.pe/licitaciones-peru/${slug(REGION)}/`);
    const $ = cheerio.load(html);

    $('article, .card, li, tr, div').each((_, el) => {
      const t = limpiar($(el).text());
      if (t.length < 60 || t.length > 700) return;
      const fechas = (t.match(/\d{1,2}\/\d{1,2}\/\d{4}/g) || []).map(aISO);
      if (fechas.length < 2) return;

      const cierra = fechas.sort()[fechas.length - 1];
      if (diasRestantes(cierra) < 0) return;
      if (norm(REGION)==='ancash' && !PISTAS_ANCASH.some(p => norm(t).includes(norm(p)))) return;

      const titulo = t.replace(/\d{1,2}\/\d{1,2}\/\d{4}/g, '').slice(0, 160);
      const id = 'pc' + idEstable(titulo);
      if (encontradas.some(x => x._id === id)) return;

      encontradas.push({
        _id: id,
        titulo: limpiar(titulo),
        oficial: {
          entidad: limpiar(t.match(/(Municipalidad|Gobierno|Universidad)[^,\.]{3,60}/)?.[0]) || 'No verificada',
          unidad: 'No verificada', nomenclatura: 'No publicada',
          tipo: (t.match(/\b(Obra|Bien|Servicio|Consultor[ií]a)\b/i)?.[0]) || 'No verificado',
          modalidad: (t.match(/(Licitaci[oó]n P[uú]blica[^\.,]{0,12}|Concurso P[uú]blico[^\.,]{0,12}|Adjudicaci[oó]n[^\.,]{0,20})/i)?.[0]) || 'No verificada',
          region:REGION, sector:'publico',
          provincia: 'No verificada', distrito: 'No verificado',
          cierra, hora: null, cui: null, monto: null,
          fuente: 'PerúContrata',
          fuente_url: `https://www.perucontrata.com.pe/licitaciones-peru/${slug(REGION)}/`,
          verificado: FECHA
        }
      });
    });
    diagnostico.push({ fuente: nombre, estado: encontradas.length > 0 ? 'ok' : 'FALLÓ', vigentes: encontradas.length });
  } catch (e) {
    diagnostico.push({ fuente: nombre, estado: 'FALLÓ', error: String(e.message || e) });
  }
  return encontradas;
}

/* ─────────────────────────────────────────────────────────────
   7. ARMADO
   ───────────────────────────────────────────────────────────── */

export async function fuenteWeb(cfg = config.busquedaWeb, token = process.env.BRAVE_SEARCH_API_KEY, request = fetch) {
  const id = 'web';
  if (!cfg.habilitada || !token) return {oportunidades:[],diagnostico:{id,fuente:'Brave Search',estado:'omitida',motivo:!cfg.habilitada?'Desactivada en configuración':'Falta BRAVE_SEARCH_API_KEY'}};
  const oportunidades = [], errores = [];
  let completadas = 0;
  for(const consulta of cfg.consultas.slice(0,cfg.maxConsultas)) {
    try {
      const u = new URL('https://api.search.brave.com/res/v1/web/search');
      u.search = new URLSearchParams({q:consulta.q,search_lang:'es',count:'10',freshness:'pm'});
      const r = await request(u,{headers:{'X-Subscription-Token':token,Accept:'application/json'},signal:AbortSignal.timeout(12000)});
      if(!r.ok) throw new Error('HTTP '+r.status);
      const data = await r.json();
      if(!Array.isArray(data.web?.results)) throw new Error('Formato de respuesta no reconocido');
      for(const item of data.web.results) {
        const url = urlSegura(item.url);
        if(!url || !item.title) continue;
        oportunidades.push({id:'web-'+idEstable(url),titulo:item.title,fuente_id:id,es_pista:true,
          verificacion:'pendiente',estado_dato:'detectado',
          oficial:{entidad:new URL(url).hostname,tipo:'Por verificar',sector:consulta.sector,region:'Por verificar',
            provincia:'Por verificar',distrito:'Por verificar',cierra:null,hora:null,monto:null,nomenclatura:'No publicada',
            detectado:FECHA,fuente:'Brave Search — pista web',fuente_url:url},
          analisis:{resumen:'Pista web: confirmar que existe una convocatoria vigente.',detalle:'Detectada mediante búsqueda web; no se han comprobado requisitos ni fecha límite.',rubros:[],via:'por verificar',certeza:'hipotesis'},
          porverificar:['Confirmar convocatoria, comprador y fecha de cierre en el enlace original.','Revisar alcance, requisitos y costos.'],
          encaje:{afinidad:0,distancia:0,monto:0,subcontrato:0,competencia:0,plazo:0,requisitos:0}});
      }
      completadas++;
    } catch { errores.push('Una consulta no pudo completarse.'); }
    if(request===fetch) await pausa(1100);
  }
  return {oportunidades,diagnostico:{id,fuente:'Brave Search',estado:errores.length?'FALLÓ':'ok',consultas:completadas,errores:errores.length,resultados:oportunidades.length}};
}

async function main() {
  const previo = JSON.parse(await readFile(SALIDA,'utf8'));
  const nuevas = [];
  const ejecutar = async (id, fn) => {
    const desde = diagnostico.length;
    const resultados = await fn();
    const ds = diagnostico.slice(desde);
    ds.forEach(d => { d.id=id; });
    for(const o of resultados) {
      if(!fechaValida(o.oficial.cierra) || o.oficial.cierra < FECHA) continue;
      const {encaje,rubros} = puntuar(o);
      if(!encaje.afinidad || Object.values(encaje).reduce((a,b)=>a+b,0)<config.umbral) continue;
      nuevas.push({id:o._id, titulo:o.titulo, oficial:o.oficial, fuente_id:id, verificacion:'pendiente',estado_dato:'detectado',encaje,
        analisis:{resumen:rubros.join(' · '),detalle:'Detectado en un agregador. Confirmar alcance, vigencia y requisitos en el comprador.',rubros,via:'por verificar',certeza:'hipotesis'},
        porverificar:['Confirmar fecha y hora de cierre en la fuente del comprador.','Comprobar experiencia, documentos, costos y plazo de ejecución.']});
    }
  };
  if(config.fuentes.menores) await ejecutar('menores',fuenteMenores);
  for(const region of config.regiones) {
    REGION=region;
    if(config.fuentes.registro) await ejecutar('registro:'+slug(region),fuenteRegistro);
    if(config.fuentes.perucontrata) await ejecutar('perucontrata:'+slug(region),fuentePerucontrata);
  }
  const web = await fuenteWeb(); nuevas.push(...web.oportunidades); diagnostico.push(web.diagnostico);
  const salida = combinar(previo,nuevas,diagnostico,FECHA);
  salida.hora = new Date().toLocaleTimeString('es-PE',{timeZone:'America/Lima',hour:'2-digit',minute:'2-digit'});
  await writeFile(SALIDA,JSON.stringify(salida,null,2)+'\n');
  await writeFile('indice.json',JSON.stringify(generarIndice(salida),null,2)+'\n');
  console.table(diagnostico);
  if(!diagnostico.some(d=>d.estado==='ok')) {console.error('Ninguna fuente pudo comprobarse; se conservaron los registros no vencidos.');process.exitCode=1;}
}
if(process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => {console.error('Error fatal:',e.message);process.exitCode=1;});
