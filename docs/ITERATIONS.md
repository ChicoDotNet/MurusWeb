# Plan de 16 iteraciones

P pendiente; E en curso (implementación parcial o evidencia pendiente); V verificada.

| ID | Entrega | Estado |
|---|---|---|
| I01 | Inventario, requisitos, baseline Lighthouse, capturas | E: capturas originales revisadas; Lighthouse pendiente |
| I02 | Extracción multimedia, manifiesto, deduplicación | V: captura verificada por manifiesto (755 URLs, 0 fallas); bytes en equipo del usuario |
| I03 | Scaffolding React/NET, pruebas, CI | E: CI frontend/backend aprobados, OIDC y restauración comprobados; runner Playwright fijado, integración pendiente |
| I04 | Diseño visual, tipografía, componentes | E: comparación de 10 pares y corrección de overlay/altura/títulos; revalidar |
| I05 | Portada, vídeo, menú sticky y regresiones | E: sticky previo aprobado; video con póster y altura recalibrada, aceptación pendiente |
| I06 | Servicios, Nosotros, procesos | E: bloques originales y equipo; paridad pendiente |
| I07 | Galería categorías/proyectos | E: carruseles nativos por grupo de imágenes implementados, pruebas nuevas y paridad pendientes |
| I08 | Galería completa, contacto, footer, responsive | E: estructura, falta paridad |
| I09 | API leads, dominio y pruebas | E: unit tests previos aprobados; probe Table real listo, ejecución pendiente |
| I10 | Formulario, seguridad, validación, privacidad | E: E2E mock previo, gate aprobación y reintento escritos, aprobación/real pendiente |
| I11 | Blob/Table/telemetría Azure | E: Table y Blob delivery privado/RBAC/packaging implementados, telemetría y smoke real pendientes |
| I12 | Staging en Azure | V: release 90538dc6ee1c confirmado en staging, 5 rutas y API accesibles; repetir smoke en nuevo release |
| I13 | Rendimiento multimedia | E: optimizaciones medidas previas; datos por ruta, compresión texto y gate de bundle; nuevas métricas pendientes |
| I14 | SEO, HTML estático, datos estructurados, rastreo IA | E: prerender, sitemap, Organization, breadcrumbs, OG, llms.txt; falta auditoría |
| I15 | QA acumulativo, accesibilidad y comparación | E: turno9 37/38 pruebas, video y warning corregidos; CI real pendiente |
| I16 | Publicación DNS/HTTPS, rollback y entrega | E: runbook de aceptación y corte preparado, sin autorización ni ejecución |

QA turno 4 ejecutado por usuario; ver QA-TURNO5.md. No declarar cumplimiento sin evidencia.
