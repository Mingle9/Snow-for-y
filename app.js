// ============================================================
// 🎬 主控制器：音频解锁极简入口 + 零跳变起雾穿窗 + 完整 Snowletter 银松 + 拍立得无裁切慢翻转 + 拆礼盒 + 玩偶特写彩蛋
// ============================================================

import { GIFT_CONFIG } from './config.js?v=12';
import { ChristmasBGM } from './bgm.js?v=18';
import { RealisticFrostedGlass } from './glass.js?v=19';
import { NativeHiDPISnowletterStage } from './snowletterTree.js?v=15';
import { CoupleDollsStage } from './coupleDolls.js?v=18';
import { ChristmasScene } from './scene.js?v=15';

const sceneCanvas = document.getElementById('scene-canvas');
const treeCanvas = document.getElementById('tree-canvas');
const introGlassPane = document.getElementById('intro-glass-pane');
const introGlassCanvas = document.getElementById('intro-glass-canvas');

const entryVeil = document.getElementById('entry-veil');
const entryVeilTitle = document.getElementById('entry-veil-title');
const bgmToggle = document.getElementById('bgm-toggle');
const bgmIconOn = bgmToggle.querySelector('.bgm-icon-on');
const bgmIconOff = bgmToggle.querySelector('.bgm-icon-off');
const cornerSignatures = document.querySelectorAll('.corner-signature');
const skyGreeting = document.getElementById('sky-greeting');

const photoStage = document.getElementById('photo-stage');
const photoFlipMover = document.getElementById('photo-flip-mover');
const photoFlipCard = document.getElementById('photo-flip-card');
const photoImg = document.getElementById('photo-img');
const photoCaption = document.getElementById('photo-caption');

const giftStage = document.getElementById('gift-stage');
const giftNoteCard = document.getElementById('gift-note-card');
const giftNoteText = document.getElementById('gift-note-text');

const finalGiftReplay = document.getElementById('final-gift-replay');
const finalGiftStage = document.getElementById('final-gift-stage');
const finalGiftWrap = document.getElementById('final-gift-wrap');
const finalGiftBox = document.getElementById('final-gift-box');
const polaroidFlash = document.getElementById('polaroid-flash');
const finalLetterStage = document.getElementById('final-letter-stage');

let awakened = false; // 是否已点击开场「予忆，今晚的雪 ✨」解锁音频并开始写字
let entered = false;  // 是否已点击起雾玻璃穿窗抵达圣诞树
let activePhotoIdx = null;
let photoAnimating = false;
let giftOpen = false;
let giftTimer = null;

// 8 个礼盒开启进度 & 「最终大礼」压轴演出状态锁（防打断、防连点）
const openedGiftsSet = new Set();
let finalGiftTriggered = false;
let finalGiftPhase = 'idle'; // 'idle' | 'summoning' | 'floating' | 'bursting' | 'letter'
let finalReplayShown = false;

const bgm = new ChristmasBGM({
  customAudioUrl: GIFT_CONFIG.bgm.customAudioUrl,
  volume: GIFT_CONFIG.bgm.volume,
});

const glass = new RealisticFrostedGlass(introGlassPane, introGlassCanvas, [sceneCanvas, treeCanvas]);
const snowletterStage = new NativeHiDPISnowletterStage(treeCanvas, GIFT_CONFIG.photos);
const coupleDolls = new CoupleDollsStage('./assets/couple_dolls_cute.webp');

// 左上角 Leo、右下角 Q 签名与偏左上角金色花体 Merry Christmas：穿窗且树顶金星点亮后再柔和淡入！
snowletterStage.setOnStarLit(() => {
  cornerSignatures.forEach((el) => el.classList.add('visible'));
  if (skyGreeting) skyGreeting.classList.add('visible');
});

function triggerPassThroughGlass() {
  if (entered) return;
  entered = true;
  if (!bgm.isPlaying && !bgm.isMuted()) bgm.start();
  glass.startSlidePast();
  snowletterStage.startGrowth();
  scene.enterFromFrostedGlass();
}

// 写字完成并优雅停留约 1.2s 后自动丝滑穿窗（用户也可随时轻触提前穿窗）
glass.setOnAutoEnter(() => {
  triggerPassThroughGlass();
});

