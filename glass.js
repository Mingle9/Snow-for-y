// ============================================================
// 🪟 真实起雾玻璃系统（手写蒙版图提取 + 不均匀冷暖彩光雾层 + 像素吸附透明水痕 + 无黑边柔雾水珠/霜花 + 1.2s 停留防重影 GPU 穿窗）
// 1. 预加载 ./assets/handwriting_mask.png（已裁外圈 4% 边距并屏蔽右下角水印），严格按「Merry → 右上圣诞帽 → Christmas」顺序渐进擦出
// 2. 笔画下沿 25% 微弱冰白水光（opacity 0.35）与已揭示 revealCanvas 同步交集，绝不提前露出、绝无整圈白线
// 3. 5 条垂坠透明水痕按 fullTextCanvas 实测最底端有效像素自动吸附起点，严丝合缝不悬空、绝无黑线
// 4. 不均匀雾面：左侧/四角/顶部深钴蓝厚雾，右侧圣诞树区域雾气明显变薄透出轮廓；下方叠暖金/珊瑚粉/雪白/冰蓝彩灯散景与左下路灯暖黄晕光
// 5. 彻底移除黑边贴纸水滴与硬边雪花，改用成簇/竖向滑落柔光透明水珠与带柔光的半透明冰霜雪花
// 6. 写完停留约 1.2s 后自动（或点击随时）平滑穿窗 scale(1 -> 8.2)；模糊景物快照层在 0%~58% 淡出至 0 防双树重影，主雾层 0%~100% 丝滑线性淡出！
// ============================================================

export class RealisticFrostedGlass {
  constructor(paneEl, canvasEl, sourceCanvases = []) {
    this.pane = paneEl;
    this.blurCanvas = paneEl.querySelector('#intro-glass-blur-canvas');
    this.blurCanvasCtx = this.blurCanvas ? this.blurCanvas.getContext('2d') : null;
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.sources = sourceCanvases;

    this.handwritingStarted = false;
    this.isPassing = false;
    this.frozen = false;
    this.done = false;
    this.maskDirty = true;

    this.maskImg = null;
    this.maskImgReady = false;
    this.maskRect = { x: 0, y: 0, w: 0, h: 0 };

    // 渐进揭示进度：严格按「第一行 Merry -> 右上小圣诞帽 -> 第二行 Christmas」顺序
    this.revealSegments = [];
    this.revealIdx = 0;
    this.revealDist = 0;
    this.pauseTimer = 0.18;
    this.writingDone = false;
    this.postWriteHold = 0; // 写字完成后停留约 1.2 秒再丝滑触发穿窗
    this.onAutoEnter = null;

    this.surfaceDrops = [];
    this.bokehLights = [];
    this.snowflakes = [];
    this.gravityDrops = [];

    // 离屏图层
    this.fogTile = null;
    this.bokehCanvas = null;
    this.specBreakMask = null;

    this.sharpBg = document.createElement('canvas');
    this.sharpBgCtx = this.sharpBg.getContext('2d');
    this.blurBufA = document.createElement('canvas');
    this.blurCtxA = this.blurBufA.getContext('2d');
    this.blurBufB = document.createElement('canvas');
    this.blurCtxB = this.blurBufB.getContext('2d');

    this.fullTextCanvas = document.createElement('canvas');
    this.fullTextCtx = this.fullTextCanvas.getContext('2d', { willReadFrequently: true });
    this.revealCanvas = document.createElement('canvas');
    this.revealCtx = this.revealCanvas.getContext('2d');

    this.textMaskCanvas = document.createElement('canvas');
    this.textMaskCtx = this.textMaskCanvas.getContext('2d');
    this.maskCanvas = document.createElement('canvas');
    this.maskCtx = this.maskCanvas.getContext('2d');

    this.fogWork = document.createElement('canvas');
    this.fogWorkCtx = this.fogWork.getContext('2d');
    this.fxWork = document.createElement('canvas');
    this.fxWorkCtx = this.fxWork.getContext('2d');
    this.specWork = document.createElement('canvas');
    this.specWorkCtx = this.specWork.getContext('2d');

    this._seedAtmosphere();
    this.resize();
    this._preloadHandwritingMask();

    window.addEventListener('resize', () => {
      if (!this.frozen && !this.done) this.resize();
    });
  }

  setOnAutoEnter(cb) {
    this.onAutoEnter = cb;
  }

