# CoreTask

Aplicación para organizar tareas y seguir su estado. El frontend está hecho con
React y TypeScript; el backend usa Django, Django REST Framework y Django
Channels.

## Requisitos

- Python 3.13 y `pip`.
- Node.js y `pnpm`.
- PostgreSQL con una base de datos y un usuario creados.
- Redis accesible desde el backend.

Los puertos locales predeterminados son `8000` para Django/Daphne, `5173` para
Vite, `5432` para PostgreSQL y `6379` para Redis.

## Configuración

Crea archivos de entorno locales a partir de los ejemplos:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

En PowerShell, usa:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Edita `backend/.env` con tus datos locales:

| Variable | Descripción |
| --- | --- |
| `DEBUG` | Usa `True` solo en desarrollo local. |
| `SECRET_KEY` | Clave secreta de Django; genera una propia y no la publiques. |
| `DATABASE_URL` | URL de PostgreSQL, por ejemplo `postgres://usuario:contraseña@localhost:5432/coretask`. Codifica caracteres especiales de la contraseña como URL encoding. |
| `ALLOWED_HOSTS` | Hosts permitidos por Django, separados por comas; en local, `localhost,127.0.0.1`. |
| `REDIS_URL` | URL de Redis. Sin contraseña: `redis://localhost:6379/1`; con contraseña: `redis://:contraseña@localhost:6379/1`. |
| `CORS_ALLOWED_ORIGINS` | Orígenes web permitidos para llamadas HTTP, separados por comas. En local: `http://localhost:5173,http://127.0.0.1:5173`. |
| `REFRESH_TOKEN_COOKIE_SECURE` | Usa `True` con HTTPS; en desarrollo HTTP local, `False`. |
| `REFRESH_TOKEN_COOKIE_SAMESITE` | `Lax` para frontend y API del mismo sitio. Usa `None` solo si son sitios distintos y siempre con HTTPS. |
| `WEBSOCKET_ALLOWED_ORIGINS` | Orígenes permitidos para WebSocket, separados por comas. En local usa los mismos dos orígenes anteriores. |

Los orígenes deben incluir protocolo y puerto, sin una ruta final. Para otro
dominio o puerto, actualiza CORS y WebSocket con el origen exacto del frontend.
`CORS_ALLOW_ALL_ORIGINS` debe permanecer en `False`: la API usa cookies con
credenciales y requiere una lista de orígenes explícita. En desarrollo, abre
frontend y API con el mismo hostname (`localhost` o `127.0.0.1`) para que el
navegador envíe las cookies `SameSite=Lax`.

El refresh token se entrega en una cookie `HttpOnly` y no se guarda en el
`localStorage`; el access token solo permanece en memoria. El frontend obtiene
el token CSRF de la API y lo envía en `X-CSRFToken` para las operaciones
protegidas por cookie.

En `frontend/.env`, configura:

| Variable | Descripción |
| --- | --- |
| `VITE_API_BASE_URL` | URL base de la API. En desarrollo usa `/api/v1`; Vite reenvía `/api` y `/ws` al backend local en `127.0.0.1:8000`, también al probar desde otro dispositivo mediante un túnel HTTPS. |
| `VITE_SITE_NAME` | Nombre que muestra la interfaz, por ejemplo `CoreTask`. |

Los archivos `.env` contienen configuración local y secretos; no los agregues
al repositorio.

## Ejecutar en desarrollo

### Backend

Desde la raíz del proyecto:

