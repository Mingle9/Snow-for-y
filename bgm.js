// ============================================================
// 🎵 纯净背景音乐引擎（RAM 预加载零延迟出声 + 同步解锁微信/iOS 播放 + 弱网自动兜底）
// ============================================================

export class ChristmasBGM {
  constructor({ customAudioUrl = './assets/bgm.mp3', volume = 0.78 } = {}) {
    this.customAudioUrl = customAudioUrl;
    this.volume = volume;
    this.isPlaying = false;
    this.wantPlay = false;
    this.muted = false;
    this.preloaded = false;
    this.blobUrl = null;
    this.audioEl = null;

    if (this.customAudioUrl) {
      this.audioEl = new Audio();
      this.audioEl.loop = true;
      this.audioEl.preload = 'auto';
      this.audioEl.volume = 0.55;
      this.audioEl.setAttribute('playsinline', '');
      this.audioEl.setAttribute('webkit-playsinline', '');
      this.audioEl.setAttribute('x5-playsinline', '');
      this.audioEl.src = this.customAudioUrl;

      const tryResume = () => {
        if (!this.wantPlay || this.muted || !this.audioEl) return;
        if (this.audioEl.paused) {
          const p = this.audioEl.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              this.isPlaying = true;
              this._fadeVolumeTo(this.volume, 360);
            }).catch(() => {});
          }
        }
      };

      // Blob 异常时自动回退到直连流式音频
      this.audioEl.addEventListener('error', () => {
        if (this.blobUrl && this.audioEl.src === this.blobUrl) {
          this.audioEl.src = this.customAudioUrl;
          this.audioEl.load();
          if (this.wantPlay) tryResume();
        }
      });

      this.audioEl.addEventListener('canplay', () => {
        this.preloaded = true;
        tryResume();
      });
      this.audioEl.addEventListener('playing', () => {
        this.isPlaying = true;
        this.preloaded = true;
      });

      // 微信内置浏览器音频预就绪钩子
      document.addEventListener('WeixinJSBridgeReady', tryResume, false);
      window.addEventListener('pointerdown', tryResume, { passive: true });
      window.addEventListener('touchend', tryResume, { passive: true });

      // 关键：用 fetch 绕过 iOS/微信 忽略 <audio preload="auto"> 的限制，提前把音频拉进内存
      this._prefetchIntoMemory();
    }
  }

  _prefetchIntoMemory() {
    if (typeof fetch !== 'function' || typeof URL === 'undefined' || !URL.createObjectURL) return;
    fetch(this.customAudioUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (!this.audioEl) return;
        // 如果用户已经开始播放流式音频，不再中途切源避免卡顿
        if (this.wantPlay || this.isPlaying) {
          this.preloaded = true;
          return;
        }
        const mp3Blob = blob.type ? blob : new Blob([blob], { type: 'audio/mpeg' });
        this.blobUrl = URL.createObjectURL(mp3Blob);
        this.audioEl.src = this.blobUrl;
        this.audioEl.load();
        this.preloaded = true;
      })
      .catch(() => {
        // 静默回退到默认流式加载
      });
  }

  start(onStarted) {
    if (!this.audioEl) {
      if (typeof onStarted === 'function') onStarted();
      return false;
    }
    this.wantPlay = true;
    if (this.isPlaying && !this.audioEl.paused) {
      if (typeof onStarted === 'function') onStarted();
      return false;
    }

    let fired = false;
    const fireOnce = () => {
      if (fired) return;
      fired = true;
      if (typeof onStarted === 'function') onStarted();
    };

    if (typeof onStarted === 'function') {
      if (this.preloaded || this.audioEl.readyState >= 2) {
        // 已在内存或已就绪：零延迟直接同步开演
        fireOnce();
      } else {
        // 极端兜底：等音频真正发声再启动写字，最多等 1.4s 保证音画卡点不跑偏
        this.audioEl.addEventListener('playing', fireOnce, { once: true });
        setTimeout(fireOnce, 1400);
      }
    }

    this.audioEl.volume = 0.55;
    const p = this.audioEl.play();
    this.isPlaying = true;
    this._fadeVolumeTo(this.volume, 360);
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        this.isPlaying = false;
        fireOnce();
      });
    }
    return true;
  }

  _fadeVolumeTo(target, durationMs = 1000) {
    if (!this.audioEl) return;
    const startVol = this.audioEl.volume;
    const startTime = performance.now();
    const tick = (now) => {
      if (!this.isPlaying) return;
      const t = Math.min(1, (now - startTime) / durationMs);
      this.audioEl.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  toggleMute() {
    if (!this.audioEl) return this.muted;
    this.muted = !this.muted;
    this.audioEl.muted = this.muted;
    if (!this.muted && this.audioEl.paused) {
      this.audioEl.play().catch(() => {});
      this.isPlaying = true;
    }
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  stop() {
    this.isPlaying = false;
    if (this.audioEl) this.audioEl.pause();
  }
}
