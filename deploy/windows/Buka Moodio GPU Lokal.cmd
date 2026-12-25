@echo off
setlocal
if not "%~2"=="" goto usage
if "%~1"=="" goto launch
if /i "%~1"=="--no-browser" goto launch
if /i "%~1"=="--prepare-models" goto launch
goto usage

:launch
for %%I in ("%~dp0..\..") do set "MOODIO_ROOT=%%~fI"
set "MOODIO_RUNTIME_DIR=%MOODIO_ROOT%\.moodio-runtime\local-gpu"
set "MOODIO_GPU_PYTHON=%MOODIO_RUNTIME_DIR%\.venv\Scripts\python.exe"
set "MOODIO_FRONTEND_DIST=%MOODIO_RUNTIME_DIR%\frontend"
if not exist "%MOODIO_GPU_PYTHON%" goto setup
if not exist "%MOODIO_FRONTEND_DIST%\index.html" goto setup
if not defined MOODIO_LOCAL_PORT set "MOODIO_LOCAL_PORT=8766"
set "MOODIO_MODEL_WARMUP=1"
set "MOODIO_DEVICE=cuda"
set "MOODIO_FEATURE_PRECISION=fp32"
set "MOODIO_WHISPER_PRECISION=fp32"
set "MOODIO_WHISPER_MODEL=base"
set "MOODIO_WHISPER_BEAM_SIZE=3"
set "MOODIO_CHECKPOINT_PATH=%MOODIO_ROOT%\backend\checkpoints\best_multimodal_ser.pth"
set "XDG_CACHE_HOME=%MOODIO_RUNTIME_DIR%\cache"
set "HF_HOME=%XDG_CACHE_HOME%\huggingface"
set "MPLCONFIGDIR=%XDG_CACHE_HOME%\matplotlib"
set "HF_HUB_OFFLINE=1"
set "TRANSFORMERS_OFFLINE=1"
set "OMP_NUM_THREADS=2"
set "MKL_NUM_THREADS=2"
pushd "%MOODIO_ROOT%" || exit /b 1
if /i "%~1"=="--prepare-models" goto prepare
"%MOODIO_GPU_PYTHON%" -B -m backend.local_dashboard %*
goto finish

:prepare
if not exist "%XDG_CACHE_HOME%\whisper\base.pt" goto download
"%MOODIO_GPU_PYTHON%" -B -m backend.local_dashboard --prepare-models
if not errorlevel 1 goto finish

:download
set "HF_HUB_OFFLINE=0"
set "TRANSFORMERS_OFFLINE=0"
"%MOODIO_GPU_PYTHON%" -B -m backend.local_dashboard --prepare-models

:finish
set "MOODIO_GPU_RESULT=%ERRORLEVEL%"
popd
if "%~1"=="" if not "%MOODIO_GPU_RESULT%"=="0" pause
exit /b %MOODIO_GPU_RESULT%

:setup
echo Jalankan deploy\local-gpu\Setup.ps1 terlebih dahulu.
if "%~1"=="" pause
exit /b 1

:usage
echo Gunakan Buka Moodio GPU Lokal.cmd [--no-browser ^| --prepare-models]
exit /b 2
