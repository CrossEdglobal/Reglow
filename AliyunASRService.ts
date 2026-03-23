/**
 * AliyunASRService.ts — 调试版（含详细日志）
 */

import AudioRecord from 'react-native-audio-record';
import { PermissionsAndroid, Platform } from 'react-native';

const ALIYUN_APP_KEY = 'Okd2PXpRcYg40owl';
let _nlsToken    = 'c82abee36c7d4b62875c77656cfc283a';
const NLS_WS_URL = 'wss://nls-gateway.cn-shanghai.aliyuncs.com/ws/v1';

export function setAsrToken(token: string) { _nlsToken = token; }

let _ws:       WebSocket | null = null;
let _taskId    = '';
let _isStarted = false;
let _audioSub: any = null;
let _chunkCount = 0;  // 统计发出的音频块数量

let _onPartial: ((text: string) => void) | null = null;
let _onFinal:   ((text: string) => void) | null = null;
let _onError:   ((msg: string)  => void) | null = null;
let _onStop:    (() => void)             | null = null;

function _uuid(): string {
  return 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16));
}

async function _requestPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    { title: '麦克风权限', message: 'Lumi 需要麦克风权限', buttonPositive: '允许', buttonNegative: '拒绝' },
  );
  const ok = result === PermissionsAndroid.RESULTS.GRANTED;
  console.log('[ASR] 麦克风权限:', ok ? '✅ 已授权' : '❌ 被拒绝');
  return ok;
}

function _base64ToArrayBuffer(base64: string): ArrayBuffer {
  const chars  = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) lookup[chars.charCodeAt(i)] = i;
  const stripped = base64.replace(/=+$/, '');
  const len = stripped.length;
  const bufLen = (len * 3) >> 2;
  const buf = new Uint8Array(bufLen);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const a = lookup[stripped.charCodeAt(i)];
    const b = lookup[stripped.charCodeAt(i + 1)];
    const c = lookup[stripped.charCodeAt(i + 2)] ?? 0;
    const d = lookup[stripped.charCodeAt(i + 3)] ?? 0;
    buf[p++] = (a << 2) | (b >> 4);
    if (p < bufLen) buf[p++] = ((b & 0x0f) << 4) | (c >> 2);
    if (p < bufLen) buf[p++] = ((c & 0x03) << 6) | d;
  }
  return buf.buffer;
}

