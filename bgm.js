// ============================================================
// 🎵 零卡顿纯净背景音乐引擎（Web Audio API 硬件独立音频线程 + iOS 静音键兼容 + 纯净直连兜底）
// - 彻底弃用 iOS WKWebView 易断流的 <audio src="blob:...">
// - 提前 fetch 并后台解码为 PCM 内存缓冲，点击瞬间 0ms 开唱、全片不断音不卡顿
// ============================================================

// 极小 0.05s 静音 WAV，用于在点击手势内激活老版 iOS 媒体播放通道（无视侧边静音键）
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export class ChristmasBGM {
  constructor({ customAudioUrl = './assets/bgm.mp3', volume = 0.78 } = {}) {
    this.customAudioUrl = customAudioUrl;
    this.volume = volume;
    this.isPlaying = false;
    this.wantPlay = false;
    this.muted = false;
    this.preloaded = false;

    this.rawArrayBuffer = null;
    this.decodedBuffer = null;
    this.decodePromise = null;

    this.audioCtx = null;
    this.gainNode = null;
    this.sourceNode = null;
    this.fallbackAudio = null;
    this.usingFallback = false;

    if (this.customAudioUrl) {
      this._prefetchArrayBuffer(0);

      // 微信回到前台或桥接就绪时自动恢复被中断的硬件音频上下文
      const resumeIfNeeded = () => {
        if (!this.wantPlay || this.muted) return;
        if (this.audioCtx && (this.audioCtx.state === 'suspended' || this.audioCtx.state === 'interrupted')) {
          this.audioCtx.resume().catch(() => {});
        }
        if (this.usingFallback && this.fallbackAudio && this.fallbackAudio.paused) {
          this.fallbackAudio.play().catch(() => {});
        }
      };

      document.addEventListener('WeixinJSBridgeReady', resumeIfNeeded, false);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) resumeIfNeeded();
      });
    }
  }

  _ensureAudioContext() {
    if (this.audioCtx) return this.audioCtx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this.audioCtx = new AC();
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = 0.48;
      this.gainNode.connect(this.audioCtx.destination);
    } catch (_) {
      this.audioCtx = null;
    }
    return this.audioCtx;
  }

  _prefetchArrayBuffer(retry = 0) {
    if (typeof fetch !== 'function') return;
    const url = retry > 0 ? `${this.customAudioUrl}?r=${retry}` : this.customAudioUrl;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        this.rawArrayBuffer = buf;
        this.preloaded = true;
        // 提前在后台完成硬件解码，点击时真正 0ms 秒响
        const ctx = this._ensureAudioContext();
        if (ctx) {
          this._decodeOnce(ctx);
        }
      })
      .catch(() => {
        if (retry < 2) {
          setTimeout(() => this._prefetchArrayBuffer(retry + 1), 800 * (retry + 1));
        }
      });
  }

  _decodeOnce(ctx) {
    if (this.decodedBuffer) return Promise.resolve(this.decodedBuffer);
    if (this.decodePromise) return this.decodePromise;
    if (!this.rawArrayBuffer || !ctx) return Promise.resolve(null);

    const copy = this.rawArrayBuffer.slice(0);
    this.decodePromise = new Promise((resolve) => {
      try {
        const ret = ctx.decodeAudioData(
          copy,
          (decoded) => {
            this.decodedBuffer = decoded;
            resolve(decoded);
          },
          () => resolve(null)
        );
        if (ret && typeof ret.then === 'function') {
          ret
            .then((decoded) => {
              this.decodedBuffer = decoded;
              resolve(decoded);
            })
            .catch(() => resolve(null));
        }
      } catch (_) {
        resolve(null);
      }
    });
    return this.decodePromise;
  }

  _kickSilentChannel() {
    try {
      if (navigator.audioSession && 'type' in navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch (_) {}
    try {
      const kicker = new Audio(SILENT_WAV_DATA_URI);
      kicker.setAttribute('playsinline', '');
      kicker.setAttribute('webkit-playsinline', '');
      kicker.play().catch(() => {});
    } catch (_) {}
  }

  _startBufferNode(decoded, fireOnce) {
    if (!this.audioCtx || !this.gainNode || !decoded) {
      this._startFallbackStreaming(fireOnce);
      return;
    }
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
      } catch (_) {}
      this.sourceNode = null;
    }

    const src = this.audioCtx.createBufferSource();
    src.buffer = decoded;
    src.loop = true;
    src.connect(this.gainNode);

    const now = this.audioCtx.currentTime;
    const targetGain = this.muted ? 0 : this.volume;
    this.gainNode.gain.cancelScheduledValues(now);
    this.gainNode.gain.setValueAtTime(this.muted ? 0 : Math.min(0.48, targetGain), now);
    this.gainNode.gain.linearRampToValueAtTime(targetGain, now + 0.35);

    src.start(0);
    this.sourceNode = src;
    this.isPlaying = true;
    this.usingFallback = false;
    fireOnce();
  }

  _startFallbackStreaming(fireOnce) {
    if (!this.fallbackAudio) {
      const el = new Audio(this.customAudioUrl);
      el.loop = true;
      el.preload = 'auto';
      el.volume = this.muted ? 0 : this.volume;
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.setAttribute('x5-playsinline', '');
      this.fallbackAudio = el;
    }
    this.usingFallback = true;
    this.fallbackAudio.muted = this.muted;
    this.fallbackAudio.addEventListener('playing', fireOnce, { once: true });
    setTimeout(fireOnce, 1200);
    const p = this.fallbackAudio.play();
    this.isPlaying = true;
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        this.isPlaying = false;
        fireOnce();
      });
    }
  }

  start(onStarted) {
    let fired = false;
    const fireOnce = () => {
      if (fired) return;
      fired = true;
      if (typeof onStarted === 'function') onStarted();
    };

    if (!this.customAudioUrl) {
      fireOnce();
      return false;
    }

    if (this.wantPlay || this.isPlaying) {
      if (this.audioCtx && this.audioCtx.state !== 'running' && !this.muted) {
        this.audioCtx.resume().catch(() => {});
      }
      fireOnce();
      return false;
    }
    this.wantPlay = true;

    // 必须在点击手势同步栈内激活 iOS 媒体会话并 resume AudioContext
    this._kickSilentChannel();
    const ctx = this._ensureAudioContext();
    if (ctx && ctx.state !== 'running') {
      ctx.resume().catch(() => {});
    }

    if (ctx && this.decodedBuffer) {
      this._startBufferNode(this.decodedBuffer, fireOnce);
      return true;
    }

    if (ctx && this.rawArrayBuffer) {
      this._decodeOnce(ctx).then((decoded) => {
        if (!this.wantPlay) return;
        if (decoded) {
          if (ctx.state !== 'running') ctx.resume().catch(() => {});
          this._startBufferNode(decoded, fireOnce);
        } else {
          this._startFallbackStreaming(fireOnce);
        }
      });
      return true;
    }

    // 若极端慢网下 fetch 尚未完成，直接使用纯净 URL 流式播放（绝不用 blob:）
    this._startFallbackStreaming(fireOnce);
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.audioCtx && this.gainNode && !this.usingFallback) {
      if (!this.muted && this.audioCtx.state !== 'running') {
        this.audioCtx.resume().catch(() => {});
      }
      const now = this.audioCtx.currentTime;
      this.gainNode.gain.cancelScheduledValues(now);
      this.gainNode.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, 0.05);
    }
    if (this.fallbackAudio) {
      this.fallbackAudio.muted = this.muted;
      if (!this.muted && this.usingFallback && this.fallbackAudio.paused) {
        this.fallbackAudio.play().catch(() => {});
        this.isPlaying = true;
      }
    }
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  stop() {
    this.wantPlay = false;
    this.isPlaying = false;
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
      } catch (_) {}
      this.sourceNode = null;
    }
    if (this.fallbackAudio) {
      this.fallbackAudio.pause();
    }
  }
}