// ==========================================================
// 0. 开场极简入口：等待玩偶与手写蒙版缓冲就绪（免梯冷启不缺素材）后再亮起，轻触同步解锁 BGM 并启动起雾手写！
// ==========================================================
let assetsReady = false;

function markEntryReady() {
  if (assetsReady) return;
  assetsReady = true;
  entryVeil.classList.remove('loading');
  if (entryVeilTitle) {
    entryVeilTitle.innerHTML = '予忆，今晚的雪只为你落下 <span class="entry-veil-spark">✨</span>';
  }
}

(function waitCoreAssetsReady() {
  const startAt = performance.now();
  const check = () => {
    if (assetsReady) return;
    const elapsed = performance.now() - startAt;
    const visualReady = Boolean(coupleDolls.ready && glass.maskImgReady);
    const audioReady = !bgm.audioEl || bgm.audioEl.readyState >= 2;
    // 1. 视觉核心（玩偶 + 手写蒙版）与音乐缓冲均就绪 -> 立刻亮起
    // 2. iOS 微信在点击前可能暂停音频预缓冲：视觉就绪且等待满 1.1s 即亮起
    // 3. 极端慢网最多等待 5.5s 自动放行，绝不卡死
    if ((visualReady && (audioReady || elapsed >= 1100)) || elapsed >= 5500) {
      markEntryReady();
      return;
    }
    setTimeout(check, 90);
  };
  check();
})();

function awakenExperience() {
  if (awakened || !assetsReady) return;
  awakened = true;

  bgm.start();
  glass.startHandwriting();

  entryVeil.classList.add('fade-out');
  setTimeout(() => entryVeil.classList.add('hidden'), 900);

  bgmToggle.classList.remove('hidden');
  bgmToggle.classList.add('playing');
  requestAnimationFrame(() => bgmToggle.classList.add('visible'));
}

entryVeil.addEventListener('click', awakenExperience);
entryVeil.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    awakenExperience();
  }
});

// 右上角极低调小音符：随时切换静音 / 继续播放
bgmToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  const muted = bgm.toggleMute();
  bgmIconOn.classList.toggle('hidden', muted);
  bgmIconOff.classList.toggle('hidden', !muted);
  bgmToggle.classList.toggle('playing', !muted);
  bgmToggle.setAttribute('aria-label', muted ? '取消静音' : '静音音乐');
});

const scene = new ChristmasScene(sceneCanvas, {
  onIntroTap: () => {
    if (!awakened) {
      awakenExperience();
      return;
    }
    triggerPassThroughGlass();
  },
  onHoverTest: (clientX, clientY) => {
    if (!entered || photoAnimating || activePhotoIdx !== null || giftOpen || finalGiftPhase !== 'idle') {
      snowletterStage.setHoveredPhoto(null);
      snowletterStage.setHoveredGift(null);
      snowletterStage.setHoveredFinalGift(false);
      snowletterStage.setHoveredStar(false);
      return;
    }
    const hit = snowletterStage.hitTest(clientX, clientY);
    snowletterStage.setHoveredPhoto(hit && hit.type === 'photo' ? hit.index : null);
    snowletterStage.setHoveredGift(hit && hit.type === 'gift' ? hit.index : null);
    snowletterStage.setHoveredFinalGift(Boolean(hit && hit.type === 'finalGift'));
    snowletterStage.setHoveredStar(Boolean(hit && hit.type === 'star'));
    const overInteractive = coupleDolls.hitTest(clientX, clientY) || Boolean(hit);
    sceneCanvas.style.cursor = overInteractive ? 'pointer' : 'grab';
  },
  onCustomHitTest: (clientX, clientY) => {
    if (photoAnimating || activePhotoIdx !== null || giftOpen || finalGiftPhase !== 'idle') return true;
    // 优先检测树顶金星、照片卡、落地正中最终大礼盒与 8 个前景礼盒
    const hit = snowletterStage.hitTest(clientX, clientY);
    if (hit) {
      if (hit.type === 'star') {
        snowletterStage.triggerStarWish();
        return true;
      }
      if (hit.type === 'photo') {
        openPhotoWithSlow3DFlip(hit.index, { x: hit.x, y: hit.y });
        return true;
      }
      if (hit.type === 'finalGift') {
        reopenFinalLetterFromGround(hit.x, hit.y);
        return true;
      }
      if (hit.type === 'gift') {
        unboxGiftAndShowMessage(hit.index);
        return true;
      }
    }
    // 其次检测玩偶点击：平滑推近特写（淡出浮层文字 + 飘粉金爱心），再次点击玩偶或空白处均平滑退回全景
    if (coupleDolls.hitTest(clientX, clientY)) {
      if (scene.mode === 'dolls') {
        scene.returnToFreeOverview();
      } else {
        scene.focusOnDolls();
      }
      return true;
    }
    return false;
  },
  onFrame: (dt, treeProj, parallax, dollProj, mode, lampProj) => {
    const isDollsCloseup = mode === 'dolls';
    coupleDolls.setFocused(isDollsCloseup);
    document.body.classList.toggle('dolls-closeup', isDollsCloseup);
    snowletterStage.render(dt, treeProj, coupleDolls, dollProj, lampProj);
    glass.update(dt, parallax?.x || 0, parallax?.y || 0);
  },
});

