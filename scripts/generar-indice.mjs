import {readFile,writeFile} from 'node:fs/promises';
import {generarIndice} from './radar-core.mjs';
const data = JSON.parse(await readFile('oportunidades.json','utf8'));
await writeFile('indice.json',JSON.stringify(generarIndice(data),null,2)+'\n');
console.log('Índice sincronizado:',data.oportunidades.length);
