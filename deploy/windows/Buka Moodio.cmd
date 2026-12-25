@echo off
setlocal
pushd "%~dp0..\.." || exit /b 1
set "MOODIO_PYTHON=python.exe"
if exist "%LOCALAPPDATA%\Python\bin\python.exe" set "MOODIO_PYTHON=%LOCALAPPDATA%\Python\bin\python.exe"
if exist ".venv\Scripts\python.exe" set "MOODIO_PYTHON=.venv\Scripts\python.exe"
"%MOODIO_PYTHON%" -B -m backend.local_dashboard %*
set "MOODIO_RESULT=%ERRORLEVEL%"
popd
if not "%MOODIO_RESULT%"=="0" pause
exit /b %MOODIO_RESULT%
