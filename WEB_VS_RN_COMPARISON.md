# Web React vs React Native - 关键差异对照表

## 📊 组件映射

| Web (HTML/CSS) | React Native | 说明 |
|----------------|--------------|------|
| `<div>` | `<View>` | 容器组件 |
| `<span>` / `<p>` | `<Text>` | 文本组件（所有文本必须在 Text 中） |
| `<button>` | `<TouchableOpacity>` / `<Button>` | 按钮组件 |
| `<input>` | `<TextInput>` | 输入框 |
| `<img>` | `<Image>` | 图片 |
| `<ul>` / `<ol>` | `<FlatList>` / `<ScrollView>` | 列表 |
| `<a>` | `<TouchableOpacity>` + 导航 | 链接 |
| `window.scrollTo()` | `<ScrollView>.scrollTo()` | 滚动 |

## 🎨 样式差异

### Tailwind CSS → StyleSheet

| Tailwind | React Native StyleSheet |
|----------|------------------------|
| `className="bg-emerald-600"` | `style={styles.container}` + `backgroundColor: '#059669'` |
| `className="p-6"` | `padding: 24` |
| `className="text-2xl font-bold"` | `fontSize: 24, fontWeight: 'bold'` |
| `className="rounded-xl"` | `borderRadius: 12` |
| `className="flex gap-4"` | `flexDirection: 'row', gap: 16` |
| `className="w-full"` | `width: '100%'` |
| `className="shadow-lg"` | `shadowColor, shadowOffset, shadowOpacity, shadowRadius, elevation` |

### 样式单位差异

```typescript
// Web: 使用 px, rem, %, vh, vw
style="padding: 20px; width: 50%; font-size: 1.5rem"

// React Native: 只使用数字（默认 dp/pt）
style={{ padding: 20, width: '50%', fontSize: 24 }}
```

### Flexbox 差异

```typescript
// React Native 默认就是 Flexbox，且默认为列布局
// Web
<div style="display: flex; flex-direction: row;">

// React Native (默认已经是 flex，且默认 column)
<View style={{ flexDirection: 'row' }}>
```

## 🔧 API 映射

### 事件处理

| Web | React Native |
|-----|--------------|
| `onClick` | `onPress` |
| `onChange` | `onChangeText` (TextInput) |
| `onSubmit` | `onSubmitEditing` |
| `onMouseEnter` | `onPressIn` |
| `onMouseLeave` | `onPressOut` |

### 存储

```typescript
// Web: localStorage
localStorage.setItem('key', 'value');
const value = localStorage.getItem('key');

// React Native: AsyncStorage
import AsyncStorage from '@react-native-async-storage/async-storage';
await AsyncStorage.setItem('key', 'value');
const value = await AsyncStorage.getItem('key');
```

### 网络请求

```typescript
// 两者相同，都使用 fetch
fetch('https://api.example.com/data')
  .then(response => response.json())
  .then(data => console.log(data));
```

### 定时器

```typescript
// 两者相同
setTimeout(() => {}, 1000);
setInterval(() => {}, 1000);
```

## 🎯 导航差异

### Web: React Router

```typescript
import { BrowserRouter, Route, Link } from 'react-router-dom';

<BrowserRouter>
  <Link to="/profile">Profile</Link>
  <Route path="/profile" component={Profile} />
</BrowserRouter>
```

### React Native: React Navigation

```typescript
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

const Tab = createBottomTabNavigator();

<NavigationContainer>
  <Tab.Navigator>
    <Tab.Screen name="Profile" component={Profile} />
  </Tab.Navigator>
</NavigationContainer>
```

## 🖼️ 图标处理

### Web: lucide-react

```typescript
import { Home, User, Video } from 'lucide-react';

<Home className="w-6 h-6" />
```

### React Native: react-native-vector-icons

```typescript
import Icon from 'react-native-vector-icons/Ionicons';

<Icon name="home" size={24} color="#000" />
```

### 图标名称映射

| Lucide React | Ionicons (RN) |
|--------------|---------------|
| `Home` | `home` / `home-outline` |
| `User` | `person` / `person-outline` |
| `Video` | `videocam` / `videocam-outline` |
| `Phone` | `call` / `call-outline` |
| `MessageCircle` | `chatbubbles` / `chatbubbles-outline` |
| `Shield` | `shield` / `shield-checkmark` |
| `Heart` | `heart` / `heart-outline` |
| `Bell` | `notifications` / `notifications-outline` |

## 🔊 原生功能对比

### 1. 语音合成 (TTS)

#### Web
```typescript
const utterance = new SpeechSynthesisUtterance(text);
utterance.lang = 'zh-CN';
speechSynthesis.speak(utterance);
```

#### React Native
```typescript
import Tts from 'react-native-tts';

Tts.setDefaultLanguage('zh-CN');
await Tts.speak(text);
```

