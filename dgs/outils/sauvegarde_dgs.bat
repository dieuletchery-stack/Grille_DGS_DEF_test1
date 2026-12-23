@echo off
REM =====================================================================
REM  Sauvegarde de la base de la plateforme DGS / DEF (dgs_evaluation)
REM  - crée C:\sauvegardes_dgs\dgs_AAAA-MM-JJ_HHMM.sql
REM  - garde les 30 derniers jours, efface les plus anciennes
REM  A lancer chaque jour avec le Planificateur de tâches de Windows.
REM  Si MySQL a un mot de passe (compte dgs_app), indiquez-le ci-dessous.
REM =====================================================================
set MYSQL=C:\xampp\mysql\bin\mysqldump.exe
set UTILISATEUR=root
set MOTDEPASSE=
set DOSSIER=C:\sauvegardes_dgs

if not exist "%DOSSIER%" mkdir "%DOSSIER%"
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HHmm"') do set DATE=%%i

if "%MOTDEPASSE%"=="" (
  "%MYSQL%" -u %UTILISATEUR% --routines --triggers --single-transaction dgs_evaluation > "%DOSSIER%\dgs_%DATE%.sql"
) else (
  "%MYSQL%" -u %UTILISATEUR% -p%MOTDEPASSE% --routines --triggers --single-transaction dgs_evaluation > "%DOSSIER%\dgs_%DATE%.sql"
)

if errorlevel 1 (
  echo ECHEC de la sauvegarde %DATE% >> "%DOSSIER%\journal.txt"
) else (
  echo Sauvegarde OK : dgs_%DATE%.sql >> "%DOSSIER%\journal.txt"
)
forfiles /p "%DOSSIER%" /m dgs_*.sql /d -30 /c "cmd /c del @path" 2>nul
