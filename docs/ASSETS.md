# Captura y migración de recursos (I02)

Desde la raíz ejecutar npm install y npx playwright install chromium; después npm run capture. El script visita las cinco rutas verificadas y recorre la página, registra bloques, enlaces, IDs, estilos computados, capturas desktop/móvil, inventario srcset/background/recursos cargados. Descarga sólo uploads HTTPS del sitio original, sin credenciales, deduplica por SHA-256 + extensión y produce nombres inmutables. SVG requiere revisión explícita. Videos de terceros se inventarían, no se descargan; validar embeds y privacidad. No es un backup completo del WordPress; si se dispone de acceso, comparar con wp-content/uploads y validar originales de máxima resolución.

Salidas no versionadas: artifacts/source/*.json, *.png, manifest.json; src/Murus.Web/public/media/*; src/Murus.Web/src/generated/source.json.

El extractor no se ejecutó (DNS sin salida). Revisar manifiesto y cobertura visual. No usar imágenes remotas como dependencia de producción. Upload-Assets.ps1 usa Azure CLI autenticada, contenedor privado, sin claves ni overwrite; ejecutar primero con -WhatIf. Revisar fallas, permisos, archivo de medios y backups. Para una segunda ejecución depurar archivos obsoletos localmente sin borrar blobs compartidos.

## I13 — Nombres SEO y variantes (turno 2)

El usuario confirmó que ejecutó la captura y visualizó imágenes en local. Los nombres originales del extractor eran SHA-256 (no GUID). Ejecutar `npm install` y `npm run assets:seo` desde la raíz, sin repetir captura. El proceso lee manifest.json y source.json; conserva los originales verificados en artifacts/source/original-media/ y crea nombres descriptivos basados en nombre WordPress, alt o encabezado, con sufijo corto SHA-256 para cache/integridad. No inventa descripciones de imágenes. Genera WebP 480/768/1200/1920 px sin ampliar (calidad 86), respeta EXIF, mantiene originales cuando convertir a tamaño original no reduce bytes, no transforma animaciones ni video. Cambia las referencias React y srcset/sizes, y genera artifacts/source/optimized-manifest.json. Elimina del directorio público sólo nombres viejos listados y respaldados; no borra archivos desconocidos ni toca blobs. Repetible a partir del archivo original. Una captura nueva sobrescribe source.json; ejecutar nuevamente assets:seo después de capturar.

Las variantes tienen hash de los bytes reales; todos los originales están preservados localmente. No subir indiscriminadamente archivos originales o stale al paquete de producción. La revisión de alt/agrupación y fidelidad visual sigue siendo humana; títulos y nombres no garantizan ranking SEO. Reporte de bytes de variantes principales no equivale a ahorro de transferencia medido; medir con Lighthouse. No se ha ejecutado optimización real en el entorno del chat.

### Referencias comprobadas y upload

Los cinco encabezados se mapearon por URL pública original comprobada (asset-reference.ts), igual que las imágenes de procesos. El optimizador escribe media-map.json para resolver URLs sólo localmente. La galería agrupa imágenes y texto según categorías y proyectos encontrados en source.json. No se afirma que el extractor haya cubierto todos los elementos: revisar capturas y manifest. Upload-Assets.ps1 ahora valida SHA-256, sube únicamente archivos listados en optimized-manifest a public/, con -IncludeOriginals los originales privados van a originals/. No ejecutar Azure todavía.

`npm run assets:check` verifica hashes, rutas y variantes contra el manifiesto, reporta medios públicos no listados y fallas de captura. No borra archivos desconocidos. Los nombres curados de las portadas/procesos prevalecen sobre nombres de cámara o WhatsApp. Revisar cualquier error antes de empaquetar.
