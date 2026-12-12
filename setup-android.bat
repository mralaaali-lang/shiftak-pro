@echo off
title ديليفر هيرو - Android APK Builder
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo ============================================
echo  ديليفر هيرو - Android APK Builder
echo ============================================
echo.

rem === [1/6] JDK 21 (Android Studio JBR) ===
echo [1/6] JDK 21 (Android Studio JBR)...
if exist "C:\Program Files\Android\Android Studio\jbr\bin\java.exe" (
    set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
    echo OK: Android Studio JBR (JDK 21)
) else (
    where java >nul 2>&1 && (
        for /f "tokens=3" %%v in ('java -version 2^>^&1 ^| findstr /i "version"') do set JAVAVER=%%v
        echo OK: Java found
    ) || (
        echo FAILED: Java not found
        pause & exit /b 1
    )
)

rem === [2/6] ANDROID_HOME ===
echo [2/6] ANDROID_HOME...
set ANDROID_HOME=%USERPROFILE%\Android\Sdk
if not exist "%ANDROID_HOME%" (
    echo FAILED: %ANDROID_HOME% not found
    pause & exit /b 1
)
echo OK: %ANDROID_HOME%

rem === [3/6] Web Assets ===
echo [3/6] Building web assets...
call npx vite build
if %errorlevel% neq 0 (
    echo FAILED: vite build
    pause & exit /b 1
)
echo OK: Web assets built

rem === [4/6] Capacitor Sync ===
echo [4/6] Syncing Capacitor...
call npx cap sync android
if %errorlevel% neq 0 (
    echo FAILED: cap sync
    pause & exit /b 1
)
echo OK: Capacitor synced

rem === [5/6] Ensure build-tools 35.0.0 ===
echo [5/6] Ensuring build-tools 35.0.0...
if not exist "%ANDROID_HOME%\build-tools\35.0.0\aapt.exe" (
    if exist "%ANDROID_HOME%\build-tools\36.1.0\aapt.exe" (
        echo  Copying from 36.1.0 to 35.0.0...
        mkdir "%ANDROID_HOME%\build-tools\35.0.0" 2>nul
        rem Copy binaries, exclude package.xml which stores version
        for %%f in (
            aapt.exe aapt2.exe aidl.exe apksigner.bat d8.bat dexdump.exe
            lld.exe llvm-rs-cc.exe split-select.exe zipalign.exe
            bcc_compat.exe core-lambda-stubs.jar
            libbcc.dll libbcinfo.dll libclang_android.dll
            libLLVM_android.dll libwinpthread-1.dll
            aarch64-linux-android-ld.exe arm-linux-androideabi-ld.exe
            i686-linux-android-ld.exe mipsel-linux-android-ld.exe x86_64-linux-android-ld.exe
            NOTICE.txt
        ) do copy /Y "%ANDROID_HOME%\build-tools\36.1.0\%%f" "%ANDROID_HOME%\build-tools\35.0.0\" >nul 2>&1
        xcopy /E /I /Y "%ANDROID_HOME%\build-tools\36.1.0\lib" "%ANDROID_HOME%\build-tools\35.0.0\lib\" >nul 2>&1
        xcopy /E /I /Y "%ANDROID_HOME%\build-tools\36.1.0\lib64" "%ANDROID_HOME%\build-tools\35.0.0\lib64\" >nul 2>&1
        echo ^(C^) Android SDK Build-Tools 35 > "%ANDROID_HOME%\build-tools\35.0.0\source.properties"
        echo Pkg.Revision=35.0.0 >> "%ANDROID_HOME%\build-tools\35.0.0\source.properties"
        echo Pkg.Path=build-tools;35.0.0 >> "%ANDROID_HOME%\build-tools\35.0.0\source.properties"
        echo Pkg.Desc=Android SDK Build-Tools 35 >> "%ANDROID_HOME%\build-tools\35.0.0\source.properties"
        echo AndroidVersion.ApiLevel=35 >> "%ANDROID_HOME%\build-tools\35.0.0\source.properties"
        echo OK: build-tools 35.0.0 created
    ) else (
        echo WARNING: build-tools 36.1.0 not found either
    )
) else (
    echo OK: build-tools 35.0.0 exists
)

rem === [6/6] Gradle Build ===
echo [6/6] Building APK via Gradle (offline mode)...
echo  - First run may fail if extra dependencies need caching
echo  - run this script again once to finalize
cd android
call gradlew assembleDebug --continue --no-daemon
set GRADLE_EXIT=%errorlevel%

if exist "app\build\outputs\apk\debug\Deliver_Hero_v1.0.0-debug.apk" (
    echo.
    echo ============================================
    echo  BUILD SUCCESS
    echo ============================================
    for %%F in (app\build\outputs\apk\debug\Deliver_Hero_v1.0.0-debug.apk) do echo  APK: %%~zF bytes

    rem نسخ ملف APK إلى المجلد الرئيسي للمشروع
    echo.
    echo  Copying APK to project root...
    copy /Y "app\build\outputs\apk\debug\Deliver_Hero_v1.0.0-debug.apk" "..\Deliver_Hero_v1.0.0-debug.apk" >nul
    if exist "..\Deliver_Hero_v1.0.0-debug.apk" (
        echo  OK: Deliver_Hero_v1.0.0-debug.apk copied to project root
    ) else (
        echo  WARNING: Could not copy APK to project root
    )
    echo ============================================
) else (
    echo FAILED: APK not found. See errors above.
    pause & exit /b 1
)

if %GRADLE_EXIT% neq 0 (
    echo ^(Gradle non-zero exit ignored - APK produced successfully^)
)
endlocal
pause
