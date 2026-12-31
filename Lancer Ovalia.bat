@echo off
title OVALIA - Rugby Francais et Europeen (PWA)
cd /d "C:\Users\thier\Desktop\Ovalia"

set "NODE_EXE=node"
if exist "C:\Users\thier\AppData\Local\Programs\nodejs\node.exe" (
  set "NODE_EXE=C:\Users\thier\AppData\Local\Programs\nodejs\node.exe"
) else if exist "C:\Program Files\nodejs\node.exe" (
  set "NODE_EXE=C:\Program Files\nodejs\node.exe"
)

"%NODE_EXE%" scripts\serve-local.mjs --launch
exit /b %ERRORLEVEL%
