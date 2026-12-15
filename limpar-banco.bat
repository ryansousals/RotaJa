@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0rotinas\limpar-banco.ps1" %*
if errorlevel 1 echo Nao concluido. Confira a mensagem acima.
pause
