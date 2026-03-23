/**
 * AliyunTTSService.ts
 * 阿里云 NLS 语音合成服务封装
 *
 * 依赖安装：
 *   npm install react-native-sound
 *   npx react-native link react-native-sound
 *
 * 阿里云控制台配置步骤：
 *   1. 开通「智能语音交互」服务：https://nls-portal.console.aliyun.com
 *   2. 创建项目，获取 AppKey
 *   3. 创建 RAM 子账号，获取 AccessKeyId / AccessKeySecret
 *   4. 在服务端（或 CloudFunction）用 AccessKey 换取临时 Token，
 *      返回给 App 使用（Token 有效期 24h，建议每 12h 刷新一次）
 *   5. 将 ALIYUN_APP_KEY 和获取到的 token 填入下方常量
 *
 * ⚠️  AccessKeyId/Secret 不可写入客户端代码，需走服务端换 Token 流程
 */

import Sound from 'react-native-sound';
import RNFS from 'react-native-fs';

// ─── 项目配置（替换为你的真实值）────────────────────────────────────────────
const ALIYUN_APP_KEY = 'Okd2PXpRcYg40owl';          // 阿里云 NLS 项目 AppKey
const ALIYUN_NLS_URL =
  'https://nls-gateway.cn-shanghai.aliyuncs.com/stream/v1/tts';

// Token 由服务端动态下发，此处暂存（实际项目应通过接口刷新）
let _nlsToken = 'c82abee36c7d4b62875c77656cfc283a';

/** 设置最新 Token（服务端下发后调用此方法更新） */
export function setNlsToken(token: string) {
  _nlsToken = token;
}
// ────────────────────────────────────────────────────────────────────────────

/** 支持的方言语音列表 */
export interface DialectVoice {
  id: string;          // 阿里云 voice 参数值
  label: string;       // 显示名称
  region: string;      // 地域标签
  gender: '女' | '男';
  emoji: string;
  sampleRate: number;
  needsEnable?: boolean; // 是否需要在控制台单独开通
}

export const DIALECT_VOICES: DialectVoice[] = [
  // ── 普通话（标准 NLS，直接可用）────────────────────────────
  {
    id: 'xiaoyun',
    label: '晓云（普通话·女·标准）',
    region: '标准普通话',
    gender: '女',
    emoji: '🗣️',
    sampleRate: 16000,
  },
  {
    id: 'xiaogang',
    label: '小刚（普通话·男·标准）',
    region: '标准普通话',
    gender: '男',
    emoji: '🗣️',
    sampleRate: 16000,
  },
  {
    id: 'sijia',
    label: '思佳（普通话·女·温柔）',
    region: '标准普通话',
    gender: '女',
    emoji: '💬',
    sampleRate: 16000,
  },
  {
    id: 'siyue',
    label: '思悦（普通话·女·甜美）',
    region: '标准普通话',
    gender: '女',
    emoji: '🌸',
    sampleRate: 16000,
  },
  {
    id: 'aijia',
    label: '爱佳（普通话·女·亲切）',
    region: '标准普通话',
    gender: '女',
    emoji: '😊',
    sampleRate: 16000,
  },
  {
    id: 'aicheng',
    label: '爱诚（普通话·男·沉稳）',
    region: '标准普通话',
    gender: '男',
    emoji: '👨',
    sampleRate: 16000,
  },
  // ── 方言（需在阿里云控制台单独开通「方言合成」服务后方可使用）──
  {
    id: 'guijia',
    label: '桂佳（粤语·女）⚙️需开通',
    region: '粤语',
    gender: '女',
    emoji: '🌺',
    sampleRate: 16000,
    needsEnable: true,
  },
  {
    id: 'sijia_sichuan',
    label: '思佳（四川话·女）⚙️需开通',
    region: '四川话',
    gender: '女',
    emoji: '🌶️',
    sampleRate: 16000,
    needsEnable: true,
  },
  {
    id: 'xiaomei',
    label: '小梅（闽南语·女）⚙️需开通',
    region: '闽南语',
    gender: '女',
    emoji: '🌊',
    sampleRate: 16000,
    needsEnable: true,
  },
  {
    id: 'shanshan',
    label: '珊珊（上海话·女）⚙️需开通',
    region: '上海话',
    gender: '女',
    emoji: '🏙️',
    sampleRate: 16000,
    needsEnable: true,
  },
];

/** 默认语音 */
export const DEFAULT_VOICE = DIALECT_VOICES[0];

// 当前播放实例（避免多段音频重叠）
let _currentSound: Sound | null = null;

/** 停止当前播放 */
export function stopSpeaking() {
  if (_currentSound) {
    _currentSound.stop(() => _currentSound?.release());
    _currentSound = null;
  }
}

/**
 * 调用阿里云 NLS HTTP TTS 接口，将文字转为 MP3 并播放
 * @param text      要合成的文字
 * @param voice     语音 ID（来自 DIALECT_VOICES[n].id）
 * @param onStart   开始播放回调
 * @param onFinish  播放结束回调
 */
export async function speakWithAliyun(
  text: string,
  voice: DialectVoice,
  onStart?: () => void,
  onFinish?: () => void,
): Promise<void> {
  // 方言语音未开通时，直接提示用户，不发请求
  if (voice.needsEnable) {
    throw new Error(
      `「${voice.region}」方言语音需要在阿里云控制台单独开通「方言合成」服务后方可使用，请先切换为普通话语音。`
    );
  }

  // 停止上一段
  stopSpeaking();

  // 构建请求体
  const payload = {
    appkey: ALIYUN_APP_KEY,
    token: _nlsToken,
    text,
    format: 'mp3',
    voice: voice.id,
    volume: 80,         // 音量 0~100
    speech_rate: -150,  // 语速：-500（慢）~ 500（快），老年友好适当放慢
    pitch_rate: 0,      // 音调 -500 ~ 500
    sample_rate: voice.sampleRate,
  };

  // 发起请求
  const response = await fetch(ALIYUN_NLS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-NLS-Token': _nlsToken,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`NLS TTS 请求失败 [${response.status}]: ${errText}`);
  }

  // 将音频流写入临时文件
  const audioBlob = await response.arrayBuffer();
  const tmpPath = `${RNFS.CachesDirectoryPath}/lumi_tts_${Date.now()}.mp3`;
  await RNFS.writeFile(tmpPath, _arrayBufferToBase64(audioBlob), 'base64');

  // 播放
  return new Promise((resolve, reject) => {
    Sound.setCategory('Playback');
    const sound = new Sound(tmpPath, '', (err) => {
      if (err) {
        reject(err);
        return;
      }
      _currentSound = sound;
      onStart?.();
      sound.play((success) => {
        sound.release();
        _currentSound = null;
        // 清理临时文件
        RNFS.unlink(tmpPath).catch(() => {});
        if (success) {
          onFinish?.();
          resolve();
        } else {
          reject(new Error('音频播放失败'));
        }
      });
    });
  });
}

/** ArrayBuffer → Base64 辅助（纯 JS 实现，兼容 Hermes 引擎） */
function _arrayBufferToBase64(buffer: ArrayBuffer): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const bytes = new Uint8Array(buffer);
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    result += chars[b0 >> 2];
    result += chars[((b0 & 3) << 4) | (b1 >> 4)];
    result += i + 1 < bytes.length ? chars[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    result += i + 2 < bytes.length ? chars[b2 & 63] : '=';
  }
  return result;
}
