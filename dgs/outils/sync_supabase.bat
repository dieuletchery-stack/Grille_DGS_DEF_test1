@echo off
REM =====================================================================
REM  Copie de sauvegarde de la base DGS / DEF (MySQL XAMPP) vers Supabase
REM  Double-cliquez pour lancer, ou planifiez-le chaque jour dans le
REM  Planificateur de taches Windows. Journal : outils\sync_supabase.log
REM  Pour seulement comparer : sync_supabase.bat --verifier
REM =====================================================================
set PHP=C:\xampp\php\php.exe
if not exist "%PHP%" (
  echo PHP introuvable : %PHP%
  pause
  exit /b 1
)
"%PHP%" -d extension=pdo_pgsql "%~dp0sync_supabase.php" %*
set CODE=%ERRORLEVEL%
if "%SESSIONNAME%"=="Console" if not "%1"=="--silencieux" pause
exit /b %CODE%
