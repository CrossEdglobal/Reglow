@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ======================================
echo   Reglow App 自动配置工具 (Windows)
echo ======================================
echo.

REM 检查是否在项目根目录
if not exist "package.json" (
    echo ❌ 错误: 请在 React Native 项目根目录运行此脚本
    pause
    exit /b 1
)

if not exist "android" (
    echo ❌ 错误: 未找到 android 目录
    pause
    exit /b 1
)

echo ✅ 检测到 React Native 项目
echo.

REM 第一步：安装依赖
echo 📦 步骤 1/5: 安装依赖包...
echo.

call npm install react-native-vector-icons@^10.0.3
call npm install react-native-tts@^4.1.0
call npm install @react-native-voice/voice@^3.2.4
call npm install react-native-nfc-manager@^3.14.7
call npm install react-native-sound@^0.11.2
call npm install react-native-video@^5.2.1
call npm install @react-native-async-storage/async-storage@^1.21.0
call npm install react-native-linear-gradient@^2.8.3

echo.
echo ✅ 依赖安装完成
echo.

REM 第二步：备份 App.tsx
echo 📝 步骤 2/5: 备份原 App.tsx...
if exist "App.tsx" (
    for /f "tokens=1-3 delims=/ " %%a in ('date /t') do set TODAY=%%a%%b%%c
    for /f "tokens=1-2 delims=: " %%a in ('time /t') do set NOW=%%a%%b
    copy App.tsx App.tsx.backup.!TODAY!_!NOW! >nul
    echo ✅ 已备份为 App.tsx.backup.*
) else (
    echo ⚠️  未找到 App.tsx，跳过备份
)
echo.

REM 第三步：配置 Gradle
echo ⚙️  步骤 3/5: 配置 Android Gradle...
echo.

REM 更新 gradle-wrapper.properties
echo 正在更新 gradle-wrapper.properties...
(
echo distributionBase=GRADLE_USER_HOME
echo distributionPath=wrapper/dists
echo distributionUrl=https\://services.gradle.org/distributions/gradle-8.0.2-all.zip
echo networkTimeout=10000
echo zipStoreBase=GRADLE_USER_HOME
echo zipStorePath=wrapper/dists
) > android\gradle\wrapper\gradle-wrapper.properties
echo ✅ gradle-wrapper.properties 已更新

REM 更新 gradle.properties
echo 正在更新 gradle.properties...
findstr /C:"org.gradle.jvmargs=-Xmx4096m" android\gradle.properties >nul
if errorlevel 1 (
    (
    echo.
    echo # JDK 17 兼容性配置
    echo org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8
    echo.
    echo # Android 配置
    echo android.useAndroidX=true
    echo android.enableJetifier=true
    echo.
    echo # 性能优化
    echo org.gradle.daemon=true
    echo org.gradle.parallel=true
    echo org.gradle.caching=true
    ) >> android\gradle.properties
    echo ✅ gradle.properties 已更新
) else (
    echo ✅ gradle.properties 已包含必要配置
)

REM 提示用户手动修改的文件
echo.
echo ⚠️  以下文件需要手动修改：
echo.
echo 1. android\build.gradle
echo    - 更新 kotlinVersion = "1.8.0"
echo    - 更新 classpath("com.android.tools.build:gradle:8.1.1")
echo.
echo 2. android\app\build.gradle
echo    - 设置 Java 17:
echo      compileOptions {
echo          sourceCompatibility JavaVersion.VERSION_17
echo          targetCompatibility JavaVersion.VERSION_17
echo      }
echo    - 添加 kotlinOptions { jvmTarget = '17' }
echo    - 在文件末尾添加:
echo      apply from: "../../node_modules/react-native-vector-icons/fonts.gradle"
echo.

REM 第四步：配置 AndroidManifest.xml
echo 📱 步骤 4/5: 配置 Android 权限...
echo.

set MANIFEST_FILE=android\app\src\main\AndroidManifest.xml

REM 备份原文件
if exist "%MANIFEST_FILE%" (
    for /f "tokens=1-3 delims=/ " %%a in ('date /t') do set TODAY=%%a%%b%%c
    for /f "tokens=1-2 delims=: " %%a in ('time /t') do set NOW=%%a%%b
    copy "%MANIFEST_FILE%" "%MANIFEST_FILE%.backup.!TODAY!_!NOW!" >nul
    echo ✅ 已备份 AndroidManifest.xml
)

REM 检查是否已添加 NFC 权限
findstr /C:"android.permission.NFC" "%MANIFEST_FILE%" >nul
if errorlevel 1 (
    echo ⚠️  需要手动更新 AndroidManifest.xml，添加以下权限:
    echo.
    echo ^<uses-permission android:name="android.permission.NFC" /^>
    echo ^<uses-permission android:name="android.permission.RECORD_AUDIO" /^>
    echo ^<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" /^>
    echo.
    echo 以及 NFC intent-filter
) else (
    echo ✅ AndroidManifest.xml 已包含必要权限
)

echo.

REM 第五步：清理缓存
echo 🧹 步骤 5/5: 清理构建缓存...
echo.

cd android
call gradlew clean
cd ..

echo.
echo ======================================
echo   配置完成！
echo ======================================
echo.
echo ✅ 已完成的步骤:
echo   1. 安装了所有依赖包
echo   2. 备份了原 App.tsx
echo   3. 更新了 Gradle 配置
echo   4. 清理了构建缓存
echo.
echo ⚠️  还需要手动完成:
echo.
echo 1. 将 ReglowApp_RN_Complete.tsx 复制为 App.tsx
echo    copy ReglowApp_RN_Complete.tsx App.tsx
echo.
echo 2. 手动修改以下文件（参考 INTEGRATION_GUIDE.md）:
echo    - android\build.gradle
echo    - android\app\build.gradle
echo    - android\app\src\main\AndroidManifest.xml
echo.
echo 3. 运行应用:
echo    npm start
echo    npm run android
echo.
echo 详细说明请查看 INTEGRATION_GUIDE.md
echo.
pause
