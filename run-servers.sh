#!/usr/bin/env bash

set -u

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

if [[ ! -f "$BACKEND_DIR/manage.py" || ! -f "$FRONTEND_DIR/package.json" ]]; then
	echo "Error: no se encontraron las carpetas backend y frontend esperadas." >&2
	exit 1
fi

VENV_ACTIVATE="$BACKEND_DIR/.venv/bin/activate"
if [[ ! -f "$VENV_ACTIVATE" ]]; then
	echo "Error: no se encontró el entorno virtual en '$VENV_ACTIVATE'." >&2
	exit 1
fi

source "$VENV_ACTIVATE"

export DJANGO_SETTINGS_MODULE=to_do_settings.settings

for required_command in python daphne celery pnpm gnome-terminal; do
	if ! command -v "$required_command" >/dev/null 2>&1; then
		echo "Error: se requiere '$required_command' instalado y disponible en PATH." >&2
		exit 1
	fi
done

launch_tab() {
	local tab_type="$1"
	local title="$2"
	local directory="$3"
	local command="$4"
	local startup_command

	printf -v startup_command 'source %q && export DJANGO_SETTINGS_MODULE=to_do_settings.settings && exec %s' \
		"$VENV_ACTIVATE" "$command"

	gnome-terminal "$tab_type" --title="$title" --working-directory="$directory" \
		-- bash -c "$startup_command"
}

launch_tab --window "Daphne" "$BACKEND_DIR" \
	"daphne -b 0.0.0.0 -p 8000 to_do_settings.asgi:application"
launch_tab --tab "Celery" "$BACKEND_DIR" \
	"celery -A to_do_settings.celery:app worker --beat --loglevel=INFO --schedule=/tmp/coretask-celerybeat-schedule"
launch_tab --tab "Frontend" "$FRONTEND_DIR" "pnpm dev"

echo "Daphne, Celery y el frontend se iniciaron en pestañas separadas de GNOME Terminal."
