#!/bin/bash

# React Native Reglow App - 自动化安装脚本
# 使用方法: chmod +x setup.sh && ./setup.sh

echo "=========================================="
echo "  React Native Reglow App 安装向导"
echo "=========================================="
echo ""

# 检查 Node.js
echo "🔍 检查 Node.js..."
if ! command -v node &> /dev/null; then
    echo "❌ 未检测到 Node.js，请先安装 Node.js 18+"
    echo "   下载地址: https://nodejs.org/"
    exit 1
fi
NODE_VERSION=$(node -v)
echo "✅ Node.js 已安装: $NODE_VERSION"
echo ""

# 检查 npm
if ! command -v npm &> /dev/null; then
    echo "❌ 未检测到 npm"
    exit 1
fi
NPM_VERSION=$(npm -v)
echo "✅ npm 已安装: $NPM_VERSION"
echo ""

# 检查 Java
echo "🔍 检查 Java JDK..."
if ! command -v java &> /dev/null; then
    echo "⚠️  警告: 未检测到 Java JDK"
    echo "   构建 Android APK 需要 JDK 11"
    echo "   下载地址: https://adoptium.net/"
else
    JAVA_VERSION=$(java -version 2>&1 | awk -F '"' '/version/ {print $2}')
    echo "✅ Java 已安装: $JAVA_VERSION"
fi
echo ""

# 检查 Android SDK
echo "🔍 检查 Android SDK..."
if [ -z "$ANDROID_HOME" ]; then
    echo "⚠️  警告: 未设置 ANDROID_HOME 环境变量"
    echo "   构建 Android APK 需要 Android SDK"
    echo "   请安装 Android Studio: https://developer.android.com/studio"
else
    echo "✅ ANDROID_HOME: $ANDROID_HOME"
fi
echo ""

# 选择安装方式
echo "请选择安装方式:"
echo "1) React Native CLI (推荐生产环境)"
echo "2) Expo (推荐快速开发)"
echo ""
read -p "请输入选项 (1 或 2): " INSTALL_TYPE

if [ "$INSTALL_TYPE" == "1" ]; then
    echo ""
    echo "=========================================="
    echo "  开始安装 React Native CLI 项目"
    echo "=========================================="
    echo ""
    
    # 创建项目
    echo "📦 创建 React Native 项目..."
    npx react-native init ReglowApp --template react-native-template-typescript
    cd ReglowApp
    
    # 安装依赖
    echo ""
    echo "📦 安装项目依赖..."
    npm install @react-navigation/native @react-navigation/bottom-tabs
    npm install react-native-screens react-native-safe-area-context
    npm install react-native-vector-icons
    npm install react-native-tts
    npm install @react-native-voice/voice
    npm install react-native-nfc-manager
    npm install react-native-sound
    npm install react-native-video
    npm install @react-native-async-storage/async-storage
    
    # iOS pods (仅 macOS)
    if [[ "$OSTYPE" == "darwin"* ]]; then
        echo ""
        echo "📦 安装 iOS 依赖..."
        cd ios && pod install && cd ..
    fi
    
    echo ""
    echo "✅ 安装完成！"
    echo ""
    echo "下一步操作:"
    echo "1. cd ReglowApp"
    echo "2. 将提供的 ReglowApp.tsx 复制到 src/ 目录"
    echo "3. 配置 android/app/src/main/AndroidManifest.xml (参考 REACT_NATIVE_GUIDE.md)"
    echo "4. 运行: npm run android"
    
elif [ "$INSTALL_TYPE" == "2" ]; then
    echo ""
    echo "=========================================="
    echo "  开始安装 Expo 项目"
    echo "=========================================="
    echo ""
    
    # 创建项目
    echo "📦 创建 Expo 项目..."
    npx create-expo-app ReglowApp
    cd ReglowApp
    
    # 安装依赖
    echo ""
    echo "📦 安装项目依赖..."
    npx expo install expo-speech
    npx expo install expo-av
    npx expo install @react-navigation/native
    npx expo install @react-navigation/bottom-tabs
    npx expo install react-native-vector-icons
    npm install react-native-nfc-manager
    
    echo ""
    echo "✅ 安装完成！"
    echo ""
    echo "下一步操作:"
    echo "1. cd ReglowApp"
    echo "2. 将提供的代码集成到项目中"
    echo "3. 运行: npx expo start"
    echo "4. 使用 Expo Go 扫码测试"
    
else
    echo "无效的选项，退出安装"
    exit 1
fi

echo ""
echo "=========================================="
echo "  安装完成！"
echo "=========================================="
echo ""
echo "📚 查看完整文档: REACT_NATIVE_GUIDE.md"
echo "🔄 查看迁移对比: WEB_VS_RN_COMPARISON.md"
echo ""
echo "遇到问题？"
echo "- 查看常见问题: REACT_NATIVE_GUIDE.md 中的「常见问题」章节"
echo "- GitHub Issues: [你的仓库地址]"
echo ""
