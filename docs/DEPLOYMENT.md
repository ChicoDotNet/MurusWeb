# Desarrollo y despliegue

Requisitos: Node 22.12+, .NET 10 SDK, PowerShell 7, Azure CLI. Desde la raíz: npm install; npm run check; npm test; npm run build; npx playwright install chromium; npm run e2e. Para API + frontend prerenderizado: pwsh ./scripts/Build.ps1 -SkipInstall; dotnet artifacts/publish/Murus.Api.dll --urls http://localhost:5080 (ejecutar desde artifacts/publish para resolver wwwroot). Para HMR: npm run dev y dotnet run --project src/Murus.Api --urls http://localhost:5080.

Captura previa al cambio DNS: npm run capture desde raíz. No se ejecutó aún. npm run build después de captura. El prototipo sin captura tiene contenido de referencia parcial y no es release candidate. No usar el 404 de preview Vite como verificación de status real; probar API publicada.

No se han creado recursos Azure. Site:AllowIndexing false por defecto; Site__AllowIndexing=true sólo en producción aprobada. /health y /api/config. En staging añadir protección de acceso si procede. Mantener WordPress y LCE intactos. 
