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
