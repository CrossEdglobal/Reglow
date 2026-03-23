@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ==========================================
echo   React Native Reglow App 安装向导 (Windows)
echo ==========================================
echo.

REM 检查 Node.js
echo 🔍 检查 Node.js...
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ 未检测到 Node.js，请先安装 Node.js 18+
    echo    下载地址: https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo ✅ Node.js 已安装: %NODE_VERSION%
echo.

REM 检查 npm
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ 未检测到 npm
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo ✅ npm 已安装: %NPM_VERSION%
echo.

REM 检查 Java
echo 🔍 检查 Java JDK...
where java >nul 2>nul
if %errorlevel% neq 0 (
    echo ⚠️  警告: 未检测到 Java JDK
    echo    构建 Android APK 需要 JDK 11
    echo    下载地址: https://adoptium.net/
) else (
    for /f "tokens=3" %%i in ('java -version 2^>^&1 ^| findstr /i "version"') do (
        set JAVA_VERSION=%%i
        set JAVA_VERSION=!JAVA_VERSION:"=!
    )
    echo ✅ Java 已安装: !JAVA_VERSION!
)
echo.

REM 检查 Android SDK
echo 🔍 检查 Android SDK...
if "%ANDROID_HOME%"=="" (
    echo ⚠️  警告: 未设置 ANDROID_HOME 环境变量
    echo    构建 Android APK 需要 Android SDK
    echo    请安装 Android Studio: https://developer.android.com/studio
) else (
    echo ✅ ANDROID_HOME: %ANDROID_HOME%
)
echo.

REM 选择安装方式
echo 请选择安装方式:
echo 1^) React Native CLI (推荐生产环境)
echo 2^) Expo (推荐快速开发)
echo.
set /p INSTALL_TYPE="请输入选项 (1 或 2): "

if "%INSTALL_TYPE%"=="1" (
    echo.
    echo ==========================================
    echo   开始安装 React Native CLI 项目
    echo ==========================================
    echo.
    
    REM 创建项目
    echo 📦 创建 React Native 项目...
    call npx react-native init ReglowApp --template react-native-template-typescript
    cd ReglowApp
    
    REM 安装依赖
    echo.
    echo 📦 安装项目依赖...
    call npm install @react-navigation/native @react-navigation/bottom-tabs
    call npm install react-native-screens react-native-safe-area-context
    call npm install react-native-vector-icons
    call npm install react-native-tts
    call npm install @react-native-voice/voice
    call npm install react-native-nfc-manager
    call npm install react-native-sound
    call npm install react-native-video
    call npm install @react-native-async-storage/async-storage
    
    echo.
    echo ✅ 安装完成！
    echo.
    echo 下一步操作:
    echo 1. cd ReglowApp
    echo 2. 将提供的 ReglowApp.tsx 复制到 src/ 目录
    echo 3. 配置 android/app/src/main/AndroidManifest.xml (参考 REACT_NATIVE_GUIDE.md)
    echo 4. 运行: npm run android
    
) else if "%INSTALL_TYPE%"=="2" (
    echo.
    echo ==========================================
    echo   开始安装 Expo 项目
    echo ==========================================
    echo.
    
    REM 创建项目
    echo 📦 创建 Expo 项目...
    call npx create-expo-app ReglowApp
    cd ReglowApp
    
    REM 安装依赖
    echo.
    echo 📦 安装项目依赖...
    call npx expo install expo-speech
    call npx expo install expo-av
    call npx expo install @react-navigation/native
    call npx expo install @react-navigation/bottom-tabs
    call npx expo install react-native-vector-icons
    call npm install react-native-nfc-manager
    
    echo.
    echo ✅ 安装完成！
    echo.
    echo 下一步操作:
    echo 1. cd ReglowApp
    echo 2. 将提供的代码集成到项目中
    echo 3. 运行: npx expo start
    echo 4. 使用 Expo Go 扫码测试
    
) else (
    echo 无效的选项，退出安装
    pause
    exit /b 1
)

echo.
echo ==========================================
echo   安装完成！
echo ==========================================
echo.
echo 📚 查看完整文档: REACT_NATIVE_GUIDE.md
echo 🔄 查看迁移对比: WEB_VS_RN_COMPARISON.md
echo.
echo 遇到问题？
echo - 查看常见问题: REACT_NATIVE_GUIDE.md 中的「常见问题」章节
echo - GitHub Issues: [你的仓库地址]
echo.
pause
