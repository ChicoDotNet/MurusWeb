# Reglas de colaboración ASBN

- Leer docs/STATUS.md e ITERATIONS.md al iniciar cada turno; comprobar rama y commits remotos. No repetir trabajo ya integrado.
- TDD: añadir pruebas con cada comportamiento, ejecutar si el entorno lo permite, registrar evidencia real y fallos. No declarar pruebas aprobadas sin ejecución.
- Mantener comentarios XML en cada tipo y miembro público C#; activar GenerateDocumentationFile y CS1591 como error.
- Usar React + TypeScript, ASP.NET Core .NET 10 LTS, Vite y HTML estático generado; minimizar dependencias. Preferir semántica nativa y CSS antes de añadir librerías.
- Mantener identidad visual, textos, imágenes y rutas públicas; no inventar proyectos ni datos. No copiar JS ni tema WordPress. No usar referencias a uploads del dominio antiguo después de DNS.
- No exponer PII, secretos, claves, tokens, logs de formulario ni archivos de inventario que contengan datos privados. Separar Murus de LCE.
- features/* → dev → main por squash PR. Evitar despliegues intermedios; integrar QA acumulativamente. No tocar producción LCE, DNS o el sitio WordPress sin gate.
- Actualizar docs/STATUS.md e ITERATIONS.md con cambios, pruebas ejecutadas/no ejecutadas, bloqueos, siguiente paso y comando de sincronización en cada lote.
