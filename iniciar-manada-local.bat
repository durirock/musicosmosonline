@echo off
REM La manada en la wifi de la casa: este computador sirve el planeta de los Lobos
REM y los celulares entran por la direccion que aparece abajo.
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta Node.js: instalalo desde https://nodejs.org y vuelve a abrir este archivo. & pause & exit /b)
if not exist node_modules\ws ( echo Instalando lo necesario la primera vez... & call npm install )
echo.
echo Abre en cada celular (misma wifi) la direccion "En la wifi de la casa" que aparece abajo.
echo Para cerrar la manada: cierra esta ventana.
echo.
node server.js
pause