export async function startASR(
  onPartial: (text: string) => void,
  onFinal:   (text: string) => void,
  onError:   (msg: string)  => void,
  onStop:    () => void,
): Promise<void> {
  console.log('[ASR] ▶ startASR 调用');
  if (_isStarted) { console.log('[ASR] 已在运行，先停止'); await stopASR(); }

  const ok = await _requestPermission();
  if (!ok) { onError('未获得麦克风权限'); return; }

  _onPartial = onPartial; _onFinal = onFinal; _onError = onError; _onStop = onStop;
  _taskId = _uuid();
  _chunkCount = 0;

  // 1. WebSocket
  const wsUrl = `${NLS_WS_URL}?token=${_nlsToken}`;
  console.log('[ASR] 连接 WebSocket:', wsUrl.slice(0, 60) + '...');
  _ws = new WebSocket(wsUrl);
  _ws.binaryType = 'arraybuffer';

  _ws.onopen = () => {
    console.log('[ASR] ✅ WebSocket 已连接，发送 StartTranscription');
    _ws?.send(JSON.stringify({
      header: {
        message_id: _uuid(), task_id: _taskId,
        namespace: 'SpeechTranscriber', name: 'StartTranscription',
        appkey: ALIYUN_APP_KEY,
      },
      payload: {
        format: 'pcm', sample_rate: 16000,
        enable_intermediate_result: true,
        enable_punctuation_prediction: true,
        enable_inverse_text_normalization: true,
      },
    }));
  };

  _ws.onmessage = (e) => {
    console.log('[ASR] ← 收到消息:', e.data);
    try {
      const msg  = JSON.parse(e.data as string);
      const name = msg?.header?.name ?? '';
      const status = msg?.header?.status ?? 0;
      console.log('[ASR] 消息类型:', name, '状态码:', status);

      switch (name) {
        case 'TranscriptionStarted':
          console.log('[ASR] ✅ TranscriptionStarted，开始录音');
          _isStarted = true;
          _startCapture();
          break;
        case 'TranscriptionResultChanged':
          console.log('[ASR] 中间结果:', msg?.payload?.result);
          _onPartial?.(msg?.payload?.result ?? '');
          break;
        case 'SentenceEnd':
          console.log('[ASR] 句子结束:', msg?.payload?.result);
          _onFinal?.(msg?.payload?.result ?? '');
          break;
        case 'TranscriptionCompleted':
          console.log('[ASR] 识别完成');
          _cleanup(); _onStop?.();
          break;
        case 'TaskFailed':
          console.log('[ASR] ❌ TaskFailed:', msg?.header?.status_message);
          _cleanup(); _onError?.(msg?.header?.status_message ?? '识别失败');
          break;
        default:
          console.log('[ASR] 未知消息类型:', name);
      }
    } catch (err) {
      console.log('[ASR] 解析消息失败:', err);
    }
  };

  _ws.onerror = (e: any) => {
    console.log('[ASR] ❌ WebSocket 错误:', JSON.stringify(e));
    _cleanup(); _onError?.('WebSocket 连接失败');
  };

  _ws.onclose = (e: any) => {
    console.log('[ASR] WebSocket 关闭, code:', e?.code, 'reason:', e?.reason);
    if (_isStarted) { _cleanup(); _onStop?.(); }
  };
}

export async function stopASR(): Promise<void> {
  console.log('[ASR] ⏹ stopASR 调用，共发送音频块:', _chunkCount);
  if (!_ws) { console.log('[ASR] WS 为空，跳过'); return; }
  _stopCapture();
  if (_ws.readyState === WebSocket.OPEN) {
    console.log('[ASR] 发送 StopTranscription');
    _ws.send(JSON.stringify({
      header: {
        message_id: _uuid(), task_id: _taskId,
        namespace: 'SpeechTranscriber', name: 'StopTranscription',
        appkey: ALIYUN_APP_KEY,
      },
    }));
  } else {
    console.log('[ASR] WS 已关闭 (readyState:', _ws.readyState, ')，直接清理');
    _cleanup();
  }
}

function _startCapture() {
  console.log('[ASR] 初始化 AudioRecord...');
  AudioRecord.init({
    sampleRate: 16000, channels: 1, bitsPerSample: 16,
    audioSource: 6,
  });

  console.log('[ASR] 注册 data 事件...');
  _audioSub = AudioRecord.on('data', (chunk: string) => {
    _chunkCount++;
    if (_chunkCount === 1 || _chunkCount % 50 === 0) {
      console.log('[ASR] 音频块 #' + _chunkCount + ' 长度:', chunk?.length, 'WS状态:', _ws?.readyState);
    }
    if (_ws?.readyState === WebSocket.OPEN) {
      try { _ws.send(_base64ToArrayBuffer(chunk)); } catch (err) {
        console.log('[ASR] 发送音频失败:', err);
      }
    }
  });

  console.log('[ASR] AudioRecord.start()...');
  AudioRecord.start();
  console.log('[ASR] ✅ 录音已启动，等待音频数据...');
}

function _stopCapture() {
  console.log('[ASR] 停止录音');
  try { AudioRecord.stop(); } catch (_) {}
  if (_audioSub?.remove) _audioSub.remove();
  _audioSub = null;
}

function _cleanup() {
  console.log('[ASR] cleanup');
  _isStarted = false;
  _stopCapture();
  try { _ws?.close(); } catch (_) {}
  _ws = null;
}
