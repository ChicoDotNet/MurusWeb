# Estado — 2026-12-01, turno 1

Rama features/migration/dev. I01–I12 e I14 iniciadas con código/documentación; ninguna verificada todavía. I01: inventario textual, baseline pendiente. I02: extractor, manifiesto, upload; captura no ejecutada. I03: React+TS+Vite, prerender, .NET 10, CI, pruebas; lockfile/CI pendientes. I04–I08: prototipo visual/secciones, menú sticky y prueba de regresión; contenido exacto, logo, imágenes, videos y estilos requieren captura/revisión. I09/I10: validación, consentimiento, idempotencia, form y unit/E2E tests escritos. I11: Azure Table con DefaultAzureCredential, configuración alineada con LceWeb, RBAC script; blob delivery y telemetría pendientes. I12: scripts preflight/packaging/staging, sin ejecución. I14: metadata, canonical, sitemap, llms.txt y Organization JSON-LD escritos. I13, I15, I16 pendientes.

Referencia LCE comprobada: rama features/i16-i25-commercial-integration, docs/AZURE-STORAGE.md y AzureTableLeadSubmissionRepository.cs. Patrón TableClient, AddEntityAsync y Managed Identity; no tocar LCE.

El shell local no tiene dotnet/pwsh ni DNS externo; GitHub Actions consultado previamente devolvió cero runs. No afirmar build o QA aprobado. No se crearon recursos Azure ni cambios DNS/WordPress. Formulario e indexación deshabilitados; aviso no aprobado. Prototipo no es release candidate.

Siguiente: revisar CI y generar lockfile; ejecutar npm install, npx playwright install chromium y npm run capture desde raíz; revisar manifest y screenshots, completar paridad del contenido y diseño, validar vídeos y menú, ejecutar pruebas y auditorías. Luego integración Azure y optimización. Leer AGENTS.md, ITERATIONS.md, QA.md, ASSETS.md, LEADS.md, DEPLOYMENT.md. No activar leads sin aviso y smoke test.