```bash
cd backend
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Con PostgreSQL y Redis en ejecución, crea las tablas y, si hace falta, un
usuario administrador:

```bash
python manage.py migrate
python manage.py createsuperuser
```

Inicia Daphne en una terminal:

```bash
daphne -b 0.0.0.0 -p 8000 to_do_settings.asgi:application
```

En otra terminal, desde `backend/` y con el entorno virtual activado, inicia
Celery Worker y Beat:

```bash
celery -A to_do_settings.celery:app worker --beat --loglevel=INFO --schedule=/tmp/coretask-celerybeat-schedule
```

Beat busca cada minuto las tareas pendientes que vencen dentro de las próximas
72 horas. Para que las alertas en tiempo real funcionen, deben estar activos
Daphne, Redis, el worker de Celery y Beat. Las notificaciones se entregan por
WebSocket; Web Push está desactivado.

El admin estará en <http://localhost:8000/admin/>. En desarrollo, Daphne sirve
los estáticos de Django; con `DEBUG=False`, configura el servidor web o CDN para
servirlos.

### Frontend

En otra terminal:

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Vite estará en <http://localhost:5173/>. Otros comandos útiles:

```bash
pnpm build
pnpm lint
pnpm preview
```

`pnpm build` genera `frontend/dist/`; `pnpm preview` sirve localmente ese build
para revisión, no sustituye al servidor de producción.

### Probar desde un teléfono con VS Code Dev Tunnels

En `frontend/.env`, configura `VITE_API_BASE_URL=/api/v1` y reinicia Vite.
Vite reenvía las peticiones `/api` y los WebSockets `/ws` al backend que escucha
en `127.0.0.1:8000`, así que solo necesitas exponer el puerto `5173` y abrir en
el teléfono la URL HTTPS del túnel. No configures el frontend para llamar a un
dominio local como `api.coretask.dev`: desde el teléfono ese dominio puede
resolverse a una dirección loopback que no es accesible desde el túnel.

En `backend/.env`, incluye el origen HTTPS exacto del túnel en
`CORS_ALLOWED_ORIGINS` y `WEBSOCKET_ALLOWED_ORIGINS`. La configuración de
Django también usa `CORS_ALLOWED_ORIGINS` como `CSRF_TRUSTED_ORIGINS`. Conserva
también los orígenes locales (`http://localhost:5173` y
`http://127.0.0.1:5173`): si el proxy presenta uno de ellos como `Origin` ante
Django, debe estar en esa lista para que pasen las comprobaciones CSRF. Si la
URL del túnel cambia, actualiza ambos valores y reinicia el backend.

### Iniciar los tres procesos juntos

Después de configurar los dos archivos `.env`, instalar las dependencias,
preparar la base de datos y aplicar las migraciones, ejecuta desde la raíz:

En Linux:

```bash
./run-servers.sh
```

En Windows, prepara el entorno virtual y sus dependencias desde PowerShell:

```powershell
cd backend
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..\frontend
pnpm install --frozen-lockfile
cd ..
```

Luego ejecuta desde la raíz:

```powershell
.\run-servers.ps1
```

El script de Linux abre GNOME Terminal con una pestaña para Daphne, otra para
Celery Worker con Beat y otra para Vite. El script de Windows abre tres ventanas
de PowerShell, una por proceso. Ambos requieren el entorno virtual del backend,
las dependencias de `frontend`, `pnpm`, PostgreSQL y Redis. Presiona `Ctrl+C`
en cada terminal para detener su proceso. En Windows, Celery usa el pool
`solo`, que ejecuta una tarea a la vez.

## Producción

No uses los valores de desarrollo en producción. Configura `DEBUG=False`, una
`SECRET_KEY` privada, `ALLOWED_HOSTS`, `DATABASE_URL`, `REDIS_URL`, CORS y los
orígenes WebSocket con los dominios reales y HTTPS. Usa
`REFRESH_TOKEN_COOKIE_SECURE=True` y conserva `CORS_ALLOW_ALL_ORIGINS=False`.
Procura servir frontend y API bajo el mismo sitio; cookies `SameSite=None`
pueden ser bloqueadas en contextos de terceros. Ejecuta las migraciones con la
configuración de producción y recolecta los estáticos con:

```bash
cd backend
python manage.py migrate
python manage.py collectstatic --noinput
```

Despliega el frontend con `pnpm build` y sirve `frontend/dist/` desde el
servidor web o CDN. Ejecuta Daphne, Celery Worker y Celery Beat como procesos
supervisados; en producción, ejecuta Beat una sola vez y separado del worker.

<!--
Configuración antigua de Web Push conservada como referencia:
WEBPUSH_VAPID_PUBLIC_KEY, WEBPUSH_VAPID_PRIVATE_KEY y
WEBPUSH_VAPID_CLAIMS_EMAIL. Web Push está desactivado.
-->
