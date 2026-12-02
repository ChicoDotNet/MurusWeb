# CI/CD — MurusWeb

Repositorio público. No subir originales, credenciales, datos de prospectos ni la captura completa a Git, artefactos o caché pública. Los logs/reportes de pruebas de sitio público son visibles a usuarios con acceso al repositorio. La publicación del ZIP como artefacto está desactivada salvo variable explícita MURUS_CI_PUBLISH_ARTIFACT=true. El ZIP contiene únicamente código y contenido destinado al sitio público, sin imágenes originales, secretos ni leads. 

## Flujo
CI frontend y backend paralelos en push/PR (sin permisos Azure). Integration sólo en push/dispatch de features/migration/dev del repositorio propio; OIDC de lectura en murus-assets, recupera cuatro JSON/lock y los 2553 derivados public/ directamente de Blob. No usa el App Service ni sus recursos de CPU/RAM para compilar. No ejecuta código de forks con credenciales. Verifica SHA-256 del snapshot y de todos los archivos, npm ci, .NET, Playwright, smoke del binario y package. Lighthouse local secuencial con binario real y copia de medios; no equivale a auditoría del staging. Scores diagnósticos; errores de ejecución fallan el job. No despliega, no toca DNS/plan/LCE, no habilita leads. Las tres comprobaciones pueden ejecutarse simultáneamente. 

## Bootstrap único
1. Windows: después del pull, ejecutar ./scripts/Export-CIInput.ps1. Produce artifacts/murus-ci-input.zip con source.json, media-map.json, optimized-manifest.json, package-lock.json, SHA-256. Revisar sólo datos públicos. Subir a Cloud Shell.
2. Azure: crear identidad administrada de usuario murus-ci-reader, asignarle Storage Blob Data Reader exclusivamente al contenedor murus-assets. No utilizar identidad del App Service ni Contributor. Crear credencial federada para el subject exacto de la rama. Repositorio creado después del 15-jul-2026: formato inmutable repo:ChicoDotNet@12717186/MurusWeb@1479542372:ref:refs/heads/features/migration/dev. Verificar subject en configuración OIDC de GitHub; no aceptar comodines.
3. Subir snapshot como ci/input-<sha256>.zip (sin overwrite). Configurar GitHub repository variables MURUS_CI_INPUT_SHA256, MURUS_CI_CLIENT_ID, MURUS_CI_TENANT_ID; no son claves. MURUS_CI_PUBLISH_ARTIFACT=true sólo si se acepta que el artefacto de una repo pública sea accesible. La identidad no tiene permisos de escritura, despliegue, acceso a tablas ni a LCE. Proteger rama y revisar cambios del workflow. No ejecutar sobre PR forks. 
4. Reejecutar CI desde Actions o nuevo push. Si cambia dependencia/captura, generar snapshot nuevo y actualizar SHA; no rehacer medios en cada iteración. Mantener lockfile actualizado preferentemente versionado; el snapshot trae lock para build real. 

## Checkout
Runs anteriores fallaron con remote ref de 64 hex; checkout por ref nominal y registro del HEAD exacto. No aprobar paquete si HEAD != GITHUB_SHA (o expected_commit explícito en dispatch). Si persiste discrepancia, correr dispatch con expected_commit obtenido por git rev-parse HEAD real, revisar logs y arreglar integración; no falsear estado de checks. 

## Staging y producción
Auditoría del staging separada del build: sólo tras desplegar paquete aceptado. Usar Audit-Staging.ps1 o workflow de auditoría cuando esté configurado. La prueba Managed Identity de escritura de lead sigue siendo CLI dentro de App Service, no dar acceso a la tabla definitiva al CI. Aviso aprobado, aceptación visual y corte DNS siguen manuales. 
