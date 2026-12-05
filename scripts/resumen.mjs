import {readFile} from 'node:fs/promises';
const {diagnostico:d} = JSON.parse(await readFile('oportunidades.json','utf8'));
console.log('# Radar CHASKI\n\nÚltimo intento: '+d.fecha+'\n\n| Fuente | Estado |\n|---|---|');
for(const f of d.fuentes || []) console.log('| '+String(f.fuente || f.id || '').replaceAll('|',' ')+' | '+String(f.estado || '').replaceAll('|',' ')+' |');
console.log('\nResultados: '+d.total+' · conservados sin revalidar: '+(d.conservadas || 0));
