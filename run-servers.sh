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

terminal_args=()

add_tab() {
	local tab_type="$1"
	local title="$2"
	local directory="$3"
	local command="$4"
	local startup_command
	local terminal_command

	printf -v startup_command 'source %q && export DJANGO_SETTINGS_MODULE=to_do_settings.settings && exec %s' \
		"$VENV_ACTIVATE" "$command"
	printf -v terminal_command 'bash -c %q' "$startup_command"

	terminal_args+=(
		"$tab_type"
		"--title=$title"
		"--working-directory=$directory"
		"--command=$terminal_command"
	)
}

add_tab --window "Daphne" "$BACKEND_DIR" \
	"daphne -b 0.0.0.0 -p 8000 to_do_settings.asgi:application"
add_tab --tab "Celery" "$BACKEND_DIR" \
	"celery -A to_do_settings.celery:app worker --beat --loglevel=INFO --schedule=/tmp/coretask-celerybeat-schedule"
add_tab --tab "Frontend" "$FRONTEND_DIR" "pnpm dev"

if ! gnome-terminal "${terminal_args[@]}"; then
	echo "Error: no se pudieron abrir las pestañas en GNOME Terminal." >&2
	exit 1
fi

echo "Daphne, Celery y el frontend se iniciaron en tres pestañas de una misma ventana."