// 穿窗进入主场景后：极克制的鼠标 / 触屏微光星尘拖尾（距离+时间双节流，香槟金与冰白）
let lastDustX = -999;
let lastDustY = -999;
let lastDustAt = 0;
function handlePointerStardust(clientX, clientY) {
  if (!entered || photoAnimating || activePhotoIdx !== null || giftOpen || finalGiftPhase !== 'idle') return;
  const now = performance.now();
  if (now - lastDustAt < 44) return;
  const dist = Math.hypot(clientX - lastDustX, clientY - lastDustY);
  if (dist < 14) return;
  lastDustX = clientX;
  lastDustY = clientY;
  lastDustAt = now;
  snowletterStage.spawnPointerStardust(clientX, clientY);
}
window.addEventListener('mousemove', (e) => handlePointerStardust(e.clientX, e.clientY), { passive: true });
window.addEventListener(
  'touchmove',
  (e) => {
    const t = e.touches && e.touches[0];
    if (t) handlePointerStardust(t.clientX, t.clientY);
  },
  { passive: true }
);

// ==========================================================
// 1. 隐藏照片：2.15 秒超慢 3D 翻转展示（严格原宽高比零裁切 + 暖白拍立得底边）
// ==========================================================
function sizePolaroidCard(nw, nh) {
  const ratio = nw / nh;
  const maxW = Math.min(window.innerWidth * 0.86, ratio > 1.15 ? 490 : ratio < 0.85 ? 360 : 410);
  const maxH = window.innerHeight * 0.78;
  const framePadX = 24;
  const framePadY = 62; // 顶部 12px + 暖白拍立得底部留白 50px

  let imgW = maxW - framePadX;
  let imgH = imgW / ratio;
  if (imgH + framePadY > maxH) {
    imgH = maxH - framePadY;
    imgW = imgH * ratio;
  }

  const cardW = Math.round(imgW + framePadX);
  const cardH = Math.round(imgH + framePadY);
  photoFlipMover.style.width = `${cardW}px`;
  photoFlipCard.style.aspectRatio = `${cardW} / ${cardH}`;
}

