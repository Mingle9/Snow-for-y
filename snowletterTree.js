// ============================================================
// 🌲 纯正 Snowletter 立体精致圣诞树移植系统（银蓝冷调 + 暖金点缀）
// - 严格只移植 snowletter.html 5 大核心模块：
//   1) 26 层黄金角螺旋树枝 + 7 色银蓝/象牙白针叶 + 单张 2x 离屏增量缓存 plate (1040x1240)
//   2) 前后分层双螺旋光带（冰蓝 4 层柔光 + 暖金 3 层柔光 + 行进光头星芒）
//   3) 71 颗 5 组低饱和金属质感挂球（gold / ice / pearl / steel / violet）
//   4) 树冠内克制 sin^9 高次方呼吸星芒（glints）
//   5) 10 切面暖金树顶星 + 9 道射线 + 水平镜头拉丝光晕（star）
// - 彻底剥离：左侧代码、飞入光点 couriers、烟花 fireworks、原简笔礼盒、右下角文字与按钮
// - 完整保留：我方 8 个高质感丝绒缎带可拆礼盒 + 7 张贴树半透冰晶隐藏照片卡
// - 精准衔接起雾玻璃穿越时间轴：开场雾后先快速成型 90% 饱满枝叶，穿窗后依次触发挂球渐显 → 双光带盘旋升起 → 树顶金星点亮！
// ============================================================

const TAU = Math.PI * 2;
// 更舒缓梦幻的慢镜生长节奏（0.65 = 原版节奏的 65%，双螺旋光带与金星绽放更从容浪漫）
const TREE_SPEED = 0.65;
const PREGROW_TARGET_T = 2.65; // 开场雾后预生长至 ~2.65s（透出优雅银蓝树影轮廓，挂球/灯带/金星待机）

const clamp = (x) => Math.max(0, Math.min(1, x));
const sm = (x) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};

export class NativeHiDPISnowletterStage {
  constructor(canvasEl, photosConfig = []) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.photosConfig = photosConfig;

    this._seed = 82361;
    this.crownY = 104;
    this.foot = 545;

    // 1. 升级 4x 超清 Retina 透明离屏增量缓存 plate (2080x2480)，近景大运镜推近依然根根针叶分明不糊不平！
    this.plate = document.createElement('canvas');
    this.plate.width = 2080;
    this.plate.height = 2480;
    this.pc = this.plate.getContext('2d');
    this.pc.scale(4, 4);
    this.pc.translate(260, 0);
    this.pc.lineCap = 'round';

    this.branches = [];
    this.baubles = [];
    this.glints = [];
    this.wire = [];
    this.strokes = [];

    // 完整保留我方 8 个高质感可独立拆开的丝绒礼盒（位于树底前方）
    this.presents = [
      [-188, 548, 28, 32, 13, 'navy'],
      [-146, 558, 32, 26, 13, 'rose'],
      [-104, 568, 26, 33, 12, 'navy'],
      [-60, 572, 38, 19, 13, 'white'],
      [-14, 580, 24, 18, 11, 'pale'],
      [30, 570, 36, 30, 14, 'navy'],
      [76, 562, 26, 22, 11, 'rose'],
      [112, 554, 24, 20, 10, 'pale'],
    ];
    this.giftStates = this.presents.map((_, idx) => ({
      index: idx,
      state: 'closed',
      animT: 0,
    }));
    this.unboxSparks = [];
    this.lastScreenGifts = [];

    // 统一紧凑时间轴（由 TREE_SPEED 控制）：
    // - 开场起雾手写期间：静静预生长到 treeTime = 1.0s（底中段 35%~45% 饱满轮廓，挂球/灯带/金星均待机）
    // - 点击穿窗瞬间：无缝接续高速时间轴 → 1.0~2.0s 树冠长满 + 1.1~2.3s 金属球浮现 → 1.7/1.95s 双色螺旋冲顶 → 3.25~3.85s 树顶金星卡点绽放！
    this.cursor = 0;
    this.paintTime = -1;
    this.clock = 0;
    this.treeTime = 1.2;
    this.entered = false;

    // 7 张环绕树的半透冰晶隐藏照片卡状态
    this.orbitAngle = 0;
    this.pauseOrbit = false;
    this.hiddenPhotoIdx = null;
    this.hoveredPhotoIdx = null;
    this.hoveredGiftIdx = null;
    this.viewedSet = new Set();
    this.orbitItems = [];
    this.lastScreenPhotos = [];

    // 树顶金星点亮回调 & 终极许愿彩蛋状态
    this.onStarLit = null;
    this.starLitFired = false;
    this.hoveredStar = false;
    this.starWishTriggered = false;
    this.lastScreenStar = null;

    // 偶发静谧流星（每 12~18 秒随机划过夜空上方，避开树顶）
    this.meteors = [];
    this.nextMeteorAt = 12 + Math.random() * 6;
    this.enteredElapsed = 0;

    // 树顶金星许愿全屏特效状态（全屏星光涟漪 + 4 颗错落流星雨 + 3.8s 全屏漫天暖金星尘雨 + 金星盛放）
    this.wishRain = [];
    this.wishRainRemain = 0;
    this.wishRainAccum = 0;
    this.wishWaves = [];
    this.wishMeteorQueue = [];
    this.wishStarBloom = 0;

    // 拆完 8 个礼盒触发的「最终大礼」压轴聚光特效（8 道弧线光流旋聚 + 中心柔和绽放星尘 + 拆完后落地停驻在树前正中雪地的可重开大礼盒）
    this.summonStreams = [];
    this.summonSparks = [];
    this.summonConvergeGlow = 0;
    this.summonCenter = { x: 0, y: 0 };
    this.finalGroundGift = {
      visible: false,
      appearT: 0,
      box: [-26, 616, 40, 28, 15, 'royalGold'],
      state: 'opened',
      animT: 0,
      index: 8,
    };
    this.hoveredFinalGift = false;
    this.lastScreenFinalGift = null;

    // 穿窗后极克制的指尖/鼠标香槟金+冰白微光星尘拖尾（屏幕坐标系，上限 36 粒）
    this.pointerStardust = [];

