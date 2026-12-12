@echo off
chcp 65001 >nul 2>&1
title Deliver Hero - Deep Clean Tool
echo ============================================
echo  Deliver Hero - Deep Clean Script (Windows)
echo ============================================
echo.

set "ROOT=%~dp0"
set "CONFIRM="
set /p "CONFIRM=Are you sure you want to deep clean the project? (Y/N): "
if /i "%CONFIRM%" neq "Y" (
    echo Operation cancelled.
    pause
    exit /b 0
)

echo.

echo [1/6] Cleaning dist/...
if exist "%ROOT%dist" (
    rmdir /s /q "%ROOT%dist" 2>nul
    echo   [OK] dist/
) else ( echo   [--] dist/ - not found )

echo [2/6] Cleaning www/...
if exist "%ROOT%www" (
    rmdir /s /q "%ROOT%www" 2>nul
    echo   [OK] www/
) else ( echo   [--] www/ - not found )

echo [3/6] Cleaning .vite/...
if exist "%ROOT%.vite" (
    rmdir /s /q "%ROOT%.vite" 2>nul
    echo   [OK] .vite/
) else ( echo   [--] .vite/ - not found )

echo [4/6] Cleaning Android build caches...
if exist "%ROOT%android\app\build" (
    rmdir /s /q "%ROOT%android\app\build" 2>nul
    echo   [OK] android\app\build\
) else ( echo   [--] android\app\build\ - not found )

if exist "%ROOT%android\.gradle" (
    rmdir /s /q "%ROOT%android\.gradle" 2>nul
    echo   [OK] android\.gradle\
) else ( echo   [--] android\.gradle\ - not found )

if exist "%ROOT%android\capacitor-cordova-android-plugins\build" (
    rmdir /s /q "%ROOT%android\capacitor-cordova-android-plugins\build" 2>nul
    echo   [OK] android\capacitor-cordova-android-plugins\build\
) else ( echo   [--] android\capacitor-cordova-android-plugins\build\ - not found )

echo [5/6] Cleaning node_modules\.cache...
if exist "%ROOT%node_modules\.cache" (
    rmdir /s /q "%ROOT%node_modules\.cache" 2>nul
    echo   [OK] node_modules\.cache\
) else ( echo   [--] node_modules\.cache\ - not found )

echo.
echo ============================================
echo  Cache cleanup complete. Rebuilding...
echo ============================================
echo.

echo [6/6] Rebuilding from clean state...
echo.
echo  --- npm run build ---
cd /d "%ROOT%"
call npm run build
if %ERRORLEVEL% neq 0 (
    echo  WARNING: npm run build failed (code %ERRORLEVEL%)
) else (
    echo  [OK] npm run build completed.
)

echo.
echo  --- npx cap sync android ---
call npx cap sync android
if %ERRORLEVEL% neq 0 (
    echo  WARNING: npx cap sync android failed (code %ERRORLEVEL%)
) else (
    echo  [OK] npx cap sync android completed.
)

echo.
echo ============================================
echo  Deep Clean Complete!
echo  Run setup-android.bat to build APK.
echo ============================================
pause
exit /b 0
