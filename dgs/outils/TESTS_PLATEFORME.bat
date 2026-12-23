@echo off
chcp 65001 >nul
title Tests de la plateforme DGS / DEF
cd /d "%~dp0"
set PHP=C:\xampp\php\php.exe
if not exist "%PHP%" set PHP=php
echo.
echo  TESTS DE LA PLATEFORME DGS / DEF  (Apache et MySQL doivent etre demarres dans XAMPP)
echo.
echo   1 - Tester automatiquement tous les roles (ecoles temporaires TST-901 a TST-904, effacees a la fin)
echo   2 - Preparer les ecoles TST-201 a TST-208 et les comptes essai.* pour tester a la main
echo   3 - Demonstration : 12 ecoles TST-301 a TST-312 (congreganiste, lycee laic, nationale...) avec signatures
echo   4 - Nettoyer : retirer toutes les ecoles et tous les comptes de test
echo.
set /p CHOIX=Votre choix (1, 2, 3 ou 4) : 
if "%CHOIX%"=="1" "%PHP%" tests_plateforme.php tester
if "%CHOIX%"=="2" "%PHP%" tests_plateforme.php preparer
if "%CHOIX%"=="3" "%PHP%" tests_plateforme.php demo
if "%CHOIX%"=="4" "%PHP%" tests_plateforme.php nettoyer
echo.
pause