function openPhotoWithSlow3DFlip(idx, originPos) {
  const item = GIFT_CONFIG.photos[idx];
  if (!item) return;

  photoAnimating = true;
  activePhotoIdx = idx;

  const origin = originPos || snowletterStage.getPhotoScreenPos(idx);
  const dx = origin.x - window.innerWidth * 0.5;
  const dy = origin.y - window.innerHeight * 0.5;

  photoCaption.textContent = item.caption || item.date || '';

  photoImg.onload = () => {
    const nw = photoImg.naturalWidth || 4;
    const nh = photoImg.naturalHeight || 4;
    sizePolaroidCard(nw, nh);
  };
  photoImg.src = item.src;
  if (photoImg.complete && photoImg.naturalWidth > 0) {
    sizePolaroidCard(photoImg.naturalWidth, photoImg.naturalHeight);
  }

  snowletterStage.markPhotoViewed(idx);
  snowletterStage.setPhotoHidden(idx);
  snowletterStage.setHoveredPhoto(null);
  snowletterStage.setOrbitPaused(true);
  scene.focusSubtleForPhoto();

  photoFlipMover.style.transition = 'none';
  photoFlipCard.style.transition = 'none';
  photoFlipMover.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.2)`;
  photoFlipMover.style.opacity = '0.45';
  photoFlipCard.style.transform = 'rotateY(-180deg) rotateZ(-6deg)';

  photoStage.classList.remove('hidden', 'open');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      photoFlipMover.style.transition = '';
      photoFlipCard.style.transition = '';
      photoStage.classList.add('open');
      photoFlipMover.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      photoFlipMover.style.opacity = '1';
      photoFlipCard.style.transform = 'rotateY(0deg) rotateZ(0deg)';
      setTimeout(() => {
        photoAnimating = false;
      }, 1900);
    });
  });
}

function closePhotoWithSlow3DFlip() {
  if (photoAnimating || activePhotoIdx === null) return;
  photoAnimating = true;
  const idx = activePhotoIdx;

  scene.returnToFreeOverview();
  const dest = snowletterStage.getPhotoScreenPos(idx);
  const dx = dest.x - window.innerWidth * 0.5;
  const dy = dest.y - window.innerHeight * 0.5;

  photoStage.classList.remove('open');
  photoFlipMover.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.18)`;
  photoFlipMover.style.opacity = '0';
  // 合上后直接以照片缩略相框形态落回树上继续旋转，保持正面轻盈飞回衔接更自然
  photoFlipCard.style.transform = 'rotateY(0deg) rotateZ(4deg)';

  setTimeout(() => {
    photoStage.classList.add('hidden');
    snowletterStage.setPhotoHidden(null);
    snowletterStage.setOrbitPaused(false);
    activePhotoIdx = null;
    photoAnimating = false;
  }, 1250);
}

photoStage.addEventListener('click', () => closePhotoWithSlow3DFlip());

