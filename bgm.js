// ============================================================
// 🎵 纯净背景音乐引擎（无任何点击音效，同步解锁微信/iOS 播放）
// ============================================================

export class ChristmasBGM {
  constructor({ customAudioUrl = './assets/bgm.mp3', volume = 0.72 } = {}) {
    this.customAudioUrl = customAudioUrl;
    this.volume = volume;
    this.isPlaying = false;
    this.muted = false;
    this.audioEl = null;

    if (this.customAudioUrl) {
      this.audioEl = new Audio(this.customAudioUrl);
      this.audioEl.loop = true;
      this.audioEl.preload = 'auto';
      this.audioEl.volume = 0.05;
      this.audioEl.setAttribute('playsinline', '');
      this.audioEl.setAttribute('webkit-playsinline', '');
      this.audioEl.setAttribute('x5-playsinline', '');

      // 微信内置浏览器音频预就绪钩子，确保首次轻触零延迟播放
      document.addEventListener(
        'WeixinJSBridgeReady',
        () => {
          if (this.isPlaying && this.audioEl.paused) {
            this.audioEl.play().catch(() => {});
          }
        },
        false
      );
    }
  }

  start() {
    if (this.isPlaying || !this.audioEl) return false;
    const p = this.audioEl.play();
    this.isPlaying = true;
    this._fadeVolumeTo(this.volume, 1100);
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        this.isPlaying = false;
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
