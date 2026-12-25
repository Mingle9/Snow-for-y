// ============================================================
// 🎵 纯净背景音乐引擎（无任何点击音效，同步解锁微信/iOS 播放）
// ============================================================

export class ChristmasBGM {
  constructor({ customAudioUrl = './assets/bgm.mp3', volume = 0.72 } = {}) {
    this.customAudioUrl = customAudioUrl;
    this.volume = volume;
    this.isPlaying = false;
    this.wantPlay = false;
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

      const tryResume = () => {
        if (!this.wantPlay || this.muted || !this.audioEl) return;
        if (this.audioEl.paused) {
          const p = this.audioEl.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              this.isPlaying = true;
              this._fadeVolumeTo(this.volume, 1000);
            }).catch(() => {});
          }
        }
      };

      // 慢网/免梯环境下音频缓冲就绪后自动续播，绝不丢声音
      this.audioEl.addEventListener('canplay', tryResume);
      this.audioEl.addEventListener('playing', () => {
        this.isPlaying = true;
      });

      // 微信内置浏览器音频预就绪钩子，确保首次轻触零延迟播放
      document.addEventListener('WeixinJSBridgeReady', tryResume, false);
      // 若首次点击时音频尚未缓冲完导致被拦截，后续任意轻触自动补播一次
      window.addEventListener('pointerdown', tryResume, { passive: true });
      window.addEventListener('touchend', tryResume, { passive: true });
    }
  }

  start() {
    if (!this.audioEl) return false;
    this.wantPlay = true;
    if (this.isPlaying && !this.audioEl.paused) return false;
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
