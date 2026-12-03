# Plan de 24 iteraciones

P pendiente; E en curso (implementación parcial o evidencia pendiente); V verificada.

| ID | Entrega | Estado |
|---|---|---|
| I01 | Inventario, requisitos, baseline Lighthouse, capturas | V: baseline público 20 auditorías (turno 14); revisión dinámica en I17 |
| I02 | Extracción multimedia, manifiesto, deduplicación | V: captura verificada por manifiesto (755 URLs, 0 fallas); bytes en equipo del usuario |
| I03 | Scaffolding React/NET, pruebas, CI | V: CI integral aprobado e01131378dd8 (39/39 pruebas, 10 LH, paquete) |
| I04 | Diseño visual, tipografía, componentes | E: comparación de 10 pares y corrección de overlay/altura/títulos; revalidar |
| I05 | Portada, vídeo, menú sticky y regresiones | E: sticky previo aprobado; video con póster y altura recalibrada, aceptación pendiente |
| I06 | Servicios, Nosotros, procesos | E: bloques originales y equipo; paridad pendiente |
| I07 | Galería categorías/proyectos | E: carruseles nativos por grupo de imágenes implementados, pruebas nuevas y paridad pendientes |
| I08 | Galería completa, contacto, footer, responsive | E: estructura, falta paridad |
| I09 | API leads, dominio y pruebas | E: unit tests previos aprobados; probe Table real listo, ejecución pendiente |
| I10 | Formulario, seguridad, validación, privacidad | E: E2E mock previo, gate aprobación y reintento escritos, aprobación/real pendiente |
| I11 | Blob/Table/telemetría Azure | E: Table y Blob delivery privado/RBAC/packaging implementados, telemetría y smoke real pendientes |
| I12 | Staging en Azure | V: release 466c53a68686 confirmado por usuario y /health |
| I13 | Rendimiento multimedia | E: optimizaciones medidas previas; datos por ruta, compresión texto y gate de bundle; nuevas métricas pendientes |
| I14 | SEO, HTML estático, datos estructurados, rastreo IA | E: prerender, sitemap, Organization, breadcrumbs, OG, llms.txt; falta auditoría |
| I15 | QA acumulativo, accesibilidad y comparación | E: CI 53/53 aprobado 8a8f24f38e2a, métricas y regresión pública final pendientes |
| I16 | Publicación DNS/HTTPS, rollback y entrega | E: runbook de aceptación y corte preparado, sin autorización ni ejecución |
| I17 | Inventario automatizado de efectos y comportamientos originales | V: 20/20 estados públicos, run 46923057425 |
| I18 | Parallax, portadas y transiciones | E: cinco paneles originales y gate de CI aprobados, aceptación visual pendiente |
| I19 | Animaciones de contenido y microinteracciones | E: fade direccional 2s, CI aprobado; aceptación visual pendiente |
| I20 | Galerías y reproductores | E: modal, 3 slides y avance 5s con pausa verificados en CI; video exacto pendiente |
| I21 | Ajuste fino de composición desktop/móvil | E: calibración con inventario medido, QA pendiente |
| I22 | Persistencia y formulario, aviso aprobado | E: 14 pruebas .NET aprobadas, probe CLI real y aviso pendientes |
| I23 | Regresión completa y aceptación técnica | E: 53/53 aprobadas, auditoría pública exacta preparada |
| I24 | Aceptación humana y publicación definitiva | E: candidato staging aprobado CI; usuario acepta dirección visual para parcial; nuevo gate de aviso y rastreo Azure, confirmación legal, prueba Table y corte pendientes |

QA turno 4 ejecutado por usuario; ver QA-TURNO5.md. No declarar cumplimiento sin evidencia.
