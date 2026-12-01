# Estado — 2026-12-01

Rama features/migration/dev. I01/I02/I03: docs, extractor, scaffolding y CI escritos; baseline, captura, lockfile y compilación pendientes. I04–I08: prototipo navegable con sticky y categorías, no paridad visual. I09/I10/I11: Core, validación, API idempotente, formulario con consentimiento, Table Storage con Azure Identity implementados en código; pruebas/privacidad aprobada, RBAC, blob delivery y telemetría pendientes. I14: prerender básico y SEO en curso; I12/I13/I15/I16 pendientes.

El shell local no tiene dotnet/pwsh ni resolución DNS externa; CI consultado tras el lote anterior devolvió cero runs. No se ha demostrado compilación ni ejecución. No se han creado recursos Azure, no se ha tocado LCE ni DNS ni WordPress. Formulario deshabilitado por defecto; aviso en borrador. Galería, logotipo, videos, estilos exactos y contenido original requieren ejecución de captura y revisión. No considerar release candidate.

Siguiente: revisar CI/lockfile y correr captura; corregir visual/media mappings y realizar paridad; pruebas de integración API y E2E; aprovisionamiento Azure y optimización/SEO. Consultar AGENTS.md, ITERATIONS.md, QA.md, ASSETS.md, LEADS.md y DEPLOYMENT.md.
