# Android 配置文件完整模板

## 📋 使用说明

将下面的内容复制粘贴到对应的文件中。每个文件用 `===` 分隔。

---

## 📄 文件 1: android/app/build.gradle

找到对应的位置，修改或添加以下内容：

```gradle
android {
    namespace "com.reglowapp"  // 保持你的包名
    compileSdkVersion rootProject.ext.compileSdkVersion
    
    // ========== JDK 17 配置（重要！）==========
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
    
    kotlinOptions {
        jvmTarget = '17'
    }
    // ========================================
    
    defaultConfig {
        applicationId "com.reglowapp"  // 保持你的包名
        minSdkVersion rootProject.ext.minSdkVersion
        targetSdkVersion rootProject.ext.targetSdkVersion
        versionCode 1
        versionName "1.0"
        multiDexEnabled true
    }
    
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            signingConfig signingConfigs.debug
        }
    }
}

// ========== 在文件最后添加这一行（图标字体）==========
apply from: "../../node_modules/react-native-vector-icons/fonts.gradle"
```

---

## 📄 文件 2: android/build.gradle

找到 `buildscript` 块，修改如下：

```gradle
buildscript {
    ext {
        buildToolsVersion = "34.0.0"
        minSdkVersion = 24
        compileSdkVersion = 34
        targetSdkVersion = 34
        ndkVersion = "25.1.8937393"
        kotlinVersion = "1.8.0"  // ⬅️ 添加或更新这一行
    }
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath("com.android.tools.build:gradle:8.1.1")  // ⬅️ 更新版本
        classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:$kotlinVersion")
    }
}

allprojects {
    repositories {
        maven {
            url("$rootDir/../node_modules/react-native/android")
        }
        maven {
            url("$rootDir/../node_modules/jsc-android/dist")
        }
        google()
        mavenCentral()
        maven { url 'https://www.jitpack.io' }
    }
}
```

---

## 📄 文件 3: android/gradle.properties

在文件末尾添加（如果已存在则跳过）：

```properties
# JDK 17 兼容性配置
org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=1024m -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8

# Android 配置
android.useAndroidX=true
android.enableJetifier=true

# 性能优化
org.gradle.daemon=true
org.gradle.parallel=true
org.gradle.caching=true
```

---

## 📄 文件 4: android/gradle/wrapper/gradle-wrapper.properties

完整替换内容：

```properties
distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\://services.gradle.org/distributions/gradle-8.0.2-all.zip
networkTimeout=10000
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
```

---

## 📄 文件 5: android/app/src/main/AndroidManifest.xml

完整替换内容（保留你的 applicationId）：

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- ========== 权限声明 ========== -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.NFC" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
    
    <!-- ========== NFC 硬件特性 ========== -->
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
            
            <!-- ========== 主启动器 ========== -->
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            
            <!-- ========== NFC 支持 ========== -->
            <intent-filter>
                <action android:name="android.nfc.action.NDEF_DISCOVERED"/>
                <category android:name="android.intent.category.DEFAULT"/>
            </intent-filter>
        </activity>
    </application>
</manifest>
```

---

## 🔍 快速验证清单

修改完成后，运行这些命令验证：

```bash
# 1. 检查 Java 版本
java -version
# 期望输出：openjdk version "17.x.x"

# 2. 检查 Gradle 版本
cd android
./gradlew --version  # Linux/macOS
gradlew --version    # Windows
# 期望输出：Gradle 8.0.2

# 3. 验证配置
./gradlew :app:dependencies  # Linux/macOS
gradlew :app:dependencies    # Windows
# 应该没有错误

# 4. 清理构建
./gradlew clean  # Linux/macOS
gradlew clean    # Windows
```

---

## 📝 配置要点总结

### 必须修改的 5 个文件：

1. ✅ `android/gradle/wrapper/gradle-wrapper.properties`
   - Gradle 版本 → 8.0.2

2. ✅ `android/build.gradle`
   - Android Gradle Plugin → 8.1.1
   - Kotlin 版本 → 1.8.0

3. ✅ `android/app/build.gradle`
   - Java 版本 → 17
   - 添加图标字体配置

4. ✅ `android/gradle.properties`
   - JVM 内存 → 4GB
   - 启用 AndroidX

5. ✅ `android/app/src/main/AndroidManifest.xml`
   - 添加所有权限
   - 添加 NFC intent-filter

---

## ⚠️ 常见错误

### 错误 1: "Unsupported class file major version"
**原因：** Java 版本配置不正确
**解决：** 确认 `android/app/build.gradle` 中设置了 `VERSION_17`

### 错误 2: 图标不显示
**原因：** 图标字体配置缺失
**解决：** 确认 `android/app/build.gradle` 末尾有 `apply from:` 那一行

### 错误 3: Gradle 构建失败
**原因：** Gradle 版本太旧
**解决：** 确认 `gradle-wrapper.properties` 中是 `gradle-8.0.2`

### 错误 4: 内存不足
**原因：** JVM 内存配置不足
**解决：** 确认 `gradle.properties` 中设置了 `-Xmx4096m`

---

## 🎯 复制粘贴顺序

建议按照这个顺序修改：

1. **第一个：** `gradle-wrapper.properties`（升级 Gradle）
2. **第二个：** `build.gradle`（升级插件）
3. **第三个：** `gradle.properties`（配置内存）
4. **第四个：** `app/build.gradle`（Java 17 + 图标）
5. **第五个：** `AndroidManifest.xml`（权限）

修改完成后：
```bash
cd android
./gradlew clean
cd ..
npm run android
```

---

## ✅ 全部完成后

运行以下命令启动应用：

```bash
# 终端 1: 启动 Metro
npm start

# 终端 2: 运行 Android
npm run android
```

如果成功，你应该看到拾光应用完整界面！
