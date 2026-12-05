import * as cheerio from 'cheerio';
import {normalizar,fechaValida} from './radar-core.mjs';
function iso(s){const m=String(s||'').match(/(\d{2})\/(\d{2})\/(\d{4})/);const f=m?`${m[3]}-${m[2]}-${m[1]}`:null;return fechaValida(f)?f:null;}
export function parseMenor(html,id,regiones,fecha){
  const $=cheerio.load(html),titulo=$('h1').first().text().trim();
  const spans=$('.dhero-entity > span').toArray().map(e=>$(e).text().trim());
  const ubicacion=spans.find(s=>s.split('/').length===3);
  if(!titulo||!ubicacion) return {reconocida:false,oportunidad:null};
  const [departamento,provincia,distrito]=ubicacion.split('/').map(s=>s.trim());
  const region=regiones.find(r=>normalizar(r)===normalizar(departamento));
  if(!region)return {reconocida:true,oportunidad:null};
  const datos={};$('.dhero-dato').each((_,e)=>{datos[normalizar($(e).find('dt').text())]=$(e).find('dd').text();});
  const cierra=iso(datos['plazo para cotizar']);
  if(!cierra)return {reconocida:false,oportunidad:null};
  const nomenclatura=$('.dhero-dato').filter((_,e)=>normalizar($(e).find('dt').text())==='nomenclatura').find('code').text().trim()||'No publicada';
  const tipo=$('.dhero-top .pill-pro').text().trim()||'Por verificar';
  return {reconocida:true,oportunidad:{_id:'cm'+id,titulo,oficial:{entidad:spans[0],unidad:'No verificada',nomenclatura,contrato:id,
    tipo,modalidad:'Contratación menor · por confirmar',region,provincia,distrito,cierra,hora:null,cui:null,monto:null,sector:'publico',
    publicado:iso(spans.find(s=>/Publicado/i.test(s))),fuente:'LicitacionesPerú — contratos menores (agregador)',
    fuente_url:`https://licitacionesperu.pe/contrataciones-menores/${id}/`,verificado:fecha}}};
}
