# Arquitectura

React + TS + Vite, prerender estático en build e hidratación cliente. ASP.NET Core .NET 10 sirve wwwroot y API same-origin. Componentes React semánticos, CSS fiel a referencia; Bootstrap/Fluent UI sólo si aportan valor sin degradar fidelidad. Web API /api/leads y /health. Capas Core, Infrastructure y API; Azure.Identity + Azure.Data.Tables + Azure.Storage.Blobs. Managed Identity y RBAC específico; sin connection strings en repo. Blob privado para originales, servir derivados públicos desde ruta controlada con caché; opción de estáticos incluidos en paquete inicial si agiliza staging.

Referencia LceWeb: https://github.com/ChicoDotNet/LceWeb/blob/main/README.md confirma ASP.NET Core y aprovisionamiento PowerShell + Azure CLI. La rama main consultada sólo mostró README; no se afirma haber copiado implementación real. Buscar rama adecuada antes de portar código.

Infra existente por confirmar con Azure CLI: lce-murus-common-rg, lce-murus-asp, lcemuruscommonst. App independiente propuesta murus-studio (nombre global sujeto a disponibilidad), contenedor murus-assets, tabla MurusLeadSubmissions. No modificar recursos LCE. Verificar región, SKU, capacidad, permisos y costes antes de crear.

Leads: validación y límites server-side, estado disabled por defecto hasta aprobar aviso, consentimiento y RBAC. Sin endpoint GET público. No registrar contenido de PII. Rate limit, honeypot y clave de idempotencia. Errores ProblemDetails; no devolver PII. Telemetría sin cuerpo.
