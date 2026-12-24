@echo off
setlocal enabledelayedexpansion

set "PATH=C:\Program Files\nodejs;%PATH%"
if "%ANDROID_HOME%"=="" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
set "ADB=%ANDROID_HOME%\platform-tools\adb.exe"
set "EMULATOR=%ANDROID_HOME%\emulator\emulator.exe"

cd /d "%~dp0"

echo [1/4] Compilando web y APK debug...
call npm.cmd run android:debug
if errorlevel 1 (
    echo Error compilando la app Android DEV.
    pause
    exit /b %errorlevel%
)

echo [2/4] Comprobando dispositivos/emuladores Android...
set "HAS_DEVICE=0"
for /f "skip=1 tokens=1,2" %%A in ('"%ADB%" devices') do (
    if "%%B"=="device" set "HAS_DEVICE=1"
)

if "%HAS_DEVICE%"=="0" (
    echo Arrancando emulador Medium_Phone_API_37.0...
    start "" "%EMULATOR%" -avd Medium_Phone_API_37.0
)

echo [3/4] Esperando a que Android termine de arrancar...
"%ADB%" wait-for-device

:wait_boot
for /f "delims=" %%B in ('"%ADB%" shell getprop sys.boot_completed 2^>nul') do set "BOOT=%%B"
if not "%BOOT%"=="1" (
    timeout /t 2 >nul
    goto wait_boot
)

echo [4/4] Instalando y lanzando Sanctuary Codex DEV...
"%ADB%" install -r "android\app\build\outputs\apk\debug\app-debug.apk"
if errorlevel 1 (
    echo Error instalando el APK debug.
    pause
    exit /b %errorlevel%
)

"%ADB%" shell am start -n com.snolls.sanctuarycodex.dev/com.snolls.sanctuarycodex.MainActivity
if errorlevel 1 (
    echo Error lanzando la app DEV.
    pause
    exit /b %errorlevel%
)

echo Listo: Sanctuary Codex DEV ejecutandose.
endlocal