    this._buildSnowletterTree();
    this._buildOrbitPhotos();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this._growPlate(this.treeTime);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.dpr = dpr;
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
  }

  _rand() {
    this._seed = (1664525 * this._seed + 1013904223) >>> 0;
    return this._seed / 4294967296;
  }

  _between(a, b) {
    return a + this._rand() * (b - a);
  }

  _pick(arr) {
    return arr[Math.floor(this._rand() * arr.length)];
  }

  _gauss() {
    return this._rand() + this._rand() + this._rand() - 1.5;
  }

  _project(x, y, z) {
    return [x, y + z * 0.16];
  }

  _onBranch(b, f) {
    return this._project(b.x * f, b.y + b.drop * f ** 0.83 - 11 * f ** 3, b.z * f);
  }

  // ==========================================================
  // 4x 超清立体精细圣诞树：深邃暗松内芯 + 32 层黄金角纤细银霜针叶 + 高密霜晶 + 精致实木树干
  // ==========================================================
  _buildSnowletterTree() {
    // 7 色外层银蓝/象牙白落霜针叶 + 3 色深邃内层冷杉松针（大幅拉出 3D 体积纵深感，绝不发平像贴图！）
    const needles = ['#f2f9ff', '#bfd9f4', '#e4e9fc', '#9eb5da', '#fff8ed', '#cce2ee', '#98bcd9'];
    const deepNeedles = ['#1a324d', '#243e5d', '#314f70'];

    // 1. 32 层黄金角螺旋分支 + z 轴前后排序 + 更精细的针叶密度、双段绒霜与极细四角霜芒
    for (let tier = 0; tier < 32; tier++) {
      const u = (tier + 0.28) / 32;
      const half = 7 + 174 * u ** 0.94;
      const y = this.crownY + u * (this.foot - this.crownY - 26);
      const n = 14 + Math.floor(u * 9);
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + tier * 2.399 + this._between(-0.09, 0.09);
        const radius = half * this._between(0.7, 1.09);
        const z = Math.sin(a) * radius;
        const x = Math.cos(a) * radius;
        const arm = {
          z,
          x,
          y,
          radius,
          drop: this._between(11, 27) + u * 17,
          shade: Math.sin(a) * 0.5 + 0.5,
          pts: [],
        };
        const num = Math.ceil(16 + radius * 0.5);
        for (let k = 0; k < num; k++) {
          const f = this._between(0.08, 1);
          const len = this._between(2.6, 8.6) * (1.2 - 0.44 * f) * (1 + 0.28 * u);
          const s = this._rand() < 0.5 ? -1 : 1;
          const px = x * f + this._gauss() * 2.9;
          const py = y + arm.drop * f ** 0.83 - 11 * f ** 3 + z * f * 0.16 + this._gauss() * 2.6;
          const dx = Math.cos(a) * len * (0.2 + this._rand() * 0.62) + s * len * 0.48;
          const dy = -len * this._between(0.46, 1.15);
          // 靠树干内侧/背光面混入深邃暗松针，外侧枝梢呈清透银霜，拉出真实 3D 实体冷杉质感！
          const isInnerCore = f < 0.48 && (arm.shade < 0.55 || this._rand() < 0.48);
          const col = isInnerCore ? this._pick(deepNeedles) : this._pick(needles);
          arm.pts.push({
            f,
            px,
            py,
            dx,
            dy,
            h: this._rand(),
            w: this._between(0.28, 0.72),
            col,
            isInnerCore,
          });
          if (this._rand() < 0.0085) {
            this.glints.push({
              arm,
              f,
              x: px,
              y: py,
              r: this._between(0.85, 3.0),
              phase: this._between(0, TAU),
              spd: this._between(0.75, 1.8),
            });
          }
        }
        this.branches.push(arm);
      }
    }
    this.branches.sort((a, b) => a.z - b.z);

    // 2. 71 颗精细双材质挂球（65% 镜面吹制玻璃 / 35% 磨砂丝绒 + 5 组低饱和冬夜色板 + z 深度压暗 + AO 接触影 + 40% 前景松针半遮挡）
    //    + 34 颗细碎呼吸暖星微灯
    const baubleTones = [
      'champagne',
      'champagne',
      'frostSilver',
      'frostSilver',
      'mistBlue',
      'mistBlue',
      'mattePearl',
      'smokeViolet',
    ];
    const needleCols = ['#edf7ff', '#c6dff6', '#dbe8fa', '#b4d1ec'];
    for (let j = 0; j < 71; j++) {
      const u = Math.sqrt(this._between(0.005, 0.97));
      const a = this._between(-0.23, Math.PI + 0.23);
      const rad = (9 + 164 * u) * this._between(0.75, 1.01);
      const z = Math.sin(a) * rad;
      const r = this._between(2.3, 4.7) * (0.7 + 0.58 * u);
      const depth = clamp((Math.sin(a) + 0.23) / 1.23); // 0=靠里/侧后方, 1=正前方表层
      const material = this._rand() < 0.65 ? 'gloss' : 'velvet';
      const hasHalo = material === 'gloss' && depth > 0.62 && this._rand() < 0.5;

      // 预生成磨砂丝绒球的 6~9 颗极细浅色微粒（零每帧随机、不闪烁）
      const velvetSpecks = [];
      if (material === 'velvet') {
        const sc = 6 + Math.floor(this._rand() * 4);
        for (let k = 0; k < sc; k++) {
          const sa = this._between(0, TAU);
          const sr = Math.sqrt(this._rand()) * 0.72;
          velvetSpecks.push({
            dx: Math.cos(sa) * sr,
            dy: Math.sin(sa) * sr,
            a: this._between(0.08, 0.2),
          });
        }
      }

      // 约 40% 靠里/交错彩球预生成 3~6 根前景半遮挡银白/冰蓝松针（遮住边缘 15%~25%，自然陷进松针间！）
      const occluders = [];
      if (depth < 0.55 || this._rand() < 0.34) {
        const nc = 3 + Math.floor(this._rand() * 4);
        const sideSign = this._rand() < 0.5 ? -1 : 1;
        for (let k = 0; k < nc; k++) {
          const startAng = Math.PI * (0.25 + this._rand() * 0.55) + (k - nc * 0.5) * 0.16;
          const sx = Math.cos(startAng) * r * this._between(0.58, 0.92);
          const sy = Math.sin(startAng) * r * this._between(0.55, 0.9);
          const len = r * this._between(0.65, 1.15);
          const dirAng = startAng + sideSign * this._between(0.55, 1.15);
          occluders.push({
            x0: sx,
            y0: sy,
            x1: sx + Math.cos(dirAng) * len,
            y1: sy + Math.sin(dirAng) * len,
            w: this._between(0.42, 0.72),
            col: this._pick(needleCols),
            alpha: this._between(0.45, 0.76),
          });
        }
      }

      this.baubles.push({
        kind: 'bauble',
        x: Math.cos(a) * rad,
        y: this.crownY + u * (this.foot - this.crownY - 30) + z * 0.16,
        r,
        tone: this._pick(baubleTones),
        material,
        depth,
        hasHalo,
        velvetSpecks,
        occluders,
        z,
        appear: 4.3 + this._between(0, 1.85),
        phase: this._between(0, TAU),
        spd: this._between(0.85, 1.55),
      });
    }
    for (let j = 0; j < 34; j++) {
      const u = Math.sqrt(this._between(0.02, 0.96));
      const a = this._between(-0.2, Math.PI + 0.2);
      const rad = (7 + 162 * u) * this._between(0.65, 1.0);
      const z = Math.sin(a) * rad;
      this.baubles.push({
        kind: 'lamp',
        x: Math.cos(a) * rad,
        y: this.crownY + u * (this.foot - this.crownY - 28) + z * 0.16,
        r: this._between(1.05, 1.75),
        tone: this._pick(['warm', 'warm', 'ice', 'warm', 'ice']),
        z,
        appear: 3.9 + this._between(0, 2.0),
        phase: this._between(0, TAU),
        spd: this._between(1.2, 2.3),
      });
    }
    this.baubles.sort((a, b) => a.z - b.z);

    // 3. 原版前后分层双螺旋光带（strand 0 = 冰蓝 4 层，strand 1 = 暖金 3 层）
    for (const strand of [0, 1]) {
      const points = [];
      for (let i = 0; i <= 690; i++) {
        const u = i / 690;
        const a = u * TAU * (strand ? 4.8 : 4.15) + (strand ? 1.95 : -0.62);
        const r = (5 + 186 * u ** 0.9) * (strand ? 1.04 : 1);
        const z = r * Math.sin(a);
        points.push({
          x: Math.cos(a) * r,
          y: this.crownY - 6 + u * 426 + z * 0.14,
          front: z >= 0,
          u,
        });
      }
      this.wire.push(points);
    }

    // 4. 严格还原 snowletter.html 原模板的分支与针叶生长时间曲线（优雅缓慢绽放）
    const queue = (time, kind, p) => this.strokes.push({ time, kind, p });
    for (const b of this.branches) {
      const height = (this.foot - b.y) / (this.foot - this.crownY);
      b.birth = 0.85 + height * 1.95 + this._between(0, 2.25) + 0.54 * Math.sin(b.y * 0.04 + b.x * 0.016);
      b.duration = this._between(0.83, 1.63);
      const spine = `rgba(162,190,211,${(0.29 + 0.34 * b.shade).toFixed(3)})`;
      let prev = this._onBranch(b, 0);
      for (let i = 1; i <= 20; i++) {
        const f = i / 20;
        const next = this._onBranch(b, f);
        queue(b.birth + b.duration * f, 'line', [...prev, ...next, spine, 0.72]);
        prev = next;
      }
      for (const n of b.pts) {
        const reach = b.birth + b.duration * n.f;
        const bud = reach + 0.09 + n.h * 0.2;
        const midX = n.px + n.dx * 0.46;
        const midY = n.py + n.dy * 0.46;
        const tipX = n.px + n.dx;
        const tipY = n.py + n.dy;
        const alpha = (0.28 + 0.57 * b.shade) * (0.57 + 0.43 * n.h);
        queue(bud, 'line', [n.px, n.py, midX, midY, n.col, n.w, alpha]);
        queue(bud + 0.13, 'line', [midX, midY, tipX, tipY, n.col, n.w, alpha]);
        if (n.h > 0.39) {
          queue(bud + 0.31 + n.h * 0.16, 'dot', [tipX, tipY, n.w * (b.z > 0 ? 1.17 : 0.78), n.col, alpha]);
        }
        if (n.h > 0.83) {
          queue(bud + 0.54, 'dot', [n.px, n.py, n.w * 1.2, n.col, 0.92]);
        }
        if (b.z > 0 && n.h > 0.946) {
          queue(bud + 0.6, 'star', [tipX, tipY, 2 + n.w * 2.4, '#f8fcff', 0.65]);
        }
      }
    }
    this.strokes.sort((a, b) => a.time - b.time);
    this.maxStrokeTime = this.strokes.length ? this.strokes[this.strokes.length - 1].time : 7.0;
  }

  _buildOrbitPhotos() {
    const total = this.photosConfig.length;
    this.orbitItems = this.photosConfig.map((cfg, idx) => {
      const hRatio = idx / Math.max(1, total - 1);
      const orbitY = 192 + hRatio * 274;
      const u = Math.max(0.08, Math.min(1, (orbitY - this.crownY) / (this.foot - this.crownY - 28)));
      const treeHalf = 8 + 171 * u ** 0.94;
      const item = {
        index: idx,
        src: cfg.src,
        img: null,
        thumbCanvas: null,
        orbitY,
        orbitRadius: treeHalf * 0.94 + 14,
        baseAngle: idx * 2.399 + 0.35,
        phase: idx * 1.45,
        tilt: (idx % 2 === 0 ? -1 : 1) * 0.045,
      };
      if (cfg.src) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          item.img = img;
          item.thumbCanvas = this._bakePhotoThumbCard(img);
        };
        img.src = cfg.src;
      }
      return item;
    });
  }

  // 离屏预烘焙小尺寸精致暖白拍立得缩略相框（96x114，仅图片加载时执行一次，确保手机端 7 张全亮起仍稳住 60fps）
  _bakePhotoThumbCard(img) {
    const cw = 96;
    const ch = 114;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');

    const r = 10;
    // 暖白拍立得纸基
    const bg = ctx.createLinearGradient(0, 0, cw, ch);
    bg.addColorStop(0, '#fffdf9');
    bg.addColorStop(0.68, '#faf4ea');
    bg.addColorStop(1, '#f1e6d8');
    ctx.fillStyle = bg;
    this._roundRect(ctx, 1, 1, cw - 2, ch - 2, r);
    ctx.fill();

    // 内部照片区（上方居中裁切，竖图/横图均偏上 30% 对齐人像面部，绝不切头）
    const padX = 7;
    const padTop = 7;
    const padBot = 22;
    const pw = cw - padX * 2;
    const ph = ch - padTop - padBot;

    ctx.save();
    this._roundRect(ctx, padX, padTop, pw, ph, 4);
    ctx.clip();

    const nw = img.naturalWidth || 1;
    const nh = img.naturalHeight || 1;
    const targetRatio = pw / ph;
    const imgRatio = nw / nh;
    let sx = 0;
    let sy = 0;
    let sw = nw;
    let sh = nh;
    if (imgRatio > targetRatio) {
      sw = nh * targetRatio;
      sx = (nw - sw) * 0.5;
    } else {
      sh = nw / targetRatio;
      sy = (nh - sh) * 0.28;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, padX, padTop, pw, ph);

    // 极轻的玻璃斜角反光与相片细内框
    const sheen = ctx.createLinearGradient(padX, padTop, padX + pw, padTop + ph);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    sheen.addColorStop(0.36, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(255, 240, 214, 0.08)');
    ctx.fillStyle = sheen;
    ctx.fillRect(padX, padTop, pw, ph);
    ctx.restore();

    ctx.strokeStyle = 'rgba(136, 112, 86, 0.22)';
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, padX, padTop, pw, ph, 4);
    ctx.stroke();

    // 拍立得底边极简暖金小星点缀
    ctx.fillStyle = 'rgba(182, 152, 114, 0.55)';
    ctx.beginPath();
    ctx.arc(cw * 0.5, ch - padBot * 0.5, 1.8, 0, TAU);
    ctx.fill();

    // 外框精致香槟金包边
    const rim = ctx.createLinearGradient(0, 0, cw, ch);
    rim.addColorStop(0, 'rgba(255, 250, 240, 0.96)');
    rim.addColorStop(0.5, 'rgba(240, 218, 178, 0.85)');
    rim.addColorStop(1, 'rgba(202, 224, 248, 0.88)');
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    this._roundRect(ctx, 1.5, 1.5, cw - 3, ch - 3, r - 0.5);
    ctx.stroke();

    return c;
  }

  // 点击穿窗瞬间：无缝接续高速生长时间轴（镜头穿出文字正好赶上树冠长满、挂球浮现、双流光冲顶与金星点亮！）
  startGrowth() {
    this.entered = true;
  }

  markPhotoViewed(idx) {
    this.viewedSet.add(idx);
  }

  setPhotoHidden(idx) {
    this.hiddenPhotoIdx = idx;
  }

  setOrbitPaused(paused) {
    this.pauseOrbit = paused;
  }

  setHoveredPhoto(idx) {
    this.hoveredPhotoIdx = idx;
  }

  setHoveredGift(idx) {
    this.hoveredGiftIdx = idx;
  }

  setHoveredFinalGift(hovered) {
    this.hoveredFinalGift = Boolean(hovered);
  }

  // 最终大礼拆完后，在树前正中雪地柔和落放这枚压轴鎏金大礼盒（可随时再次点击重开纪念短笺）
  revealFinalGroundGift() {
    if (!this.finalGroundGift.visible) {
      this.finalGroundGift.visible = true;
      this.finalGroundGift.appearT = 0;
      this.finalGroundGift.state = 'opened';
      this.finalGroundGift.animT = 0;
    }
  }

  pulseFinalGroundGift() {
    this.finalGroundGift.state = 'shaking';
    this.finalGroundGift.animT = 0;
  }

  getFinalGroundGiftScreenPos() {
    if (this.lastScreenFinalGift) {
      return { x: this.lastScreenFinalGift.cx, y: this.lastScreenFinalGift.cy };
    }
    return { x: this.viewW * 0.5, y: this.viewH * 0.82 };
  }

  setHoveredStar(hovered) {
    this.hoveredStar = Boolean(hovered);
  }

  setOnStarLit(cb) {
    this.onStarLit = cb;
  }

  // 穿窗后极克制的指尖/鼠标微光星尘（香槟金 + 冰白，每次 1~2 粒，上限 36）
  spawnPointerStardust(clientX, clientY) {
    if (!this.entered) return;
    const count = Math.random() < 0.45 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      if (this.pointerStardust.length >= 36) this.pointerStardust.shift();
      const isGold = Math.random() < 0.56;
      this.pointerStardust.push({
        x: clientX + (Math.random() - 0.5) * 8,
        y: clientY + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 14,
        vy: 14 + Math.random() * 20,
        r: 1.05 + Math.random() * 1.15,
        col: isGold ? [248, 224, 174] : [230, 244, 255],
        isStar: Math.random() < 0.28,
        life: 0,
        maxLife: 0.82 + Math.random() * 0.48,
      });
    }
  }

  // 拆完全部 8 个礼盒触发：8 道香槟金/樱花粉光流从树底 8 只礼盒呈立体螺旋明显向上攀升并汇聚至屏幕正中央（约 1.6s）
  triggerFinalGiftSummon(targetX, targetY) {
    const w = this.viewW || window.innerWidth;
    const h = this.viewH || window.innerHeight;
    const tx = targetX ?? w * 0.5;
    const ty = targetY ?? h * 0.45;
    this.summonCenter = { x: tx, y: ty };
    this.summonStreams = [];
    this.summonConvergeGlow = 0;

    const origins =
      this.lastScreenGifts.length >= 8
        ? this.lastScreenGifts.map((g) => ({ x: g.cx, y: g.cy }))
        : Array.from({ length: 8 }, (_, idx) => ({
            x: w * (0.34 + idx * 0.05),
            y: h * 0.8,
          }));

    const spiralSpanX = Math.min(w * 0.3, 210);
    const spiralSpanY = Math.min(h * 0.09, 64);

    origins.forEach((pt, idx) => {
      const baseAngle = (idx / origins.length) * TAU;
      this.summonStreams.push({
        x0: pt.x,
        y0: pt.y,
        tx,
        ty,
        baseAngle,
        spinDir: idx % 2 === 0 ? 1 : -1,
        spiralSpanX: spiralSpanX * (0.72 + (idx % 3) * 0.16),
        spiralSpanY: spiralSpanY * (0.75 + (idx % 2) * 0.25),
        delay: idx * 0.04,
        duration: 1.42,
        elapsed: 0,
        trail: [],
        isPink: idx % 2 === 1,
        sparkAccum: 0,
        arrived: false,
      });
    });

    // 树周同步轻盈飘落一阵细碎暖金星尘
    const treeX = this.lastScreenStar ? this.lastScreenStar.cx : w * 0.56;
    for (let i = 0; i < 48; i++) {
      const isPink = i % 3 === 0;
      this.summonSparks.push({
        x: treeX + (Math.random() - 0.5) * Math.min(w * 0.56, 460),
        y: h * (0.12 + Math.random() * 0.64),
        vx: (Math.random() - 0.5) * 24,
        vy: 14 + Math.random() * 28,
        gravity: 8,
        drag: 0.99,
        r: 1.2 + Math.random() * 1.9,
        col: isPink ? [255, 192, 222] : [255, 232, 176],
        isStar: i % 3 === 0,
        life: 0,
        maxLife: 1.9 + Math.random() * 1.2,
      });
    }
  }

  // 点击浮空最终礼盒拆开 / 角落重看：中心温和绽放香槟金与樱花粉星尘 + 可选划过一颗流星
  triggerFinalGiftBurst(cx, cy, withMeteor = true) {
    const w = this.viewW || window.innerWidth;
    const h = this.viewH || window.innerHeight;
    const ox = cx ?? w * 0.5;
    const oy = cy ?? h * 0.46;

    if (withMeteor) {
      this._spawnMeteor(true, 0);
    }

    const count = withMeteor ? 64 : 26;
    const tones = [
      [255, 246, 218],
      [255, 224, 158],
      [255, 184, 216],
      [230, 242, 255],
    ];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TAU + (Math.random() - 0.5) * 0.25;
      const spd = (withMeteor ? 65 : 42) + Math.random() * (withMeteor ? 185 : 105);
      this.summonSparks.push({
        x: ox + (Math.random() - 0.5) * 18,
        y: oy + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 18,
        gravity: 48 + Math.random() * 26,
        drag: 0.968,
        r: 1.3 + Math.random() * 2.3,
        col: tones[i % tones.length],
        isStar: i % 3 === 0,
        life: 0,
        maxLife: 1.35 + Math.random() * 1.15,
      });
    }
  }

  // 树顶金星终极许愿全屏彩蛋：全屏双层光晕涟漪 + 4 颗错落划空许愿流星雨 + 3.8s 漫天香槟金/樱粉星尘星芒雨
  triggerStarWish() {
    this.starWishTriggered = true;
    const w = this.viewW || window.innerWidth;
    const h = this.viewH || window.innerHeight;
    const sx = this.lastScreenStar ? this.lastScreenStar.cx : w * 0.56;
    const sy = this.lastScreenStar ? this.lastScreenStar.cy : h * 0.14;
    const maxR = Math.hypot(w, h) * 1.08;

    // 1. 金星瞬时盛放圣光 + 全屏扩散双层柔光涟漪
    this.wishStarBloom = 1.0;
    this.wishWaves.push(
      { cx: sx, cy: sy, r: 16, maxR, life: 0, maxLife: 2.15, col: 'gold' },
      { cx: sx, cy: sy, r: 8, maxR: maxR * 0.92, life: -0.24, maxLife: 2.35, col: 'rose' }
    );

    // 2. 编排 4 颗错落划过全夜空的修长明亮许愿流星雨（香槟金 / 樱粉金 / 银白）
    this._spawnMeteor(true, 0);
    this.wishMeteorQueue.push(
      { delay: 0.26, lane: 1 },
      { delay: 0.58, lane: 2 },
      { delay: 0.98, lane: 3 }
    );

    // 3. 启动持续 4.0s 的全屏漫天暖金星尘星芒雨（密度与可见度提升约 35%，许愿反馈更梦幻璀璨）
    this.wishRainRemain = 4.0;
    this.wishRainAccum = 0;
    for (let i = 0; i < 64; i++) {
      this._spawnWishRainParticle(true, sx, sy);
    }
  }

  _spawnWishRainParticle(isInitialBurst = false, originX = null, originY = null) {
    if (this.wishRain.length >= 295) return;
    const w = this.viewW || window.innerWidth;
    const h = this.viewH || window.innerHeight;
    const sx = originX ?? (this.lastScreenStar ? this.lastScreenStar.cx : w * 0.56);
    const sy = originY ?? (this.lastScreenStar ? this.lastScreenStar.cy : h * 0.14);

    const tones = [
      [255, 246, 214], // 象牙暖白
      [255, 224, 154], // 香槟暖金
      [255, 198, 128], // 琥珀金
      [255, 184, 216], // 极淡樱花粉金（呼应天空粉色极光）
      [226, 242, 255], // 冰钻银白
    ];
    const col = tones[Math.floor(Math.random() * tones.length)];

    if (isInitialBurst) {
      // 从树顶金星向四周呈大尺度华丽烟花/喷泉弧度漫洒全屏
      const ang = -Math.PI * 0.95 + Math.random() * Math.PI * 1.9;
      const spd = Math.min(w, h) * (0.18 + Math.random() * 0.44);
      this.wishRain.push({
        x: sx + (Math.random() - 0.5) * 18,
        y: sy + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd * 1.15,
        vy: Math.sin(ang) * spd * 0.62 - 36,
        gravity: 58 + Math.random() * 44,
        drag: 0.976,
        swayPhase: Math.random() * TAU,
        swayAmp: 14 + Math.random() * 24,
        r: 1.8 + Math.random() * 3.1,
        col,
        kind: Math.random() < 0.48 ? 'star' : Math.random() < 0.72 ? 'orb' : 'dot',
        twinkleSpd: 3.5 + Math.random() * 4.5,
        life: 0,
        maxLife: 2.6 + Math.random() * 1.7,
      });
    } else {
      // 全屏宽幅从高空与树顶持续洒落的温柔星尘星芒雨
      const fromCrown = Math.random() < 0.42;
      const x = fromCrown ? sx + (Math.random() - 0.5) * w * 0.45 : Math.random() * w;
      const y = fromCrown ? sy + (Math.random() - 0.5) * 48 : -14 + Math.random() * h * 0.24;
      this.wishRain.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 48,
        vy: 42 + Math.random() * 78,
        gravity: 24 + Math.random() * 24,
        drag: 0.992,
        swayPhase: Math.random() * TAU,
        swayAmp: 16 + Math.random() * 28,
        r: 1.5 + Math.random() * 2.8,
        col,
        kind: Math.random() < 0.46 ? 'star' : Math.random() < 0.7 ? 'orb' : 'dot',
        twinkleSpd: 3.0 + Math.random() * 4.0,
        life: 0,
        maxLife: 2.4 + Math.random() * 1.8,
      });
    }
  }

  _spawnMeteor(isWish = false, lane = 0) {
    const w = this.viewW || window.innerWidth;
    const h = this.viewH || window.innerHeight;
    const starX = this.lastScreenStar ? this.lastScreenStar.cx : w * 0.6;

    let startX;
    let startY;
    let dir;
    let tint = 'warm';
    if (isWish) {
      // 4 条错落交织的全屏许愿流星雨轨道
      const presets = [
        { x: 0.08, y: 0.07, dir: 1, tint: 'gold' },
        { x: 0.92, y: 0.11, dir: -1, tint: 'rose' },
        { x: 0.18, y: 0.19, dir: 1, tint: 'silver' },
        { x: 0.78, y: 0.05, dir: -1, tint: 'gold' },
      ];
      const p = presets[lane % presets.length];
      dir = p.dir;
      tint = p.tint;
      startX = w * (p.x + (Math.random() - 0.5) * 0.06);
      startY = h * (p.y + (Math.random() - 0.5) * 0.03);
    } else {
      // 偶发流星：避开树顶金星正上方，选左半空或右边缘上空
      const useLeft = starX > w * 0.45 ? Math.random() < 0.72 : Math.random() < 0.35;
      dir = useLeft ? 1 : -1;
      tint = Math.random() < 0.45 ? 'gold' : 'silver';
      startX = useLeft ? w * (0.06 + Math.random() * 0.26) : w * (0.78 + Math.random() * 0.16);
      startY = h * (0.04 + Math.random() * 0.15);
    }
    const speed = isWish ? Math.max(540, w * 0.52) : Math.max(340, w * 0.31);
    const slope = isWish ? 0.24 + Math.random() * 0.15 : 0.28 + Math.random() * 0.14;
    const norm = Math.hypot(1, slope);

    this.meteors.push({
      x: startX,
      y: startY,
      vx: (dir / norm) * speed,
      vy: (slope / norm) * speed,
      len: isWish ? Math.min(340, w * 0.32) : Math.min(135, w * 0.12),
      width: isWish ? 2.5 : 1.15,
      isWish,
      tint,
      sparkAccum: 0,
      life: 0,
      maxLife: isWish ? 1.38 : 0.92 + Math.random() * 0.25,
    });
  }

  hitTest(clientX, clientY) {
    // 优先检测树顶金星终极许愿彩蛋热区
    if (this.lastScreenStar) {
      const dist = Math.hypot(clientX - this.lastScreenStar.cx, clientY - this.lastScreenStar.cy);
      if (dist <= this.lastScreenStar.r) {
        return { type: 'star', x: this.lastScreenStar.cx, y: this.lastScreenStar.cy };
      }
    }
    for (let i = this.lastScreenPhotos.length - 1; i >= 0; i--) {
      const p = this.lastScreenPhotos[i];
      if (p.hidden || p.alpha < 0.2) continue;
      if (
        clientX >= p.cx - p.hw &&
        clientX <= p.cx + p.hw &&
        clientY >= p.cy - p.hh &&
        clientY <= p.cy + p.hh
      ) {
        return { type: 'photo', index: p.index, x: p.cx, y: p.cy };
      }
    }
    // 优先检测落地在树前正中雪地的「最终大礼盒」（最前景，绝不被其他礼盒挡住）
    if (this.lastScreenFinalGift) {
      const fg = this.lastScreenFinalGift;
      if (clientX >= fg.x0 && clientX <= fg.x1 && clientY >= fg.y0 && clientY <= fg.y1) {
        return { type: 'finalGift', x: fg.cx, y: fg.cy };
      }
    }
    for (let i = this.lastScreenGifts.length - 1; i >= 0; i--) {
      const g = this.lastScreenGifts[i];
      if (clientX >= g.x0 && clientX <= g.x1 && clientY >= g.y0 && clientY <= g.y1) {
        return { type: 'gift', index: g.index, x: g.cx, y: g.cy };
      }
    }
    return null;
  }

  getPhotoScreenPos(idx) {
    const found = this.lastScreenPhotos.find((p) => p.index === idx);
    if (found) return { x: found.cx, y: found.cy };
    return { x: this.viewW * 0.5, y: this.viewH * 0.5 };
  }

  getGiftScreenPos(idx) {
    const found = this.lastScreenGifts.find((g) => g.index === idx);
    if (found) return { x: found.cx, y: found.cy };
    return { x: this.viewW * 0.5, y: this.viewH * 0.72 };
  }

  triggerGiftUnbox(idx) {
    const st = this.giftStates[idx];
    if (!st) return;
    st.state = 'shaking';
    st.animT = 0;
  }

  _spawnGiftFountain(idx) {
    const [gx, gy, gw, gh, gk] = this.presents[idx];
    const ox = gx + gw * 0.5 + gk * 0.35;
    const oy = gy - gh - gk * 0.2;
    const colors = ['#fff4d2', '#ffb2df', '#9cdbff', '#ffffff', '#e0c2ff'];
    for (let i = 0; i < 48; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.65;
      const spd = 75 + Math.random() * 145;
      this.unboxSparks.push({
        x: ox + (Math.random() - 0.5) * gw * 0.5,
        y: oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 25,
        r: 1.4 + Math.random() * 2.8,
        col: colors[i % colors.length],
        life: 0,
        maxLife: 0.9 + Math.random() * 0.85,
        isStar: i % 3 === 0,
      });
    }
  }

  _wash(c, x, y, r, stops, rx = 1, ry = 1) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    for (const [k, col] of stops) g.addColorStop(k, col);
    c.fillStyle = g;
    c.fillRect(-r, -r, 2 * r, 2 * r);
    c.restore();
  }

  _path(c, pts, col, width = 1, close = false) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (close) c.closePath();
    if (col) {
      c.strokeStyle = col;
      c.lineWidth = width;
      c.stroke();
    }
  }

  _polygon(c, pts, col) {
    this._path(c, pts, null, 1, true);
    c.fillStyle = col;
    c.fill();
  }

  _flare(c, x, y, r, col) {
    c.save();
    c.translate(x, y);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, -r);
    c.quadraticCurveTo(r * 0.06, -r * 0.08, r * 0.72, 0);
    c.quadraticCurveTo(r * 0.07, r * 0.06, 0, r);
    c.quadraticCurveTo(-r * 0.05, r * 0.08, -r * 0.72, 0);
    c.quadraticCurveTo(-r * 0.06, -r * 0.07, 0, -r);
    c.fill();
    c.restore();
  }

  _growPlate(t) {
    const pc = this.pc;
    if (t < this.paintTime) {
      pc.clearRect(-260, 0, 520, 620);
      this.cursor = 0;
    }
    while (this.cursor < this.strokes.length && this.strokes[this.cursor].time <= t) {
      const { kind, p } = this.strokes[this.cursor++];
      if (kind === 'line') {
        pc.globalAlpha = p[6] ?? 1;
        pc.strokeStyle = p[4];
        pc.lineWidth = p[5];
        pc.beginPath();
        pc.moveTo(p[0], p[1]);
        pc.lineTo(p[2], p[3]);
        pc.stroke();
      } else {
        pc.globalAlpha = p[4];
        pc.fillStyle = p[3];
        if (kind === 'dot') {
          pc.beginPath();
          pc.arc(p[0], p[1], p[2], 0, TAU);
          pc.fill();
        } else {
          this._flare(pc, p[0], p[1], p[2], p[3]);
        }
      }
    }
    pc.globalAlpha = 1;
    this.paintTime = t;
  }

  // 原版双螺旋光带（冰蓝 4 层柔光 + 暖金 3 层柔光 + 沿线微光点）
  _drawRibbon(c, strand, front, progress) {
    const points = this.wire[strand];
    let chain = [];
    const drawChain = () => {
      if (chain.length > 1) {
        const pts = chain.map((p) => [p.x, p.y]);
        const gold = strand === 1;
        const op = front ? 1 : 0.35;
        const layers = gold
          ? [
              [3, 'rgba(240,195,132,.15)'],
              [1, 'rgba(249,216,163,.74)'],
              [0.4, '#fff1c5'],
            ]
          : [
              [12, 'rgba(128,187,255,.048)'],
              [7, 'rgba(149,201,255,.12)'],
              [3.3, 'rgba(179,225,255,.64)'],
              [1.4, '#efffff'],
            ];
        for (const [w, col] of layers) {
          c.globalAlpha = op;
          this._path(c, pts, col, w);
        }
        c.globalAlpha = 1;
        for (let j = 2; j < chain.length; j += 7) {
          const p = chain[j];
          c.fillStyle = gold ? '#ffeabc' : '#f2ffff';
          c.fillRect(p.x - 0.5, p.y - 0.6, 1.15, 1.2);
        }
      }
      chain = [];
    };

    for (const p of points) {
      if (p.u < 1 - progress || p.front !== front) {
        if (chain.length) drawChain();
      } else {
        chain.push(p);
      }
    }
    if (chain.length) drawChain();
  }

  // 精细双材质彩球（65% 镜面吹制玻璃 / 35% 磨砂丝绒）+ AO 接触阴影 + 深度虚实压暗 + 精致圆角梯形帽托 + 前景松针半遮挡
  _drawBall(c, b) {
    const { x, y, r } = b;
    const breath = 0.5 + 0.5 * Math.sin(this.clock * (b.spd || 1.2) + (b.phase || 0));

    // 细碎呼吸暖星微灯（保持不变）
    if (b.kind === 'lamp') {
      const isWarm = b.tone !== 'ice';
      const haloR = r * (5.2 + breath * 2.1);
      const hg = c.createRadialGradient(x, y, 0.1, x, y, haloR);
      if (isWarm) {
        hg.addColorStop(0, 'rgba(255, 250, 232, 0.96)');
        hg.addColorStop(0.24, 'rgba(255, 222, 162, 0.42)');
        hg.addColorStop(0.58, 'rgba(242, 190, 128, 0.1)');
        hg.addColorStop(1, 'rgba(242, 190, 128, 0)');
      } else {
        hg.addColorStop(0, 'rgba(245, 252, 255, 0.94)');
        hg.addColorStop(0.24, 'rgba(176, 222, 255, 0.4)');
        hg.addColorStop(0.58, 'rgba(130, 190, 248, 0.1)');
        hg.addColorStop(1, 'rgba(130, 190, 248, 0)');
      }
      c.fillStyle = hg;
      c.beginPath();
      c.arc(x, y, haloR, 0, TAU);
      c.fill();
      return;
    }

    // 5 组低饱和冬夜色板（香槟淡金 / 冰霜银白 / 雾霾冰蓝 / 哑光珍珠白 / 极淡莫兰迪烟紫）
    const palettes = {
      champagne: {
        hi: '#fffaf0',
        mid: '#dfcca8',
        deep: '#74634f',
        rim: '#f5e2ba',
        halo: [246, 220, 170],
        goldCap: true,
      },
      frostSilver: {
        hi: '#ffffff',
        mid: '#cad9ea',
        deep: '#4d6482',
        rim: '#dceeff',
        halo: [196, 226, 255],
        goldCap: false,
      },
      mistBlue: {
        hi: '#eef6ff',
        mid: '#8eaac9',
        deep: '#2f4769',
        rim: '#b8dcff',
        halo: [156, 204, 255],
        goldCap: false,
      },
      mattePearl: {
        hi: '#f8f6f2',
        mid: '#c8ceda',
        deep: '#5a677e',
        rim: '#e4ecfa',
        halo: [220, 232, 252],
        goldCap: false,
      },
      smokeViolet: {
        hi: '#f5effa',
        mid: '#a99cb8',
        deep: '#45415e',
        rim: '#d8c8eb',
        halo: [204, 186, 234],
        goldCap: false,
      },
    };
    const pal = palettes[b.tone] || palettes.frostSilver;
    const depth = b.depth ?? 0.65;
    const isVelvet = b.material === 'velvet';

    // 1. 接触暗影（AO）：球体后下方偏移 (0.18r, 0.25r)、半径 1.35r 的深冬夜冷蓝阴影，让球稳稳“陷”进枝叶窝
    const aoX = x + r * 0.18;
    const aoY = y + r * 0.25;
    const aoG = c.createRadialGradient(aoX, aoY, r * 0.15, aoX, aoY, r * 1.35);
    aoG.addColorStop(0, 'rgba(4, 14, 34, 0.55)');
    aoG.addColorStop(0.6, 'rgba(4, 14, 34, 0.22)');
    aoG.addColorStop(1, 'rgba(4, 14, 34, 0)');
    c.fillStyle = aoG;
    c.beginPath();
    c.arc(aoX, aoY, r * 1.35, 0, TAU);
    c.fill();

    // 2. 极克制的环境微光呼吸（仅表层约 25% 亮面玻璃球，半径 2.2r，透明度 0.05 ~ 0.16 缓慢呼吸）
    if (b.hasHalo) {
      const [hr, hg, hb] = pal.halo;
      const haloAlpha = 0.05 + breath * 0.11;
      const haloGrad = c.createRadialGradient(x, y, r * 0.35, x, y, r * 2.2);
      haloGrad.addColorStop(0, `rgba(${hr}, ${hg}, ${hb}, ${haloAlpha.toFixed(3)})`);
      haloGrad.addColorStop(1, `rgba(${hr}, ${hg}, ${hb}, 0)`);
      c.fillStyle = haloGrad;
      c.beginPath();
      c.arc(x, y, r * 2.2, 0, TAU);
      c.fill();
    }

    // 3. 精致挂绳（透明度 0.38 融入阴影）+ 微缩圆角梯形银/金金属帽托
    this._path(c, [[x, y - r * 1.85], [x, y - r - 0.8]], 'rgba(176, 198, 224, 0.38)', 0.45);
    const capTopW = r * 0.24;
    const capBotW = r * 0.38;
    const capTopY = y - r - Math.max(1.2, r * 0.34);
    const capBotY = y - r + 0.35;
    const capG = c.createLinearGradient(x - capBotW, capTopY, x + capBotW, capTopY);
    if (pal.goldCap) {
      capG.addColorStop(0, '#8f7754');
      capG.addColorStop(0.42, '#f5e4be');
      capG.addColorStop(1, '#7a6345');
    } else {
      capG.addColorStop(0, '#6a7c96');
      capG.addColorStop(0.42, '#eaf2ff');
      capG.addColorStop(1, '#586984');
    }
    c.fillStyle = capG;
    c.beginPath();
    c.moveTo(x - capTopW, capTopY);
    c.lineTo(x + capTopW, capTopY);
    c.quadraticCurveTo(x + capBotW, capTopY + 0.3, x + capBotW, capBotY);
    c.lineTo(x - capBotW, capBotY);
    c.quadraticCurveTo(x - capBotW, capTopY + 0.3, x - capTopW, capTopY);
    c.closePath();
    c.fill();

    // 4. 双材质球体本体（镜面吹制玻璃球 vs 磨砂丝绒球）
    c.save();
    if (isVelvet) {
      // 磨砂丝绒球：柔和低对比度哑光渐变（无锐利白点）
      const vg = c.createRadialGradient(x - r * 0.28, y - r * 0.3, r * 0.15, x + r * 0.08, y + r * 0.1, r * 1.15);
      vg.addColorStop(0, pal.mid);
      vg.addColorStop(0.55, pal.mid);
      vg.addColorStop(1, pal.deep);
      c.fillStyle = vg;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();

      // 极柔和漫反射亮面
      const diffG = c.createRadialGradient(x - r * 0.3, y - r * 0.32, 0.1, x - r * 0.22, y - r * 0.24, r * 0.68);
      diffG.addColorStop(0, `rgba(255, 252, 248, ${(0.18 + depth * 0.16).toFixed(3)})`);
      diffG.addColorStop(1, 'rgba(255, 252, 248, 0)');
      c.fillStyle = diffG;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();

      // 极细微浅色丝绒微粒质感
      if (b.velvetSpecks && b.velvetSpecks.length) {
        for (const sp of b.velvetSpecks) {
          c.fillStyle = `rgba(244, 248, 255, ${(sp.a * (0.45 + depth * 0.55)).toFixed(3)})`;
          c.fillRect(x + sp.dx * r, y + sp.dy * r, 0.55, 0.55);
        }
      }
    } else {
      // 镜面吹制玻璃球：3D 偏移径向渐变
      const gg = c.createRadialGradient(x - r * 0.36, y - r * 0.38, r * 0.06, x + r * 0.1, y + r * 0.12, r * 1.14);
      gg.addColorStop(0, pal.hi);
      gg.addColorStop(0.28, pal.mid);
      gg.addColorStop(0.76, pal.deep);
      gg.addColorStop(0.94, '#1b2b46');
      gg.addColorStop(1, pal.mid);
      c.fillStyle = gg;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }

    // 5. 按深度（z）环境融合：靠里的球压暗并混入 20%~35% 深夜蓝，只有前层表层球保持通透清亮
    const recessTint = (1 - depth) * 0.35;
    if (recessTint > 0.02) {
      c.fillStyle = `rgba(7, 19, 44, ${recessTint.toFixed(3)})`;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }

    // 镜面玻璃专属细节：柔和双层羽化主高光 + 侧下方一弯细菲涅尔反光边 + 反方向针尖次高光
    if (!isVelvet) {
      const specStrength = 0.25 + depth * 0.75; // 靠里的球高光大幅减弱

      // (a) 外层柔和羽化高光晕
      const hx = x - r * 0.33;
      const hy = y - r * 0.36;
      const outerSpec = c.createRadialGradient(hx, hy, 0.05, hx, hy, r * 0.44);
      outerSpec.addColorStop(0, `rgba(255, 255, 255, ${(0.55 * specStrength).toFixed(3)})`);
      outerSpec.addColorStop(0.5, `rgba(232, 244, 255, ${(0.22 * specStrength).toFixed(3)})`);
      outerSpec.addColorStop(1, 'rgba(255, 255, 255, 0)');
      c.fillStyle = outerSpec;
      c.beginPath();
      c.arc(hx, hy, r * 0.44, 0, TAU);
      c.fill();

      // (b) 内层清透亮芯
      const innerSpec = c.createRadialGradient(hx, hy, 0.04, hx, hy, r * 0.18);
      innerSpec.addColorStop(0, `rgba(255, 255, 255, ${(0.88 * specStrength).toFixed(3)})`);
      innerSpec.addColorStop(1, 'rgba(255, 255, 255, 0)');
      c.fillStyle = innerSpec;
      c.beginPath();
      c.arc(hx, hy, r * 0.18, 0, TAU);
      c.fill();

      // (c) 侧下方一弯极细的冰蓝/暖金菲涅尔环境反射边（Rim Reflection）
      c.strokeStyle = pal.rim;
      c.globalAlpha *= 0.42 * specStrength;
      c.lineWidth = Math.max(0.45, r * 0.14);
      c.lineCap = 'round';
      c.beginPath();
      c.arc(x, y, r * 0.84, Math.PI * 0.12, Math.PI * 0.56);
      c.stroke();

      // (d) 反方向一颗极微小针尖次高光
      if (depth > 0.45) {
        c.fillStyle = '#ffffff';
        c.globalAlpha *= 1.35;
        c.beginPath();
        c.arc(x + r * 0.36, y + r * 0.34, Math.max(0.35, r * 0.09), 0, TAU);
        c.fill();
      }
    }
    c.restore();

    // 6. 前景松针半遮挡（约 40% 靠里/交错彩球边缘轻叠 3~6 根半透明银白/冰蓝细针叶，自然藏进枝叶间！）
    if (b.occluders && b.occluders.length) {
      c.save();
      c.lineCap = 'round';
      for (const n of b.occluders) {
        c.globalAlpha = n.alpha * (0.65 + (1 - depth) * 0.35);
        c.strokeStyle = n.col;
        c.lineWidth = n.w;
        c.beginPath();
        c.moveTo(x + n.x0, y + n.y0);
        c.lineTo(x + n.x1, y + n.y1);
        c.stroke();
      }
      c.restore();
    }
  }

  // 原版明暗 10 切面五角金星 + 灵动呼吸闪烁光晕 + 9 道律动闪烁射线 + 水平拉丝微闪 + 3 颗错相小星芒（一眼看出可点许愿！）
  _drawStar(c, x, y, showPulse = false, isHovered = false) {
    const twinkleA = 0.5 + 0.5 * Math.sin(this.clock * 3.1);
    const twinkleB = 0.5 + 0.5 * Math.sin(this.clock * 4.7 + 1.4);
    const sparkle = Math.pow(0.5 + 0.5 * Math.sin(this.clock * 2.5 + 0.6), 2.2);
    const r = (isHovered ? 18.6 : 17) * (0.97 + twinkleA * 0.065);

    // 柔和扩散脉冲光圈（未许愿或悬停时更清晰，已许愿也保留克制轻呼吸）
    const pulse = (Math.sin(this.clock * 2.35) + 1) * 0.5;
    const ringR = isHovered ? 30 + pulse * 6 : 23 + pulse * 13;
    const ringOp = isHovered ? 0.42 : showPulse ? 0.28 * (1 - pulse * 0.62) : 0.12 * (1 - pulse * 0.68);
    c.save();
    c.strokeStyle = `rgba(255, 238, 186, ${ringOp.toFixed(3)})`;
    c.lineWidth = isHovered ? 1.25 : showPulse ? 1.0 : 0.7;
    c.beginPath();
    c.arc(x, y, ringR, 0, TAU);
    c.stroke();
    c.restore();

    // 呼吸律动的暖金径向主光晕
    const haloR = (isHovered ? 82 : 66) + twinkleA * 12;
    this._wash(c, x, y, haloR, [
      [0, '#fffae6f8'],
      [0.16, '#ffe4aab8'],
      [0.46, `rgba(240, 196, 124, ${(0.24 + twinkleA * 0.14).toFixed(3)})`],
      [1, '#edbf6f00'],
    ]);

    const verts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const k = i % 2 ? 0.48 : 1;
      verts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]);
    }
    for (let i = 0; i < 10; i++) {
      this._polygon(c, [[x, y], verts[i], verts[(i + 1) % 10]], i % 2 ? '#ffe8a8' : '#fffbe6');
    }

    // 9 道交替明暗闪烁与长短呼吸的星光射线
    for (let i = 0; i < 9; i++) {
      const a = i * 0.72 + 0.13;
      const rayPulse = 0.55 + 0.45 * Math.sin(this.clock * 3.4 + i * 1.15);
      const len = (24 + (i % 3) * 15) * (0.86 + rayPulse * 0.34);
      this._path(
        c,
        [[x + Math.cos(a) * 13, y + Math.sin(a) * 13], [x + Math.cos(a) * len, y + Math.sin(a) * len]],
        `rgba(255, 244, 200, ${(0.28 + rayPulse * 0.42).toFixed(3)})`,
        0.65 + rayPulse * 0.3
      );
    }

    // 随闪烁呼应延展的水平镜头拉丝光晕
    const streakHalf = 215 + sparkle * 45;
    const g = c.createLinearGradient(x - streakHalf, y, x + streakHalf, y);
    g.addColorStop(0, '#d7edff00');
    g.addColorStop(0.45, `rgba(221, 239, 255, ${(0.22 + sparkle * 0.2).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(255, 250, 224, ${(0.66 + sparkle * 0.28).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(221, 239, 255, ${(0.22 + sparkle * 0.2).toFixed(3)})`);
    g.addColorStop(1, '#d7edff00');
    c.fillStyle = g;
    c.fillRect(x - streakHalf, y - 0.5, streakHalf * 2, 1.0);

    // 树顶星周 3 颗错相眨眼的精致四角小星芒（灵动闪烁提示可点击许愿！）
    const sparkOffsets = [
      { dx: -17, dy: -13, phase: 0.2, size: 6.2, col: '#fff9e0' },
      { dx: 19, dy: -10, phase: 2.3, size: 5.4, col: '#ffe8b4' },
      { dx: 12, dy: 14, phase: 4.1, size: 4.8, col: '#eef7ff' },
    ];
    c.save();
    for (const sp of sparkOffsets) {
      const tw = Math.pow(0.5 + 0.5 * Math.sin(this.clock * 3.8 + sp.phase), 2.4);
      if (tw > 0.08) {
        c.globalAlpha = 0.25 + tw * 0.72;
        this._flare(c, x + sp.dx, y + sp.dy, sp.size * (0.65 + tw * 0.65), sp.col);
      }
    }
    // 星心微闪高光点
    c.globalAlpha = 0.45 + twinkleB * 0.5;
    this._flare(c, x, y, 7.5 + twinkleB * 4.5, '#ffffff');
    c.restore();
  }

  // 完整保留我方高质感丝绒缎带可拆礼盒（位于树干底部最前方）
  _drawGift(c, [x, y, w, h, k, mat], st) {
    const palette = {
      navy: {
        frontTop: '#243a62',
        frontBot: '#0f1b36',
        sideTop: '#162747',
        sideBot: '#091228',
        topHi: '#3d5882',
        topLo: '#22365c',
        ribHi: '#f8ebd0',
        ribMid: '#d9bf94',
        ribLo: '#9b7f58',
        edge: 'rgba(196, 220, 250, 0.36)',
      },
      rose: {
        frontTop: '#6c4868',
        frontBot: '#39213c',
        sideTop: '#4e304e',
        sideBot: '#27152c',
        topHi: '#8d6488',
        topLo: '#5e3c5c',
        ribHi: '#fff0e6',
        ribMid: '#e6c6be',
        ribLo: '#a88380',
        edge: 'rgba(246, 212, 234, 0.36)',
      },
      pale: {
        frontTop: '#476182',
        frontBot: '#233550',
        sideTop: '#314866',
        sideBot: '#17253d',
        topHi: '#6b87a8',
        topLo: '#405a7a',
        ribHi: '#f4f9ff',
        ribMid: '#c6d8ee',
        ribLo: '#849cb8',
        edge: 'rgba(214, 234, 255, 0.4)',
      },
      white: {
        frontTop: '#9aa8be',
        frontBot: '#5b6984',
        sideTop: '#76849e',
        sideBot: '#43506b',
        topHi: '#c4d0e2',
        topLo: '#8c9bb5',
        ribHi: '#f8e9cb',
        ribMid: '#d6bc8e',
        ribLo: '#967c54',
        edge: 'rgba(240, 248, 255, 0.48)',
      },
      royalGold: {
        frontTop: '#244075',
        frontBot: '#0d1a38',
        sideTop: '#162b54',
        sideBot: '#081228',
        topHi: '#3d619e',
        topLo: '#1f3868',
        ribHi: '#fff8de',
        ribMid: '#f3d088',
        ribLo: '#b88946',
        edge: 'rgba(255, 236, 192, 0.62)',
      },
    }[mat];
    const v = k * 0.45;

    let shakeRot = 0;
    let hopY = 0;
    let lidLiftY = 0;
    let lidShiftX = 0;
    let lidRot = 0;
    let glowOp = 0;

    if (st) {
      if (st.state === 'shaking') {
        const p = Math.min(1, st.animT / 0.34);
        shakeRot = Math.sin(p * Math.PI * 5) * 0.12 * (1 - p * 0.25);
        hopY = -Math.sin(p * Math.PI) * 7;
        glowOp = p * 0.7;
      } else if (st.state === 'opening') {
        const p = Math.min(1, st.animT / 0.65);
        const ease = 1 - Math.pow(1 - p, 3);
        lidLiftY = -ease * 18;
        lidShiftX = ease * 9;
        lidRot = ease * 0.42;
        glowOp = 0.88 - ease * 0.3;
      } else if (st.state === 'opened') {
        lidLiftY = -14;
        lidShiftX = 7;
        lidRot = 0.32;
        glowOp = 0.14; // 已拆开的礼盒恢复沉静柔和余光
      }
    }

    // 未拆开礼盒的清晰暖金呼吸微光 + 压轴落地大礼盒常驻温柔鎏金光环 + 悬停柔和放大提亮
    const isRoyalFinal = mat === 'royalGold';
    const isHovGift = isRoyalFinal ? this.hoveredFinalGift : Boolean(st && this.hoveredGiftIdx === st.index);
    const closedPhase = st ? (Math.sin(this.clock * 2.35 + st.index * 1.12) + 1) * 0.5 : 0;
    const closedGuide = isRoyalFinal
      ? isHovGift
        ? 0.68
        : 0.24 + 0.22 * closedPhase
      : this.entered && st && st.state === 'closed'
      ? isHovGift
        ? 0.56
        : 0.18 + 0.24 * closedPhase
      : isHovGift
      ? 0.26
      : 0;

    c.save();
    const pivotX = x + w * 0.5;
    const pivotY = y;
    c.translate(pivotX, pivotY + hopY);
    c.rotate(shakeRot);
    if (isHovGift) c.scale(1.07, 1.07);
    c.translate(-pivotX, -pivotY);

    this._wash(
      c,
      x + w * 0.56 + k * 0.25,
      y + 1.5,
      w * 1.05 + k * 0.45,
      [
        [0, 'rgba(3, 8, 22, 0.68)'],
        [0.52, 'rgba(4, 10, 28, 0.34)'],
        [1, 'rgba(5, 12, 32, 0)'],
      ],
      1.28,
      0.24
    );

    // 未拆礼盒的暖金呼吸柔光晕（已拆开的礼盒恢复沉静，未拆的优雅闪烁吸引点击）
    if (closedGuide > 0.01) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = closedGuide;
      this._wash(c, x + w * 0.52 + k * 0.35, y - h * 0.58, w * 1.38, [
        [0, '#fff2c8ff'],
        [0.36, '#ffd28888'],
        [0.72, '#f5b87833'],
        [1, '#f5ce8800'],
      ]);
      c.restore();
    }

    const fg = c.createLinearGradient(x, y - h, x + w * 0.3, y + 2);
    fg.addColorStop(0, palette.frontTop);
    fg.addColorStop(1, palette.frontBot);
    this._polygon(c, [[x, y - h], [x + w, y - h + 2], [x + w, y + 2], [x, y]], fg);

    const sg = c.createLinearGradient(x + w, y - h, x + w + k, y - v);
    sg.addColorStop(0, palette.sideTop);
    sg.addColorStop(0.82, palette.sideBot);
    sg.addColorStop(1, palette.sideTop);
    this._polygon(c, [[x + w, y - h + 2], [x + w + k, y - h - v], [x + w + k, y - v], [x + w, y + 2]], sg);

    for (let i = 3; i < w - 1; i += 4) {
      this._path(c, [[x + i, y - h + (i / w) * 2], [x + i, y + (i / w) * 2]], 'rgba(210, 228, 250, 0.055)', 0.45);
    }

    const a = x + w * 0.425;
    const rw = Math.max(3.2, w * 0.145);
    const ribFront = c.createLinearGradient(a, y - h, a + rw, y + 1);
    ribFront.addColorStop(0, palette.ribLo);
    ribFront.addColorStop(0.35, palette.ribHi);
    ribFront.addColorStop(0.7, palette.ribMid);
    ribFront.addColorStop(1, palette.ribLo);
    this._polygon(c, [[a, y - h + 0.8], [a + rw, y - h + 1], [a + rw, y + 1], [a, y + 0.7]], ribFront);

    const sk0 = k * 0.42;
    const sk1 = k * 0.58;
    const ribSide = c.createLinearGradient(x + w + sk0, y - h, x + w + sk1, y);
    ribSide.addColorStop(0, palette.ribLo);
    ribSide.addColorStop(0.45, palette.ribMid);
    ribSide.addColorStop(1, palette.ribLo);
    this._polygon(
      c,
      [
        [x + w + sk0, y - h + 2 - sk0 * 0.45],
        [x + w + sk1, y - h + 2 - sk1 * 0.45],
        [x + w + sk1, y + 2 - sk1 * 0.45],
        [x + w + sk0, y + 2 - sk0 * 0.45],
      ],
      ribSide
    );

    const baseFrost = c.createLinearGradient(x, y - 5, x, y + 2);
    baseFrost.addColorStop(0, 'rgba(182, 212, 246, 0)');
    baseFrost.addColorStop(1, 'rgba(182, 212, 246, 0.14)');
    this._polygon(c, [[x, y - 5], [x + w, y - 3], [x + w, y + 2], [x, y]], baseFrost);

    const lidShadowOp = Math.max(0.08, 0.46 - Math.abs(lidLiftY) * 0.03);
    this._polygon(
      c,
      [[x, y - h], [x + w, y - h + 2], [x + w, y - h + 5.8], [x, y - h + 3.8]],
      `rgba(4, 8, 22, ${lidShadowOp.toFixed(2)})`
    );

    if (glowOp > 0.01) {
      c.save();
      c.globalAlpha = glowOp;
      this._wash(c, x + w * 0.5 + k * 0.35, y - h - v * 0.25, w * 0.95, [
        [0, '#fff4dcff'],
        [0.4, '#ffaad888'],
        [1, '#8ed8ff00'],
      ]);
      c.restore();
    }

    c.save();
    const lidPivotX = x + w * 0.5 + k * 0.4;
    const lidPivotY = y - h;
    c.translate(lidPivotX + lidShiftX, lidPivotY + lidLiftY);
    c.rotate(lidRot);
    c.translate(-lidPivotX, -lidPivotY);

    const ov = 1.1;
    const lh = Math.max(3.2, Math.min(4.6, h * 0.16));
    const lx0 = x - ov;
    const lx1 = x + w + ov;
    const ly0 = y - h - 0.6;
    const ly1 = y - h + 1.5;

    this._polygon(c, [[lx0, ly0], [lx1, ly1], [lx1, ly1 + lh], [lx0, ly0 + lh]], palette.frontTop);
    this._polygon(
      c,
      [[lx1, ly1], [lx1 + k, ly1 - v - 1.4], [lx1 + k, ly1 - v - 1.4 + lh], [lx1, ly1 + lh]],
      palette.sideTop
    );

    const tg = c.createLinearGradient(lx0, ly0 - v, lx1 + k, ly1);
    tg.addColorStop(0, palette.topHi);
    tg.addColorStop(1, palette.topLo);
    this._polygon(c, [[lx0, ly0], [lx0 + k, ly0 - v - 1.6], [lx1 + k, ly1 - v - 1.4], [lx1, ly1]], tg);

    const ribTop = c.createLinearGradient(a, ly0 - v, a + k + rw, ly1);
    ribTop.addColorStop(0, palette.ribMid);
    ribTop.addColorStop(0.5, palette.ribHi);
    ribTop.addColorStop(1, palette.ribMid);
    this._polygon(c, [[a, ly0 + 0.8], [a + k, ly0 - v - 0.8], [a + k + rw, ly0 - v - 0.6], [a + rw, ly0 + 1]], ribTop);
    this._polygon(c, [[a, ly0 + 0.8], [a + rw, ly0 + 1], [a + rw, ly0 + 1 + lh], [a, ly0 + 0.8 + lh]], ribFront);

    this._polygon(
      c,
      [
        [lx0 + sk0, ly0 - sk0 * 0.45 - 0.5],
        [lx0 + sk1, ly0 - sk1 * 0.45 - 0.5],
        [lx1 + sk1, ly1 - sk1 * 0.45 - 0.5],
        [lx1 + sk0, ly1 - sk0 * 0.45 - 0.5],
      ],
      ribTop
    );

    this._path(c, [[lx0, ly0], [lx1, ly1], [lx1 + k, ly1 - v - 1.4]], palette.edge, 0.6);

    const knotX = a + k * 0.5 + rw * 0.5;
    const knotY = ly0 - v * 0.5 + 0.2;

    c.fillStyle = 'rgba(6, 12, 28, 0.34)';
    c.beginPath();
    c.ellipse(knotX + 0.5, knotY + 1.4, 7.5, 2.2, 0, 0, TAU);
    c.fill();

    c.strokeStyle = palette.ribMid;
    c.lineWidth = 1.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(knotX - 1, knotY);
    c.quadraticCurveTo(knotX - 4.5, knotY + 2.5, knotX - 6.5, knotY + 5.2);
    c.moveTo(knotX + 1, knotY);
    c.quadraticCurveTo(knotX + 5.2, knotY + 2.2, knotX + 7.2, knotY + 4.8);
    c.stroke();

    for (const dir of [-1, 1]) {
      const loopGrad = c.createLinearGradient(knotX, knotY - 6, knotX + dir * 9, knotY + 1);
      loopGrad.addColorStop(0, palette.ribHi);
      loopGrad.addColorStop(0.65, palette.ribMid);
      loopGrad.addColorStop(1, palette.ribLo);
      c.fillStyle = loopGrad;
      c.beginPath();
      c.moveTo(knotX, knotY);
      c.bezierCurveTo(knotX + dir * 4.5, knotY - 8.2, knotX + dir * 10.5, knotY - 5.2, knotX + dir * 8.2, knotY - 0.8);
      c.bezierCurveTo(knotX + dir * 6.5, knotY + 1.6, knotX + dir * 2.5, knotY + 0.8, knotX, knotY);
      c.closePath();
      c.fill();

      c.strokeStyle = 'rgba(255, 250, 240, 0.45)';
      c.lineWidth = 0.5;
      c.stroke();
    }

    c.fillStyle = palette.ribHi;
    c.beginPath();
    c.ellipse(knotX, knotY - 0.4, 2.1, 1.55, 0, 0, TAU);
    c.fill();

    // 未拆礼盒 & 正中压轴大礼盒顶部的灵动香槟金微光星芒（直观提示可点打开！）
    if (this.entered && st && (st.state === 'closed' || isRoyalFinal)) {
      const sparkTw = Math.pow(0.5 + 0.5 * Math.sin(this.clock * 3.1 + st.index * 1.45), 1.8);
      const lift = Math.sin(this.clock * 2.2 + st.index * 1.2) * 2.2;
      c.save();
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = isHovGift ? 0.96 : (isRoyalFinal ? 0.42 : 0.32) + sparkTw * 0.56;
      this._flare(
        c,
        knotX,
        knotY - (isRoyalFinal ? 8.0 : 6.5) + lift,
        isHovGift ? 8.8 : (isRoyalFinal ? 5.2 : 4.2) + sparkTw * 3.8,
        '#fff5d4'
      );
      c.restore();
    }

    c.restore();
    c.restore();
  }

  // 挂在银杉枝梢的高质感半透冰晶烫金挂牌（呼吸微光提示可点 + 悬停轻晃提亮 + 随环绕轨道微旋透视）
  _drawPhotoCard(c, p) {
    if (p.hidden || p.alpha <= 0.01) return;
    const isHov = Boolean(p.hovered);
    const breath = 0.62 + 0.38 * Math.sin(this.clock * 2.15 + p.index * 1.15);
    const hovScale = isHov ? 1.13 : 1.0;
    const hovTilt = isHov ? Math.sin(this.clock * 8.2) * 0.075 : 0;

    c.save();
    c.translate(p.lx, p.ly);
    c.rotate(p.tilt + hovTilt);
    c.scale(p.scale * hovScale * (p.spinX ?? 1), p.scale * hovScale);
    c.globalAlpha = Math.min(1, p.alpha * (isHov ? 1.15 : 1));

    const w = 31;
    const h = 37;
    const r = 3.6;

    const strGrad = c.createLinearGradient(0, -h / 2 - 15, 0, -h / 2 - 1);
    strGrad.addColorStop(0, 'rgba(232, 240, 255, 0)');
    strGrad.addColorStop(0.55, 'rgba(238, 224, 194, 0.52)');
    strGrad.addColorStop(1, 'rgba(255, 244, 214, 0.86)');
    c.strokeStyle = strGrad;
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(0, -h / 2 - 15);
    c.lineTo(0, -h / 2 - 1.5);
    c.stroke();

    c.strokeStyle = '#f5e2ba';
    c.lineWidth = 0.85;
    c.beginPath();
    c.arc(0, -h / 2 - 1.2, 1.8, 0, TAU);
    c.stroke();

    c.fillStyle = 'rgba(6, 12, 28, 0.72)';
    this._roundRect(c, -w / 2 + 1.2, -h / 2 + 1.5, w, h, r);
    c.fill();

    // 已点开查看过的卡片：直接显示离屏预缓存的暖白拍立得缩略相框，继续绕树优雅旋转（支持再次点击放大重看！）
    if (p.viewed && p.thumbCanvas) {
      c.save();
      c.shadowColor = isHov
        ? 'rgba(255, 236, 190, 0.92)'
        : `rgba(255, 232, 196, ${(0.34 + breath * 0.24).toFixed(2)})`;
      c.shadowBlur = isHov ? 16 : 9 + breath * 4;
      c.drawImage(p.thumbCanvas, -w / 2, -h / 2, w, h);
      c.restore();
      c.restore();
      return;
    }

    c.save();
    // 极柔和的呼吸微光提示（悬停时更暖亮，让人一眼看出可点击）
    c.shadowColor = isHov
      ? 'rgba(255, 232, 186, 0.85)'
      : p.viewed
      ? `rgba(246, 214, 222, ${(0.34 + breath * 0.34).toFixed(2)})`
      : `rgba(176, 220, 255, ${(0.32 + breath * 0.38).toFixed(2)})`;
    c.shadowBlur = isHov ? 16 : 8 + breath * 6;
    const bg = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    if (isHov) {
      bg.addColorStop(0, 'rgba(34, 54, 98, 0.88)');
      bg.addColorStop(0.55, 'rgba(72, 66, 112, 0.84)');
      bg.addColorStop(1, 'rgba(138, 106, 134, 0.8)');
    } else if (p.viewed) {
      bg.addColorStop(0, 'rgba(34, 42, 76, 0.82)');
      bg.addColorStop(0.55, 'rgba(70, 56, 94, 0.76)');
      bg.addColorStop(1, 'rgba(128, 92, 124, 0.72)');
    } else {
      bg.addColorStop(0, 'rgba(15, 28, 58, 0.8)');
      bg.addColorStop(0.52, 'rgba(32, 50, 86, 0.74)');
      bg.addColorStop(1, 'rgba(72, 64, 102, 0.68)');
    }
    c.fillStyle = bg;
    this._roundRect(c, -w / 2, -h / 2, w, h, r);
    c.fill();
    c.restore();

    c.save();
    this._roundRect(c, -w / 2, -h / 2, w, h, r);
    c.clip();
    const sheen = c.createLinearGradient(-w * 0.6, -h * 0.6, w * 0.45, h * 0.45);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    sheen.addColorStop(0.32, 'rgba(222, 240, 255, 0.08)');
    sheen.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.75, 'rgba(255, 224, 244, 0.06)');
    sheen.addColorStop(1, 'rgba(255, 242, 214, 0.14)');
    c.fillStyle = sheen;
    c.fillRect(-w / 2, -h / 2, w, h);

    const topGlaze = c.createLinearGradient(-w / 2, -h / 2, w / 2, -h / 2);
    topGlaze.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    topGlaze.addColorStop(0.5, 'rgba(255, 246, 226, 0.22)');
    topGlaze.addColorStop(1, 'rgba(186, 220, 255, 0.1)');
    c.fillStyle = topGlaze;
    c.fillRect(-w / 2, -h / 2, w, 1.3);
    c.restore();

    const rimGrad = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    if (p.viewed) {
      rimGrad.addColorStop(0, 'rgba(255, 244, 214, 0.92)');
      rimGrad.addColorStop(0.5, 'rgba(232, 198, 214, 0.72)');
      rimGrad.addColorStop(1, 'rgba(182, 212, 245, 0.78)');
    } else {
      rimGrad.addColorStop(0, 'rgba(246, 248, 255, 0.86)');
      rimGrad.addColorStop(0.5, 'rgba(186, 216, 246, 0.62)');
      rimGrad.addColorStop(1, 'rgba(242, 220, 182, 0.82)');
    }
    c.lineWidth = 0.85;
    c.strokeStyle = rimGrad;
    this._roundRect(c, -w / 2, -h / 2, w, h, r);
    c.stroke();

    c.lineWidth = 0.45;
    c.strokeStyle = 'rgba(236, 244, 255, 0.34)';
    this._roundRect(c, -w / 2 + 2.6, -h / 2 + 2.6, w - 5.2, h - 5.2, 2.0);
    c.stroke();

    c.fillStyle = 'rgba(255, 244, 220, 0.7)';
    for (const [cx, cy] of [
      [-w / 2 + 4.5, -h / 2 + 4.5],
      [w / 2 - 4.5, -h / 2 + 4.5],
      [-w / 2 + 4.5, h / 2 - 4.5],
      [w / 2 - 4.5, h / 2 - 4.5],
    ]) {
      c.beginPath();
      c.arc(cx, cy, 0.65, 0, TAU);
      c.fill();
    }

    c.strokeStyle = p.viewed ? 'rgba(255, 240, 212, 0.92)' : 'rgba(234, 246, 255, 0.88)';
    c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i * Math.PI) / 3);
      c.lineWidth = 0.68;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -7.8);
      c.stroke();
      c.lineWidth = 0.5;
      c.beginPath();
      c.moveTo(0, -4.4);
      c.lineTo(-2.0, -6.2);
      c.moveTo(0, -4.4);
      c.lineTo(2.0, -6.2);
      c.stroke();
      c.restore();
    }
    c.fillStyle = '#fff9ec';
    c.beginPath();
    c.arc(0, 0, 1.1, 0, TAU);
    c.fill();

    c.restore();
  }

  _roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // 夜空偶发流星与全屏许愿流星雨渲染（屏幕坐标系，拖尾实时洒出星尘微光）
  _renderMeteors(c, dt) {
    if (this.entered) {
      this.enteredElapsed += dt;
      if (this.enteredElapsed >= this.nextMeteorAt) {
        this._spawnMeteor(false);
        this.nextMeteorAt = this.enteredElapsed + 12 + Math.random() * 6;
      }
    }

    // 处理树顶金星许愿编排的错落流星队列
    for (let i = this.wishMeteorQueue.length - 1; i >= 0; i--) {
      const q = this.wishMeteorQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this._spawnMeteor(true, q.lane);
        this.wishMeteorQueue.splice(i, 1);
      }
    }

    if (this.meteors.length === 0) return;

    c.save();
    c.lineCap = 'round';
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.life += dt;
      if (m.life >= m.maxLife) {
        this.meteors.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      // 许愿流星飞过时，沿途轻轻洒落细碎金星尾尘
      if (m.isWish) {
        m.sparkAccum = (m.sparkAccum || 0) + dt * 26;
        while (m.sparkAccum >= 1) {
          m.sparkAccum -= 1;
          if (this.wishRain.length < 220) {
            this.wishRain.push({
              x: m.x + (Math.random() - 0.5) * 6,
              y: m.y + (Math.random() - 0.5) * 6,
              vx: -m.vx * 0.04 + (Math.random() - 0.5) * 18,
              vy: 14 + Math.random() * 24,
              gravity: 16,
              drag: 0.985,
              swayPhase: Math.random() * TAU,
              swayAmp: 6 + Math.random() * 10,
              r: 1.1 + Math.random() * 1.6,
              col: m.tint === 'rose' ? [255, 196, 224] : m.tint === 'silver' ? [232, 246, 255] : [255, 236, 184],
              kind: Math.random() < 0.35 ? 'star' : 'dot',
              twinkleSpd: 4.2,
              life: 0,
              maxLife: 1.05 + Math.random() * 0.7,
            });
          }
        }
      }

      const frac = m.life / m.maxLife;
      const fadeIn = Math.min(1, frac / 0.12);
      const fadeOut = 1 - Math.pow(frac, 1.45);
      const alpha = fadeIn * fadeOut * (m.isWish ? 0.96 : 0.72);
      if (alpha <= 0.01) continue;

      const spd = Math.hypot(m.vx, m.vy) || 1;
      const tailLen = m.len * (0.45 + 0.55 * Math.sin(frac * Math.PI));
      const tx = m.x - (m.vx / spd) * tailLen;
      const ty = m.y - (m.vy / spd) * tailLen;

      const grad = c.createLinearGradient(m.x, m.y, tx, ty);
      if (m.tint === 'rose') {
        grad.addColorStop(0, `rgba(255, 246, 252, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.24, `rgba(255, 182, 218, ${(alpha * 0.72).toFixed(3)})`);
        grad.addColorStop(0.62, `rgba(196, 152, 244, ${(alpha * 0.28).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(176, 140, 236, 0)');
      } else if (m.tint === 'gold' || m.warm) {
        grad.addColorStop(0, `rgba(255, 252, 236, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.26, `rgba(255, 224, 158, ${(alpha * 0.72).toFixed(3)})`);
        grad.addColorStop(0.65, `rgba(242, 186, 130, ${(alpha * 0.26).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(232, 206, 162, 0)');
      } else {
        grad.addColorStop(0, `rgba(246, 252, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.3, `rgba(196, 226, 255, ${(alpha * 0.62).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(176, 212, 255, 0)');
      }

      // 许愿流星外层柔光拖尾 + 内层锐利流光核
      if (m.isWish) {
        c.save();
        c.globalCompositeOperation = 'screen';
        c.strokeStyle = grad;
        c.lineWidth = m.width * 3.2;
        c.globalAlpha = alpha * 0.36;
        c.beginPath();
        c.moveTo(tx, ty);
        c.lineTo(m.x, m.y);
        c.stroke();
        c.restore();
      }

      c.strokeStyle = grad;
      c.lineWidth = m.width;
      c.beginPath();
      c.moveTo(tx, ty);
      c.lineTo(m.x, m.y);
      c.stroke();

      // 流星头部璀璨星芒 + 柔光晕
      if (m.isWish) {
        this._wash(c, m.x, m.y, 18, [
          [0, `rgba(255, 252, 236, ${(alpha * 0.85).toFixed(3)})`],
          [0.35, m.tint === 'rose' ? `rgba(255, 186, 222, ${(alpha * 0.36).toFixed(3)})` : `rgba(255, 224, 154, ${(alpha * 0.36).toFixed(3)})`],
          [1, 'rgba(255, 224, 154, 0)'],
        ]);
      }
      c.globalAlpha = alpha * (m.isWish ? 0.98 : 0.7);
      const flareCol = m.tint === 'rose' ? '#ffe6f4' : m.tint === 'silver' ? '#eef8ff' : '#fff6db';
      this._flare(c, m.x, m.y, m.isWish ? 13 : 4.2, flareCol);
      c.globalAlpha = 1;
    }
    c.restore();
  }

  // 全屏树顶金星许愿特效渲染（双层全屏星光涟漪 + 盛放圣光 + 漫天香槟金/樱粉星尘星芒雨）
  _renderFullScreenWishFX(c, dt) {
    if (this.wishStarBloom > 0) {
      this.wishStarBloom = Math.max(0, this.wishStarBloom - dt * 0.65);
    }

    if (this.wishRainRemain > 0) {
      this.wishRainRemain = Math.max(0, this.wishRainRemain - dt);
      this.wishRainAccum += dt * 62;
      while (this.wishRainAccum >= 1) {
        this.wishRainAccum -= 1;
        this._spawnWishRainParticle(false);
      }
    }

    if (this.wishWaves.length === 0 && this.wishRain.length === 0 && this.wishStarBloom <= 0.005) return;

    c.save();
    c.globalCompositeOperation = 'screen';

    // 1. 金星瞬时全屏盛放圣光与拉长水平星芒
    if (this.wishStarBloom > 0.01 && this.lastScreenStar) {
      const b = this.wishStarBloom;
      const ease = b * b;
      const sx = this.lastScreenStar.cx;
      const sy = this.lastScreenStar.cy;
      const bloomR = Math.max(this.viewW, this.viewH) * 0.42;

      const bg = c.createRadialGradient(sx, sy, 4, sx, sy, bloomR);
      bg.addColorStop(0, `rgba(255, 248, 224, ${(0.42 * ease).toFixed(3)})`);
      bg.addColorStop(0.24, `rgba(255, 214, 148, ${(0.22 * ease).toFixed(3)})`);
      bg.addColorStop(0.55, `rgba(255, 166, 206, ${(0.08 * ease).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(255, 166, 206, 0)');
      c.fillStyle = bg;
      c.beginPath();
      c.arc(sx, sy, bloomR, 0, TAU);
      c.fill();

      // 华丽横贯全屏的电影水平拉丝星芒
      const streakW = this.viewW * 0.95;
      const sg = c.createLinearGradient(sx - streakW * 0.5, sy, sx + streakW * 0.5, sy);
      sg.addColorStop(0, 'rgba(255, 232, 186, 0)');
      sg.addColorStop(0.38, `rgba(255, 226, 174, ${(0.24 * ease).toFixed(3)})`);
      sg.addColorStop(0.5, `rgba(255, 252, 238, ${(0.72 * ease).toFixed(3)})`);
      sg.addColorStop(0.62, `rgba(255, 226, 174, ${(0.24 * ease).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(255, 232, 186, 0)');
      c.fillStyle = sg;
      c.fillRect(sx - streakW * 0.5, sy - 1.6, streakW, 3.2);
    }

    // 2. 双层横贯全屏扩散的香槟金 / 樱粉微光星光涟漪
    for (let i = this.wishWaves.length - 1; i >= 0; i--) {
      const wv = this.wishWaves[i];
      wv.life += dt;
      if (wv.life < 0) continue;
      if (wv.life >= wv.maxLife) {
        this.wishWaves.splice(i, 1);
        continue;
      }
      const p = wv.life / wv.maxLife;
      const ease = 1 - Math.pow(1 - p, 2.6);
      const curR = 16 + (wv.maxR - 16) * ease;
      const alpha = Math.sin(p * Math.PI) * (1 - p * 0.45) * (wv.col === 'gold' ? 0.36 : 0.24);
      const band = Math.max(24, curR * 0.14);

      const rg = c.createRadialGradient(wv.cx, wv.cy, Math.max(1, curR - band), wv.cx, wv.cy, curR + band * 0.35);
      if (wv.col === 'gold') {
        rg.addColorStop(0, 'rgba(255, 224, 158, 0)');
        rg.addColorStop(0.62, `rgba(255, 236, 188, ${(alpha * 0.55).toFixed(3)})`);
        rg.addColorStop(0.84, `rgba(255, 248, 226, ${alpha.toFixed(3)})`);
        rg.addColorStop(1, 'rgba(255, 224, 158, 0)');
      } else {
        rg.addColorStop(0, 'rgba(255, 168, 212, 0)');
        rg.addColorStop(0.64, `rgba(255, 186, 220, ${(alpha * 0.6).toFixed(3)})`);
        rg.addColorStop(0.85, `rgba(240, 210, 255, ${alpha.toFixed(3)})`);
        rg.addColorStop(1, 'rgba(255, 168, 212, 0)');
      }
      c.fillStyle = rg;
      c.beginPath();
      c.arc(wv.cx, wv.cy, curR + band * 0.35, 0, TAU);
      c.fill();
    }

    // 3. 漫天香槟金 / 樱粉 / 冰钻全屏星尘星芒雨（带闪烁与柔光晕）
    for (let i = this.wishRain.length - 1; i >= 0; i--) {
      const p = this.wishRain[i];
      p.life += dt;
      if (p.life >= p.maxLife || p.y > (this.viewH || window.innerHeight) + 40) {
        this.wishRain.splice(i, 1);
        continue;
      }
      p.vx *= p.drag;
      p.vy = Math.min(185, p.vy + p.gravity * dt);
      p.x += (p.vx + Math.sin(this.clock * 2.2 + p.swayPhase) * p.swayAmp) * dt;
      p.y += p.vy * dt;

      const frac = p.life / p.maxLife;
      const fadeIn = Math.min(1, frac / 0.1);
      const fadeOut = 1 - Math.pow(frac, 1.5);
      const twinkle = 0.68 + 0.32 * Math.sin(this.clock * p.twinkleSpd + p.swayPhase);
      const alpha = Math.min(1, fadeIn * fadeOut * twinkle * 1.08);
      if (alpha <= 0.01) continue;

      const [cr, cg, cb] = p.col;
      if (p.kind === 'star') {
        // 柔光外晕 + 精致璀璨四角大星芒
        const haloR = p.r * 3.8;
        const hg = c.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, haloR);
        hg.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.56).toFixed(3)})`);
        hg.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        c.fillStyle = hg;
        c.beginPath();
        c.arc(p.x, p.y, haloR, 0, TAU);
        c.fill();

        c.globalAlpha = alpha;
        this._flare(c, p.x, p.y, p.r * 3.55, `rgb(${cr}, ${cg}, ${cb})`);
        c.globalAlpha = 1;
      } else if (p.kind === 'orb') {
        const orbR = p.r * 2.75;
        const og = c.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, orbR);
        og.addColorStop(0, `rgba(255, 252, 242, ${(alpha * 0.96).toFixed(3)})`);
        og.addColorStop(0.45, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.56).toFixed(3)})`);
        og.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        c.fillStyle = og;
        c.beginPath();
        c.arc(p.x, p.y, orbR, 0, TAU);
        c.fill();
      } else {
        c.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
        c.beginPath();
        c.arc(p.x, p.y, p.r * 1.0, 0, TAU);
        c.fill();
      }
    }

    c.restore();
  }

  // 渲染「最终大礼」8 道螺旋光流汇聚 + 中心星尘绽放（屏幕坐标系，保持轻量 60fps）
  _renderFinalGiftFX(c, dt) {
    if (this.summonConvergeGlow > 0) {
      this.summonConvergeGlow = Math.max(0, this.summonConvergeGlow - dt * 0.72);
    }

    if (this.summonStreams.length === 0 && this.summonSparks.length === 0 && this.summonConvergeGlow <= 0.005) {
      return;
    }

    c.save();
    c.globalCompositeOperation = 'screen';

    // 1. 8 道香槟金/樱花粉立体上升螺旋光流：从树底 8 只礼盒明显向上攀升并旋聚至屏幕正中央！
    for (let i = this.summonStreams.length - 1; i >= 0; i--) {
      const s = this.summonStreams[i];
      s.elapsed += dt;
      if (s.elapsed < s.delay) continue;

      const raw = Math.min(1, (s.elapsed - s.delay) / s.duration);
      const u = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;

      // 显式上升螺旋轨：线性插值基础位置向屏幕中央攀升 + 中段优美张开的立体螺旋盘旋 + 终点精准汇聚
      const envelope = Math.sin(u * Math.PI);
      const theta = s.baseAngle + u * Math.PI * 1.65 * s.spinDir;
      const baseX = s.x0 + (s.tx - s.x0) * u;
      const baseY = s.y0 + (s.ty - s.y0) * Math.pow(u, 0.86);
      const bx = baseX + Math.cos(theta) * s.spiralSpanX * envelope;
      const by = baseY + Math.sin(theta) * s.spiralSpanY * envelope - envelope * 36;

      s.trail.push({ x: bx, y: by });
      if (s.trail.length > 36) s.trail.shift();

      // 沿途洒出更清晰璀璨的上升星尘尾迹
      s.sparkAccum += dt * 32;
      while (s.sparkAccum >= 1) {
        s.sparkAccum -= 1;
        if (this.summonSparks.length < 240) {
          this.summonSparks.push({
            x: bx + (Math.random() - 0.5) * 6,
            y: by + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 20,
            vy: 6 + Math.random() * 18,
            gravity: 14,
            drag: 0.98,
            r: 1.15 + Math.random() * 1.5,
            col: s.isPink ? [255, 186, 222] : [255, 232, 172],
            isStar: Math.random() < 0.32,
            life: 0,
            maxLife: 0.72 + Math.random() * 0.45,
          });
        }
      }

      // 绘制双层丝滑流光螺旋尾迹（外柔光带 + 内亮核）
      if (s.trail.length >= 2) {
        const tailFade = raw > 0.9 ? Math.max(0, (1 - raw) / 0.1) : 1;
        for (let k = 1; k < s.trail.length; k++) {
          const segFrac = k / s.trail.length;
          const a = segFrac * segFrac * 0.86 * tailFade;
          // 外层柔光晕带
          c.strokeStyle = s.isPink
            ? `rgba(255, 166, 212, ${(a * 0.36).toFixed(3)})`
            : `rgba(255, 218, 146, ${(a * 0.36).toFixed(3)})`;
          c.lineWidth = 4.2 + segFrac * 5.2;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(s.trail[k - 1].x, s.trail[k - 1].y);
          c.lineTo(s.trail[k].x, s.trail[k].y);
          c.stroke();
          // 内层亮芯光带
          c.strokeStyle = s.isPink
            ? `rgba(255, 224, 240, ${a.toFixed(3)})`
            : `rgba(255, 248, 220, ${a.toFixed(3)})`;
          c.lineWidth = 1.6 + segFrac * 2.8;
          c.beginPath();
          c.moveTo(s.trail[k - 1].x, s.trail[k - 1].y);
          c.lineTo(s.trail[k].x, s.trail[k].y);
          c.stroke();
        }
        // 光流前端璀璨星芒光核
        this._wash(c, bx, by, 20, [
          [0, `rgba(255, 250, 232, ${(0.82 * tailFade).toFixed(3)})`],
          [0.45, s.isPink ? `rgba(255, 174, 216, ${(0.35 * tailFade).toFixed(3)})` : `rgba(255, 220, 152, ${(0.35 * tailFade).toFixed(3)})`],
          [1, 'rgba(255, 220, 152, 0)'],
        ]);
        c.globalAlpha = 0.96 * tailFade;
        this._flare(c, bx, by, 11.5, s.isPink ? '#ffe8f5' : '#fff8de');
        c.globalAlpha = 1;
      }

      if (raw >= 1 && !s.arrived) {
        s.arrived = true;
        this.summonConvergeGlow = Math.min(1, this.summonConvergeGlow + 0.25);
      }
      if (s.elapsed >= s.delay + s.duration + 0.14) {
        this.summonStreams.splice(i, 1);
      }
    }

    // 2. 光流汇聚中心柔和光核呼吸晕（范围更饱满梦幻）
    if (this.summonConvergeGlow > 0.01) {
      const gAlpha = this.summonConvergeGlow;
      const r = 156 * (0.76 + gAlpha * 0.44);
      const rg = c.createRadialGradient(
        this.summonCenter.x,
        this.summonCenter.y,
        4,
        this.summonCenter.x,
        this.summonCenter.y,
        r
      );
      rg.addColorStop(0, `rgba(255, 250, 230, ${(0.64 * gAlpha).toFixed(3)})`);
      rg.addColorStop(0.34, `rgba(255, 218, 156, ${(0.34 * gAlpha).toFixed(3)})`);
      rg.addColorStop(0.68, `rgba(255, 168, 212, ${(0.16 * gAlpha).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(255, 168, 212, 0)');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(this.summonCenter.x, this.summonCenter.y, r, 0, TAU);
      c.fill();
    }

    // 3. 树周伴随星尘 + 拆礼盒绽放星尘
    for (let i = this.summonSparks.length - 1; i >= 0; i--) {
      const p = this.summonSparks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.summonSparks.splice(i, 1);
        continue;
      }
      p.vx *= p.drag;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const frac = p.life / p.maxLife;
      const alpha = Math.min(1, frac / 0.12) * (1 - frac * frac) * 0.9;
      if (alpha <= 0.01) continue;
      const [cr, cg, cb] = p.col;
      if (p.isStar) {
        c.globalAlpha = alpha;
        this._flare(c, p.x, p.y, p.r * 2.6, `rgb(${cr}, ${cg}, ${cb})`);
        c.globalAlpha = 1;
      } else {
        const og = c.createRadialGradient(p.x, p.y, 0.1, p.x, p.y, p.r * 2.1);
        og.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`);
        og.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        c.fillStyle = og;
        c.beginPath();
        c.arc(p.x, p.y, p.r * 2.1, 0, TAU);
        c.fill();
      }
    }

    c.restore();
  }

  // 极克制的指尖/鼠标香槟金 + 冰白微光星尘拖尾渲染（屏幕坐标系）
  _renderPointerStardust(c, dt) {
    if (this.pointerStardust.length === 0) return;
    c.save();
    for (let i = this.pointerStardust.length - 1; i >= 0; i--) {
      const p = this.pointerStardust[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.pointerStardust.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy += 12 * dt;

      const frac = p.life / p.maxLife;
      const alpha = (1 - frac * frac) * 0.72;
      const [cr, cg, cb] = p.col;
      if (p.isStar) {
        c.globalAlpha = alpha * 0.9;
        this._flare(c, p.x, p.y, p.r * 2.3, `rgb(${cr}, ${cg}, ${cb})`);
      } else {
        const g = c.createRadialGradient(p.x, p.y, 0.05, p.x, p.y, p.r * 2.1);
        g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`);
        g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        c.fillStyle = g;
        c.beginPath();
        c.arc(p.x, p.y, p.r * 2.1, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    c.restore();
  }

  // ==========================================================
  // 主帧渲染：严格遵循 Z-Order：
  // 背景/路灯 -> 夜空流星 -> 圣诞树 & 许愿星尘雨 -> 玩偶接触阴影 -> 玩偶主体 -> 路灯暖光光锥 -> 礼盒 -> 前景挂卡 -> 穿光暖金飞雪 & 柔焦景深雪 -> 指尖微光星尘 -> 起雾玻璃层
  // ==========================================================
  render(dt, { anchorX, anchorY, scale, yaw = 0 }, coupleDolls = null, dollProj = null, lampProj = null) {
    this.clock += dt;

    if (!this.entered) {
      // 开场雾后手写期间：轻柔预生长到 PREGROW_TARGET_T (2.65s)，透出精致银蓝树影，挂球/灯带/金星待机
      if (this.treeTime < PREGROW_TARGET_T) {
        this.treeTime = Math.min(PREGROW_TARGET_T, this.treeTime + dt * 0.75 * TREE_SPEED);
      }
    } else {
      // 镜头穿窗瞬间：按 snowletter.html 原模板 1:1 舒缓速度无缝继续演绎！
      this.treeTime += dt * TREE_SPEED;
      if (!this.pauseOrbit) {
        this.orbitAngle += dt * 0.24;
      }
    }

    const t = this.treeTime;
    const c = this.ctx;
    const dpr = this.dpr;

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // 0. 夜空偶发静谧流星 / 树顶许愿流星（在圣诞树背后夜空划过）
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._renderMeteors(c, dt);
    c.restore();

    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.translate(anchorX, anchorY);
    c.scale(scale, scale);
    c.translate(0, -326);

    // 1. 树底「暖琥珀金光晕池」（贴合雪坡透视的扁椭圆暖光，柔和烘暖树干底部与 8 个礼盒脚下，与左侧路灯暖光和谐呼应）
    const warmPoolPulse = 0.94 + 0.06 * Math.sin(this.clock * 1.2);
    c.save();
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = warmPoolPulse;
    this._wash(
      c,
      -8,
      558,
      250,
      [
        [0, 'rgba(255, 198, 132, 0.34)'],
        [0.24, 'rgba(255, 178, 108, 0.22)'],
        [0.52, 'rgba(222, 134, 86, 0.095)'],
        [0.78, 'rgba(136, 98, 138, 0.032)'],
        [1, 'rgba(40, 46, 92, 0)'],
      ],
      1.16,
      0.26
    );
    c.restore();

    // 计算 7 张环绕照片当前位置（紧接原模板 9.2s 树顶金星绽放后轻盈浮现）
    const photoReveal = this.entered ? sm((t - 9.45) / 1.6) : 0;
    const backPhotos = [];
    const frontPhotos = [];
    this.lastScreenPhotos = [];

    if (photoReveal > 0.005) {
      for (const item of this.orbitItems) {
        const ang = item.baseAngle + this.orbitAngle + yaw * 0.85;
        const rx = Math.cos(ang) * item.orbitRadius;
        const rz = Math.sin(ang) * item.orbitRadius;
        const riseOffset = (1 - photoReveal) * 24;
        const ly = item.orbitY + riseOffset + rz * 0.15 + Math.sin(this.clock * 0.95 + item.phase) * 3.8;
        const depthNorm = (Math.sin(ang) + 1) * 0.5;
        const cardScale = (0.76 + depthNorm * 0.36) * (0.68 + photoReveal * 0.32);
        const alpha = (0.56 + depthNorm * 0.44) * photoReveal;
        const hidden = this.hiddenPhotoIdx === item.index;

        // 随公转角度自然轻微 3D 侧转（永远保持正面可读、又带灵动旋转立体感）
        const spinX = 0.72 + 0.28 * Math.abs(Math.sin(ang));
        const pObj = {
          index: item.index,
          img: item.img,
          thumbCanvas: item.thumbCanvas,
          lx: rx,
          ly,
          rz,
          scale: cardScale,
          spinX,
          alpha,
          tilt: item.tilt + Math.sin(this.clock * 1.45 + item.phase) * 0.055,
          viewed: this.viewedSet.has(item.index),
          hovered: this.hoveredPhotoIdx === item.index,
          hidden,
        };

        const screenX = anchorX + rx * scale;
        const screenY = anchorY + (ly - 326) * scale;
        this.lastScreenPhotos.push({
          index: item.index,
          cx: screenX,
          cy: screenY,
          hw: 24 * cardScale * scale,
          hh: 27 * cardScale * scale,
          rz,
          alpha,
          hidden,
        });

        if (rz < 0) backPhotos.push(pObj);
        else frontPhotos.push(pObj);
      }
      backPhotos.sort((a, b) => a.rz - b.rz);
      frontPhotos.sort((a, b) => a.rz - b.rz);
      this.lastScreenPhotos.sort((a, b) => a.rz - b.rz);
    }

    // 2. 绕至树后的隐藏照片卡
    for (const p of backPhotos) this._drawPhotoCard(c, p);

    // 3. 树后半圈双螺旋光带（严格还原原模板 6.05s 冰蓝启动、6.57s 暖金启动，单条缠绕时长 3.2s！）
    const ribbonProg = [sm((t - 6.05) / 3.2), sm((t - 6.57) / 3.2)];
    for (let i = 0; i < 2; i++) {
      if (ribbonProg[i] > 0) this._drawRibbon(c, i, false, ribbonProg[i]);
    }

    // 3.8 实木立体树干（参考图树底从茂密低枝间自然露出的暖光冷杉木干，增强实体感）
    const trunkOp = sm((t - 0.4) / 0.8);
    if (trunkOp > 0.01) {
      c.save();
      c.globalAlpha = trunkOp;
      const tg = c.createLinearGradient(-11, 510, 11, 510);
      tg.addColorStop(0, '#131624');
      tg.addColorStop(0.38, '#2b262a');
      tg.addColorStop(0.68, '#4a3a34');
      tg.addColorStop(1, '#1a1a26');
      c.fillStyle = tg;
      c.beginPath();
      c.moveTo(-7.5, 504);
      c.lineTo(7.5, 504);
      c.lineTo(10.5, 558);
      c.quadraticCurveTo(0, 563, -10.5, 558);
      c.closePath();
      c.fill();
      c.restore();
    }

    // 4. 4x 超清离屏缓存树体 plate（根根针叶纤毫毕现）
    this._growPlate(t);
    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(this.plate, -260, 0, 520, 620);
    c.restore();

    // 5. 71 颗高质感吹制玻璃金属挂球 + 34 颗呼吸暖星微灯（原模板 4.3s 起 0.78s 柔和淡入）
    for (const b of this.baubles) {
      const op = sm((t - b.appear) / 0.78);
      if (op > 0) {
        c.globalAlpha = op;
        this._drawBall(c, b);
      }
    }
    c.globalAlpha = 1;

    // 6. 树冠内部克制的 sin^9 高次方呼吸闪烁星芒
    const glintScale = this.entered ? 0.85 : 0.48;
    for (const gl of this.glints) {
      if (t < gl.arm.birth + gl.arm.duration * gl.f + 0.7) continue;
      const tw = Math.max(0, Math.sin(this.clock * gl.spd + gl.phase)) ** 9;
      if (tw > 0.24) {
        c.globalAlpha = tw * glintScale;
        this._flare(c, gl.x, gl.y, gl.r * 1.4, '#f5fcff');
      }
    }
    c.globalAlpha = 1;

    // 7. 树前半圈双螺旋光带（保留尖端游走的亮白星芒光头 wash + flare！）
    for (let i = 0; i < 2; i++) {
      if (!ribbonProg[i]) continue;
      this._drawRibbon(c, i, true, ribbonProg[i]);
      if (ribbonProg[i] < 1) {
        const list = this.wire[i];
        const tip = list[Math.round((1 - ribbonProg[i]) * (list.length - 1))];
        if (tip && tip.front) {
          this._wash(c, tip.x, tip.y, 8, [[0, '#fff9e6df'], [1, '#daedff00']]);
          this._flare(c, tip.x, tip.y, 4, '#ffffff');
        }
      }
    }

    // 8. 切面树顶金星（严格还原原模板 9.2s 点亮 + 点亮后开放终极许愿彩蛋点击热区与轻柔脉冲提示）
    const starOp = sm((t - 9.2) / 0.87);
    this.lastScreenStar = null;
    if (starOp > 0) {
      const canWish = this.entered && starOp >= 0.82;
      c.globalAlpha = starOp;
      this._drawStar(c, 0, 88, canWish && !this.starWishTriggered, canWish && this.hoveredStar);
      c.globalAlpha = 1;
      if (canWish) {
        this.lastScreenStar = {
          cx: anchorX,
          cy: anchorY + (88 - 326) * scale,
          r: Math.max(36, 42 * scale),
        };
        if (!this.starLitFired) {
          this.starLitFired = true;
          if (this.onStarLit) this.onStarLit();
        }
      }
    }

    // 8.5 严格按层级：圣诞树之后、近景礼盒与前景飘雪之前绘制「玩偶接触阴影 -> 玩偶主体 -> 呼吸轮廓光 -> 鞋底前景融雪层 -> 路灯暖黄光锥」
    if (coupleDolls && dollProj) {
      c.save();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      coupleDolls.renderDolls(c, dt, dollProj);
      if (lampProj) {
        coupleDolls.renderLampCone(c, lampProj);
      }
      c.restore();
    }

    // 9. 我方原有的 8 个树底丝绒可拆礼盒（绘制在树干最前方，绝不被树枝遮挡）
    this.lastScreenGifts = [];
    this.presents.forEach((p, idx) => {
      const st = this.giftStates[idx];
      if (st.state === 'shaking') {
        st.animT += dt;
        if (st.animT >= 0.34) {
          st.state = 'opening';
          st.animT = 0;
          this._spawnGiftFountain(idx);
        }
      } else if (st.state === 'opening') {
        st.animT += dt;
        if (st.animT >= 0.65) st.state = 'opened';
      }
      this._drawGift(c, p, st);

      const [gx, gy, gw, gh, gk] = p;
      const pad = 10;
      const x0 = anchorX + (gx - pad) * scale;
      const x1 = anchorX + (gx + gw + gk + pad) * scale;
      const y0 = anchorY + (gy - gh - gk * 0.6 - pad - 326) * scale;
      const y1 = anchorY + (gy + pad - 326) * scale;
      this.lastScreenGifts.push({
        index: idx,
        x0,
        x1,
        y0,
        y1,
        cx: (x0 + x1) * 0.5,
        cy: (y0 + y1) * 0.5,
      });
    });

    // 9.5 拆完最终大礼后，停驻在树前正中雪地的「压轴鎏金大礼盒」（支持随时点击再次打开最终短笺！）
    this.lastScreenFinalGift = null;
    if (this.finalGroundGift.visible) {
      const fg = this.finalGroundGift;
      fg.appearT = Math.min(1, fg.appearT + dt * 1.35);
      if (fg.state === 'shaking') {
        fg.animT += dt;
        if (fg.animT >= 0.34) {
          fg.state = 'opened';
          fg.animT = 0;
        }
      }
      const easeIn = 1 - Math.pow(1 - fg.appearT, 3);
      const dropOffsetY = (1 - easeIn) * -28;
      const [gx, gy, gw, gh, gk] = fg.box;

      c.save();
      c.globalAlpha = easeIn;
      c.translate(0, dropOffsetY);
      this._drawGift(c, fg.box, fg);
      c.restore();

      const pad = 12;
      const x0 = anchorX + (gx - pad) * scale;
      const x1 = anchorX + (gx + gw + gk + pad) * scale;
      const y0 = anchorY + (gy - gh - gk * 0.6 - 16 - pad - 326) * scale;
      const y1 = anchorY + (gy + pad - 326) * scale;
      this.lastScreenFinalGift = {
        x0,
        x1,
        y0,
        y1,
        cx: (x0 + x1) * 0.5,
        cy: (y0 + y1) * 0.5,
      };
    }

    // 拆礼盒涌出的高清星光喷泉
    for (let i = this.unboxSparks.length - 1; i >= 0; i--) {
      const s = this.unboxSparks[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 210 * dt;
      s.vx *= 0.985;
      const frac = s.life / s.maxLife;
      c.globalAlpha = Math.max(0, 1 - frac * frac);
      if (s.isStar) {
        this._flare(c, s.x, s.y, s.r * 2.1, s.col);
      } else {
        c.fillStyle = s.col;
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, TAU);
        c.fill();
      }
      if (s.life >= s.maxLife) this.unboxSparks.splice(i, 1);
    }
    c.globalAlpha = 1;

    // 10. 绕至树前的隐藏照片卡
    for (const p of frontPhotos) this._drawPhotoCard(c, p);

    c.restore();

    // 11. 穿光暖金前景飘雪 + 最前景 6 颗柔焦虚化大雪花 + 全屏金星许愿盛放特效 + 最终大礼聚光星尘 + 指尖微光星尘拖尾
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (coupleDolls) {
      coupleDolls.renderForegroundSnow(c, dt, this.viewW, this.viewH, lampProj);
    }
    this._renderFullScreenWishFX(c, dt);
    this._renderFinalGiftFX(c, dt);
    this._renderPointerStardust(c, dt);
    c.restore();
  }
}