// ==========================================================
// 2. 拆礼盒特效：抖动 → 弹盖 → 星光喷泉 → 优雅浮现暖金细框祝福卡
// ==========================================================
function unboxGiftAndShowMessage(giftIdx) {
  giftOpen = true;
  openedGiftsSet.add(giftIdx);
  snowletterStage.triggerGiftUnbox(giftIdx);

  const msgs = GIFT_CONFIG.giftMessages || [];
  const msg = msgs[giftIdx % msgs.length] || '圣诞快乐，愿你永远被温柔包围。';

  clearTimeout(giftTimer);
  giftTimer = setTimeout(() => {
    const origin = snowletterStage.getGiftScreenPos(giftIdx);
    const dx = origin.x - window.innerWidth * 0.5;
    const dy = origin.y - window.innerHeight * 0.5;

    giftNoteText.textContent = msg;
    giftNoteCard.style.transition = 'none';
    giftNoteCard.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.24)`;
    giftNoteCard.style.opacity = '0';

    giftStage.classList.remove('hidden', 'open');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        giftNoteCard.style.transition = '';
        giftStage.classList.add('open');
        giftNoteCard.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
        giftNoteCard.style.opacity = '1';
      });
    });
  }, 600);
}

giftStage.addEventListener('click', () => {
  if (!giftOpen) return;
  const shouldLaunchFinalGift = !finalGiftTriggered && openedGiftsSet.size >= 8;
  if (shouldLaunchFinalGift) {
    // 关闭第 8 个礼盒的瞬间即刻锁定底层点击，防止演出现场被误触打断
    finalGiftTriggered = true;
    finalGiftPhase = 'summoning';
  }

  giftStage.classList.remove('open');
  giftNoteCard.style.transform = 'translate3d(0px, 24px, 0) scale(0.92)';
  giftNoteCard.style.opacity = '0';
  setTimeout(() => {
    giftStage.classList.add('hidden');
    giftOpen = false;
    // 在第 8 个礼盒卡片完全关闭后约 0.4 秒，启动「最终大礼」聚光召唤演出！
    if (shouldLaunchFinalGift) {
      setTimeout(() => startFinalGiftSummonSequence(), 400);
    }
  }, 560);
});

// ==========================================================
// 3. 拆完 8 个礼盒压轴彩蛋：「最终大礼」聚光召唤 → 浮空礼盒 → 拍立得柔光显影 → 最终纪念短笺 + 角落常驻回看
// ==========================================================
function startFinalGiftSummonSequence() {
  finalGiftPhase = 'summoning';
  const cx = window.innerWidth * 0.5;
  const cy = window.innerHeight * 0.5;

  // 8 道香槟金/樱花粉光流从树下 8 只礼盒升起旋聚至屏幕中央 + 粉色极光柔和提亮呼吸约 2 秒
  scene.pulseAuroraBoost(2.2);
  snowletterStage.triggerFinalGiftSummon(cx, cy);

  // 约 1.55 秒光流汇聚到位时，平滑淡入浮空最终大礼盒
  setTimeout(() => {
    finalGiftWrap.classList.remove('burst-out');
    finalGiftStage.classList.remove('hidden', 'open');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        finalGiftStage.classList.add('open');
        finalGiftPhase = 'floating';
      });
    });
  }, 1520);
}

function showFinalLetterWithDevelop() {
  finalLetterStage.classList.remove('hidden', 'open', 'developed');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      finalLetterStage.classList.add('open');
      // 约 0.9s 拍立得「由轻微虚化到清晰」显影动画，显影完成前锁定防误触关闭
      setTimeout(() => {
        finalLetterStage.classList.add('developed');
      }, 60);
      setTimeout(() => {
        finalGiftPhase = 'letter';
      }, 820);
    });
  });
}

function openFinalGiftBox(e) {
  if (e) e.stopPropagation();
  // 严格防连点锁：手机端双击绝不重复触发快门柔光与流星
  if (finalGiftPhase !== 'floating') return;
  finalGiftPhase = 'bursting';

  const rect = finalGiftBox.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;

  finalGiftWrap.classList.add('burst-out');
  finalGiftStage.classList.remove('open');

  // 星尘绽放 + 夜空流星 + 持续 0.35s 的暖白拍立得快门柔光闪烁（最高 opacity 0.45）
  snowletterStage.triggerFinalGiftBurst(cx, cy, true);
  polaroidFlash.classList.remove('flash-active');
  void polaroidFlash.offsetWidth;
  polaroidFlash.classList.add('flash-active');

  setTimeout(() => {
    finalGiftStage.classList.add('hidden');
    finalGiftWrap.classList.remove('burst-out');
  }, 380);

  setTimeout(() => {
    showFinalLetterWithDevelop();
  }, 210);
}

finalGiftBox.addEventListener('click', openFinalGiftBox);
finalGiftStage.addEventListener('click', openFinalGiftBox);

function reopenFinalLetterFromGround(cx, cy) {
  if (finalGiftPhase !== 'idle' || photoAnimating || activePhotoIdx !== null || giftOpen) return;
  finalGiftPhase = 'bursting';
  snowletterStage.pulseFinalGroundGift();
  snowletterStage.triggerFinalGiftBurst(cx ?? window.innerWidth * 0.5, cy ?? window.innerHeight * 0.78, false);
  setTimeout(() => showFinalLetterWithDevelop(), 240);
}

// 关闭最终短笺：把最终大礼盒柔和落放在树前正中雪地上（随时可点重开），同时保留角落低调回看入口
finalLetterStage.addEventListener('click', () => {
  if (finalGiftPhase !== 'letter') return;
  finalGiftPhase = 'closing';
  finalLetterStage.classList.remove('open', 'developed');
  setTimeout(() => {
    finalLetterStage.classList.add('hidden');
    finalGiftPhase = 'idle';
    snowletterStage.revealFinalGroundGift();
    if (!finalReplayShown && finalGiftReplay) {
      finalReplayShown = true;
      finalGiftReplay.classList.remove('hidden');
      requestAnimationFrame(() => finalGiftReplay.classList.add('visible'));
    }
  }, 660);
});

// 角落常驻小礼盒图标：随时点击带轻柔星尘直接回看最终短笺（无需重播 1.6s 召唤流程）
if (finalGiftReplay) {
  finalGiftReplay.addEventListener('click', (e) => {
    e.stopPropagation();
    if (finalGiftPhase !== 'idle' || photoAnimating || activePhotoIdx !== null || giftOpen) return;
    finalGiftPhase = 'bursting';
    snowletterStage.triggerFinalGiftBurst(window.innerWidth * 0.5, window.innerHeight * 0.48, false);
    showFinalLetterWithDevelop();
  });
}
