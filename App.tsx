import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
  TextInput,
  Modal,
  Dimensions,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Voice from '@react-native-voice/voice';
import NfcManager, { NfcTech } from 'react-native-nfc-manager';
import LinearGradient from 'react-native-linear-gradient';
import {
  DIALECT_VOICES,
  DEFAULT_VOICE,
  speakWithAliyun,
  stopSpeaking,
  setNlsToken,
  type DialectVoice,
} from './AliyunTTSService';
import { startASR, stopASR } from './AliyunASRService';

const { width, height } = Dimensions.get('window');

// 类型定义
type ScreenType = 'home' | 'friends' | 'videos' | 'lecture' | 'service' | 'social' | 'wellness';
type CallType = 'voice' | 'video' | false;

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  voice: boolean;
}

interface Activity {
  title: string;
  location: string;
  time: string;
  participants: number;
}

interface Friend {
  id: number;
  name: string;
  avatar: string;
  lastMessage: string;
  time: string;
  online: boolean;
}

const ReglowApp: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [nfcScanning, setNfcScanning] = useState<boolean>(false);
  const [paymentConfirm, setPaymentConfirm] = useState<boolean>(false);
  const [friendAdded, setFriendAdded] = useState<boolean>(false);
  const [videoWatchTime, setVideoWatchTime] = useState<number>(0);
  const [showBreakReminder, setShowBreakReminder] = useState<boolean>(false);
  const [currentVideoIndex, setCurrentVideoIndex] = useState<number>(0);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [inCall, setInCall] = useState<CallType>(false);
  const [lumiListening, setLumiListening] = useState<boolean>(false);
  const [lumiResponding, setLumiResponding] = useState<boolean>(false);
  const [asrPartialText, setAsrPartialText] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'assistant', text: '你好！我是Lumi，你的智能小助手。有什么我可以帮你的吗？', voice: true }
  ]);
  const [userInput, setUserInput] = useState<string>('');
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [friendChatInput, setFriendChatInput] = useState<string>('');
  const [friends, setFriends] = useState<Friend[]>([
    { id: 1, name: '李大姐', avatar: '👵', lastMessage: '明天一起去公园吗？', time: '10:30', online: true },
    { id: 2, name: '老王', avatar: '👴', lastMessage: '太极拳教学视频发你了', time: '昨天', online: false },
    { id: 3, name: '赵倩', avatar: '👩', lastMessage: '今天天气真好', time: '昨天', online: true },
    { id: 4, name: '张师傅', avatar: '🧓', lastMessage: '周末书法课见', time: '2天前', online: false },
    { id: 5, name: '孙老师', avatar: '👨', lastMessage: '照片拍得不错', time: '3天前', online: true },
  ]);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [selectedVoice, setSelectedVoice] = useState<DialectVoice>(DEFAULT_VOICE);
  const [showVoiceModal, setShowVoiceModal] = useState<boolean>(false);
  const [pendingVoice, setPendingVoice] = useState<DialectVoice>(DEFAULT_VOICE);
  const [showHealthModal, setShowHealthModal] = useState<boolean>(false);
  const [healthRecord, setHealthRecord] = useState({
    age: '72',
    bloodType: 'A型',
    chronicDiseases: '高血压、2型糖尿病',
    medications: '硝苯地平缓释片、二甲双胍',
  });
  const [editingHealth, setEditingHealth] = useState<boolean>(false);
  const [showMedModal, setShowMedModal] = useState<boolean>(false);
  const [showWeatherModal, setShowWeatherModal] = useState<boolean>(false);
  const [showMusicModal, setShowMusicModal] = useState<boolean>(false);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [musicSearch, setMusicSearch] = useState<string>('');
  const [musicList, setMusicList] = useState([
    { id: 1, title: '夕阳红', artist: '毛阿敏', duration: '4:32', emoji: '🌅' },
    { id: 2, title: '但愿人长久', artist: '邓丽君', duration: '3:58', emoji: '🌙' },
    { id: 3, title: '涛声依旧', artist: '毛宁', duration: '4:15', emoji: '🌊' },
  ]);
  const [showEmojiPicker, setShowEmojiPicker] = useState<boolean>(false);
  const [medReminders] = useState([
    {
      id: 1,
      name: '硝苯地平缓释片',
      dose: '1片（30mg）',
      time: '每天 07:30',
      mealNote: '饭后服用',
      swallowNote: '整片吞服，勿嚼碎',
      extra: '避免与葡萄柚汁同服',
      color: ['#f87171', '#ef4444'],
      emoji: '❤️',
    },
    {
      id: 2,
      name: '二甲双胍',
      dose: '1片（0.5g）',
      time: '每天 12:00 / 18:00',
      mealNote: '随餐或饭后即服',
      swallowNote: '整片吞服',
      extra: '如出现恶心可减半剂量，咨询医生',
      color: ['#60a5fa', '#3b82f6'],
      emoji: '💙',
    },
    {
      id: 3,
      name: '阿司匹林肠溶片',
      dose: '1片（100mg）',
      time: '每天 08:00',
      mealNote: '饭前服用',
      swallowNote: '整片吞服，勿碾碎',
      extra: '服药期间如有胃部不适请告知医生',
      color: ['#a78bfa', '#8b5cf6'],
      emoji: '💜',
    },
  ]);

  // 初始化
  useEffect(() => {
    initApp();
    return () => cleanupApp();
  }, []);

  // 视频观看计时器
  useEffect(() => {
    let timer: NodeJS.Timeout | undefined;
    if (currentScreen === 'videos' && !showBreakReminder) {
      timer = setInterval(() => {
        setVideoWatchTime(prev => {
          const newTime = prev + 1;
          if (newTime >= 30) {
            setShowBreakReminder(true);
            return 0;
          }
          return newTime;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [currentScreen, showBreakReminder]);

  const initApp = async () => {
    // ── 阿里云 NLS Token 初始化 ──────────────────────────────────────────
    // 实际项目中从服务端获取 Token，此处示例直接设置
    // 建议每 12h 刷新一次（Token 有效期 24h）
    // setNlsToken(await fetchTokenFromYourServer());

    // ── 语音识别初始化 ────────────────────────────────────────────────────
    // 使用阿里云 NLS 实时 ASR，无需预初始化

    // 初始化 NFC
    try {
      await NfcManager.start();
    } catch (ex) {
      console.warn('NFC not supported');
    }
  };

  const cleanupApp = () => {
    stopSpeaking();
    stopASR();
  };

  // 语音合成（阿里云 NLS）
  const speakText = async (text: string) => {
    try {
      if (isSpeaking) stopSpeaking();
      await speakWithAliyun(
        text,
        selectedVoice,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false),
      );
    } catch (error: any) {
      setIsSpeaking(false);
      console.error('Aliyun TTS Error:', error);
      Alert.alert('语音提示', error?.message || '语音合成失败，请检查网络或语音设置');
    }
  };

  // 阿里云 ASR：立即停止（UI 不等异步）
  const stopAliyunASR = () => {
    setLumiListening(false);
    setAsrPartialText('');
    stopASR();
  };

  // 阿里云 ASR：开始实时识别
  const startAliyunASR = async () => {
    setAsrPartialText('');
    setLumiListening(true);

    await startASR(
      (partial) => setAsrPartialText(partial),
      (final) => {
        if (final.trim()) {
          setAsrPartialText('');
          sendMessage(final.trim());
        }
      },
      (errMsg) => {
        setLumiListening(false);
        setAsrPartialText('');
        Alert.alert('识别错误', errMsg);
      },
      () => {
        setLumiListening(false);
        setAsrPartialText('');
      },
    );
  };

  // 发送消息
  const sendMessage = async (message: string) => {
    if (!message.trim()) return;
    
    setChatMessages(prev => [...prev, { role: 'user', text: message, voice: false }]);
    setUserInput('');
    setLumiResponding(true);
    
    // 模拟响应
    setTimeout(async () => {
      const responses = [
        '我明白了，让我来帮你。',
        '好的，我会帮你查询相关信息。',
        '这是个好问题，我来为你解答。',
        '我理解你的需求，让我想想最好的办法。',
        '没问题，我会尽力帮助你的。',
        '收到，我马上为你处理。'
      ];
      const responseText = responses[Math.floor(Math.random() * responses.length)];
      
      setChatMessages(prev => [...prev, { role: 'assistant', text: responseText, voice: true }]);
      setLumiResponding(false);
      await speakText(responseText);
    }, 1500);
  };

  // 呼叫 Lumi（触发阿里云 ASR）
  const callLumi = () => {
    if (lumiListening) {
      stopAliyunASR();   // 立即更新 UI，不等异步
    } else {
      startAliyunASR();
    }
  };

  // NFC 扫描
  const handleNFCScan = async () => {
    try {
      setNfcScanning(true);
      await NfcManager.requestTechnology(NfcTech.Ndef);
      
      const tag = await NfcManager.getTag();
      console.log('NFC Tag:', tag);
      
      setFriendAdded(true);
      setTimeout(() => setFriendAdded(false), 3000);
    } catch (ex) {
      console.warn('NFC Error:', ex);
    } finally {
      setNfcScanning(false);
      NfcManager.cancelTechnologyRequest();
    }
  };

  // 支付
  const handlePayment = () => {
    setPaymentConfirm(true);
  };

  const confirmPayment = () => {
    setPaymentConfirm(false);
    Alert.alert('成功', '支付成功！余额：¥2,350');
  };

  // 视频相关
  const handleVideoSwipe = () => {
    setCurrentVideoIndex(prev => (prev + 1) % 3);
  };

  const handleBreakDismiss = () => {
    setShowBreakReminder(false);
    setVideoWatchTime(0);
  };

  // 通话相关
  const startCall = (type: 'voice' | 'video') => {
    setInCall(type);
  };

  const endCall = () => {
    setInCall(false);
  };

  // 好友消息
  const sendFriendMessage = () => {
    if (!friendChatInput.trim()) return;
    Alert.alert('成功', `消息已发送给${selectedFriend?.name}：${friendChatInput}`);
    setFriendChatInput('');
  };

  const startFriendCall = (type: 'voice' | 'video') => {
    setInCall(type);
  };

  // 首页屏幕
  const HomeScreen = () => (
    <ScrollView style={styles.screen}>
      <View style={styles.homeHeader}>
        <Text style={styles.homeTitle}>拾光</Text>
        <Text style={styles.homeSubtitle}>拾起流光，开启向往</Text>
      </View>

      <View style={styles.gridContainer}>
        <TouchableOpacity 
          onPress={() => setCurrentScreen('friends')}
          style={styles.gridItem}
        >
          <LinearGradient colors={['#06b6d4', '#0891b2']} style={styles.gradientCard}>
            <Text style={styles.cardEmoji}>🦌</Text>
            <Text style={styles.cardTitle}>拾光鹿觅</Text>
            <Text style={styles.cardSubtitle}>Lumi</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => setCurrentScreen('social')}
          style={styles.gridItem}
        >
          <LinearGradient colors={['#f43f5e', '#e11d48']} style={styles.gradientCard}>
            <Icon name="chatbubbles" size={48} color="#FFF" style={styles.cardIcon} />
            <Text style={styles.cardTitle}>鹿鸣里</Text>
            <Text style={styles.cardSubtitle}>遇良友，叙锦年</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => setCurrentScreen('lecture')}
          style={styles.gridItem}
        >
          <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.gradientCard}>
            <Icon name="book" size={48} color="#FFF" style={styles.cardIcon} />
            <Text style={styles.cardTitle}>老友讲堂</Text>
            <Text style={styles.cardSubtitle}>互助学习</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => setCurrentScreen('service')}
          style={styles.gridItem}
        >
          <LinearGradient colors={['#a855f7', '#9333ea']} style={styles.gradientCard}>
            <Icon name="shield-checkmark" size={48} color="#FFF" style={styles.cardIcon} />
            <Text style={styles.cardTitle}>拾光管家</Text>
            <Text style={styles.cardSubtitle}>生活服务</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => setCurrentScreen('videos')}
          style={styles.gridItem}
        >
          <LinearGradient colors={['#ef4444', '#dc2626']} style={styles.gradientCard}>
            <Icon name="videocam" size={48} color="#FFF" style={styles.cardIcon} />
            <Text style={styles.cardTitle}>拾光视界</Text>
            <Text style={styles.cardSubtitle}>精彩视频</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => setCurrentScreen('wellness')}
          style={styles.gridItem}
        >
          <LinearGradient colors={['#f59e0b', '#d97706']} style={styles.gradientCard}>
            <Icon name="person" size={48} color="#FFF" style={styles.cardIcon} />
            <Text style={styles.cardTitle}>我的</Text>
            <Text style={styles.cardSubtitle}>个人中心</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* 快速功能入口 */}
      <View style={styles.homeQuickBar}>
        {[
          { emoji: '📊', title: '健康记录', onPress: () => setShowHealthModal(true) },
          { emoji: '💊', title: '用药提醒', onPress: () => setShowMedModal(true) },
          { emoji: '🌤️', title: '天气', onPress: () => setShowWeatherModal(true) },
          { emoji: '🎵', title: '音乐', onPress: () => setShowMusicModal(true) },
        ].map((item, i) => (
          <TouchableOpacity key={i} onPress={item.onPress} style={styles.homeQuickItem}>
            <Text style={styles.homeQuickEmoji}>{item.emoji}</Text>
            <Text style={styles.homeQuickText}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
  const FriendsScreen = () => (
    <View style={styles.friendsScreen}>
      {/* 顶部固定头部 */}
      <View style={styles.lumiHeader}>
        <Text style={styles.lumiEmoji}>🦌</Text>
        <Text style={styles.lumiTitle}>Lumi 智能助手</Text>
        <Text style={styles.lumiSubtitle}>您的贴心生活伙伴</Text>
      </View>

      {/* 聊天区域 — flex:1 撑满剩余空间，独立滚动 */}
      <View style={styles.chatCardFull}>
        <ScrollView
          style={styles.chatMessagesFull}
          contentContainerStyle={styles.chatMessagesContent}
          nestedScrollEnabled={true}
          keyboardShouldPersistTaps="handled"
        >
          {chatMessages.map((msg, i) => (
            <View 
              key={i}
              style={[
                styles.messageRow,
                msg.role === 'user' ? styles.userMessageRow : styles.assistantMessageRow
              ]}
            >
              <View style={styles.messageContainer}>
                <View style={[
                  styles.messageBubble,
                  msg.role === 'user' ? styles.userBubble : styles.assistantBubble
                ]}>
                  <Text style={[
                    styles.messageText,
                    msg.role === 'user' ? styles.userMessageText : styles.assistantMessageText
                  ]}>
                    {msg.text}
                  </Text>
                  {msg.voice && (
                    <View style={styles.voiceIndicator}>
                      <Icon name="volume-high" size={12} color={msg.role === 'user' ? '#FFF' : '#6B7280'} />
                      <Text style={[
                        styles.voiceText,
                        msg.role === 'user' ? { color: '#FFF' } : { color: '#6B7280' }
                      ]}>
                        语音消息
                      </Text>
                    </View>
                  )}
                </View>
                {msg.role === 'assistant' && msg.voice && (
                  <TouchableOpacity
                    onPress={() => speakText(msg.text)}
                    disabled={isSpeaking}
                    style={styles.playButton}
                  >
                    <Icon 
                      name="volume-high" 
                      size={20} 
                      color={isSpeaking ? '#06b6d4' : '#6B7280'} 
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
          {lumiResponding && (
            <View style={styles.messageRow}>
              <View style={styles.typingBubble}>
                <View style={styles.typingDots}>
                  <View style={[styles.dot, styles.dot1]} />
                  <View style={[styles.dot, styles.dot2]} />
                  <View style={[styles.dot, styles.dot3]} />
                </View>
              </View>
            </View>
          )}
          {/* 实时 ASR 中间结果气泡 */}
          {lumiListening && asrPartialText !== '' && (
            <View style={[styles.messageRow, styles.userMessageRow]}>
              <View style={styles.messageContainer}>
                <View style={[styles.messageBubble, styles.userBubble, styles.asrPartialBubble]}>
                  <Text style={[styles.messageText, styles.userMessageText]}>
                    {asrPartialText}
                  </Text>
                  <Text style={styles.asrPartialHint}>识别中…</Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* 表情包面板 */}
        {showEmojiPicker && (
          <View style={styles.emojiPanel}>
            {[
              '😊','😂','🥰','😍','🤣','😭','😘','🥺','😅','🤔',
              '👍','🙏','💪','❤️','🎉','🌹','🌈','☀️','🍀','✨',
              '😴','😎','🤗','😆','😋','🥳','😇','🤩','😏','🙄',
              '🐶','🐱','🐼','🐨','🦊','🐸','🌸','🍎','🎂','🎁',
            ].map((em, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => {
                  sendMessage(em);
                  setShowEmojiPicker(false);
                }}
                style={styles.emojiPanelItem}
              >
                <Text style={styles.emojiPanelText}>{em}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* 输入栏固定在聊天框底部 */}
        <View style={styles.inputRow}>
          <TextInput 
            value={userInput}
            onChangeText={setUserInput}
            onSubmitEditing={() => sendMessage(userInput)}
            placeholder="输入消息..."
            style={styles.messageInput}
          />
          <TouchableOpacity 
            onPress={() => setShowEmojiPicker(prev => !prev)}
            style={[styles.emojiToggleButton, showEmojiPicker && styles.emojiToggleButtonActive]}
          >
            <Text style={styles.emojiToggleText}>😊</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => sendMessage(userInput)}
            style={styles.sendButton}
          >
            <Text style={styles.sendButtonText}>发送</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 呼叫 Lumi 按钮固定在底部 */}
      <TouchableOpacity
        onPress={callLumi}
        disabled={lumiResponding}
        style={[styles.callLumiButton, lumiListening && styles.callLumiButtonActive]}
      >
        <Text style={styles.callLumiText}>
          {lumiListening ? '⏹ 点击停止识别' : '🎤 按下说话'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  // 视频屏幕
  const VideosScreen = () => {
    const videos = [
      { title: '太极晨练 · 和谐养生', author: '王师傅', likes: '2.3万', emoji: '🥋' },
      { title: '书法艺术 · 行云流水', author: '赵老师', likes: '1.8万', emoji: '🖌️' },
      { title: '园艺生活 · 花开四季', author: '李园丁', likes: '3.1万', emoji: '🌸' }
    ];

    const currentVideo = videos[currentVideoIndex];

    return (
      <View style={styles.videoScreen}>
        <TouchableOpacity 
          style={styles.videoContent}
          onPress={handleVideoSwipe}
          activeOpacity={0.9}
        >
          <LinearGradient colors={['#059669', '#0d9488']} style={styles.videoGradient}>
            <Text style={styles.videoEmoji}>{currentVideo.emoji}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.videoInfo}>
          <Text style={styles.videoTitle}>{currentVideo.title}</Text>
          <Text style={styles.videoAuthor}>@{currentVideo.author}</Text>
          
          <View style={styles.videoActions}>
            <TouchableOpacity style={styles.videoActionButton}>
              <Icon name="heart" size={20} color="#FFF" />
              <Text style={styles.videoActionText}>{currentVideo.likes}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.videoActionButton}>
              <Icon name="chatbubble" size={20} color="#FFF" />
              <Text style={styles.videoActionText}>856</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.videoActionButton}>
              <Icon name="share-social" size={20} color="#FFF" />
              <Text style={styles.videoActionText}>分享</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.videoMeta}>
            <View style={styles.verifiedBadge}>
              <Icon name="shield-checkmark" size={16} color="#FFF" />
              <Text style={styles.verifiedText}>✓ 已审核</Text>
            </View>
            <View style={styles.swipeHint}>
              <Text style={styles.swipeArrow}>↑</Text>
              <Text style={styles.swipeText}>向上滑动切换</Text>
            </View>
          </View>
        </View>

        <View style={styles.videoHeader}>
          <TouchableOpacity 
            onPress={() => setCurrentScreen('home')}
            style={styles.backButton}
          >
            <Icon name="home" size={20} color="#FFF" />
            <Text style={styles.backText}>返回主页</Text>
          </TouchableOpacity>
          <View style={styles.timeDisplay}>
            <Icon name="time" size={20} color="#FFF" />
            <Text style={styles.timeText}>
              {Math.floor(videoWatchTime / 60)}:{(videoWatchTime % 60).toString().padStart(2, '0')}
            </Text>
          </View>
        </View>

        <View style={styles.videoSideActions}>
          <TouchableOpacity style={styles.sideActionButton}>
            <Icon name="thumbs-up" size={28} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.sideActionButton}>
            <Icon name="eye" size={28} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.sideActionButton}>
            <Icon name="volume-high" size={28} color="#FFF" />
          </TouchableOpacity>
        </View>

        <Modal
          visible={showBreakReminder}
          transparent={true}
          animationType="fade"
        >
          <View style={styles.modalOverlay}>
            <View style={styles.breakReminderModal}>
              <Text style={styles.breakReminderEmoji}>⏰</Text>
              <Text style={styles.breakReminderTitle}>该休息一下啦</Text>
              <Text style={styles.breakReminderText}>
                您已观看30分钟，建议休息5-10分钟，保护视力健康
              </Text>
              <View style={styles.breakReminderButtons}>
                <TouchableOpacity 
                  onPress={handleBreakDismiss}
                  style={styles.continueButton}
                >
                  <Text style={styles.continueButtonText}>继续观看</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={() => {
                    setShowBreakReminder(false);
                    setCurrentScreen('home');
                  }}
                  style={styles.restButton}
                >
                  <Text style={styles.restButtonText}>去休息</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  };

  // 老友讲堂屏幕
  const LectureScreen = () => (
    <ScrollView style={styles.screen}>
      <Text style={styles.screenTitle}>老友讲堂</Text>
      
      <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.lectureHeader}>
        <Text style={styles.lectureHeaderTitle}>📚 今日推荐</Text>
        <Text style={styles.lectureHeaderSubtitle}>分享您的技能，学习新知识</Text>
      </LinearGradient>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔥 热门课程</Text>
        {[
          { title: '智能手机摄影技巧', teacher: '张老师', students: 156, time: '今天 14:00' },
          { title: '养生太极八段锦', teacher: '李师傅', students: 234, time: '明天 09:00' },
          { title: '书法入门：楷书基础', teacher: '王老师', students: 89, time: '周三 15:00' }
        ].map((course, i) => (
          <View key={i} style={styles.courseCard}>
            <View style={styles.courseHeader}>
              <Text style={styles.courseTitle}>{course.title}</Text>
              <View style={styles.studentsBadge}>
                <Text style={styles.studentsText}>{course.students}人</Text>
              </View>
            </View>
            <Text style={styles.courseTeacher}>👨‍🏫 {course.teacher}</Text>
            <View style={styles.courseFooter}>
              <Text style={styles.courseTime}>🕐 {course.time}</Text>
              <TouchableOpacity style={styles.enrollButton}>
                <Text style={styles.enrollButtonText}>报名</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.teachCard}>
        <Text style={styles.teachTitle}>💡 我也能教</Text>
        <Text style={styles.teachText}>您也可以开设课程，分享您的技能和经验</Text>
        <TouchableOpacity style={styles.applyTeachButton}>
          <Text style={styles.applyTeachButtonText}>申请开课</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // 拾光管家屏幕
  const ServiceScreen = () => (
    <ScrollView style={styles.screen}>
      <Text style={styles.screenTitle}>拾光管家</Text>
      
      <View style={styles.servicesGrid}>
        {[
          { icon: '🛒', title: '买菜购物', colors: ['#4ade80', '#22c55e'] },
          { icon: '🚕', title: '出行叫车', colors: ['#fbbf24', '#f59e0b'] },
          { icon: '🍜', title: '外卖订餐', colors: ['#fb923c', '#f97316'] },
          { icon: '🏠', title: '家政服务', colors: ['#60a5fa', '#3b82f6'] },
          { icon: '💊', title: '送药上门', colors: ['#a78bfa', '#8b5cf6'] },
          { icon: '🏥', title: '预约挂号', colors: ['#f87171', '#ef4444'] }
        ].map((service, i) => (
          <TouchableOpacity key={i} style={styles.serviceItem}>
            <LinearGradient colors={service.colors} style={styles.serviceGradient}>
              <Text style={styles.serviceEmoji}>{service.icon}</Text>
              <Text style={styles.serviceTitle}>{service.title}</Text>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.myServicesCard}>
        <Text style={styles.myServicesTitle}>📋 我的服务</Text>
        <View style={styles.serviceItem}>
          <View style={styles.serviceDetails}>
            <Text style={styles.serviceDetailTitle}>家政预约</Text>
            <Text style={styles.serviceDetailTime}>明天 10:00 · 打扫卫生</Text>
          </View>
          <View style={styles.confirmedBadge}>
            <Text style={styles.confirmedText}>已确认</Text>
          </View>
        </View>
        <View style={styles.serviceItemCard}>
          <View style={styles.serviceDetails}>
            <Text style={styles.serviceDetailTitle}>医院挂号</Text>
            <Text style={styles.serviceDetailTime}>周三 09:30 · 心内科</Text>
          </View>
          <View style={styles.pendingBadge}>
            <Text style={styles.pendingText}>待就诊</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  // 鹿鸣里社交屏幕
  const SocialScreen = () => (
    <ScrollView style={styles.screen}>
      <Text style={styles.screenTitle}>鹿鸣里</Text>
      
      <LinearGradient colors={['#f43f5e', '#e11d48']} style={styles.nfcCard}>
        <Text style={styles.nfcTitle}>📱 好友添加</Text>
        <Text style={styles.nfcSubtitle}>将您的拾光卡贴近对方设备，快速添加好友</Text>
        <TouchableOpacity 
          onPress={handleNFCScan}
          disabled={nfcScanning}
          style={[styles.nfcButton, nfcScanning && styles.nfcButtonActive]}
        >
          <Text style={styles.nfcButtonText}>
            {nfcScanning ? '🔄 正在感应...' : '📱 启动NFC添加好友'}
          </Text>
        </TouchableOpacity>
      </LinearGradient>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>👥 我的好友</Text>
        {friends.map((friend) => (
          <TouchableOpacity
            key={friend.id}
            onPress={() => setSelectedFriend(friend)}
            style={styles.friendCard}
          >
            <Text style={styles.friendAvatar}>{friend.avatar}</Text>
            <View style={styles.friendInfo}>
              <View style={styles.friendNameRow}>
                <Text style={styles.friendName}>{friend.name}</Text>
                {friend.online && <View style={styles.onlineDot} />}
              </View>
              <Text style={styles.friendMessage}>{friend.lastMessage}</Text>
            </View>
            <Text style={styles.friendTime}>{friend.time}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <LinearGradient colors={['#f43f5e', '#e11d48']} style={styles.activityHeader}>
        <Text style={styles.activityHeaderTitle}>🎉 社区活动</Text>
        <Text style={styles.activityHeaderSubtitle}>遇见志同道合的朋友</Text>
      </LinearGradient>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>📢 本周活动</Text>
          <TouchableOpacity>
            <Text style={styles.viewAllButton}>查看全部</Text>
          </TouchableOpacity>
        </View>
        {[
          { title: '晨练太极', location: '社区公园', time: '每天 07:00', participants: 24 },
          { title: '书法交流', location: '文化中心', time: '周三 14:00', participants: 15 },
          { title: '摄影外拍', location: '颐和园', time: '下周二 09:00', participants: 18 }
        ].map((activity, i) => (
          <View key={i} style={styles.activityCard}>
            <View style={styles.activityHeader}>
              <Text style={styles.activityTitle}>{activity.title}</Text>
              <View style={styles.participantsBadge}>
                <Text style={styles.participantsText}>{activity.participants}人</Text>
              </View>
            </View>
            <Text style={styles.activityDetail}>📍 {activity.location}</Text>
            <Text style={styles.activityDetail}>🕐 {activity.time}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  // 我的屏幕
  const WellnessScreen = () => (
    <ScrollView style={styles.screen}>
      <Text style={styles.screenTitle}>我的</Text>
      
      <LinearGradient colors={['#34d399', '#059669']} style={styles.profileCard}>
        <View style={styles.profileHeader}>
          <Text style={styles.profileAvatar}>👤</Text>
          <View>
            <Text style={styles.profileName}>张大爷</Text>
            <Text style={styles.profileId}>拾光ID: SG20241001</Text>
          </View>
        </View>
        <View style={styles.profileStats}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>128</Text>
            <Text style={styles.statLabel}>好友</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>42</Text>
            <Text style={styles.statLabel}>活动</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>365</Text>
            <Text style={styles.statLabel}>拾光币</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>💳 安全支付</Text>
        <View style={styles.paymentCard}>
          <View style={styles.balanceRow}>
            <View>
              <Text style={styles.balanceLabel}>拾光卡余额</Text>
              <Text style={styles.balanceAmountLarge}>¥2,350</Text>
            </View>
            <Icon name="shield-checkmark" size={48} color="#059669" />
          </View>
          <TouchableOpacity 
            onPress={handlePayment}
            style={styles.payButton}
          >
            <Text style={styles.payButtonText}>模拟支付</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.emergencyCard}>
        <View style={styles.emergencyHeader}>
          <Icon name="alert-circle" size={24} color="#dc2626" />
          <Text style={styles.emergencyTitle}>应急救援</Text>
        </View>
        <Text style={styles.emergencyText}>紧急情况下,任何人可通过感应您的拾光卡获取：</Text>
        <Text style={styles.emergencyItem}>✓ 健康档案（血型、过敏药物）</Text>
        <Text style={styles.emergencyItem}>✓ 紧急联系人一键拨号</Text>
        <Text style={styles.emergencyItem}>✓ 实时定位自动发送</Text>
        <TouchableOpacity style={styles.emergencyButton}>
          <Text style={styles.emergencyButtonText}>管理救援信息</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.settingsCard}>
        <Text style={styles.settingsTitle}>⚙️ 设置</Text>

        {/* Lumi 语音设置入口 */}
        <TouchableOpacity
          onPress={() => { setPendingVoice(selectedVoice); setShowVoiceModal(true); }}
          style={[styles.settingItem, styles.settingItemVoice]}
        >
          <View style={styles.settingVoiceLeft}>
            <Text style={styles.settingVoiceIcon}>🗣️</Text>
            <View>
              <Text style={styles.settingText}>Lumi 语音 / 方言</Text>
              <Text style={styles.settingVoiceSub}>
                当前：{selectedVoice.emoji} {selectedVoice.label}
              </Text>
            </View>
          </View>
          <Text style={styles.settingArrow}>›</Text>
        </TouchableOpacity>

        {['个人信息', '隐私设置', '通知管理'].map((item, i) => (
          <TouchableOpacity key={i} style={styles.settingItem}>
            <Text style={styles.settingText}>{item}</Text>
            <Text style={styles.settingArrow}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );

  // 模态框：Lumi 语音 / 方言设置
  const VoiceSettingModal = () => {
    // 按地域分组
    const regions = Array.from(new Set(DIALECT_VOICES.map(v => v.region)));

    return (
      <Modal
        visible={showVoiceModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowVoiceModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.voiceModal}>
            {/* 标题 */}
            <View style={styles.voiceModalHeader}>
              <Text style={styles.voiceModalTitle}>🗣️ Lumi 语音设置</Text>
              <TouchableOpacity onPress={() => setShowVoiceModal(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.voiceModalDesc}>
              选择 Lumi 说话的声音，支持普通话和多种方言
            </Text>

            {/* 语音列表（按地域分组） */}
            <ScrollView showsVerticalScrollIndicator={false} style={styles.voiceList}>
              {regions.map((region) => (
                <View key={region}>
                  {/* 分组标题 */}
                  <View style={styles.voiceRegionHeader}>
                    <Text style={styles.voiceRegionLabel}>{region}</Text>
                  </View>

                  {DIALECT_VOICES.filter(v => v.region === region).map((voice) => {
                    const isSelected = pendingVoice.id === voice.id;
                    return (
                      <TouchableOpacity
                        key={voice.id}
                        onPress={() => setPendingVoice(voice)}
                        style={[styles.voiceItem, isSelected && styles.voiceItemSelected]}
                        activeOpacity={0.75}
                      >
                        <View style={[styles.voiceItemLeft, isSelected && styles.voiceItemLeftSelected]}>
                          <Text style={styles.voiceItemEmoji}>{voice.emoji}</Text>
                          <View>
                            <Text style={[styles.voiceItemLabel, isSelected && styles.voiceItemLabelSelected]}>
                              {voice.label}
                            </Text>
                            <View style={styles.voiceGenderBadge}>
                              <Text style={styles.voiceGenderText}>{voice.gender}声</Text>
                            </View>
                          </View>
                        </View>
                        {/* 选中勾 */}
                        {isSelected && (
                          <View style={styles.voiceCheckCircle}>
                            <Text style={styles.voiceCheckMark}>✓</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}

              {/* 阿里云说明 */}
              <View style={styles.voicePoweredBy}>
                <Text style={styles.voicePoweredByText}>
                  🔧 语音合成由 阿里云 NLS 提供支持
                </Text>
                <Text style={styles.voicePoweredBySub}>
                  方言音色需在阿里云控制台开通对应服务
                </Text>
              </View>
            </ScrollView>

            {/* 底部按钮 */}
            <View style={styles.voiceModalFooter}>
              <TouchableOpacity
                onPress={() => setShowVoiceModal(false)}
                style={styles.voiceCancelBtn}
              >
                <Text style={styles.voiceCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={async () => {
                  setSelectedVoice(pendingVoice);
                  setShowVoiceModal(false);
                  // 试听一句
                  setTimeout(() => {
                    speakText(`你好，我是 Lumi，现在使用${pendingVoice.region}为您服务！`);
                  }, 300);
                }}
                style={styles.voiceConfirmBtn}
              >
                <Text style={styles.voiceConfirmText}>确认 · 试听</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // 模态框：音乐
  const MusicModal = () => {
    const filtered = musicSearch.trim()
      ? musicList.filter(
          (m) =>
            m.title.includes(musicSearch.trim()) ||
            m.artist.includes(musicSearch.trim())
        )
      : musicList;

    const handlePlay = (id: number) => {
      setPlayingId(prev => (prev === id ? null : id));
    };

    const handleSearch = () => {
      const q = musicSearch.trim();
      if (!q) return;
      const exists = musicList.some(m => m.title.includes(q) || m.artist.includes(q));
      if (!exists) {
        Alert.alert('未找到', `暂无"${q}"的相关歌曲`);
      }
    };

    return (
      <Modal
        visible={showMusicModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => { setShowMusicModal(false); setPlayingId(null); setMusicSearch(''); }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.musicModal}>
            {/* 标题 */}
            <View style={styles.musicModalHeader}>
              <Text style={styles.musicModalTitle}>🎵 音乐</Text>
              <TouchableOpacity
                onPress={() => { setShowMusicModal(false); setPlayingId(null); setMusicSearch(''); }}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
            </View>

            {/* 歌曲列表 */}
            <ScrollView style={styles.musicList} showsVerticalScrollIndicator={false}>
              {filtered.length === 0 ? (
                <View style={styles.musicEmpty}>
                  <Text style={styles.musicEmptyText}>暂无匹配的歌曲</Text>
                </View>
              ) : (
                filtered.map((song) => {
                  const isPlaying = playingId === song.id;
                  return (
                    <TouchableOpacity
                      key={song.id}
                      onPress={() => handlePlay(song.id)}
                      activeOpacity={0.8}
                      style={[styles.musicItem, isPlaying && styles.musicItemActive]}
                    >
                      {/* 封面 */}
                      <LinearGradient
                        colors={isPlaying ? ['#34D399', '#059669'] : ['#E5E7EB', '#D1D5DB']}
                        style={styles.musicCover}
                      >
                        <Text style={styles.musicCoverEmoji}>{song.emoji}</Text>
                      </LinearGradient>

                      {/* 信息 */}
                      <View style={styles.musicInfo}>
                        <Text style={[styles.musicTitle, isPlaying && styles.musicTitleActive]}>
                          {song.title}
                        </Text>
                        <Text style={styles.musicArtist}>{song.artist}</Text>
                      </View>

                      {/* 时长 + 播放按钮 */}
                      <View style={styles.musicRight}>
                        <Text style={styles.musicDuration}>{song.duration}</Text>
                        <View style={[styles.musicPlayBtn, isPlaying && styles.musicPlayBtnActive]}>
                          <Text style={styles.musicPlayBtnIcon}>
                            {isPlaying ? '⏸' : '▶'}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            {/* 正在播放提示 */}
            {playingId !== null && (
              <View style={styles.musicNowPlaying}>
                <Text style={styles.musicNowPlayingDot}>🟢</Text>
                <Text style={styles.musicNowPlayingText}>
                  正在播放：{musicList.find(m => m.id === playingId)?.title}
                </Text>
              </View>
            )}

            {/* 搜索栏（底部固定） */}
            <View style={styles.musicSearchBar}>
              <TextInput
                value={musicSearch}
                onChangeText={setMusicSearch}
                onSubmitEditing={handleSearch}
                placeholder="搜索歌曲或歌手..."
                placeholderTextColor="#9CA3AF"
                style={styles.musicSearchInput}
                returnKeyType="search"
              />
              <TouchableOpacity onPress={handleSearch} style={styles.musicSearchBtn}>
                <Text style={styles.musicSearchBtnText}>搜索</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  // 模态框：天气
  const WeatherModal = () => {
    const todaySlots = [
      {
        label: '早晨',
        time: '06:00–11:00',
        emoji: '🌅',
        temp: '9°C',
        condition: '多云',
        wind: '微风',
        gradientColors: ['#FDE68A', '#F59E0B'] as [string, string],
      },
      {
        label: '午间',
        time: '11:00–17:00',
        emoji: '⛅',
        temp: '12°C',
        condition: '多云转晴',
        wind: '东北风 3级',
        gradientColors: ['#7DD3FC', '#0EA5E9'] as [string, string],
      },
      {
        label: '傍晚',
        time: '17:00–22:00',
        emoji: '🌆',
        temp: '8°C',
        condition: '阴，局部有雨',
        wind: '北风 2级',
        gradientColors: ['#A78BFA', '#7C3AED'] as [string, string],
      },
    ];

    const forecast = [
      {
        label: '明天',
        date: '2月26日 周四',
        emoji: '🌧️',
        high: '12°C',
        low: '6°C',
        condition: '小雨',
        rainChance: '35%',
      },
      {
        label: '后天',
        date: '2月27日 周五',
        emoji: '🌦️',
        high: '11°C',
        low: '5°C',
        condition: '阵雨',
        rainChance: '35%',
      },
    ];

    return (
      <Modal
        visible={showWeatherModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowWeatherModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.weatherModal}>
            {/* 标题 — 固定在顶部，不随滚动移动 */}
            <View style={styles.weatherModalHeader}>
              <Text style={styles.weatherModalTitle}>🌤️ 今日天气</Text>
              <TouchableOpacity onPress={() => setShowWeatherModal(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
            </View>

            {/* 可滚动内容区 */}
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
              {/* 今日总览 */}
              <LinearGradient colors={['#0EA5E9', '#0369A1']} style={styles.weatherTodayBanner}>
                <Text style={styles.weatherCity}>📍 北京市</Text>
                <Text style={styles.weatherTodayTemp}>12°C</Text>
                <Text style={styles.weatherTodayCond}>多云转晴 · 今天整体温暖</Text>
                <Text style={styles.weatherDate}>2026年2月25日 周三</Text>
              </LinearGradient>

              {/* 早中晚三时段 */}
              <Text style={styles.weatherSectionTitle}>时段天气</Text>
              <View style={styles.weatherSlots}>
                {todaySlots.map((slot, i) => (
                  <View key={i} style={styles.weatherSlotCard}>
                    <LinearGradient colors={slot.gradientColors} style={styles.weatherSlotGrad}>
                      <Text style={styles.weatherSlotLabel}>{slot.label}</Text>
                      <Text style={styles.weatherSlotEmoji}>{slot.emoji}</Text>
                      <Text style={styles.weatherSlotTemp}>{slot.temp}</Text>
                    </LinearGradient>
                    <View style={styles.weatherSlotBody}>
                      <Text style={styles.weatherSlotTime}>{slot.time}</Text>
                      <Text style={styles.weatherSlotCond}>{slot.condition}</Text>
                      <Text style={styles.weatherSlotWind}>💨 {slot.wind}</Text>
                    </View>
                  </View>
                ))}
              </View>

              {/* 未来两天 */}
              <Text style={styles.weatherSectionTitle}>未来两天预报</Text>
              {forecast.map((day, i) => (
                <View key={i} style={styles.weatherForecastCard}>
                  <View style={styles.weatherForecastLeft}>
                    <Text style={styles.weatherForecastEmoji}>{day.emoji}</Text>
                    <View>
                      <Text style={styles.weatherForecastLabel}>{day.label}</Text>
                      <Text style={styles.weatherForecastDate}>{day.date}</Text>
                    </View>
                  </View>
                  <View style={styles.weatherForecastRight}>
                    <Text style={styles.weatherForecastCond}>{day.condition}</Text>
                    <Text style={styles.weatherForecastTemp}>{day.low} ~ {day.high}</Text>
                    <View style={styles.weatherRainBadge}>
                      <Text style={styles.weatherRainText}>🌧 {day.rainChance}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>

            {/* 关闭按钮 — 固定在底部 */}
            <TouchableOpacity onPress={() => setShowWeatherModal(false)} style={styles.weatherCloseButton}>
              <Text style={styles.weatherCloseButtonText}>关闭</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  // 模态框：用药提醒
  const MedReminderModal = () => (
    <Modal
      visible={showMedModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowMedModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.medModal}>
          {/* 标题栏 */}
          <View style={styles.medModalHeader}>
            <Text style={styles.medModalTitle}>💊 用药提醒</Text>
            <TouchableOpacity onPress={() => setShowMedModal(false)} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ flexGrow: 1 }} contentContainerStyle={{ paddingBottom: 4 }}>
            {medReminders.map((med) => (
              <View key={med.id} style={styles.medCard}>
                {/* 药品名称 + 颜色条 */}
                <LinearGradient colors={med.color} style={styles.medCardHeader}>
                  <Text style={styles.medEmoji}>{med.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.medName}>{med.name}</Text>
                    <Text style={styles.medDose}>{med.dose}</Text>
                  </View>
                </LinearGradient>

                {/* 详细信息 */}
                <View style={styles.medCardBody}>
                  <View style={styles.medRow}>
                    <Text style={styles.medRowIcon}>🕐</Text>
                    <View>
                      <Text style={styles.medRowLabel}>服药时间</Text>
                      <Text style={styles.medRowValue}>{med.time}</Text>
                    </View>
                  </View>

                  <View style={styles.medDivider} />

                  <View style={styles.medRow}>
                    <Text style={styles.medRowIcon}>🍽️</Text>
                    <View>
                      <Text style={styles.medRowLabel}>饭前 / 饭后</Text>
                      <Text style={styles.medRowValue}>{med.mealNote}</Text>
                    </View>
                  </View>

                  <View style={styles.medDivider} />

                  <View style={styles.medRow}>
                    <Text style={styles.medRowIcon}>💧</Text>
                    <View>
                      <Text style={styles.medRowLabel}>服用方式</Text>
                      <Text style={styles.medRowValue}>{med.swallowNote}</Text>
                    </View>
                  </View>

                  {med.extra ? (
                    <>
                      <View style={styles.medDivider} />
                      <View style={styles.medNoticeRow}>
                        <Text style={styles.medNoticeIcon}>⚠️</Text>
                        <Text style={styles.medNoticeText}>{med.extra}</Text>
                      </View>
                    </>
                  ) : null}
                </View>
              </View>
            ))}

            {/* 底部提示 */}
            <View style={styles.medFooterTip}>
              <Text style={styles.medFooterText}>
                📌 请遵医嘱按时服药，如有不适请及时就医
              </Text>
            </View>
          </ScrollView>

          <TouchableOpacity
            onPress={() => setShowMedModal(false)}
            style={styles.medCloseButton}
          >
            <Text style={styles.medCloseButtonText}>关闭</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // 模态框：健康记录
  const HealthRecordModal = () => (
    <Modal
      visible={showHealthModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => { setShowHealthModal(false); setEditingHealth(false); }}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.healthModal}>
          {/* 标题栏 */}
          <View style={styles.healthModalHeader}>
            <Text style={styles.healthModalTitle}>📊 健康记录</Text>
            <TouchableOpacity
              onPress={() => { setShowHealthModal(false); setEditingHealth(false); }}
              style={styles.closeButton}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* 年龄 */}
            <View style={styles.healthField}>
              <Text style={styles.healthFieldLabel}>🎂 年龄</Text>
              {editingHealth ? (
                <TextInput
                  value={healthRecord.age}
                  onChangeText={(v) => setHealthRecord(prev => ({ ...prev, age: v }))}
                  keyboardType="numeric"
                  style={styles.healthInput}
                />
              ) : (
                <Text style={styles.healthFieldValue}>{healthRecord.age} 岁</Text>
              )}
            </View>

            {/* 血型 */}
            <View style={styles.healthField}>
              <Text style={styles.healthFieldLabel}>🩸 血型</Text>
              {editingHealth ? (
                <TextInput
                  value={healthRecord.bloodType}
                  onChangeText={(v) => setHealthRecord(prev => ({ ...prev, bloodType: v }))}
                  style={styles.healthInput}
                  placeholder="如：A型、B型、O型、AB型"
                />
              ) : (
                <Text style={styles.healthFieldValue}>{healthRecord.bloodType}</Text>
              )}
            </View>

            {/* 慢性病史 */}
            <View style={styles.healthField}>
              <Text style={styles.healthFieldLabel}>🏥 慢性病史</Text>
              {editingHealth ? (
                <TextInput
                  value={healthRecord.chronicDiseases}
                  onChangeText={(v) => setHealthRecord(prev => ({ ...prev, chronicDiseases: v }))}
                  multiline
                  numberOfLines={3}
                  style={[styles.healthInput, styles.healthInputMultiline]}
                  placeholder="如：高血压、糖尿病、心脏病等"
                />
              ) : (
                <Text style={styles.healthFieldValue}>{healthRecord.chronicDiseases || '暂无记录'}</Text>
              )}
            </View>

            {/* 常用药 */}
            <View style={styles.healthField}>
              <Text style={styles.healthFieldLabel}>💊 常用药</Text>
              {editingHealth ? (
                <TextInput
                  value={healthRecord.medications}
                  onChangeText={(v) => setHealthRecord(prev => ({ ...prev, medications: v }))}
                  multiline
                  numberOfLines={3}
                  style={[styles.healthInput, styles.healthInputMultiline]}
                  placeholder="填写正在服用的药物名称"
                />
              ) : (
                <Text style={styles.healthFieldValue}>{healthRecord.medications || '暂无记录'}</Text>
              )}
            </View>
          </ScrollView>

          {/* 底部按钮 */}
          <View style={styles.healthModalFooter}>
            {editingHealth ? (
              <>
                <TouchableOpacity
                  onPress={() => setEditingHealth(false)}
                  style={styles.healthCancelButton}
                >
                  <Text style={styles.healthCancelText}>取消</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setEditingHealth(false);
                    Alert.alert('✅ 保存成功', '健康记录已更新');
                  }}
                  style={styles.healthSaveButton}
                >
                  <Text style={styles.healthSaveText}>保存</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                onPress={() => setEditingHealth(true)}
                style={styles.healthEditButton}
              >
                <Text style={styles.healthEditText}>✏️ 编辑信息</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );

  // 模态框：好友添加成功
  const FriendAddedModal = () => (
    <Modal
      visible={friendAdded}
      transparent={true}
      animationType="fade"
    >
      <View style={styles.modalOverlay}>
        <View style={styles.successModal}>
          <Text style={styles.successEmoji}>✅</Text>
          <Text style={styles.successTitle}>好友添加成功！</Text>
          <Text style={styles.successText}>已添加 李奶奶 为好友</Text>
        </View>
      </View>
    </Modal>
  );

  // 模态框：支付确认
  const PaymentModal = () => (
    <Modal
      visible={paymentConfirm}
      transparent={true}
      animationType="slide"
    >
      <View style={styles.modalOverlay}>
        <View style={styles.paymentModal}>
          <Text style={styles.paymentEmoji}>💳</Text>
          <Text style={styles.paymentTitle}>支付确认</Text>
          <Text style={styles.paymentAmount}>您正在支付 ¥128</Text>
          <View style={styles.paymentWarning}>
            <Text style={styles.paymentWarningText}>🔒 双重确认保护，防范诈骗</Text>
          </View>
          <View style={styles.paymentButtons}>
            <TouchableOpacity 
              onPress={() => setPaymentConfirm(false)}
              style={styles.paymentCancelButton}
            >
              <Text style={styles.paymentCancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={confirmPayment}
              style={styles.paymentConfirmButton}
            >
              <Text style={styles.paymentConfirmText}>确认支付</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // 模态框：好友详情
  const FriendDetailModal = () => (
    <Modal
      visible={selectedFriend !== null}
      transparent={true}
      animationType="slide"
    >
      <View style={styles.modalOverlay}>
        <View style={styles.friendDetailModal}>
          <View style={styles.friendDetailHeader}>
            <View style={styles.friendDetailInfo}>
              <Text style={styles.friendDetailAvatar}>{selectedFriend?.avatar}</Text>
              <View>
                <View style={styles.friendDetailNameRow}>
                  <Text style={styles.friendDetailName}>{selectedFriend?.name}</Text>
                  {selectedFriend?.online && <View style={styles.onlineDot} />}
                </View>
                <Text style={styles.friendDetailStatus}>
                  {selectedFriend?.online ? '在线' : '离线'}
                </Text>
              </View>
            </View>
            <TouchableOpacity 
              onPress={() => setSelectedFriend(null)}
              style={styles.closeButton}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.friendActions}>
            <View style={styles.friendMessageCard}>
              <Text style={styles.friendActionTitle}>💬 发送消息</Text>
              <TextInput
                value={friendChatInput}
                onChangeText={setFriendChatInput}
                placeholder="输入留言内容..."
                multiline
                numberOfLines={3}
                style={styles.friendMessageInput}
              />
              <View style={styles.friendMessageButtons}>
                <TouchableOpacity 
                  onPress={() => {
                    setIsRecording(true);
                    setTimeout(() => {
                      setIsRecording(false);
                      Alert.alert('成功', `语音消息已发送给${selectedFriend?.name}`);
                    }, 2000);
                  }}
                  style={[
                    styles.friendVoiceButton,
                    isRecording && styles.friendVoiceButtonActive
                  ]}
                >
                  <Text style={styles.friendVoiceButtonText}>
                    {isRecording ? '🎤 录音中...' : '🎤 语音留言'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={sendFriendMessage}
                  style={styles.friendSendButton}
                >
                  <Text style={styles.friendSendButtonText}>发送文字</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.friendCallCard}>
              <Text style={styles.friendActionTitle}>📞 语音/视频通话</Text>
              <View style={styles.callButtons}>
                <TouchableOpacity 
                  onPress={() => startFriendCall('voice')}
                  style={styles.callButton}
                >
                  <LinearGradient colors={['#22c55e', '#16a34a']} style={styles.callButtonGradient}>
                    <Icon name="call" size={32} color="#FFF" />
                    <Text style={styles.callButtonText}>语音通话</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity 
                  onPress={() => startFriendCall('video')}
                  style={styles.callButton}
                >
                  <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.callButtonGradient}>
                    <Icon name="videocam" size={32} color="#FFF" />
                    <Text style={styles.callButtonText}>视频通话</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );

  // 模态框：通话中
  const CallModal = () => (
    <Modal
      visible={inCall !== false && selectedFriend !== null}
      transparent={false}
      animationType="slide"
    >
      <LinearGradient colors={['#f43f5e', '#ec4899']} style={styles.callScreen}>
        <View style={styles.callInfo}>
          <Text style={styles.callAvatar}>{selectedFriend?.avatar}</Text>
          <Text style={styles.callName}>{selectedFriend?.name}</Text>
          <Text style={styles.callStatus}>
            {inCall === 'video' ? '视频通话中' : '语音通话中'}
          </Text>
          <Text style={styles.callDuration}>00:42</Text>
        </View>
        
        <View style={styles.callControls}>
          <TouchableOpacity style={styles.callControl}>
            <Icon name="mic" size={32} color="#FFF" />
          </TouchableOpacity>
          {inCall === 'video' && (
            <TouchableOpacity style={styles.callControl}>
              <Icon name="videocam" size={32} color="#FFF" />
            </TouchableOpacity>
          )}
          <TouchableOpacity 
            onPress={() => {
              endCall();
              setSelectedFriend(null);
            }}
            style={styles.endCallButton}
          >
            <Icon name="call" size={32} color="#FFF" style={{ transform: [{ rotate: '135deg' }] }} />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航栏 */}
      {currentScreen !== 'videos' && (
        <View style={styles.topBar}>
          <Text style={styles.topBarTitle}>
            {currentScreen === 'home' && '拾光 Reglow'}
            {currentScreen === 'friends' && '拾光鹿觅'}
            {currentScreen === 'lecture' && '老友讲堂'}
            {currentScreen === 'service' && '拾光管家'}
            {currentScreen === 'social' && '鹿鸣里'}
            {currentScreen === 'wellness' && '我的'}
          </Text>
          <Icon name="notifications-outline" size={24} color="#FFF" />
        </View>
      )}

      {/* 主内容区域 */}
      <View style={styles.content}>
        {currentScreen === 'home' && <HomeScreen />}
        {currentScreen === 'friends' && <FriendsScreen />}
        {currentScreen === 'videos' && <VideosScreen />}
        {currentScreen === 'lecture' && <LectureScreen />}
        {currentScreen === 'service' && <ServiceScreen />}
        {currentScreen === 'social' && <SocialScreen />}
        {currentScreen === 'wellness' && <WellnessScreen />}
      </View>

      {/* 底部导航栏 */}
      {currentScreen !== 'videos' && (
        <View style={styles.tabBar}>
          <TouchableOpacity 
            style={styles.tab}
            onPress={() => setCurrentScreen('home')}
          >
            <Icon 
              name="home" 
              size={28} 
              color={currentScreen === 'home' ? '#059669' : '#9CA3AF'} 
            />
            <Text style={[styles.tabLabel, currentScreen === 'home' && styles.tabLabelActive]}>
              首页
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.tab}
            onPress={() => setCurrentScreen('friends')}
          >
            <Text style={[styles.lumiIcon, currentScreen !== 'friends' && styles.lumiIconInactive]}>
              🦌
            </Text>
            <Text style={[styles.tabLabel, currentScreen === 'friends' && styles.tabLabelActive]}>
              Lumi
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.tab}
            onPress={() => setCurrentScreen('videos')}
          >
            <Icon 
              name="videocam" 
              size={28} 
              color={currentScreen === 'videos' ? '#059669' : '#9CA3AF'} 
            />
            <Text style={[styles.tabLabel, currentScreen === 'videos' && styles.tabLabelActive]}>
              视频
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.tab}
            onPress={() => setCurrentScreen('service')}
          >
            <Icon 
              name="shield-checkmark" 
              size={28} 
              color={currentScreen === 'service' ? '#059669' : '#9CA3AF'} 
            />
            <Text style={[styles.tabLabel, currentScreen === 'service' && styles.tabLabelActive]}>
              管家
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.tab}
            onPress={() => setCurrentScreen('wellness')}
          >
            <Icon 
              name="person" 
              size={28} 
              color={currentScreen === 'wellness' ? '#059669' : '#9CA3AF'} 
            />
            <Text style={[styles.tabLabel, currentScreen === 'wellness' && styles.tabLabelActive]}>
              我的
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 模态框 */}
      <VoiceSettingModal />
      <MusicModal />
      <WeatherModal />
      <MedReminderModal />
      <HealthRecordModal />
      <FriendAddedModal />
      <PaymentModal />
      <FriendDetailModal />
      <CallModal />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  topBar: {
    backgroundColor: '#059669',
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topBarTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  content: {
    flex: 1,
  },
  screen: {
    flex: 1,
    padding: 24,
  },
  
  // 首页样式
  homeHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  homeTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 8,
  },
  homeSubtitle: {
    fontSize: 20,
    color: '#6B7280',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  gridItem: {
    width: '48%',
    marginBottom: 16,
  },
  gradientCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  cardEmoji: {
    fontSize: 40,
    lineHeight: 48,
    height: 48,
    textAlignVertical: 'center',
    marginBottom: 12,
  },
  cardIcon: {
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#FFF',
    opacity: 0.9,
    marginTop: 4,
  },
  balanceCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 2,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#059669',
  },
  rechargeButton: {
    backgroundColor: '#059669',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  rechargeButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },

  // Lumi 助手样式
  lumiHeader: {
    alignItems: 'center',
    marginBottom: 12,
  },
  lumiEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  lumiTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 4,
  },
  lumiSubtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  homeQuickBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 16,
    backgroundColor: '#FFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  homeQuickItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  homeQuickEmoji: {
    fontSize: 28,
  },
  homeQuickText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '600',
  },
  micButton: {
    backgroundColor: '#06b6d4',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  micButtonActive: {
    backgroundColor: '#ef4444',
  },
  emojiPanel: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#F9FAFB',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 8,
    maxHeight: 180,
  },
  emojiPanelItem: {
    width: '10%',
    alignItems: 'center',
    paddingVertical: 6,
  },
  emojiPanelText: {
    fontSize: 26,
  },
  emojiToggleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emojiToggleButtonActive: {
    backgroundColor: '#FDE68A',
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  emojiToggleText: {
    fontSize: 22,
  },
  asrPartialBubble: {
    opacity: 0.75,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  asrPartialHint: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
    fontStyle: 'italic',
  },
  chatCard: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#A5F3FC',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  friendsScreen: {
    flex: 1,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  chatCardFull: {
    flex: 1,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#A5F3FC',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  chatMessagesFull: {
    flex: 1,
    marginBottom: 12,
  },
  chatMessagesContent: {
    paddingBottom: 8,
  },
  quickActionsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  quickActionBarItem: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#A5F3FC',
  },
  quickActionBarEmoji: {
    fontSize: 30,
  },
  quickActionBarText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  chatMessages: {
    maxHeight: 384,
    marginBottom: 16,
  },
  messageRow: {
    marginBottom: 12,
  },
  userMessageRow: {
    alignItems: 'flex-end',
  },
  assistantMessageRow: {
    alignItems: 'flex-start',
  },
  messageContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    maxWidth: '80%',
  },
  messageBubble: {
    borderRadius: 16,
    padding: 16,
  },
  userBubble: {
    backgroundColor: '#06b6d4',
  },
  assistantBubble: {
    backgroundColor: '#F3F4F6',
  },
  messageText: {
    fontSize: 16,
  },
  userMessageText: {
    color: '#FFF',
  },
  assistantMessageText: {
    color: '#1F2937',
  },
  voiceIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    opacity: 0.75,
  },
  voiceText: {
    fontSize: 12,
    marginLeft: 4,
  },
  playButton: {
    marginTop: 8,
    marginLeft: 8,
    padding: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
  },
  typingBubble: {
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 16,
  },
  typingDots: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    backgroundColor: '#06b6d4',
    borderRadius: 4,
  },
  dot1: {},
  dot2: {},
  dot3: {},
  inputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  messageInput: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 18,
  },
  voiceMicButton: {
    backgroundColor: '#06b6d4',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  voiceMicButtonActive: {
    backgroundColor: '#ef4444',
  },
  sendButton: {
    backgroundColor: '#06b6d4',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
  },
  sendButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emojiButton: {
    backgroundColor: '#06b6d4',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  emojiButtonText: {
    fontSize: 22,
    lineHeight: 26,
  },
  callLumiButton: {
    backgroundColor: '#06b6d4',
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  callLumiButtonActive: {
    backgroundColor: '#facc15',
  },
  callLumiText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
  },
  tipsCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: '#FDE047',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  tipsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  tipsText: {
    fontSize: 16,
    color: '#374151',
    marginVertical: 2,
  },
  quickActionsCard: {
    backgroundColor: '#ECFEFF',
    borderWidth: 2,
    borderColor: '#A5F3FC',
    borderRadius: 12,
    padding: 20,
  },
  quickActionsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionItem: {
    width: '48%',
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#A5F3FC',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  quickActionEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },

  // 视频屏幕样式
  videoScreen: {
    flex: 1,
    backgroundColor: '#000',
  },
  videoContent: {
    flex: 1,
  },
  videoGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoEmoji: {
    fontSize: 120,
  },
  videoInfo: {
    position: 'absolute',
    bottom: 96,
    left: 0,
    right: 0,
    padding: 24,
  },
  videoTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 8,
  },
  videoAuthor: {
    fontSize: 18,
    color: '#FFF',
    opacity: 0.9,
    marginBottom: 16,
  },
  videoActions: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  videoActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  videoActionText: {
    color: '#FFF',
    fontSize: 18,
  },
  videoMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22c55e',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  verifiedText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  swipeHint: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  swipeArrow: {
    fontSize: 24,
    color: '#FFF',
  },
  swipeText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  videoHeader: {
    position: 'absolute',
    top: 24,
    left: 24,
    right: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  backText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  timeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timeText: {
    color: '#FFF',
    fontSize: 18,
  },
  videoSideActions: {
    position: 'absolute',
    right: 24,
    top: height / 2 - 100,
    gap: 24,
  },
  sideActionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 16,
    borderRadius: 25,
  },

  // 老友讲堂样式
  screenTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 24,
  },
  lectureHeader: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  lectureHeaderTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 8,
  },
  lectureHeaderSubtitle: {
    fontSize: 18,
    color: '#FFF',
    opacity: 0.9,
  },
  section: {
    marginBottom: 24,
  },
  courseCard: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  courseTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
  },
  studentsBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  studentsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  courseTeacher: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 8,
  },
  courseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  courseTime: {
    fontSize: 16,
    color: '#6B7280',
  },
  enrollButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 8,
  },
  enrollButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  teachCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: '#FDE047',
    borderRadius: 12,
    padding: 20,
  },
  teachTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  teachText: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 16,
  },
  applyTeachButton: {
    backgroundColor: '#facc15',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  applyTeachButtonText: {
    color: '#1F2937',
    fontSize: 18,
    fontWeight: 'bold',
  },

  // 拾光管家样式
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  serviceItem: {
    width: '48%',
    marginBottom: 16,
  },
  serviceGradient: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  serviceEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  serviceTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  myServicesCard: {
    backgroundColor: '#FAF5FF',
    borderWidth: 2,
    borderColor: '#DDD6FE',
    borderRadius: 12,
    padding: 20,
  },
  myServicesTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  serviceItemCard: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 16,
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  serviceDetails: {
    flex: 1,
  },
  serviceDetailTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  serviceDetailTime: {
    fontSize: 16,
    color: '#6B7280',
  },
  confirmedBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  confirmedText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#059669',
  },
  pendingBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pendingText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2563eb',
  },

  // 鹿鸣里社交样式
  nfcCard: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  nfcTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 12,
  },
  nfcSubtitle: {
    fontSize: 16,
    color: '#FFF',
    opacity: 0.9,
    marginBottom: 16,
  },
  nfcButton: {
    backgroundColor: '#FFF',
    paddingVertical: 20,
    borderRadius: 12,
  },
  nfcButtonActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  nfcButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f43f5e',
    textAlign: 'center',
  },
  friendCard: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#FECDD3',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  friendAvatar: {
    fontSize: 48,
    marginRight: 16,
  },
  friendInfo: {
    flex: 1,
  },
  friendNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  friendName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginRight: 8,
  },
  onlineDot: {
    width: 8,
    height: 8,
    backgroundColor: '#22c55e',
    borderRadius: 4,
  },
  friendMessage: {
    fontSize: 16,
    color: '#6B7280',
  },
  friendTime: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  activityHeader: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  activityHeaderTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 8,
  },
  activityHeaderSubtitle: {
    fontSize: 18,
    color: '#FFF',
    opacity: 0.9,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  viewAllButton: {
    fontSize: 16,
    color: '#f43f5e',
    fontWeight: 'bold',
  },
  activityCard: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#FECDD3',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  activityTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
  },
  participantsBadge: {
    backgroundColor: '#FCE7F3',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  participantsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#f43f5e',
  },
  activityDetail: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 4,
  },

  // 我的屏幕样式
  profileCard: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  profileAvatar: {
    fontSize: 56,
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  profileId: {
    fontSize: 16,
    color: '#FFF',
    opacity: 0.9,
  },
  profileStats: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  statLabel: {
    fontSize: 14,
    color: '#FFF',
    opacity: 0.9,
  },
  paymentCard: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 20,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  balanceAmountLarge: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#059669',
  },
  payButton: {
    backgroundColor: '#059669',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  payButtonText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  emergencyCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  emergencyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  emergencyText: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 12,
  },
  emergencyItem: {
    fontSize: 16,
    color: '#374151',
    marginVertical: 4,
  },
  emergencyButton: {
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  emergencyButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  settingsCard: {
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 20,
  },
  settingsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  settingItem: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  settingText: {
    fontSize: 18,
    color: '#1F2937',
  },
  settingArrow: {
    fontSize: 24,
    color: '#9CA3AF',
  },

  // 底部导航栏样式
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderTopWidth: 2,
    borderTopColor: '#E5E7EB',
    paddingBottom: Platform.OS === 'ios' ? 20 : 8,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  tabLabelActive: {
    color: '#059669',
  },
  lumiIcon: {
    fontSize: 22,
    lineHeight: 28,
    height: 28,
    textAlignVertical: 'center',
  },
  lumiIconInactive: {
    opacity: 0.6,
  },

  // 模态框样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successModal: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    maxWidth: 320,
  },
  successEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  successText: {
    fontSize: 18,
    color: '#6B7280',
  },
  breakReminderModal: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    maxWidth: 320,
  },
  breakReminderEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  breakReminderTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  breakReminderText: {
    fontSize: 18,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  breakReminderButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  continueButton: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#374151',
    fontSize: 18,
    fontWeight: 'bold',
  },
  restButton: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  restButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  paymentModal: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    maxWidth: 360,
    width: '100%',
  },
  paymentEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  paymentTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  paymentAmount: {
    fontSize: 20,
    color: '#6B7280',
    marginBottom: 24,
  },
  paymentWarning: {
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: '#FDE047',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    width: '100%',
  },
  paymentWarningText: {
    fontSize: 16,
    color: '#374151',
  },
  paymentButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  paymentCancelButton: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  paymentCancelText: {
    color: '#374151',
    fontSize: 20,
    fontWeight: 'bold',
  },
  paymentConfirmButton: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  paymentConfirmText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  friendDetailModal: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 24,
    maxWidth: 400,
    width: '100%',
  },
  friendDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  friendDetailInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  friendDetailAvatar: {
    fontSize: 48,
  },
  friendDetailNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  friendDetailName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  friendDetailStatus: {
    fontSize: 14,
    color: '#6B7280',
  },
  closeButton: {
    padding: 4,
  },
  closeButtonText: {
    fontSize: 32,
    color: '#9CA3AF',
  },
  friendActions: {
    gap: 16,
  },
  friendMessageCard: {
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
  },
  friendActionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  friendMessageInput: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 16,
    fontSize: 18,
    minHeight: 96,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  friendMessageButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  friendVoiceButton: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  friendVoiceButtonActive: {
    backgroundColor: '#ef4444',
  },
  friendVoiceButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
  },
  friendSendButton: {
    flex: 1,
    backgroundColor: '#f43f5e',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  friendSendButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  friendCallCard: {
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 16,
  },
  callButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  callButton: {
    flex: 1,
  },
  callButtonGradient: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  callButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
  },
  callScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
  },
  callInfo: {
    alignItems: 'center',
    marginBottom: 48,
  },
  callAvatar: {
    fontSize: 80,
    marginBottom: 24,
  },
  callName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 8,
  },
  callStatus: {
    fontSize: 20,
    color: '#FFF',
    opacity: 0.9,
  },
  callDuration: {
    fontSize: 18,
    color: '#FFF',
    opacity: 0.75,
    marginTop: 8,
  },
  callControls: {
    flexDirection: 'row',
    gap: 24,
  },
  callControl: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 24,
    borderRadius: 40,
  },
  endCallButton: {
    backgroundColor: '#ef4444',
    padding: 24,
    borderRadius: 40,
  },
  // 健康记录模态框样式
  healthModal: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    width: '92%',
    maxHeight: '80%',
  },
  healthModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  healthModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  healthField: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
  },
  healthFieldLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#059669',
    marginBottom: 6,
  },
  healthFieldValue: {
    fontSize: 18,
    color: '#1F2937',
    lineHeight: 26,
  },
  healthInput: {
    fontSize: 18,
    color: '#1F2937',
    borderWidth: 1.5,
    borderColor: '#34D399',
    borderRadius: 8,
    padding: 10,
    backgroundColor: '#FFF',
  },
  healthInputMultiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  healthModalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  healthEditButton: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  healthEditText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  healthCancelButton: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  healthCancelText: {
    color: '#374151',
    fontSize: 18,
    fontWeight: 'bold',
  },
  healthSaveButton: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  healthSaveText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // 用药提醒模态框样式
  medModal: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    width: '94%',
    maxHeight: '86%',
    flexShrink: 1,
  },
  medModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  medModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  medCard: {
    borderRadius: 14,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  medCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  medEmoji: {
    fontSize: 28,
  },
  medName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
  medDose: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  medCardBody: {
    backgroundColor: '#FAFAFA',
    padding: 14,
  },
  medRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 6,
  },
  medRowIcon: {
    fontSize: 20,
    width: 28,
  },
  medRowLabel: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  medRowValue: {
    fontSize: 17,
    color: '#1F2937',
    fontWeight: '500',
  },
  medDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 4,
  },
  medNoticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
  },
  medNoticeIcon: {
    fontSize: 16,
  },
  medNoticeText: {
    flex: 1,
    fontSize: 15,
    color: '#92400E',
    lineHeight: 22,
  },
  medFooterTip: {
    backgroundColor: '#F0FDF4',
    borderRadius: 10,
    padding: 14,
    marginBottom: 4,
  },
  medFooterText: {
    fontSize: 14,
    color: '#065F46',
    textAlign: 'center',
    lineHeight: 20,
  },
  medCloseButton: {
    backgroundColor: '#059669',
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  medCloseButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // 设置项：语音入口
  settingItemVoice: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  settingVoiceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  settingVoiceIcon: {
    fontSize: 28,
  },
  settingVoiceSub: {
    fontSize: 13,
    color: '#059669',
    marginTop: 2,
  },
  // 语音设置模态框
  voiceModal: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    width: '94%',
    maxHeight: '88%',
  },
  voiceModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  voiceModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  voiceModalDesc: {
    fontSize: 15,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 22,
  },
  voiceList: {
    maxHeight: 420,
  },
  voiceRegionHeader: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 8,
    marginTop: 4,
  },
  voiceRegionLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#374151',
    letterSpacing: 1,
  },
  voiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  voiceItemSelected: {
    borderColor: '#34D399',
    backgroundColor: '#ECFDF5',
  },
  voiceItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  voiceItemLeftSelected: {},
  voiceItemEmoji: {
    fontSize: 26,
  },
  voiceItemLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  voiceItemLabelSelected: {
    color: '#059669',
  },
  voiceGenderBadge: {
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  voiceGenderText: {
    fontSize: 12,
    color: '#6B7280',
  },
  voiceCheckCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#059669',
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceCheckMark: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  voicePoweredBy: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
    marginBottom: 4,
    alignItems: 'center',
  },
  voicePoweredByText: {
    fontSize: 13,
    color: '#1D4ED8',
    fontWeight: '600',
  },
  voicePoweredBySub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  voiceModalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  voiceCancelBtn: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  voiceCancelText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#374151',
  },
  voiceConfirmBtn: {
    flex: 2,
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  voiceConfirmText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#FFF',
  },
  // 音乐模态框样式
  musicModal: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    width: '94%',
    maxHeight: '82%',
  },
  musicModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  musicModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  musicList: {
    flexGrow: 0,
    maxHeight: 320,
  },
  musicEmpty: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  musicEmptyText: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  musicItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  musicItemActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#34D399',
  },
  musicCover: {
    width: 52,
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  musicCoverEmoji: {
    fontSize: 26,
  },
  musicInfo: {
    flex: 1,
  },
  musicTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  musicTitleActive: {
    color: '#059669',
  },
  musicArtist: {
    fontSize: 14,
    color: '#6B7280',
  },
  musicRight: {
    alignItems: 'center',
    gap: 6,
  },
  musicDuration: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  musicPlayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  musicPlayBtnActive: {
    backgroundColor: '#059669',
  },
  musicPlayBtnIcon: {
    fontSize: 14,
    color: '#374151',
  },
  musicNowPlaying: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 10,
    marginBottom: 4,
    gap: 8,
  },
  musicNowPlayingDot: {
    fontSize: 12,
  },
  musicNowPlayingText: {
    fontSize: 15,
    color: '#065F46',
    fontWeight: '600',
  },
  musicSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 14,
  },
  musicSearchInput: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 17,
    color: '#1F2937',
    backgroundColor: '#F9FAFB',
  },
  musicSearchBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  musicSearchBtnText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: 'bold',
  },
  // 天气模态框样式
  weatherModal: {
    backgroundColor: '#F0F9FF',
    borderRadius: 20,
    padding: 20,
    width: '95%',
    maxHeight: '90%',
  },
  weatherModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  weatherModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0C4A6E',
  },
  weatherTodayBanner: {
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  weatherCity: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    marginBottom: 4,
  },
  weatherTodayTemp: {
    fontSize: 52,
    fontWeight: 'bold',
    color: '#FFF',
    lineHeight: 60,
  },
  weatherTodayCond: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  weatherDate: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 6,
  },
  weatherSectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#0C4A6E',
    marginBottom: 10,
    marginTop: 4,
  },
  weatherSlots: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  weatherSlotCard: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  weatherSlotGrad: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  weatherSlotLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 2,
  },
  weatherSlotEmoji: {
    fontSize: 26,
    marginVertical: 4,
  },
  weatherSlotTemp: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
  weatherSlotBody: {
    padding: 8,
  },
  weatherSlotTime: {
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  weatherSlotCond: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '600',
    marginBottom: 2,
  },
  weatherSlotWind: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4,
  },
  weatherForecastCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  weatherForecastLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weatherForecastEmoji: {
    fontSize: 36,
  },
  weatherForecastLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  weatherForecastDate: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  weatherForecastRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  weatherForecastCond: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '600',
  },
  weatherForecastTemp: {
    fontSize: 16,
    color: '#0369A1',
    fontWeight: 'bold',
  },
  weatherRainBadge: {
    backgroundColor: '#DBEAFE',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  weatherRainText: {
    fontSize: 12,
    color: '#1D4ED8',
  },
  weatherCloseButton: {
    backgroundColor: '#0369A1',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  weatherCloseButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default ReglowApp;