### 2. 语音识别 (STT)

#### Web
```typescript
const recognition = new webkitSpeechRecognition();
recognition.lang = 'zh-CN';
recognition.start();
recognition.onresult = (event) => {
  const text = event.results[0][0].transcript;
};
```

#### React Native
```typescript
import Voice from '@react-native-voice/voice';

Voice.onSpeechResults = (e) => {
  const text = e.value?.[0];
};
await Voice.start('zh-CN');
```

### 3. 音频播放

#### Web
```typescript
const audio = new Audio(url);
audio.play();
audio.pause();
```

#### React Native
```typescript
import Sound from 'react-native-sound';

const sound = new Sound(url, Sound.MAIN_BUNDLE, (error) => {
  if (!error) sound.play();
});
```

### 4. 视频播放

#### Web
```typescript
<video 
  src="video.mp4" 
  controls 
  onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
/>
```

#### React Native
```typescript
import Video from 'react-native-video';

<Video
  source={{ uri: 'video.mp4' }}
  controls={true}
  onProgress={(data) => setTime(data.currentTime)}
/>
```

## 📱 布局差异

### 固定定位

#### Web
```css
.fixed {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
}
```

#### React Native
```typescript
const styles = StyleSheet.create({
  fixed: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  }
});
```

### 滚动容器

#### Web
```typescript
<div style={{ overflow: 'scroll', height: '100vh' }}>
  {/* 内容 */}
</div>
```

#### React Native
```typescript
<ScrollView>
  {/* 内容 */}
</ScrollView>

// 或用于长列表
<FlatList
  data={items}
  renderItem={({ item }) => <Item data={item} />}
  keyExtractor={item => item.id}
/>
```

## 🔍 调试差异

### Web
```typescript
console.log('Debug info');
// 浏览器 DevTools (F12)
```

### React Native
```typescript
console.log('Debug info');
// React Native Debugger
// Flipper
// Chrome DevTools (Remote JS Debugging)
```

### 开发工具

| Web | React Native |
|-----|--------------|
| Chrome DevTools | React Native Debugger |
| React DevTools | React DevTools (Standalone) |
| Redux DevTools | Flipper + Redux Plugin |
| Network Tab | Flipper Network Plugin |

## ⚡ 性能优化差异

### Web
- Code splitting
- Lazy loading
- Service Workers
- CDN

### React Native
- Hermes 引擎
- FlatList 虚拟化
- 图片优化（Fast Image）
- Native modules
- ProGuard 混淆

## 🎭 动画

### Web: CSS Animations

```css
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
.element { animation: fadeIn 0.3s; }
```

### React Native: Animated API

```typescript
import { Animated } from 'react-native';

const fadeAnim = new Animated.Value(0);

Animated.timing(fadeAnim, {
  toValue: 1,
  duration: 300,
  useNativeDriver: true,
}).start();

<Animated.View style={{ opacity: fadeAnim }}>
```

## 🧩 不支持的 Web 特性

React Native 中无法使用：

❌ `document.getElementById()`
❌ `window` 对象（部分 API）
❌ `localStorage` （改用 AsyncStorage）
❌ CSS 文件
❌ HTML 标签
❌ DOM 操作
❌ `<iframe>`
❌ SVG（需要使用 react-native-svg）
❌ Web Fonts（需要手动链接字体文件）

## ✅ 迁移检查清单

- [ ] 将所有 `<div>` 改为 `<View>`
- [ ] 将所有文本用 `<Text>` 包裹
- [ ] 将 `className` 改为 `style`
- [ ] 将 Tailwind 类转换为 StyleSheet
- [ ] 将 `onClick` 改为 `onPress`
- [ ] 替换 Web API（localStorage、fetch 等）
- [ ] 更换图标库
- [ ] 配置导航系统
- [ ] 处理权限请求
- [ ] 测试原生功能（NFC、TTS、STT）
- [ ] 配置 Android/iOS 特定设置
- [ ] 优化性能（启用 Hermes）
- [ ] 生成签名密钥
- [ ] 构建 APK/IPA

## 💡 迁移最佳实践

1. **逐步迁移**：先迁移核心功能，再迁移 UI
2. **使用 TypeScript**：保持类型安全
3. **组件化**：保持组件的可复用性
4. **测试**：每个功能迁移后立即测试
5. **性能监控**：使用 Flipper 监控性能
6. **代码复用**：尽可能复用业务逻辑代码
7. **平台特定代码**：使用 Platform API 处理平台差异

```typescript
import { Platform } from 'react-native';

const styles = StyleSheet.create({
  container: {
    padding: Platform.OS === 'ios' ? 20 : 16,
  }
});

if (Platform.OS === 'android') {
  // Android 特定代码
}
```

---

希望这个对照表能帮助你顺利完成从 Web React 到 React Native 的迁移！
