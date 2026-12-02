param (
    [ValidateSet('daphne', 'celery', 'frontend')]
    [string]$Service
)

$ErrorActionPreference = 'Stop'

$RootDir = $PSScriptRoot
$BackendDir = Join-Path $RootDir 'backend'
$FrontendDir = Join-Path $RootDir 'frontend'
$VenvScriptsDir = Join-Path $BackendDir '.venv\Scripts'

if ($Service) {
    switch ($Service) {
        'daphne' {
            $env:DJANGO_SETTINGS_MODULE = 'to_do_settings.settings'
            Set-Location $BackendDir
            & (Join-Path $VenvScriptsDir 'daphne.exe') -b 0.0.0.0 -p 8000 to_do_settings.asgi:application
        }
        'celery' {
            $env:DJANGO_SETTINGS_MODULE = 'to_do_settings.settings'
            Set-Location $BackendDir
            $SchedulePath = Join-Path ([System.IO.Path]::GetTempPath()) 'coretask-celerybeat-schedule'
            & (Join-Path $VenvScriptsDir 'celery.exe') -A to_do_settings.celery:app worker --beat --pool=solo --loglevel=INFO "--schedule=$SchedulePath"
        }
        'frontend' {
            Set-Location $FrontendDir
            pnpm.cmd dev
        }
    }

    exit $LASTEXITCODE
}

if (-not (Test-Path (Join-Path $BackendDir 'manage.py')) -or
    -not (Test-Path (Join-Path $FrontendDir 'package.json'))) {
    Write-Error 'No se encontraron las carpetas backend y frontend esperadas.'
    exit 1
}

foreach ($Executable in @('python.exe', 'daphne.exe', 'celery.exe')) {
    if (-not (Test-Path (Join-Path $VenvScriptsDir $Executable))) {
        Write-Error "No se encontró '$Executable' en '$VenvScriptsDir'. Crea el entorno virtual e instala las dependencias del backend."
        exit 1
    }
}

if (-not (Get-Command pnpm.cmd -ErrorAction SilentlyContinue)) {
    Write-Error "Se requiere 'pnpm' instalado y disponible en PATH."
    exit 1
}

$PowerShellExecutable = (Get-Process -Id $PID).Path
$Services = @(
    @{ Name = 'daphne'; Directory = $BackendDir }
    @{ Name = 'celery'; Directory = $BackendDir }
    @{ Name = 'frontend'; Directory = $FrontendDir }
)

foreach ($Item in $Services) {
    $Arguments = @(
        '-NoExit'
        '-File'
        ('"{0}"' -f $PSCommandPath)
        '-Service'
        $Item.Name
    )
    Start-Process -FilePath $PowerShellExecutable -ArgumentList $Arguments -WorkingDirectory $Item.Directory
}

Write-Output 'Daphne, Celery y el frontend se iniciaron en tres ventanas de PowerShell.'
