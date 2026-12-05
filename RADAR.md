# Motor CHASKI: configuración y uso

El radar genera `oportunidades.json` e `indice.json` en el mismo barrido. La aplicación deriva el buscador de las oportunidades cargadas para evitar índices divergentes.

## Ejecución

Requiere Node 22 o posterior.

```sh
npm ci --ignore-scripts
npm test
npm run radar
```

`.github/workflows/radar.yml` programa el barrido a las 09:00 de Perú (14:00 UTC); GitHub puede retrasar las ejecuciones. También permite ejecución manual. Las búsquedas automáticas se ejecutan por horario; los cambios de código no inician un barrido fuera de esa hora. Cada barrido despliega el sitio mediante GitHub Pages. El repositorio debe permitir Actions, escritura de contenido y despliegue de Pages. La incorporación mediante PR se verifica antes de activar el horario.

El workflow publica el diagnóstico incluso si todas las fuentes fallan y termina con error para que el fallo quede visible. No se han configurado mensajes de correo ni WhatsApp.

## Cobertura y límites

`radar.config.json` define regiones, fuentes, páginas, fichas máximas y umbral. Inicialmente consulta Áncash, Arequipa y Lima. Se consultan LicitacionesPerú (contratos menores), PerúLicitaciones y PerúContrata. Son agregadores: sus resultados requieren confirmación en el comprador. No son conexiones directas verificadas a SEACE.

El barrido es acotado: no representa todos los procesos del país ni todas las páginas. Las fichas sin cierre identificable se omiten en estos adaptadores. Cambios de formato, bloqueos y fallas se registran. Las fuentes sin resultados reconocibles se marcan como fallidas conservadoramente cuando no puede distinguirse un listado vacío de un cambio de formato.

Los resultados anteriores de fuentes fallidas se conservan sin revalidar hasta su vencimiento. Los de una fuente consultada correctamente se sustituyen. La fecha se calcula en America/Lima. Los requisitos no reciben puntos por coincidencia de palabras: falta revisar bases y respaldos.

## Búsqueda web pública y privada

El adaptador opcional usa [Brave Search API](https://api-dashboard.search.brave.com/documentation/services/web-search). Requiere una cuenta y clave del usuario; no se contrató ningún servicio.

1. Guardar `BRAVE_SEARCH_API_KEY` como secret del repositorio en GitHub Actions, nunca en HTML o JSON público.
2. Activar `busquedaWeb.habilitada` en `radar.config.json`.
3. Ajustar consultas y `maxConsultas` para controlar consumo según el plan contratado.
4. Ejecutar el workflow y revisar el diagnóstico.

Sin clave, este adaptador se omite y las otras fuentes continúan. Solo envía consultas públicas configuradas, nunca la base documental. Los resultados se presentan como pistas con cierre desconocido. Si no se vuelven a detectar, caducan tras 14 días. Los portales privados autenticados y las invitaciones necesitan integrar esos canales por separado.

## Búsqueda y experiencia

El buscador admite tildes, equivalencias del oficio, frases entre comillas, `OR`, exclusiones `-palabra` y filtros por región y sector. Es búsqueda léxica con sinónimos; no usa embeddings ni interpreta bases completas. El filtro de publicación solo incluye registros con fecha de publicación conocida.

En Buscar se puede cargar `BASE_DATOS.json` con `expedientes`. Se leen `id`, `titular` (RyC o Rafael) y `objeto`, en la memoria de la pestaña, sin envío ni almacenamiento persistente. Los antecedentes candidatos muestran su titular. Una coincidencia no acredita experiencia.

Cada resultado permite descargar una ficha JSON con oportunidad, antecedentes candidatos y campos pendientes para la propuesta técnica y económica. No es una oferta terminada ni incluye cálculos o validación de requisitos. El archivo descargado incluye los antecedentes mostrados: manejarlo como documento interno.

## Verificación

`npm test` comprueba fallas totales y parciales, fechas, deduplicación, enlaces, pistas web, filtros, importación y arranque de la interfaz. La API de Brave se prueba con respuestas simuladas; verificar la conexión real requiere la clave. Antes de usar una oportunidad, confirmar su cronograma en el comprador.
