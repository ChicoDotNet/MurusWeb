# Captura y migración de recursos (I02)

Desde src/Murus.Web ejecutar npm install y npx playwright install chromium; después npm run capture. El script visita las cinco rutas verificadas y recorre la página, registra bloques, enlaces, IDs, estilos computados, capturas desktop/móvil, inventario srcset/background/recursos cargados. Descarga sólo uploads HTTPS del sitio original, sin credenciales, deduplica por SHA-256 + extensión y produce nombres inmutables. SVG requiere revisión explícita. Videos de terceros se inventarían, no se descargan; validar embeds y privacidad. No es un backup completo del WordPress; si se dispone de acceso, comparar con wp-content/uploads y validar originales de máxima resolución.

Salidas no versionadas:
- artifacts/source/*.json, *.png, manifest.json (incluye fallos)
- src/Murus.Web/public/media/* (archivos content-addressed)
- src/Murus.Web/src/generated/source.json (bloques y mapeo local)

El extractor no se ejecutó en el entorno del chat (DNS sin salida). Revisar el manifiesto y la cobertura visual antes de afirmar I02 completa. No usar imágenes remotas como dependencia de producción. Upload-Assets.ps1 usa Azure CLI autenticada, contenedor privado, sin claves ni overwrite; ejecutar primero con -WhatIf. Revisar fallas, permisos, archivo de medios y backups. Para una segunda ejecución depurar archivos obsoletos localmente sin borrar blobs compartidos.
