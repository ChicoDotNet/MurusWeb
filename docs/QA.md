# Criterios de aceptación y evidencia

- Baseline antes de DNS: capturas desktop/móvil, Lighthouse JSON/HTML de / y páginas principales con navegador y condiciones equivalentes; guardar artefactos fuera de Git si contienen binarios o PII.
- Comparar aspecto, fuentes, color, posición, contenido, navegación y galería de todas las categorías. Sin recursos faltantes ni enlaces internos rotos. Revisar videos y redes sociales.
- Menú: scroll abajo/arriba, clic en Galería seguido de scroll al inicio sin clic en Inicio, acceso directo hash, atrás/adelante, móvil, teclado.
- Leads: válido persiste exactamente una vez, inválido 400, sin aviso rechazado, deshabilitado 503, rate limit 429, fallo de Table no reporta éxito. Sin PII en logs. Probar con datos sintéticos.
- SEO: contenido íntegro sin JS, canonical específico por ruta, sitemap, robots, status 404, links internos crawlables. Preproducción no indexable. No bloquear recursos requeridos.
- Rendimiento: Lighthouse móvil ≥95 y restantes 100 ideal; WCAG 2.2 AA revisión manual + axe sin graves. LCP ≤2.5s, CLS ≤0.1, INP ≤200ms como metas de campo (no confundir Lighthouse con RUM).
- Antes de DNS: smoke en staging, verificar Azure y LCE sano; backup DNS y rollback al sitio anterior.
- Evidencia actual: inspección textual del sitio, sin pruebas ejecutadas.

Evidencia turno 3: ver QA-TURNO3.md. Captura y optimización confirmadas por manifiestos; no equivalen a ejecución de tests ni Lighthouse. Comparar candidato con mismas dimensiones 1440x900 y 390x844 y revisar toda la página.

Turno 4: se inspeccionó murus-qa-turno3.zip y se registró evidencia en QA-TURNO4.md. 25/26 pruebas aprobadas; no confundir E2E mock con persistencia Azure. El test XML fue corregido, falta reejecución.

Turno 5: 28/28 aprobadas en evidencia previa; se agregó Test-Scripts.ps1 para validar sintaxis de todos los scripts sin ejecutarlos. La corrección del empaquetado aún debe ejecutarse localmente. Ver QA-TURNO5.md.

Turno 6: evidencia real de staging registrada en STATUS.md. Smoke de ejecutable .NET publicado antes de build receipt cubre 6 rutas GET/HEAD, sitemap/robots/llms, API config y 404. No prueba Blob real (deshabilitado localmente). Comparación secuencial de staging vs original: node scripts/Compare-Deployed.mjs; no reemplaza Lighthouse ni QA integral.

Turno 7: QA-TURNO7.md contiene evidencia 20 observaciones, 6 errores 404 en staging y desproporción de galería. Nuevo test carrusel y comprobación de título 404. No declarar paridad ni cierre de I12 sin verificar release y HTTP.

Turno 8: consultar QA-TURNO8.md. `Prepare-Release.ps1` falla antes de empaquetar si falla un paso; `Compare-Lighthouse.ps1` usa versión fijada y conserva score bruto; medir luego del deploy sin activar indexación. Comparación visual sigue necesaria. Probe Table es CLI, no HTTP; verificar cleanup.

Turno 9: gate verify-render-build valida hash y alcance de datos por ruta, rechaza contenido de galería en JS compartido. Prueba E2E de hidratación independiente y fallback SSR. Comprobar nuevo bundle y Lighthouse, no asumir mejora medida hasta recibir resultados.

Turno 9: usuario confirmó QA turno8, no se recibieron resultados Lighthouse ni storage probe. Nuevos gates de separación datos por ruta, CSP/HSTS, caché y release-readiness. Ver QA-TURNO9.md y RELEASE-ACCEPTANCE.md. No confundir informe técnico con autorización de producción.

Turno10: log del usuario acredita 37/38 pruebas, fallo video y CS8602. Se corrige probable carrera SSR/hidratación con controles deshabilitados hasta montaje, prueba de demora y guard nullable. CI previo falla checkout; ver CI.md. No afirmar aprobación nueva hasta ejecución.

Turno12: CI frontend/backend verdes, OIDC y restore reales aprobados; fallo de infraestructura Playwright/Ubuntu 26.04. Fijado runner 24.04. Baseline público paralelo separado del candidato; resultados vinculados al release desplegado. Esperar resultados reales antes de ajustar puntajes.

Turno13: 39/39 pruebas y 10 mediciones locales, ver QA-TURNO13.md. Corregidos favicon 404, menú móvil SSR con CLS y nombre accesible del video. Nuevo test estabilidad durante hidratación. Revisar resultados del nuevo run antes de publicar.

Turno14: resultados 40/40, CLS0, A/BP100, diagnóstico SEO100, P móvil96.4 desktop99.4; ver QA-TURNO14.md. Optimización de portada con gate de preload y resumen de misses por ruta; nuevo CI pendiente. Baseline público verde no es candidato desplegado.

Turno15: CI previo verde 1edbad5a2157. Inventario de movimiento independiente y 5 E2E de movimiento/diálogo añadidas; no declarar paridad ni métricas nuevas hasta ejecutar. Ver QA-TURNO15.md.

Turno16: inventario observado 20/20, CI previo 45/45; calibración 5 paneles, 2s fade direccional, 3 slides y autoplay accesible. Ver QA-TURNO16.md. Nuevo gate y 3 pruebas pendientes de ejecución.

Turno17: 53/53, gate multimedia 5 paneles, A/BP100, CLS0, diagnóstico SEO100. Ver QA-TURNO17.md; Acceptance audit del release fijado tras deploy. El estado verde no sustituye objetivos Lighthouse por página ni aprobación humana.

Turno18: nuevo smoke de políticas de indexación y aviso (sin datos reales); ver QA-TURNO18.md. CI pendiente.
