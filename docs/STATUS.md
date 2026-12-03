# Estado — turno 18 (2026-12-02)

Usuario acepta dirección visual para entrega parcial, pide rastreo Azure y captura. Nuevo candidato incorpora interruptor específico de host Azure, aviso integral v2026-12-02-v1 y gate de identidad legal/aprobación explícita en configuración. CI previo 53/53; nuevo CI y smoke de políticas pendientes. Aviso plantilla completo pero identidad legal no confirmada; no publicar captura real hasta validar responsable/texto y prueba Table. No acceso a Azure de escritura, no se ha desplegado ni activado nada remotamente. Mantener canonical oficial, DNS y WordPress. Ver QA-TURNO18.md. 

Segundo commit: HTTP Host explícito en smoke y auditoría parcial exacta de sólo lectura preparada. Sin ejecución Azure por asistente.

2026-12-03 — corrección turno 19: CI 46949215616 intento 2: frontend/backend, 8 JS/19 .NET y política host sin captura aprobados; smoke falló al activar aviso. Causa confirmada en texto real: Contains(PENDIENTE) rechaza «independientes». Se cambia a palabra completa (pendiente/pendientes), preservando bloqueo de placeholders y aprobación explícita. 7 casos unitarios nuevos, incluido JSON editorial real copiado al output; smoke verifica meta robots estático y versión de aviso. Nuevo CI pendiente. No tocar Azure, DNS ni LCE; no distribuir ZIP anterior como nuevo. Auditoría parcial asociada a nuevo SHA, requiere despliegue posterior.