  _preloadHandwritingMask(retry = 0) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.maskImg = img;
      this.maskImgReady = true;
      if (!this.frozen && !this.done) {
        this._bakeMaskFromImage();
        this.maskDirty = true;
        this.render(true);
      }
    };
    img.onerror = () => {
      if (retry < 2) {
        setTimeout(() => this._preloadHandwritingMask(retry + 1), 650 * (retry + 1));
      }
    };
    img.src = retry > 0 ? `./assets/handwriting_mask.png?r=${retry}` : './assets/handwriting_mask.png';
  }

  _seedAtmosphere() {
    // 72 颗自然成簇/竖向滑落分布的半透明冷凝水珠与细水雾珠（告别全屏均匀撒点和黑边贴纸！）
    this.surfaceDrops = [];
    const clusters = [
      { cx: 0.11, cy: 0.36, sx: 0.08, sy: 0.22, n: 12 },
      { cx: 0.24, cy: 0.2, sx: 0.1, sy: 0.11, n: 9 },
      { cx: 0.54, cy: 0.22, sx: 0.1, sy: 0.14, n: 9 },
      { cx: 0.85, cy: 0.28, sx: 0.09, sy: 0.22, n: 11 },
      { cx: 0.14, cy: 0.74, sx: 0.1, sy: 0.15, n: 11 },
      { cx: 0.56, cy: 0.8, sx: 0.15, sy: 0.11, n: 10 },
      { cx: 0.86, cy: 0.72, sx: 0.09, sy: 0.17, n: 10 },
    ];
    for (const cl of clusters) {
      for (let i = 0; i < cl.n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.pow(Math.random(), 0.72);
        const x = Math.max(0.03, Math.min(0.97, cl.cx + Math.cos(ang) * cl.sx * dist));
        const y = Math.max(0.04, Math.min(0.95, cl.cy + Math.sin(ang) * cl.sy * dist));
        const isMist = Math.random() < 0.48;
        const rx = isMist ? 1.8 + Math.random() * 2.2 : 4.2 + Math.random() * 5.2;
        const ry = rx * (1.14 + Math.random() * 0.38);
        this.surfaceDrops.push({
          x,
          y,
          rx,
          ry,
          rot: (Math.random() - 0.5) * 0.3,
          skew: (Math.random() - 0.5) * 0.24,
          alpha: isMist ? 0.38 + Math.random() * 0.32 : 0.55 + Math.random() * 0.32,
          isMist,
        });
      }
    }

    // 高饱和梦幻圣诞彩灯散景（暖金黄、珊瑚粉紫、冰青蓝、雪白 + 左下路灯温暖柔黄光晕！）
    const palette = [
      { col: [255, 214, 128], a: 0.44 }, // 0: 暖金黄
      { col: [248, 152, 208], a: 0.38 }, // 1: 珊瑚粉紫
      { col: [112, 212, 255], a: 0.42 }, // 2: 冰青蓝
      { col: [248, 252, 255], a: 0.36 }, // 3: 雪白
      { col: [255, 224, 156], a: 0.52 }, // 4: 路灯温暖柔黄大光晕
    ];
    this.bokehLights = [
      // 左下路灯温暖柔黄主晕光（打破单调蓝灰的核心冷暖对比！）
      { x: 0.16, y: 0.72, r: 0.18, p: 4 },
      { x: 0.22, y: 0.64, r: 0.085, p: 0 },
      // 右侧圣诞树周边的冷暖彩灯散景群
      { x: 0.78, y: 0.26, r: 0.075, p: 2 },
      { x: 0.87, y: 0.38, r: 0.082, p: 0 },
      { x: 0.74, y: 0.48, r: 0.07, p: 1 },
      { x: 0.84, y: 0.56, r: 0.08, p: 2 },
      { x: 0.76, y: 0.66, r: 0.078, p: 0 },
      { x: 0.88, y: 0.72, r: 0.074, p: 1 },
      { x: 0.91, y: 0.2, r: 0.056, p: 3 },
      // 中部文字背后交错的梦幻散景（笔画擦除后自然泛出冷暖溢色！）
      { x: 0.28, y: 0.26, r: 0.058, p: 1 },
      { x: 0.44, y: 0.24, r: 0.064, p: 0 },
      { x: 0.59, y: 0.21, r: 0.052, p: 2 },
      { x: 0.36, y: 0.42, r: 0.05, p: 3 },
      { x: 0.56, y: 0.45, r: 0.058, p: 0 },
      { x: 0.29, y: 0.58, r: 0.062, p: 1 },
      { x: 0.46, y: 0.62, r: 0.064, p: 0 },
      { x: 0.61, y: 0.65, r: 0.058, p: 2 },
      { x: 0.38, y: 0.78, r: 0.056, p: 1 },
      { x: 0.54, y: 0.82, r: 0.054, p: 2 },
      { x: 0.14, y: 0.24, r: 0.052, p: 2 },
      { x: 0.67, y: 0.34, r: 0.048, p: 3 },
      { x: 0.11, y: 0.52, r: 0.056, p: 1 },
    ].map((b) => ({ ...b, style: palette[b.p] }));

    // 5 朵大小不一、带柔光晕的轻盈冰霜雪花（opacity 0.35~0.58，融入雾面不锐利！）
    this.snowflakes = [
      { x: 0.42, y: 0.09, r: 22, rot: 0.2, alpha: 0.52 },
      { x: 0.73, y: 0.08, r: 12, rot: 0.52, alpha: 0.42 },
      { x: 0.15, y: 0.16, r: 14, rot: 0.35, alpha: 0.36 },
      { x: 0.51, y: 0.85, r: 18, rot: 0.28, alpha: 0.54 },
      { x: 0.29, y: 0.9, r: 13, rot: 0.12, alpha: 0.4 },
    ];
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.dpr = dpr;

    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.blurCanvas && this.blurCanvasCtx) {
      this.blurCanvas.width = Math.round(this.w * dpr);
      this.blurCanvas.height = Math.round(this.h * dpr);
      this.blurCanvasCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    this.sharpBg.width = Math.max(240, Math.round(this.w * 0.55));
    this.sharpBg.height = Math.max(160, Math.round(this.h * 0.55));
    this.blurBufA.width = Math.max(120, Math.round(this.w / 4));
    this.blurBufA.height = Math.max(80, Math.round(this.h / 4));
    this.blurBufB.width = Math.max(72, Math.round(this.w / 7));
    this.blurBufB.height = Math.max(48, Math.round(this.h / 7));

    for (const c of [
      this.fullTextCanvas,
      this.revealCanvas,
      this.textMaskCanvas,
      this.maskCanvas,
      this.fogWork,
      this.fxWork,
      this.specWork,
    ]) {
      c.width = this.w;
      c.height = this.h;
    }

    this._bakeUnevenMistAndBokeh();
    this._bakeSpecularBreakMask();

    if (this.maskImgReady) {
      this._bakeMaskFromImage();
    }

    if (this.writingDone) {
      this._instantCompleteReveal();
    } else {
      this.revealCtx.clearRect(0, 0, this.w, this.h);
      this.revealIdx = 0;
      this.revealDist = 0;
      this.pauseTimer = 0.16;
      this.postWriteHold = 0;
      this.gravityDrops = [];
    }
    this.maskDirty = true;
    this.render(true);
  }

  // ==========================================================
  // 核心 2：不均匀冷暖冬夜雾面（左侧/四角/顶部深钴蓝厚雾，右侧圣诞树区明显变薄透出轮廓！）+ 梦幻彩灯 Bokeh
  // ==========================================================
  _bakeUnevenMistAndBokeh() {
    const w = this.w;
    const h = this.h;

    // 1. 柔和梦幻的高饱和圣诞彩灯散景层（含左下路灯温暖柔黄光晕）
    const bk = document.createElement('canvas');
    bk.width = w;
    bk.height = h;
    const bctx = bk.getContext('2d');
    const minSide = Math.min(w, h);
    for (const b of this.bokehLights) {
      const cx = b.x * w;
      const cy = b.y * h;
      const r = b.r * minSide * 1.45;
      const [cr, cg, cb] = b.style.col;
      const a = b.style.a;
      const g = bctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r);
      g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${a})`);
      g.addColorStop(0.42, `rgba(${cr}, ${cg}, ${cb}, ${a * 0.48})`);
      g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
      bctx.fillStyle = g;
      bctx.beginPath();
      bctx.arc(cx, cy, r, 0, Math.PI * 2);
      bctx.fill();
    }
    this.bokehCanvas = bk;

    // 2. 不均匀冬夜冷蓝磨砂雾（左侧/顶部/四角厚重深邃，右侧圣诞树处明显变薄微透！）
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    // 基础左右/上下不均匀深钴蓝冷雾
    const base = ctx.createRadialGradient(w * 0.78, h * 0.52, w * 0.04, w * 0.42, h * 0.48, Math.max(w, h) * 0.85);
    base.addColorStop(0, 'rgba(54, 118, 206, 0.14)');   // 右侧圣诞树核心区：雾薄通透，隐约可见树影与彩灯
    base.addColorStop(0.32, 'rgba(40, 92, 182, 0.3)');
    base.addColorStop(0.68, 'rgba(24, 62, 146, 0.48)'); // 中左侧：厚实深冬钴蓝雾
    base.addColorStop(1, 'rgba(10, 30, 88, 0.68)');     // 四角与顶部：略厚冷霜暗角
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // 顶部与左侧额外加一层柔和厚霜渐变
    const topLeftFrost = ctx.createLinearGradient(0, 0, w * 0.72, h * 0.62);
    topLeftFrost.addColorStop(0, 'rgba(18, 48, 118, 0.28)');
    topLeftFrost.addColorStop(0.55, 'rgba(32, 74, 152, 0.12)');
    topLeftFrost.addColorStop(1, 'rgba(32, 74, 152, 0)');
    ctx.fillStyle = topLeftFrost;
    ctx.fillRect(0, 0, w, h);

    // 柔和斑驳的呼吸冷雾云团（左侧偏多、右侧圣诞树区稀薄）
    for (let i = 0; i < 60; i++) {
      const cx = Math.pow(Math.random(), 1.25) * w;
      const cy = Math.random() * h;
      const r = 55 + Math.random() * 170;
      const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      const isCool = i % 4 !== 0;
      g.addColorStop(0, isCool ? 'rgba(118, 184, 248, 0.1)' : 'rgba(148, 140, 224, 0.075)');
      g.addColorStop(1, 'rgba(64, 128, 218, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 像素级细腻冰霜微颗粒噪点纹理
    const nw = 180;
    const nh = 180;
    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = nw;
    noiseCanvas.height = nh;
    const nctx = noiseCanvas.getContext('2d');
    const imgData = nctx.createImageData(nw, nh);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const bright = Math.random() > 0.5 ? 208 + Math.floor(Math.random() * 44) : 95 + Math.floor(Math.random() * 55);
      d[i] = Math.max(0, bright - 28);
      d[i + 1] = Math.min(255, bright - 4);
      d[i + 2] = 255;
      d[i + 3] = Math.floor(5 + Math.random() * 15);
    }
    nctx.putImageData(imgData, 0, 0);
    const pat = ctx.createPattern(noiseCanvas, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
    }

    // 用轻柔的径向 destination-out 把右侧圣诞树区的雾进一步打薄，形成真正的不均匀通透窗雾！
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const treeThin = ctx.createRadialGradient(w * 0.8, h * 0.52, w * 0.04, w * 0.8, h * 0.52, Math.max(w, h) * 0.34);
    treeThin.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
    treeThin.addColorStop(0.6, 'rgba(0, 0, 0, 0.14)');
    treeThin.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = treeThin;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    this.fogTile = c;
  }

  _bakeSpecularBreakMask() {
    const w = this.w;
    const h = this.h;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const cx = Math.random() * w;
      const cy = Math.random() * h;
      const r = 14 + Math.random() * 42;
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
      const show = i % 2 === 0;
      g.addColorStop(0, show ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    this.specBreakMask = c;
  }

  // ==========================================================
  // 核心 1：从高质量手写蒙版图排版到 fullTextCanvas + 自动像素扫描吸附 5 条水痕起点！
  // ==========================================================
  _bakeMaskFromImage() {
    if (!this.maskImg) return;
    const w = this.w;
    const h = this.h;
    const isPortrait = h > w * 1.05;

    const imgW = this.maskImg.naturalWidth || 772;
    const imgH = this.maskImg.naturalHeight || 489;
    const aspect = imgW / imgH;

    // 自适应比例排版：居中偏左，留出右侧圣诞树透气区
    const maxW = isPortrait ? w * 0.88 : Math.min(w * 0.62, 760);
    const maxH = isPortrait ? h * 0.44 : h * 0.64;
    let drawW = maxW;
    let drawH = drawW / aspect;
    if (drawH > maxH) {
      drawH = maxH;
      drawW = drawH * aspect;
    }

    const drawX = isPortrait ? (w - drawW) * 0.5 : w * 0.44 - drawW * 0.5;
    const drawY = isPortrait ? h * 0.45 - drawH * 0.5 : h * 0.48 - drawH * 0.5;
    this.maskRect = { x: drawX, y: drawY, w: drawW, h: drawH };

    // 精准将穿窗缩放锚点对准 Merry 与 Christmas 两行之间的空隙（蒙版内 x=0.45, y=0.55）！
    const oxPct = (((drawX + drawW * 0.45) / w) * 100).toFixed(1);
    const oyPct = (((drawY + drawH * 0.55) / h) * 100).toFixed(1);
    this.zoomOriginPct = `${oxPct}% ${oyPct}%`;

    const fc = this.fullTextCtx;
    fc.clearRect(0, 0, w, h);
    fc.save();
    if ('filter' in fc) fc.filter = 'blur(0.6px)';
    fc.drawImage(this.maskImg, drawX, drawY, drawW, drawH);
    fc.restore();

    // 二次保险：清空视口最外圈 4% 边距（防止任何边缘噪点）
    const mx = Math.floor(w * 0.04);
    const my = Math.floor(h * 0.04);
    fc.clearRect(0, 0, w, my);
    fc.clearRect(0, h - my, w, my);
    fc.clearRect(0, 0, mx, h);
    fc.clearRect(w - mx, 0, mx, h);

    // 【防踩坑 3】扫描 fullTextCanvas 实际像素，自动吸附对应字母最底端有效像素作为垂坠水痕起点（绝不悬空！）
    const imgData = fc.getImageData(0, 0, w, h).data;
    const findLowestInkInBand = (u0, u1, v0, v1) => {
      const x0 = Math.max(0, Math.floor(drawX + drawW * u0));
      const x1 = Math.min(w - 1, Math.ceil(drawX + drawW * u1));
      const y0 = Math.max(0, Math.floor(drawY + drawH * v0));
      const y1 = Math.min(h - 1, Math.ceil(drawY + drawH * v1));

      let bestY = -1;
      let sumX = 0;
      let cnt = 0;
      for (let y = y1; y >= y0; y--) {
        for (let x = x0; x <= x1; x++) {
          const a = imgData[(y * w + x) * 4 + 3];
          if (a > 165) {
            if (bestY < 0) bestY = y;
            if (y >= bestY - 2) {
              sumX += x;
              cnt++;
            }
          }
        }
        if (bestY >= 0 && y < bestY - 2) break;
      }
      if (bestY < 0 || cnt === 0) return null;
      return { x: sumX / cnt, y: bestY - 1 };
    };

    const dripM = findLowestInkInBand(0.17, 0.25, 0.38, 0.56);
    const dripY = findLowestInkInBand(0.65, 0.76, 0.48, 0.65);
    const dripC = findLowestInkInBand(0.03, 0.14, 0.8, 0.99);
    const dripS1 = findLowestInkInBand(0.42, 0.52, 0.78, 0.96);
    const dripS2 = findLowestInkInBand(0.86, 0.96, 0.76, 0.92);

    // 【防踩坑 2】严格按「第一行 Merry → 右上小圣诞帽 → 第二行 Christmas」顺序构造软边揭示轨道！
    const toPt = (u, v) => ({ x: drawX + drawW * u, y: drawY + drawH * v });
    const m0 = toPt(0.16, 0.38);
    const m1 = toPt(0.82, 0.44);
    const h0 = toPt(0.68, 0.15);
    const h1 = toPt(0.95, 0.17);
    const c0 = toPt(0.02, 0.77);
    const c1 = toPt(0.99, 0.77);

    const merryDrips = [];
    if (dripM) merryDrips.push({ t: 0.16, x: dripM.x, y: dripM.y, len: 56, maxR: 4.3, delay: 0.42 });
    if (dripY) merryDrips.push({ t: 0.88, x: dripY.x, y: dripY.y, len: 86, maxR: 4.8, delay: 0.32 });

    const xmasDrips = [];
    if (dripC) xmasDrips.push({ t: 0.1, x: dripC.x, y: dripC.y, len: 74, maxR: 4.5, delay: 0.45 });
    if (dripS1) xmasDrips.push({ t: 0.48, x: dripS1.x, y: dripS1.y, len: 50, maxR: 3.9, delay: 0.65 });
    if (dripS2) xmasDrips.push({ t: 0.92, x: dripS2.x, y: dripS2.y, len: 68, maxR: 4.4, delay: 0.5 });

    this.revealSegments = [
      // 1. 第一行 Merry（贴合两行空隙的阶梯多边形裁剪，仅在 y 垂尾下探，绝不扫到下方 C/h/t 顶部！）
      {
        x0: m0.x,
        y0: m0.y,
        x1: m1.x,
        y1: m1.y,
        clipPoly: [
          toPt(0.14, 0.10),
          toPt(0.66, 0.10),
          toPt(0.66, 0.31),
          toPt(0.86, 0.31),
          toPt(0.86, 0.635),
          toPt(0.60, 0.635),
          toPt(0.57, 0.515),
          toPt(0.14, 0.515),
        ],
        excludeBox: null,
        brushR: drawH * 0.34,
        len: Math.hypot(m1.x - m0.x, m1.y - m0.y),
        drips: merryDrips,
        spawned: new Set(),
      },
      // 2. 右上小圣诞帽
      {
        x0: h0.x,
        y0: h0.y,
        x1: h1.x,
        y1: h1.y,
        clipBox: { x: drawX + drawW * 0.66, y: drawY - 8, w: drawW * 0.36, h: drawH * 0.33 },
        excludeBox: null,
        brushR: drawH * 0.24,
        len: Math.hypot(h1.x - h0.x, h1.y - h0.y),
        drips: [],
        spawned: new Set(),
      },
      // 3. 第二行 Christmas（与第一行互补阶梯裁剪，完整覆盖 C/h/t 顶部）
      {
        x0: c0.x,
        y0: c0.y,
        x1: c1.x,
        y1: c1.y,
        clipPoly: [
          toPt(-0.02, 0.515),
          toPt(0.57, 0.515),
          toPt(0.60, 0.635),
          toPt(0.76, 0.635),
          toPt(0.79, 0.54),
          toPt(1.03, 0.54),
          toPt(1.03, 1.04),
          toPt(-0.02, 1.04),
        ],
        excludeBox: null,
        brushR: drawH * 0.32,
        len: Math.hypot(c1.x - c0.x, c1.y - c0.y),
        drips: xmasDrips,
        spawned: new Set(),
      },
    ];

    const totalLen = this.revealSegments.reduce((acc, seg) => acc + seg.len, 0);
    this.revealSpeed = totalLen / 2.55;
  }

  _spawnGravityDrop(x, y, maxR, gatherDelay, targetLen) {
    const clampedLen = Math.max(32, Math.min(94, targetLen * (0.88 + Math.random() * 0.22)));
    this.gravityDrops.push({
      x,
      y,
      trailPts: [{ x, y }],
      r: 1.9,
      maxR: maxR * (0.9 + Math.random() * 0.18),
      state: 'gathering',
      gatherTime: Math.max(0.24, gatherDelay * (0.75 + Math.random() * 0.35)),
      elapsed: 0,
      vy: 0,
      targetVy: 22 + Math.random() * 16,
      jitterPhase: Math.random() * Math.PI * 2,
      maxSlideDist: clampedLen,
      slidDist: 0,
    });
  }

  _stampRevealInClip(x, y, r, seg) {
    const rc = this.revealCtx;
    rc.save();
    if (seg.clipPoly && seg.clipPoly.length >= 3) {
      rc.beginPath();
      rc.moveTo(seg.clipPoly[0].x, seg.clipPoly[0].y);
      for (let i = 1; i < seg.clipPoly.length; i++) {
        rc.lineTo(seg.clipPoly[i].x, seg.clipPoly[i].y);
      }
      rc.closePath();
      rc.clip();
    } else if (seg.clipBox) {
      rc.beginPath();
      rc.rect(seg.clipBox.x, seg.clipBox.y, seg.clipBox.w, seg.clipBox.h);
      rc.clip();
    }
    const g = rc.createRadialGradient(x, y, r * 0.58, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    rc.fillStyle = g;
    rc.beginPath();
    rc.arc(x, y, r, 0, Math.PI * 2);
    rc.fill();
    rc.restore();

    if (seg.excludeBox) {
      rc.clearRect(seg.excludeBox.x, seg.excludeBox.y, seg.excludeBox.w, seg.excludeBox.h);
    }
  }

  _instantCompleteReveal() {
    this.revealCtx.fillStyle = '#ffffff';
    this.revealCtx.fillRect(0, 0, this.w, this.h);
    for (const seg of this.revealSegments) {
      for (let i = 0; i < seg.drips.length; i++) {
        if (seg.spawned.has(i)) continue;
        seg.spawned.add(i);
        const d = seg.drips[i];
        this._spawnGravityDrop(d.x, d.y, d.maxR, d.delay, d.len);
      }
    }
    this.revealIdx = this.revealSegments.length;
    this.writingDone = true;
    this.maskDirty = true;
  }

  _updateReveal(dt) {
    if (!this.maskImgReady || this.revealSegments.length === 0) return;

    // 写字完成后停留约 1.2 秒展示完整字迹与水痕滑落，随后自动丝滑穿窗！
    if (this.writingDone) {
      this.postWriteHold += dt;
      if (this.postWriteHold >= 1.2 && !this.isPassing) {
        if (this.onAutoEnter) this.onAutoEnter();
        else this.startSlidePast();
      }
      return;
    }

    if (this.pauseTimer > 0) {
      this.pauseTimer -= dt;
      return;
    }

    const seg = this.revealSegments[this.revealIdx];
    const prevDist = this.revealDist;
    const uMid = Math.min(1, this.revealDist / Math.max(1, seg.len));
    const rhythm = 0.74 + 0.44 * Math.sin(uMid * Math.PI);
    this.revealDist = Math.min(seg.len, this.revealDist + this.revealSpeed * rhythm * dt);

    const steps = Math.max(1, Math.ceil((this.revealDist - prevDist) / Math.max(8, seg.brushR * 0.24)));
    for (let i = 0; i <= steps; i++) {
      const d = prevDist + ((this.revealDist - prevDist) * i) / steps;
      const t = d / Math.max(1, seg.len);
      const x = seg.x0 + (seg.x1 - seg.x0) * t;
      const y = seg.y0 + (seg.y1 - seg.y0) * t;
      this._stampRevealInClip(x, y, seg.brushR, seg);
    }

    const progress = this.revealDist / Math.max(1, seg.len);
    for (let i = 0; i < seg.drips.length; i++) {
      if (seg.spawned.has(i)) continue;
      if (progress >= seg.drips[i].t) {
        seg.spawned.add(i);
        const dr = seg.drips[i];
        this._spawnGravityDrop(dr.x, dr.y, dr.maxR, dr.delay, dr.len);
      }
    }

    this.maskDirty = true;

    if (this.revealDist >= seg.len) {
      this.revealIdx++;
      this.revealDist = 0;
      this.pauseTimer = this.revealIdx === 1 ? 0.1 : 0.14;
      if (this.revealIdx >= this.revealSegments.length) {
        // 补满整张 revealCanvas 确保字形边角 100% 完整无遗漏
        this.revealCtx.fillStyle = '#ffffff';
        this.revealCtx.fillRect(0, 0, this.w, this.h);
        this.writingDone = true;
        this.postWriteHold = 0;
        this.maskDirty = true;
      }
    }
  }

  _updateGravityDrops(dt) {
    let moved = false;
    for (const d of this.gravityDrops) {
      if (d.state === 'gathering') {
        d.elapsed += dt;
        const p = Math.min(1, d.elapsed / d.gatherTime);
        d.r = 1.9 + (d.maxR - 1.9) * (p * p * (3 - 2 * p));
        if (p >= 1) {
          d.state = 'sliding';
          d.elapsed = 0;
        }
      } else if (d.state === 'sliding') {
        d.elapsed += dt;
        const stickSlip = 0.72 + 0.28 * Math.sin(d.elapsed * 2.8 + d.jitterPhase);
        d.vy = Math.min(d.targetVy, d.vy + 24 * dt);
        const dy = d.vy * stickSlip * dt;
        const dx = Math.sin(d.slidDist * 0.13 + d.jitterPhase) * 0.04 * (dy > 0.1 ? 1 : 0);

        d.x += dx;
        d.y += dy;
        d.slidDist += dy;

        const last = d.trailPts[d.trailPts.length - 1];
        if (Math.hypot(d.x - last.x, d.y - last.y) >= 1.6) {
          d.trailPts.push({ x: d.x, y: d.y });
          moved = true;
        }

        d.r = Math.max(3.2, d.maxR * (1 - (d.slidDist / (d.maxSlideDist * 2.5)) * 0.14));
        if (d.slidDist >= d.maxSlideDist || d.y > this.h - 20) {
          d.trailPts.push({ x: d.x, y: d.y });
          d.state = 'resting';
          moved = true;
        }
      }
    }
    if (moved) this.maskDirty = true;
  }

  _fillTaperedClearTrail(ctx, trailPts) {
    if (trailPts.length < 2) return;
    const n = trailPts.length;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const u = i / Math.max(1, n - 1);
      const hw = 1.45 - u * 0.75; // 2.9px -> 1.4px 渐细透明水痕
      if (i === 0) ctx.moveTo(trailPts[i].x - hw, trailPts[i].y);
      else ctx.lineTo(trailPts[i].x - hw, trailPts[i].y);
    }
    for (let i = n - 1; i >= 0; i--) {
      const u = i / Math.max(1, n - 1);
      const hw = 1.45 - u * 0.75;
      ctx.lineTo(trailPts[i].x + hw, trailPts[i].y);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 【防踩坑 2】笔画下沿 25% 微弱冰白液体高光（opacity 0.35）严格与已揭示的 textMaskCanvas 同步，绝不提前露出、绝无整圈白线！
  _rebuildMasksAndBottomSpec() {
    const w = this.w;
    const h = this.h;

    // 1. 当前已写出的文字蒙版 = fullTextCanvas ∩ revealCanvas
    const tc = this.textMaskCtx;
    tc.globalCompositeOperation = 'source-over';
    tc.clearRect(0, 0, w, h);
    tc.drawImage(this.fullTextCanvas, 0, 0);
    tc.globalCompositeOperation = 'destination-in';
    tc.drawImage(this.revealCanvas, 0, 0);
    tc.globalCompositeOperation = 'source-over';

    // 2. 带 1.8px 柔和羽化的总擦除蒙版 maskCanvas
    const mc = this.maskCtx;
    mc.clearRect(0, 0, w, h);
    mc.save();
    if ('filter' in mc) mc.filter = 'blur(1.8px)';
    mc.drawImage(this.textMaskCanvas, 0, 0);
    mc.restore();

    mc.fillStyle = '#ffffff';
    for (const d of this.gravityDrops) {
      this._fillTaperedClearTrail(mc, d.trailPts);
    }

    // 3. 仅在已揭示笔画最下沿 25% 叠加克制的微量冰白/浅蓝液体反光（opacity 0.35）
    const sp = this.specWorkCtx;
    sp.globalCompositeOperation = 'source-over';
    sp.clearRect(0, 0, w, h);
    sp.drawImage(this.textMaskCanvas, 0, 0);
    sp.globalCompositeOperation = 'destination-out';
    sp.drawImage(this.textMaskCanvas, -0.3, -1.5);
    sp.globalCompositeOperation = 'source-in';
    sp.fillStyle = 'rgba(218, 240, 255, 0.36)';
    sp.fillRect(0, 0, w, h);
    if (this.specBreakMask) {
      sp.globalCompositeOperation = 'destination-in';
      sp.drawImage(this.specBreakMask, 0, 0);
    }
    // 二次与当前 revealCanvas 做交集保险，保证水光与书写进度严格同步
    sp.globalCompositeOperation = 'destination-in';
    sp.drawImage(this.revealCanvas, 0, 0);

    this.maskDirty = false;
  }

  _captureSharpAndBlurredBackdrops() {
    if (this.sources.length === 0) return false;
    const sc = this.sharpBgCtx;
    const sw = this.sharpBg.width;
    const sh = this.sharpBg.height;

    sc.clearRect(0, 0, sw, sh);
    sc.imageSmoothingEnabled = true;
    sc.imageSmoothingQuality = 'high';
    let drew = false;
    for (const src of this.sources) {
      if (src && src.width > 0 && src.height > 0) {
        try {
          sc.drawImage(src, 0, 0, sw, sh);
          drew = true;
        } catch (_) {
          // 忽略偶发未就绪帧
        }
      }
    }
    if (!drew) return false;

    // 在底层景物之上叠加高饱和圣诞彩灯散景（暖金/珊瑚粉/冰青/路灯暖黄），让雾面与折射水珠泛出丰富冷暖光彩！
    if (this.bokehCanvas) {
      sc.save();
      sc.globalCompositeOperation = 'screen';
      sc.globalAlpha = 0.92;
      sc.drawImage(this.bokehCanvas, 0, 0, sw, sh);
      sc.restore();
    }

    const ba = this.blurCtxA;
    const aw = this.blurBufA.width;
    const ah = this.blurBufA.height;
    ba.save();
    ba.clearRect(0, 0, aw, ah);
    ba.imageSmoothingEnabled = true;
    ba.imageSmoothingQuality = 'high';
    if ('filter' in ba) ba.filter = 'blur(2.4px)';
    ba.drawImage(this.sharpBg, 0, 0, aw, ah);
    ba.restore();

    const bb = this.blurCtxB;
    const bw = this.blurBufB.width;
    const bh = this.blurBufB.height;
    bb.save();
    bb.clearRect(0, 0, bw, bh);
    bb.imageSmoothingEnabled = true;
    bb.imageSmoothingQuality = 'high';
    if ('filter' in bb) bb.filter = 'blur(1.5px)';
    bb.drawImage(this.blurBufA, 0, 0, bw, bh);
    bb.restore();
    return true;
  }

  // 无黑边贴纸感！柔和半透明玻璃凝水环与细水雾珠（内部裁剪 1.15x 折射背景 + 极淡冷蓝半透明弧线 + 底部柔白光）
  _drawSoftCondensationDrop(ctx, x, y, rx, ry, rot, skew, alpha, hasSharpBg, isMist = false, isTeardrop = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    if (isMist) {
      // 极柔细小水雾珠（零黑边，自然融进窗雾）
      const mg = ctx.createRadialGradient(-rx * 0.2, ry * 0.25, 0.1, 0, 0, ry * 1.2);
      mg.addColorStop(0, `rgba(232, 246, 255, ${(0.34 * alpha).toFixed(3)})`);
      mg.addColorStop(0.65, `rgba(148, 198, 248, ${(0.1 * alpha).toFixed(3)})`);
      mg.addColorStop(1, 'rgba(80, 130, 200, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // 极柔和的外侧微暗晕（融入窗雾，绝无硬黑贴纸感）
    ctx.fillStyle = `rgba(12, 34, 78, ${(0.09 * alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0.3, ry * 0.34, rx * 0.84, ry * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    if (isTeardrop) {
      ctx.moveTo(0, -ry * 1.18);
      ctx.bezierCurveTo(rx * 1.02, -ry * 0.14, rx * 1.02, ry * 0.84, 0, ry);
      ctx.bezierCurveTo(-rx * 1.02, ry * 0.84, -rx * 1.02, -ry * 0.14, 0, -ry * 1.18);
    } else {
      // 更自然的不规则圆润凝水珠轮廓（非尖顶水滴图标）
      const k = skew * 0.55;
      ctx.moveTo(rx * k, -ry * 0.94);
      ctx.bezierCurveTo(rx * (1.06 + k * 0.25), -ry * 0.88, rx * 1.08, ry * 0.58, rx * 0.08, ry * 0.96);
      ctx.bezierCurveTo(-rx * 0.96, ry * 0.92, -rx * (1.08 - k * 0.25), -ry * 0.62, rx * k, -ry * 0.94);
    }
    ctx.closePath();

    // 半透明冷蓝水珠内腔 + 柔和 1.15x 折射背景（控制透明度，杜绝深夜天空把水珠染成黑豆！）
    ctx.save();
    ctx.clip();
    if (hasSharpBg) {
      const sw = this.sharpBg.width;
      const sh = this.sharpBg.height;
      const scaleX = sw / this.w;
      const scaleY = sh / this.h;
      const zoom = 1.15;
      const srcW = (rx * 2.4 * scaleX) / zoom;
      const srcH = (ry * 2.4 * scaleY) / zoom;
      const sx = Math.max(0, Math.min(sw - srcW, (x + rx * 0.3) * scaleX - srcW * 0.5));
      const sy = Math.max(0, Math.min(sh - srcH, (y - ry * 0.3) * scaleY - srcH * 0.5));
      ctx.globalAlpha = isTeardrop ? 0.44 : 0.34;
      ctx.drawImage(this.sharpBg, sx, sy, srcW, srcH, -rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
      ctx.globalAlpha = 1;
    }
    const sheen = ctx.createRadialGradient(-rx * 0.12, ry * 0.34, rx * 0.06, 0, 0, Math.max(rx, ry) * 1.15);
    sheen.addColorStop(0, `rgba(220, 240, 255, ${(0.32 * alpha).toFixed(3)})`);
    sheen.addColorStop(0.55, `rgba(124, 176, 236, ${(0.22 * alpha).toFixed(3)})`);
    sheen.addColorStop(1, `rgba(70, 122, 198, ${(0.16 * alpha).toFixed(3)})`);
    ctx.fillStyle = sheen;
    ctx.fillRect(-rx * 1.2, -ry * 1.3, rx * 2.4, ry * 2.6);
    ctx.restore();

    // 极淡半透明冷蓝玻璃水环边（上方极淡暗冷蓝、下方微亮，彻底告别黑框贴纸）
    ctx.strokeStyle = `rgba(38, 78, 146, ${(0.24 * alpha).toFixed(3)})`;
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // 底部柔和白光月牙反光
    ctx.strokeStyle = `rgba(240, 248, 255, ${(0.48 * alpha).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.75, Math.min(1.25, rx * 0.2));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, ry * 0.14, Math.min(rx, ry) * 0.56, Math.PI * 0.26, Math.PI * 0.74);
    ctx.stroke();
    ctx.restore();
  }

  _drawClearTrailSheenAndBead(ctx, d, hasSharpBg) {
    if (d.trailPts.length >= 2) {
      ctx.save();
      const first = d.trailPts[0];
      const last = d.trailPts[d.trailPts.length - 1];
      const lg = ctx.createLinearGradient(first.x, first.y, last.x, last.y);
      lg.addColorStop(0, 'rgba(220, 240, 255, 0.42)');
      lg.addColorStop(0.55, 'rgba(205, 234, 255, 0.22)');
      lg.addColorStop(1, 'rgba(235, 248, 255, 0.56)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < d.trailPts.length; i++) {
        const u = i / Math.max(1, d.trailPts.length - 1);
        const shiftX = -(1.15 - u * 0.55);
        if (i === 0) ctx.moveTo(d.trailPts[i].x + shiftX, d.trailPts[i].y);
        else ctx.lineTo(d.trailPts[i].x + shiftX, d.trailPts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    this._drawSoftCondensationDrop(
      ctx,
      d.x,
      d.y,
      d.r * 0.9,
      d.r * (d.slidDist > 4 ? 1.24 : 1.1),
      0,
      0,
      0.88,
      hasSharpBg,
      false,
      d.slidDist > 4
    );
  }

  // 带柔光晕（shadowBlur）与半透明渐变的轻盈冰霜雪花，自然融入雾面（彻底告别硬边 UI 图标感！）
  _drawGlowingFrostSnowflake(ctx, x, y, r, rot, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = 'rgba(186, 226, 255, 0.72)';
    ctx.shadowBlur = 7;

    const grad = ctx.createRadialGradient(0, 0, 0.5, 0, 0, r);
    grad.addColorStop(0, 'rgba(246, 252, 255, 0.92)');
    grad.addColorStop(0.65, 'rgba(210, 236, 255, 0.62)');
    grad.addColorStop(1, 'rgba(176, 218, 255, 0.16)');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(0.95, r * 0.085);

    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(-r * 0.24, -r * 0.66);
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(r * 0.24, -r * 0.66);
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(-r * 0.18, -r * 0.88);
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(r * 0.18, -r * 0.88);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  startHandwriting() {
    this.handwritingStarted = true;
    this.pauseTimer = 0.14;
  }

  // 【防踩坑 4】零跳变 + 防重影 GPU 穿窗运镜：
  // - 模糊景物快照层 (#intro-glass-blur-canvas) 在 0%~58% 平滑淡出至完全透明，杜绝双树重影
  // - 整个玻璃层从 scale(1) -> scale(8.2) 滑出视野，blur(0->12px) 与 opacity(1->0) 从 0%->100% 极其丝滑连续过渡，彻底消除 00:05.3 跳变！
  startSlidePast() {
    if (this.isPassing || this.done) return;
    this.isPassing = true;
    this.handwritingStarted = true;

    if (!this.writingDone && this.maskImgReady) {
      this._instantCompleteReveal();
    }
    this.render(true);
    this.frozen = true;

    const pane = this.pane;
    pane.style.transformOrigin = this.zoomOriginPct || '45% 50%';
    pane.style.pointerEvents = 'none';

    const duration = 2150;
    if (typeof pane.animate === 'function') {
      const zoomAnim = pane.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1)' },
          { transform: 'translate3d(0, 0, 0) scale(8.2)' },
        ],
        {
          duration,
          easing: 'cubic-bezier(0.5, 0.04, 0.22, 1)',
          fill: 'forwards',
        }
      );

      // 模糊景物快照层在推进前中段（0%~58%）极其平滑淡出至 0，彻底杜绝双树重影！
      if (this.blurCanvas) {
        this.blurCanvas.animate(
          [
            { offset: 0, opacity: 1, easing: 'ease-out' },
            { offset: 0.58, opacity: 0 },
            { offset: 1, opacity: 0 },
          ],
          { duration, fill: 'forwards' }
        );
      }

      // 整体玻璃层 blur(0->12px) 与 opacity(1->0) 随 0%->100% 丝滑连续线性/缓动过渡，零跳变！
      pane.animate(
        [
          { offset: 0, opacity: 1, filter: 'blur(0px)' },
          { offset: 0.22, opacity: 0.96, filter: 'blur(2.2px)' },
          { offset: 0.65, opacity: 0.48, filter: 'blur(7.8px)' },
          { offset: 0.96, opacity: 0, filter: 'blur(12px)' },
          { offset: 1, opacity: 0, filter: 'blur(12px)' },
        ],
        {
          duration,
          easing: 'linear',
          fill: 'forwards',
        }
      );

      zoomAnim.onfinish = () => {
        this.done = true;
        pane.style.opacity = '0';
        pane.style.pointerEvents = 'none';
        pane.classList.add('hidden');
      };
    } else {
      if (this.blurCanvas) {
        this.blurCanvas.style.transition = `opacity ${Math.round(duration * 0.58)}ms ease-out`;
        requestAnimationFrame(() => {
          this.blurCanvas.style.opacity = '0';
        });
      }
      pane.style.transition = `transform ${duration}ms cubic-bezier(0.5, 0.04, 0.22, 1), opacity ${duration}ms linear, filter ${duration}ms linear`;
      requestAnimationFrame(() => {
        pane.style.transform = 'translate3d(0, 0, 0) scale(8.2)';
        pane.style.filter = 'blur(12px)';
        pane.style.opacity = '0';
      });
      setTimeout(() => {
        this.done = true;
        pane.classList.add('hidden');
      }, duration + 60);
    }
  }

  update(dt) {
    if (this.done || this.frozen) return;
    if (this.handwritingStarted) {
      this._updateReveal(dt);
      this._updateGravityDrops(dt);
    }
    this.render(true);
  }

  render(includeLiveBackdrop = true) {
    if (!this.fogTile || this.frozen) return;
    const w = this.w;
    const h = this.h;

    if (this.maskDirty) {
      this._rebuildMasksAndBottomSpec();
    }

    const hasLiveBg = includeLiveBackdrop && this._captureSharpAndBlurredBackdrops();

    // 1A. 独立磨砂模糊景物层（承载含彩灯 Bokeh 的 9~10px 模糊窗外景物 -> 2px 柔边擦穿，推进 0%~58% 淡出防双影）
    if (this.blurCanvasCtx) {
      const bc = this.blurCanvasCtx;
      bc.globalCompositeOperation = 'source-over';
      bc.clearRect(0, 0, w, h);
      if (hasLiveBg) {
        bc.save();
        bc.globalAlpha = 0.88;
        bc.imageSmoothingEnabled = true;
        bc.imageSmoothingQuality = 'high';
        bc.drawImage(this.blurBufB, 0, 0, w, h);
        bc.restore();
        bc.globalCompositeOperation = 'destination-out';
        bc.drawImage(this.maskCanvas, 0, 0, w, h);
        bc.globalCompositeOperation = 'source-over';
      }
    }

    // 1B. 不均匀冷冬雾面 + 彩灯柔晕 -> 1.8px 柔边擦除
    const fw = this.fogWorkCtx;
    fw.globalCompositeOperation = 'source-over';
    fw.clearRect(0, 0, w, h);
    if (this.bokehCanvas) {
      fw.save();
      fw.globalAlpha = 0.42;
      fw.drawImage(this.bokehCanvas, 0, 0, w, h);
      fw.restore();
    }
    fw.drawImage(this.fogTile, 0, 0, w, h);
    fw.globalCompositeOperation = 'destination-out';
    fw.drawImage(this.maskCanvas, 0, 0, w, h);

    // 2. 合成到主显示画布
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.fogWork, 0, 0, w, h);

    // 3. 笔画内部：极淡深夜钴蓝增强对比 + 背后彩灯光斑柔和溢色（绝不死灰黑！）
    const fx = this.fxWorkCtx;
    fx.globalCompositeOperation = 'source-over';
    fx.clearRect(0, 0, w, h);
    fx.fillStyle = 'rgba(6, 14, 42, 0.24)';
    fx.fillRect(0, 0, w, h);
    fx.globalCompositeOperation = 'destination-in';
    fx.drawImage(this.textMaskCanvas, 0, 0, w, h);
    ctx.drawImage(this.fxWork, 0, 0, w, h);

    if (hasLiveBg) {
      fx.globalCompositeOperation = 'source-over';
      fx.clearRect(0, 0, w, h);
      fx.imageSmoothingEnabled = true;
      fx.imageSmoothingQuality = 'high';
      fx.drawImage(this.blurBufA, 0, 0, w, h);
      fx.globalCompositeOperation = 'destination-in';
      fx.drawImage(this.textMaskCanvas, 0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.3;
      ctx.drawImage(this.fxWork, 0, 0, w, h);
      ctx.restore();
    }

    // 4. 仅在已揭示笔画最下沿 25% 叠加克制冰白液体高光（opacity 0.35，随书写进度同步出现）
    ctx.drawImage(this.specWork, 0, 0, w, h);

    // 5. 成簇柔和透明冷凝水珠、细水雾珠 & 冰霜柔光雪花
    for (const d of this.surfaceDrops) {
      this._drawSoftCondensationDrop(ctx, d.x * w, d.y * h, d.rx, d.ry, d.rot, d.skew, d.alpha, hasLiveBg, d.isMist, false);
    }
    const sfScale = Math.max(0.75, Math.min(w / 920, h / 580));
    for (const sf of this.snowflakes) {
      this._drawGlowingFrostSnowflake(ctx, sf.x * w, sf.y * h, sf.r * sfScale, sf.rot, sf.alpha);
    }

    // 6. 5 条自动吸附笔画最底端的透明垂坠水痕 + 柔和折射水珠（零黑线！）
    for (const d of this.gravityDrops) {
      this._drawClearTrailSheenAndBead(ctx, d, hasLiveBg);
    }
  }
}
