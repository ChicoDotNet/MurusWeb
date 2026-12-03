# Desarrollo y despliegue

Requisitos: Node 22.12+, .NET 10 SDK, PowerShell 7, Azure CLI. Desde la raíz: npm install; npm run check; npm test; npm run build; npx playwright install chromium; npm run e2e. Para API + frontend prerenderizado: pwsh ./scripts/Build.ps1 -SkipInstall; dotnet artifacts/publish/Murus.Api.dll --urls http://localhost:5080 (ejecutar desde artifacts/publish para resolver wwwroot). Para HMR: npm run dev y dotnet run --project src/Murus.Api --urls http://localhost:5080.

Captura previa al cambio DNS: npm run capture desde raíz. No se ejecutó aún. npm run build después de captura. El prototipo sin captura tiene contenido de referencia parcial y no es release candidate. No usar el 404 de preview Vite como verificación de status real; probar API publicada.

No se han creado recursos Azure. Site:AllowIndexing false por defecto; Site__AllowIndexing=true sólo en producción aprobada. /health y /api/config. En staging añadir protección de acceso si procede. Mantener WordPress y LCE intactos. 

## Staging scripts (written, not run)

Run from repo root after visual review and successful build. Explicit subscription required; never use LCE app as target.

```powershell
./scripts/Provision-Azure.ps1 -SubscriptionId '<subscription-id>'
# After reviewing shared-plan metrics and preflight:
# ./scripts/Provision-Azure.ps1 -SubscriptionId '<subscription-id>' -Apply
./scripts/Package.ps1
./scripts/Deploy-Azure.ps1 -SubscriptionId '<subscription-id>' -PackagePath ./artifacts/murus-preview.zip -ExpectedSha256 '<hash>'
# Add -Apply only after approval; staging only, no DNS.
```

Requires operator permissions for Azure resource management and scoped data operations. No automatic deployment in CI. The script currently ships media in wwwroot; private blob originals can be uploaded separately. Blob delivery and telemetry are pending. Staging script rejects apps with custom hostnames or enabled leads/indexing. No infrastructure created during chat.

Tras captura local, ejecutar `npm run assets:seo` antes de `npm run build`. Conservar `artifacts/source/original-media` hasta validar el despliegue. No desplegar todavía el prototipo.

## QA acumulativo (turno 3)

Después del pull ejecutar npm install y ./scripts/Run-QA.ps1 (PowerShell 7; navegador Chromium de Playwright instalado). Se genera artifacts/murus-qa-turno3.zip incluso si fallan pruebas. Opción -SkipDotNet sólo para equipo sin SDK; no acredita backend. Build.ps1 requiere assets:check exitoso para paquete real; -PreviewWithoutMedia explícito sólo para diagnóstico local, no publicar. Package.ps1 bloquea paquete sin medios. No subir artefactos ni datos de leads a Git. Actualizar lockfile desde el equipo del usuario.

## Turno 4 — staging con Blob privado

Después de QA aprobado, `./scripts/Build.ps1 -SkipInstall -UseBlobMedia` verifica el manifiesto local, genera HTML y DLL y excluye imágenes del zip; incluye media-public.json. `./scripts/Package.ps1` genera artifacts/murus-preview.zip y hash. Alternativa: omitir -UseBlobMedia para empaquetar medios locales, útil para diagnóstico; no es el objetivo de producción. El API resuelve /media/{file} exclusivamente a la lista permitida y prefijo public/ del contenedor privado; originales no expuestos. MIME explícito, caché inmutable y rango. Paquete y configuración deben corresponder. No ejecutar si no hay aprobación de QA. Los scripts no tocan DNS/LCE. Se requiere RBAC de operador y propagación de Managed Identity (reader sólo contenedor y table contributor sólo tabla). No ejecutar provisioning contra una app con dominio personalizado.

Preflight: `./scripts/Provision-Azure.ps1 -SubscriptionId $sub`; revisar plan CPU/memoria y SKU antes de `-Apply`. Después `./scripts/Upload-Assets.ps1` autenticado en la suscripción correcta (derivados en public/; -IncludeOriginals opcional si archivo de originales disponible). `./scripts/Deploy-Azure.ps1 -SubscriptionId $sub -PackagePath ./artifacts/murus-preview.zip -ExpectedSha256 $hash` y tras verificar staging target repetir con -Apply. El script comprueba un blob de muestra y smoke HTTP/HEAD/404; aún se requiere auditoría de todos los recursos en staging. No activar leads/indexación ni modificar DNS. Blob delivery no ejecutado en turno 4.

## Hotfix turno 5

Antes de empaquetar: `./scripts/Test-Scripts.ps1`, luego `./scripts/Build.ps1 -SkipInstall -UseBlobMedia` y `./scripts/Package.ps1`. El recibo build-verification.json requiere medios verificados y commit HEAD vigente. No empaquetar si el build falla; no reutilizar ZIP anterior. Los scripts corregidos todavía no se ejecutaron en Azure.

## Turno 6: staging real

