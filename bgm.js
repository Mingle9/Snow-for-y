// ============================================================
// 🎵 原生硬件 <audio> 零冲突背景音乐引擎（AirPods / iOS 静音键 / 微信 WKWebView 100% 稳定）
// - 彻底避免 iOS WKWebView 的 <audio src="blob:..."> 断流 Bug，以及 Web Audio 90MB 解码内存峰值/蓝牙路由切换
// - 利用 fetch 预热浏览器本地 HTTP 磁盘缓存，随后交由原生 <audio> 硬件低功耗解码播放，不断音不卡顿
// ============================================================

export class ChristmasBGM {
  constructor({ customAudioUrl = './assets/bgm.mp3', volume = 0.78 } = {}) {
    this.customAudioUrl = customAudioUrl;
    this.volume = volume;
    this.isPlaying = false;
    this.wantPlay = false;
    this.muted = false;
    this.preloaded = false;
    this.audioEl = null;

    if (this.customAudioUrl) {
      const existing = typeof document !== 'undefined' ? document.getElementById('bgm-audio') : null;
      this.audioEl = existing || new Audio(this.customAudioUrl);
      this.audioEl.loop = true;
      this.audioEl.preload = 'auto';
      this.audioEl.volume = this.volume;
      this.audioEl.setAttribute('playsinline', '');
      this.audioEl.setAttribute('webkit-playsinline', '');
      this.audioEl.setAttribute('x5-playsinline', '');

      const resumeIfNeeded = () => {
        if (!this.wantPlay || this.muted || !this.audioEl) return;
        if (this.audioEl.paused) {
          this.audioEl.play().catch(() => {});
        }
      };

      this.audioEl.addEventListener('canplaythrough', () => {
        this.preloaded = true;
      });
      this.audioEl.addEventListener('playing', () => {
        this.isPlaying = true;
        this.preloaded = true;
      });
      this.audioEl.addEventListener('stalled', resumeIfNeeded);
      this.audioEl.addEventListener('suspend', () => {
        if (this.wantPlay && !this.muted && this.audioEl && this.audioEl.paused) {
          resumeIfNeeded();
        }
      });

      document.addEventListener('WeixinJSBridgeReady', resumeIfNeeded, false);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) resumeIfNeeded();
      });

      // 用普通 fetch 预热本地 HTTP 磁盘缓存（不构造 blob:、不做 Web Audio 巨量 PCM 解码）
      this._warmHttpCache(0);
    }
  }

  _warmHttpCache(retry = 0) {
    if (typeof fetch !== 'function') return;
    fetch(this.customAudioUrl, { cache: 'force-cache' })
      .catch(() => fetch(this.customAudioUrl))
      .then((res) => {
        if (!res || !res.ok) throw new Error('fetch failed');
        return res.arrayBuffer();
      })
      .then(() => {
        this.preloaded = true;
        // 缓存预热完成后，如用户尚未开始播放，轻触一次 load() 让原生 <audio> 直接命中本地缓存
        if (this.audioEl && !this.wantPlay && !this.isPlaying && this.audioEl.readyState < 2) {
          try {
            this.audioEl.load();
          } catch (_) {}
        }
      })
      .catch(() => {
        if (retry < 1) {
          setTimeout(() => this._warmHttpCache(retry + 1), 900);
        }
      });
  }

  start(onStarted) {
    let fired = false;
    const fireOnce = () => {
      if (fired) return;
      fired = true;
      if (typeof onStarted === 'function') onStarted();
    };

    if (!this.audioEl) {
      fireOnce();
      return false;
    }

    if (this.wantPlay && !this.audioEl.paused) {
      fireOnce();
      return false;
    }

    this.wantPlay = true;
    this.audioEl.muted = this.muted;
    this.audioEl.volume = this.volume;

    if (typeof onStarted === 'function') {
      if (this.preloaded || this.audioEl.readyState >= 2) {
        fireOnce();
      } else {
        this.audioEl.addEventListener('playing', fireOnce, { once: true });
        setTimeout(fireOnce, 1200);
      }
    }

    const p = this.audioEl.play();
    this.isPlaying = true;
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        this.isPlaying = false;
        fireOnce();
      });
    }
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.audioEl) {
      this.audioEl.muted = this.muted;
      if (!this.muted && this.wantPlay && this.audioEl.paused) {
        this.audioEl.play().catch(() => {});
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
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }
}
