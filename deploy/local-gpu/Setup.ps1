[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$runtime = Join-Path $repo '.moodio-runtime/local-gpu'
New-Item -ItemType Directory -Path $runtime -Force | Out-Null

function Invoke-Checked {
    param([string]$Program, [string[]]$Arguments)

    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Program gagal dengan kode $LASTEXITCODE."
    }
}

$npm = (Get-Command npm.cmd -CommandType Application).Source
$uv = (Get-Command uv.exe -CommandType Application -ErrorAction SilentlyContinue).Source
if (-not $uv) {
    $tools = Join-Path $runtime 'tools'
    $uv = Join-Path $tools 'bin/uv.exe'
    if (-not (Test-Path -LiteralPath $uv -PathType Leaf)) {
        $bootstrap = (Get-Command python.exe -CommandType Application).Source
        Invoke-Checked $bootstrap @('-m', 'pip', 'install', '--target', $tools, 'uv')
    }
    if (-not (Test-Path -LiteralPath $uv -PathType Leaf)) {
        throw 'Executable uv.exe tidak ditemukan setelah pemasangan.'
    }
}

$env:UV_CACHE_DIR = Join-Path $runtime 'uv-cache'
$env:UV_PYTHON_INSTALL_DIR = Join-Path $runtime 'python'
$env:UV_PYTHON_BIN_DIR = Join-Path $runtime 'python-bin'
$env:UV_NO_MODIFY_PATH = '1'
$venv = Join-Path $runtime '.venv'
$python = Join-Path $venv 'Scripts/python.exe'
if (-not (Test-Path -LiteralPath $python -PathType Leaf)) {
    Invoke-Checked $uv @('python', 'install', '--no-bin', '3.11')
    Invoke-Checked $uv @('venv', '--python', '3.11', $venv)
}

Invoke-Checked $uv @(
    'pip', 'install', '--python', $python,
    '--index-url', 'https://download.pytorch.org/whl/cu124', 'torch==2.6.0+cu124'
)
Invoke-Checked $uv @(
    'pip', 'install', '--python', $python, '-r', (Join-Path $PSScriptRoot 'requirements.txt')
)
$checkCuda = @'
import torch

if not torch.cuda.is_available():
    raise SystemExit("PyTorch belum dapat mengakses GPU NVIDIA melalui CUDA.")
print(torch.cuda.get_device_name(0))
'@
Invoke-Checked $python @('-c', $checkCuda)

$frontend = Join-Path $repo 'frontend'
$dist = Join-Path $runtime 'frontend'
Invoke-Checked $npm @('--prefix', $frontend, 'ci')
$previousBackend = $env:VITE_BACKEND_URL
try {
    $env:VITE_BACKEND_URL = ' '
    Invoke-Checked $npm @('--prefix', $frontend, 'run', 'build', '--', '--outDir', $dist)
} finally {
    $env:VITE_BACKEND_URL = $previousBackend
}

Invoke-Checked (Join-Path $repo 'deploy/windows/Buka Moodio GPU Lokal.cmd') @('--prepare-models')
Write-Output 'Instalasi selesai. Buka deploy\windows\Buka Moodio GPU Lokal.cmd untuk menjalankan dashboard.'
