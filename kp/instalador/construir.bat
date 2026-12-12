@echo off
rem ════════════════════════════════════════════════════════════════════
rem  Killer Pendiente · construir el .exe y el instalador en TU PC
rem  Doble clic. Cambia estas dos líneas en cada versión:
set KP=kp840.py
set VERSION=8.40
rem  Se construye en una carpeta APARTE (C:\KP_construir), nunca donde usas KP.
rem ════════════════════════════════════════════════════════════════════
setlocal EnableDelayedExpansion
cd /d "%~dp0"
if not exist "%KP%" ( echo Falta %KP% en esta carpeta. & goto :error )

echo.
echo [1/6] Python aparte (.venv) y librerias
if not exist .venv ( py -3 -m venv .venv || python -m venv .venv || goto :error )
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip >nul
python -m pip install -r requirements.txt || goto :error

echo.
echo [2/6] PyInstaller: %KP% -^> KillerPendiente.exe
pyinstaller --noconfirm --clean --windowed --name KillerPendiente --icon kp.ico ^
  --hidden-import kp_nube --hidden-import kp_cuenta --hidden-import kp_sinapsis ^
  --hidden-import pystray._win32 --hidden-import PIL._tkinter_finder ^
  --collect-submodules firebase_admin "%KP%" || goto :error

echo.
echo [3/6] Programas aparte (si estan): Eneagramator y Gran Editor
for %%P in (eneagramator5 hermitano3) do (
  if exist %%P.py (
    pyinstaller --noconfirm --onefile --windowed --icon kp.ico --distpath dist\extras --workpath build\%%P %%P.py || goto :error
    copy /y dist\extras\%%P.exe dist\KillerPendiente\ >nul
  )
)

echo.
echo [4/6] Imagenes, sonidos, condiciones y semillas
for %%F in (logo.png epico.png gong.mp3 gong1.mp3 kp.ico CONDICIONES.txt google_escritorio.json) do (
  if exist %%F copy /y %%F dist\KillerPendiente\ >nul
)
if exist semillas xcopy /e /i /y semillas dist\KillerPendiente >nul

echo.
echo [5/6] Revision: que no viaje nada tuyo
set MALO=
for %%F in (firebase_clave.json users.json xp.json sinapsis.json nube_estado.json HuevoCosmico_LIVE.cegg general_chat.json chat_history.json mail.json dhana.json cosmic_coins.json) do (
  if exist dist\KillerPendiente\%%F set MALO=!MALO! %%F
)
for /r dist\KillerPendiente %%F in (*_tasks.json *.cegg) do set MALO=!MALO! %%~nxF
if defined MALO ( echo PRIVADO en el paquete:!MALO! & goto :error )

echo.
echo [6/6] Inno Setup arma el instalador
set ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe
if not exist "%ISCC%" set ISCC=%ProgramFiles%\Inno Setup 6\ISCC.exe
if not exist "%ISCC%" ( echo Instala Inno Setup 6: https://jrsoftware.org/isdl.php & goto :error )
"%ISCC%" /DVERSION=%VERSION% instalador.iss || goto :error

echo.
echo Listo: salida\KillerPendiente-Setup.exe
pause
exit /b 0
:error
echo.
echo Algo fallo. Copia lo de arriba y mandamelo.
pause
exit /b 1
