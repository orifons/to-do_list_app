# To-Do List App

To-Do List App es una aplicación web pensada para ayudar a organizar las actividades del día a día. Su propósito es permitir que las personas registren las tareas que necesitan realizar, consulten lo que tienen pendiente y lleven un seguimiento de lo que ya completaron, facilitando la planificación y la productividad.

El proyecto utiliza React y TypeScript para la interfaz, y Django para el backend.

## Configuración del backend

La configuración predeterminada (`to_do_settings.settings`) utiliza los valores generales. Para iniciar el proyecto en desarrollo, configura en `backend/.env` la base de datos y Redis (`REDIS_URL`) y ejecuta desde la raíz:

```bash
./run-servers.sh
```

El script inicia Django por ASGI, Celery con Beat y Vite; Redis debe estar disponible. Celery ejecuta cada minuto la búsqueda de tareas pendientes cuya fecha límite cae dentro de las próximas 72 horas. En producción, ejecuta ASGI, un worker de Celery y Celery Beat como procesos separados.

Las alertas en tiempo real se entregan por WebSocket mientras el usuario tenga abierta la aplicación. Web Push está desactivado.

<!--
Configuración de Web Push conservada para una posible reactivación:
WEBPUSH_VAPID_PUBLIC_KEY, WEBPUSH_VAPID_PRIVATE_KEY y
WEBPUSH_VAPID_CLAIMS_EMAIL deben usar una pareja VAPID válida. No publiques
la clave privada. Web Push requiere HTTPS (localhost funciona en desarrollo).
-->