Se cargaron y validaron 2553 blobs. No repetir transferencia. Azure CLI reportó timeout de arranque, pero API respondió OK. /index.html funciona mientras las rutas limpias devolvieron 404 en consulta externa. Hotfix mapea rutas GET/HEAD y prueba ejecutable publicado antes de empaquetar. Tras pull y build con -UseBlobMedia, subir sólo nuevo murus-preview.zip. Conservar paquete previo para rollback; verificar hash. No cambiar configuración general, DNS, roles ni plan. Revisar logs startup si sigue timeout. Ejecutar node scripts/Compare-Deployed.mjs desde equipo local una vez que las rutas respondan, exportar evidencia con Export-QA.ps1.

Turno 7: después del paquete nuevo comprobar /health devuelve release igual a git HEAD del build; las rutas limpias deben responder 200, header X-Murus-Release, título correcto. Si release desconocido/incorrecto, comprobar paquete y logs antes de reintentar. No resubir medios ni cambiar configuración. Comparar con node scripts/Compare-Deployed.mjs y exportar QA sólo tras confirmar release.

## Entrega agrupada turno 8

Desde Windows tras pull, ejecutar `./scripts/Prepare-Release.ps1`. Genera artifacts/murus-preview-<commit12>.zip y SHA-256 tras pruebas. Subir sólo paquete nuevo, validar hash y conservar el ZIP previo. Desde Cloud Shell, deploy --track-status false, luego consultar /health con release exacto. Mantener settings actuales, leads/indexación false. Desde Windows `./scripts/Compare-Lighthouse.ps1` (5 rutas, móvil/escritorio, original/candidato, secuencial), `node scripts/Compare-Deployed.mjs`, y exportar QA. Para validar almacenamiento real, SSH al contenedor de Murus y ejecutar `cd /home/site/wwwroot && dotnet Murus.Api.dll --verify-lead-storage`; no hacerlo en Cloud Shell normal. Confirmar aviso con cliente (PRIVACY-APPROVAL.md) antes de habilitar leads. No resubir Blob.

Atajo turno 8: después de desplegar, desde Windows `./scripts/Audit-Staging.ps1` verifica release/GET/HEAD/noindex/media/LCE, ejecuta comparación visual y Lighthouse de ambas versiones, exporta `artifacts/murus-qa-turno8.zip` incluso si alguna auditoría falla. `-Quick` restringe Lighthouse a inicio; la aceptación final requiere todas las rutas. El despliegue debe conservar los settings ya establecidos y verificar SHA-256.

## Turno 9 — candidato de aceptación

El flujo sigue siendo Prepare-Release.ps1 → subir sólo ZIP versionado → deploy → Audit-Staging.ps1. Evidencia nueva en artifacts/murus-qa-turno9.zip y release-readiness.json. Datos de hidratación por ruta se publican en /assets/content-<hash>.json con caché inmutable; prueba obligatoria de build y smoke. Ver RELEASE-ACCEPTANCE.md antes de cualquier corte. Sin modificación de DNS, plan, Blob ni activación de leads.

Turno10: CI paralelo documentado en CI.md; bootstrap de identidad federada y snapshot privado único. No habilitar despliegue automático. Mantener Prepare-Release local como fallback hasta que CI esté verificado.

Turno14: obtener ZIP+SHA de Actions run 46837342678 artifact 15583034549 (o posterior verde). Descomprimir contenedor de artefacto, subir sólo ZIP interno y su sidecar; verificar SHA-256, publicar exclusivamente Murus y comprobar release /health. Auditoría comparativa real después de deploy. No activar indexación ni formulario.

Turno15: no publicar hasta verificar CI del candidato de movimiento. Mantener el ZIP validado anterior para rollback. Calibrar contra inventario original antes de aceptación y reauditar staging tras publicar. No habilitar leads/indexación.

Turno16: mantener staging y noindex/leads false hasta validar candidato calibrado. Prueba real de Table via az webapp ssh sigue pendiente, usar --verify-lead-storage con UUID sintético; no dar permisos escritura CI.

I22: pruebas del handler productivo se ejecutan en CI sin acceso de escritura a Azure. No sustituir la prueba real del probe ni habilitar intake sólo por CI verde.

Turno17: ZIP candidato de staging 8a8f24f38e2a, artifact 15634441980, SHA-256 en docs/staging-candidate.json. Desplegar sólo Murus y validar /health. Reejecutar Acceptance audit (read-only) después de deploy; no cambia Azure. Mantener WordPress, noindex y leads false. Ver QA-TURNO17.md.

## Turno 18 — entrega parcial
Tras CI verde y deploy del ZIP exacto: Site__AllowIndexing=true y Site__AllowAzureHostIndexing=true para rastreo en Azure, canonical oficial intacto. La captura real requiere ejecutar probe de Table, confirmar nombre legal y texto, y configurar Leads__ResponsibleName, Leads__NoticeApproved=true, Leads__PrivacyNoticeVersion=2026-12-02-v1, Leads__Enabled=true. Defaults deshabilitados. No DNS. Rollback: ambos flags de indexación false y Leads__Enabled=false / Leads__NoticeApproved=false. Test-Staging.ps1 -ExpectedRelease <sha> -ExpectAzureIndexing [-ExpectLeads].
