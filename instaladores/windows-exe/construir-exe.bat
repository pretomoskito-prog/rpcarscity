@echo off
chcp 65001 >nul
title Construir instalador Arrancada 3D
cd /d "%~dp0"
echo.
echo  CONSTRUIR O INSTALADOR (.exe) DO ARRANCADA 3D
echo  ----------------------------------------------
echo  Requisito: Node.js instalado (https://nodejs.org)
echo.
if "%1"=="" (
  set /p SITE=Digite o endereco do seu site publicado, ex: https://meusite.com.br/ : 
) else (
  set SITE=%1
)
if not "%SITE:~-1%"=="/" set SITE=%SITE%/
> config.json echo { "url": "%SITE%jogo/Arrancada_3D.html" }
call npm install
if errorlevel 1 goto erro
call npm run dist
if errorlevel 1 goto erro
echo.
echo  Pronto! O instalador esta em: dist\Arrancada3D-Setup.exe
echo  Copie esse arquivo para a pasta  downloads\  do site para o botao de download aparecer.
pause
exit /b 0
:erro
echo.
echo  Algo falhou. Confira a internet e o Node.js e tente de novo.
pause
exit /b 1
