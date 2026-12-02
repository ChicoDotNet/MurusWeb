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
Run 46808959563 confirmó fatal: mismatched algorithms: client sha1; server sha256. El checkout nativo inicializa según longitud de GITHUB_SHA (40 SHA-1 / 64 SHA-256), usa fetch exacto, fallback por ref nominal y exige HEAD == GITHUB_SHA antes de ejecutar código. No falsear estado de checks. El repositorio es público y el fetch no necesita credenciales. No se ejecuta código de ref distinto del evento. 

## Staging y producción
Auditoría del staging separada del build: sólo tras desplegar paquete aceptado. Job staging-audit: workflow_dispatch con staging_release exacto; smoke, comparación visual y Lighthouse de ambos sitios, verificación release antes y después, sin Azure credentials. GitHub requiere que el workflow de dispatch exista en rama por defecto; mientras main no lo tenga, usar Audit-Staging.ps1 o publicar workflow de forma independiente tras revisión. No fusionar aplicación sólo para habilitar dispatch. La prueba Managed Identity de escritura de lead sigue siendo CLI dentro de App Service, no dar acceso a la tabla definitiva al CI. Aviso aprobado, aceptación visual y corte DNS siguen manuales. 

## Turno 12 — runner reproducible y baseline público
Run 46809151837 intento 2: checkout exacto, OIDC, SHA del snapshot, restauración y descarga de medios, SDK y npm ci aprobados. Falló instalación Playwright 1.56.1 porque ubuntu-latest era 26.04; se fija ubuntu-24.04 en los jobs, sin cambiar lock ni dependencias. Gate adicional assets:check antes de QA y evidencia Lighthouse completa. ZIP versionado acompaña sidecar SHA-256 si publicación de artefacto autorizada. Nuevo workflow Staging baseline (read-only) se dispara cuando se modifica su workflow o script; recopila comparación visual y 20 auditorías del WordPress original y del staging existente, con release antes/después, sin credenciales ni despliegue. No confundir el baseline anterior con el candidato nuevo. No ejecutar repetidamente sobre el B1 sin propósito. 

Turno13: CI integral verde (e01131378dd8, run 46831714565). Artefactos reales QA 15581406076 y paquete 15580089378. Baseline captura OK pero Chrome falla launcher; flags igual a CI local en Linux hosted. Disparar al cambiar Compare-Lighthouse.ps1. No asumir cumplimiento por salida verde: ver puntuaciones y gates en QA-TURNO13.md.

Turno14: CI y baseline público verificados; paquete 466c53a68686 disponible. Diagnóstico local incluye presupuesto por ruta, no autoriza producción. No repetir comparación del staging anterior: auditar tras nuevo deploy. Ver QA-TURNO14.md.

Turno15: workflow Motion reference (read-only) se activa al modificar su script/archivo; conserva report.json y capturas de estados públicos (original/staging) antes/después del scroll, no utiliza OIDC ni cambios Azure. CI candidato en paralelo, sin repetir baseline Lighthouse anterior. Ver QA-TURNO15.md.

Turno16: Motion reference aprobado run 46923057425 y CI 46923434361 (45/45). Calibración nueva requiere CI y auditoría post-deploy; no repetir captura del mismo staging.

Turno17: CI 53/53 aprobado. Workflow Acceptance audit se activa al cambiar receipt/script/workflow, bloquea antes de auditar si el release no es el fijado, se reejecuta tras deploy. No necesita dispatch en main, OIDC ni permisos de escritura. Conserva reportes vinculados al release de staging antes/después; auditorías secuenciales. Ver QA-TURNO17.md.

Turno18: smoke-indexing.mjs valida hosts, canonical, privacidad y configuración con identidad sintética sin escribir Table. Staging smoke parametrizable para demo pública. No reutilizar auditoría fijada a otro SHA.

Turno18: Partial delivery audit (read-only) exige GITHUB_SHA publicado y Azure indexable; reejecutar después de despliegue/configuración. Test-Staging verifica estado observado de leads y versión del aviso si activo; no envía formularios. Comparación Lighthouse/visual guarda evidencia.
