@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "if (!$env:DEEPSEEK_API_KEY) { $env:DEEPSEEK_API_KEY=[Environment]::GetEnvironmentVariable('DEEPSEEK_API_KEY','Machine') }; if (!$env:DEEPSEEK_API_KEY) { $env:DEEPSEEK_API_KEY=[Environment]::GetEnvironmentVariable('DEEPSEEK_API_KEY','User') }; node server.cjs"
pause
