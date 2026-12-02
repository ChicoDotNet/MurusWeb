# Aceptación y publicación — I16 (preparación, no autorización de corte)

## Gate técnico
- QA acumulativo sin fallas en el mismo commit.
- Smoke del ejecutable y staging: seis rutas GET/HEAD, títulos/canonical, 404, JSON de hidratación, CSP/HSTS, WebP, noindex, API deshabilitada y salud LCE.
- 20 auditorías Lighthouse (5 rutas, 2 dispositivos, 2 sitios); candidato performance >=95, A/BP/SEO 100 objetivo; LCP laboratorio <=2.5s, CLS <=0.1. SEO staging diagnóstico sin is-crawlable no equivale al score real. Repetir mediciones afectadas por cold start. TBT es laboratorio, INP requiere datos de campo.
- Revisión visual humana desktop/móvil: portadas, videos correctos, menú sticky, jerarquía, equipo, carruseles, contacto, impresión. Confirmar títulos, imágenes, enlaces sociales y teléfonos. No afirmar paridad exacta por capturas.
- Prueba CLI --verify-lead-storage dentro del contenedor: create/read/duplicate/conflict/cleanup, registrar salida sin PII.
- Aprobar texto de privacidad, identidad responsable, finalidades, conservación y proceso de atención; desplegar archivo aprobado y sólo entonces habilitar formulario y probar HTTP 201/200, 400, 409 y 429 de forma controlada con datos sintéticos. No dejar registros de QA.

## Cutover (requiere autorización expresa)
1. Registrar SHA-256 y release aceptado; conservar ZIP anterior funcional y configuración de Murus. Exportar registro DNS anterior y TTL sin secretos, identificar proveedor y control de dominio. Confirmar propietarios de WordPress y DNS, respaldo y ventana.
2. Preparar verificación de dominio de App Service según datos reales del portal (TXT de verificación, registros DNS correspondientes, certificado y binding). No inventar IP, CNAME ni identificador de verificación. Mantener WordPress activo.
3. Validar TLS/HTTPS, redirección www/apex y canonical, navegación y API; vigilar memoria plan B1 compartido y salud de LCE. No cambiar plan ni otras apps sin aprobación.
4. Cambiar DNS sólo después de aceptar pasos anteriores. Mantener staging noindex hasta que dominio real esté verificado; habilitar indexación sólo en el sitio de producción, asegurar noindex para host azurewebsites.net, /privacidad/ y 404. Validar robots, sitemap, títulos y SEO real; registrar Search Console cuando cliente otorgue acceso. llms.txt no garantiza indexación por IA.
5. Repetir smoke desde varios dispositivos. Observar errores/latencia y memoria. Si hay regresión crítica, deshabilitar captura, revertir DNS a valores registrados (propagación depende TTL), restaurar ZIP/configuración previa si necesario; no borrar blobs ni registros.
6. Tras aceptación y estabilidad: squash feature -> dev -> main, documentación de operación, responsables, retención, acceso y monitoreo. WordPress sólo se retira tras autorización separada. No se ha realizado ningún corte.

El informe automático release-readiness.json no otorga autorización de producción. App Insights no existe en RG según preflight; decidir presupuesto y política de telemetría sin PII antes de habilitar. 

## Adenda turno 16 (I21–I24)
Validar cinco paneles de Inicio en orden y altura de referencia, efecto fijo desktop y scroll mobile, direcciones fade lentas y carrusel de tres fotos con avance a 5s y pausa accesible; confirmar videos por revisión humana. No exigir movimiento a usuarios reduced-motion. Tests de handler con doble sintético no equivalen a persistencia real. No publicar definitivamente sin gate manual y noindex por host. 

## Turno 17: candidato fijado
`docs/staging-candidate.json` identifica release de staging aprobado por CI, no aprobación de producción. Tras desplegar el ZIP con hash exacto, reejecutar workflow Acceptance audit (read-only), que se bloquea si no corresponde el release. Comparar cinco páginas, animaciones y videos en móvil/escritorio; revisar informes Lighthouse brutos y misses; ejecutar probe Table y obtener aprobación del aviso antes de habilitar captura. No usar el éxito de este workflow como autorización DNS.
