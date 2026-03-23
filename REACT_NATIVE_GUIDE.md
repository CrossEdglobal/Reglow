# React Native 迁移完整指南

## 📋 目录
1. [环境准备](#环境准备)
2. [项目初始化](#项目初始化)
3. [Android 配置](#android-配置)
4. [核心功能实现](#核心功能实现)
5. [构建 APK](#构建-apk)
6. [常见问题](#常见问题)

---

## 🛠️ 环境准备

### 必需软件

#### Windows / macOS / Linux:
```bash
# 1. 安装 Node.js (v18+)
# 下载: https://nodejs.org/

# 2. 安装 Java Development Kit (JDK 11)
# Windows: https://adoptium.net/
# macOS: brew install openjdk@11
# Linux: sudo apt-get install openjdk-11-jdk

# 3. 安装 Android Studio
# 下载: https://developer.android.com/studio

# 4. 配置环境变量
# Windows (添加到系统环境变量):
ANDROID_HOME=C:\Users\你的用户名\AppData\Local\Android\Sdk
Path=%Path%;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\tools

# macOS/Linux (添加到 ~/.bash_profile 或 ~/.zshrc):
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

---

## 🚀 项目初始化

### 方案 A: React Native CLI（推荐）

```bash
# 1. 创建项目
npx react-native init ReglowApp --template react-native-template-typescript
cd ReglowApp

# 2. 安装依赖
npm install @react-navigation/native @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context
npm install react-native-vector-icons
npm install react-native-tts
npm install @react-native-voice/voice
npm install react-native-nfc-manager
npm install react-native-sound
npm install react-native-video
npm install @react-native-async-storage/async-storage

# 3. 链接原生模块（React Native 0.60+ 自动链接）
cd ios && pod install && cd ..

# 4. 启动项目
npm run android  # Android
npm run ios      # iOS (仅 macOS)
```

### 方案 B: Expo（快速开始）

```bash
# 1. 创建项目
npx create-expo-app ReglowApp
cd ReglowApp

# 2. 安装依赖
npx expo install expo-speech
npx expo install expo-av
npx expo install react-native-nfc-manager

# 3. 启动项目
npx expo start
```

---

## ⚙️ Android 配置

### 1. 修改 `android/app/src/main/AndroidManifest.xml`

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    
    <!-- 权限声明 -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.NFC" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
    
    <!-- NFC 硬件特性 -->
    <uses-feature 
        android:name="android.hardware.nfc" 
        android:required="false" />
    
    <application
        android:name=".MainApplication"
        android:label="@string/app_name"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:allowBackup="false"
        android:theme="@style/AppTheme">
        
        <activity
            android:name=".MainActivity"
            android:label="@string/app_name"
            android:configChanges="keyboard|keyboardHidden|orientation|screenLayout|screenSize|smallestScreenSize|uiMode"
            android:launchMode="singleTask"
            android:windowSoftInputMode="adjustResize"
            android:exported="true">
            
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            
            <!-- NFC 意图过滤器 -->
            <intent-filter>
                <action android:name="android.nfc.action.NDEF_DISCOVERED"/>
                <category android:name="android.intent.category.DEFAULT"/>
            </intent-filter>
        </activity>
    </application>
</manifest>
```

### 2. 修改 `android/app/build.gradle`

```gradle
android {
    compileSdkVersion 33
    
    defaultConfig {
        applicationId "com.reglowapp"
        minSdkVersion 24
        targetSdkVersion 33
        versionCode 1
        versionName "1.0"
        
        // 启用 multidex
        multiDexEnabled true
    }
    
    signingConfigs {
        release {
            // 生产环境签名配置
            storeFile file('my-release-key.keystore')
            storePassword 'your-password'
            keyAlias 'my-key-alias'
            keyPassword 'your-password'
        }
    }
    
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
            signingConfig signingConfigs.release
        }
    }
}
```

### 3. 配置图标库

修改 `android/app/build.gradle` 添加：

```gradle
apply from: "../../node_modules/react-native-vector-icons/fonts.gradle"
```

---

## 🔧 核心功能实现

### 1. 语音合成（TTS）

```typescript
import Tts from 'react-native-tts';

// 初始化
Tts.setDefaultLanguage('zh-CN');
Tts.setDefaultRate(0.4);       // 语速（0.1-1.0）
Tts.setDefaultPitch(1.2);      // 音调（0.5-2.0）

// 播放语音
const speak = async (text: string) => {
  try {
    await Tts.speak(text);
  } catch (error) {
    console.error('TTS Error:', error);
  }
};

// 停止播放
const stopSpeaking = async () => {
  await Tts.stop();
};

// 监听事件
Tts.addEventListener('tts-start', (event) => console.log('开始播放'));
Tts.addEventListener('tts-finish', (event) => console.log('播放完成'));
Tts.addEventListener('tts-cancel', (event) => console.log('取消播放'));
```

### 2. 语音识别（STT）

```typescript
import Voice from '@react-native-voice/voice';

// 初始化
Voice.onSpeechStart = () => console.log('开始录音');
Voice.onSpeechEnd = () => console.log('结束录音');
Voice.onSpeechResults = (e) => {
  const text = e.value?.[0];
  console.log('识别结果:', text);
};
Voice.onSpeechError = (e) => console.error('识别错误:', e);

// 开始识别
const startRecognition = async () => {
  try {
    await Voice.start('zh-CN');
  } catch (error) {
    console.error('Start Error:', error);
  }
};

// 停止识别
const stopRecognition = async () => {
  try {
    await Voice.stop();
  } catch (error) {
    console.error('Stop Error:', error);
  }
};

// 清理
Voice.destroy().then(Voice.removeAllListeners);
```

### 3. NFC 扫描

```typescript
import NfcManager, { NfcTech, Ndef } from 'react-native-nfc-manager';

// 初始化
const initNFC = async () => {
  try {
    await NfcManager.start();
    console.log('NFC 初始化成功');
  } catch (ex) {
    console.warn('设备不支持 NFC');
  }
};

// 读取标签
const readNFC = async () => {
  try {
    await NfcManager.requestTechnology(NfcTech.Ndef);
    
    const tag = await NfcManager.getTag();
    console.log('标签信息:', tag);
    
    // 读取 NDEF 消息
    if (tag.ndefMessage) {
      const message = Ndef.uri.decodePayload(tag.ndefMessage[0].payload);
      console.log('消息内容:', message);
    }
  } catch (ex) {
    console.warn('读取失败:', ex);
  } finally {
    NfcManager.cancelTechnologyRequest();
  }
};

// 写入标签
const writeNFC = async (text: string) => {
  try {
    await NfcManager.requestTechnology(NfcTech.Ndef);
    
    const bytes = Ndef.encodeMessage([Ndef.textRecord(text)]);
    await NfcManager.ndefHandler.writeNdefMessage(bytes);
    
    console.log('写入成功');
  } catch (ex) {
    console.warn('写入失败:', ex);
  } finally {
    NfcManager.cancelTechnologyRequest();
  }
};
```

### 4. 视频播放

```typescript
import Video from 'react-native-video';

const VideoPlayer = () => {
  const [paused, setPaused] = useState(false);
  
  return (
    <Video
      source={{ uri: 'https://example.com/video.mp4' }}
      style={{ width: '100%', height: 300 }}
      controls={true}
      paused={paused}
      resizeMode="cover"
      onProgress={(data) => {
        console.log('播放进度:', data.currentTime);
      }}
      onEnd={() => console.log('播放完成')}
      onError={(error) => console.error('播放错误:', error)}
    />
  );
};
```

### 5. 音频播放

```typescript
import Sound from 'react-native-sound';

Sound.setCategory('Playback');

const playAudio = (url: string) => {
  const sound = new Sound(url, Sound.MAIN_BUNDLE, (error) => {
    if (error) {
      console.error('加载失败:', error);
      return;
    }
    
    sound.play((success) => {
      if (success) {
        console.log('播放完成');
      } else {
        console.log('播放失败');
      }
      sound.release();
    });
  });
};
```

---

## 📦 构建 APK

### 生成签名密钥

```bash
# 进入 android/app 目录
cd android/app

# 生成密钥（Windows 使用 keytool.exe）
keytool -genkeypair -v -storetype PKCS12 \
  -keystore my-release-key.keystore \
  -alias my-key-alias \
  -keyalg RSA -keysize 2048 -validity 10000

# 输入密码和信息后生成 my-release-key.keystore 文件
```

### 配置 Gradle

编辑 `android/gradle.properties` 添加：

```properties
MYAPP_RELEASE_STORE_FILE=my-release-key.keystore
MYAPP_RELEASE_KEY_ALIAS=my-key-alias
MYAPP_RELEASE_STORE_PASSWORD=你的密码
MYAPP_RELEASE_KEY_PASSWORD=你的密码
```

### 构建 APK

```bash
# 返回项目根目录
cd ../..

# 构建 Release APK
cd android && ./gradlew assembleRelease

# 构建完成后，APK 位于：
# android/app/build/outputs/apk/release/app-release.apk

# 如果是 Windows，使用：
cd android && gradlew.bat assembleRelease
```

### 构建 Debug APK（测试用）

```bash
cd android && ./gradlew assembleDebug

# APK 位于：
# android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 🐛 常见问题

### 1. **无法连接到 Metro 服务器**

```bash
# 清理缓存
npm start -- --reset-cache

# 或
npx react-native start --reset-cache
```

### 2. **Android 构建失败**

```bash
# 清理构建
cd android && ./gradlew clean

# 删除 node_modules 重新安装
rm -rf node_modules
npm install
```

### 3. **NFC 权限问题**

在 `AndroidManifest.xml` 中确保添加：
```xml
<uses-permission android:name="android.permission.NFC" />
<uses-feature android:name="android.hardware.nfc" android:required="false" />
```

### 4. **语音识别不工作**

确保在 `AndroidManifest.xml` 中添加：
```xml
<uses-permission android:name="android.permission.RECORD_AUDIO" />
```

并在代码中请求运行时权限：
```typescript
import { PermissionsAndroid } from 'react-native';

const requestMicrophonePermission = async () => {
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
  );
  return granted === PermissionsAndroid.RESULTS.GRANTED;
};
```

### 5. **React Native 版本冲突**

```bash
# 检查版本
npx react-native info

# 升级到最新版本
npx react-native upgrade
```

---

## 📱 测试

### 在模拟器测试

```bash
# 启动 Android 模拟器（在 Android Studio 中）
# 然后运行：
npm run android
```

### 在真机测试

```bash
# 1. 启用 USB 调试（手机设置 → 开发者选项）
# 2. 连接手机到电脑
# 3. 确认设备已连接：
adb devices

# 4. 运行应用
npm run android
```

### 安装 APK 到手机

```bash
# 通过 ADB 安装
adb install android/app/build/outputs/apk/release/app-release.apk

# 或直接复制 APK 文件到手机安装
```

---

## 🎯 性能优化建议

### 1. 启用 Hermes 引擎

编辑 `android/app/build.gradle`:
```gradle
project.ext.react = [
    enableHermes: true  // 启用 Hermes
]
```

### 2. 启用 ProGuard 混淆

在 `android/app/build.gradle` 中:
```gradle
buildTypes {
    release {
        minifyEnabled true
        shrinkResources true
        proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
    }
}
```

### 3. 优化图片资源

- 使用 WebP 格式
- 添加多分辨率版本
- 使用 React Native Image Resizer

### 4. 代码分割

使用动态导入减少初始加载：
```typescript
const VideoScreen = React.lazy(() => import('./screens/VideoScreen'));
```

---

## 📚 推荐阅读

- [React Native 官方文档](https://reactnative.dev/)
- [Android 开发文档](https://developer.android.com/)
- [React Navigation](https://reactnavigation.org/)
- [React Native TTS](https://github.com/ak1394/react-native-tts)
- [React Native NFC Manager](https://github.com/revtel/react-native-nfc-manager)

---

## 🆘 获取帮助

- GitHub Issues: [项目仓库]
- Stack Overflow: 标签 `react-native`
- React Native Discord: https://discord.gg/react-native

---

**祝开发顺利！** 🚀
