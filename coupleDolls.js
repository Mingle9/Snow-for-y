// ============================================================
// 🧸 情侣小玩偶高级夜景融合模块（严格 1px 外缘去杂边 + 夜景调色 + 加强版右侧圣诞树呼吸轮廓光 + 压实雪地接触投影 + 底部锚点静谧呼吸）
// - 彻底移除全图 Flood-Fill，100% 保护浅米羽绒服左袖、鞋子与眼睛高光无任何破洞
// - 无多余点击互动，保留静谧温柔的 3.6 秒底部锚点呼吸微动效
// ============================================================

const TAU = Math.PI * 2;

export class CoupleDollsStage {
  constructor(src = './assets/couple_dolls_cute.webp') {
    this.src = src;
    this.ready = false;
    this.w = 773;
    this.h = 701;

    this.gradedCanvas = null;
    this.rimCanvas = null;
    this.lampConeCanvas = this._bakeLampConeTexture();
    this.clock = 0;
    this.lastBounds = null;

    // 玩偶特写彩蛋状态：推近特写自动飘出明亮暖粉金小爱心，退出特写柔和淡出
    this.isFocused = false;
    this.focusTime = 0;
    this.focusFade = 0;
    this.nextHeartAt = 0.36;
    this.focusHearts = [];

    // 前景飘雪粒子（从玩偶身前、路灯光锥与树前轻轻飘过，增强景深）
    this.frontSnow = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.05 + Math.random() * 2.05,
      vy: 0.03 + Math.random() * 0.044,
      vx: (Math.random() - 0.5) * 0.015,
      phase: Math.random() * TAU,
      alpha: 0.3 + Math.random() * 0.42,
    }));

    // 最前景 6 颗大尺寸、低透明度、柔焦虚化的缓慢景深雪花（拉出电影镜头浅景深）
    this.bokehSnow = Array.from({ length: 6 }, (_, i) => ({
      x: (i + 0.15 + Math.random() * 0.7) / 6,
      y: Math.random(),
      r: 17 + Math.random() * 14,
      vy: 0.014 + Math.random() * 0.013,
      vx: (Math.random() - 0.5) * 0.011,
      phase: Math.random() * TAU,
      alpha: 0.065 + Math.random() * 0.06,
    }));

    this._loadAndPreprocess();
  }

  _loadAndPreprocess(retry = 0) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this._preprocessOnce(img);
      this.ready = true;
    };
    img.onerror = () => {
      if (retry < 2) {
        setTimeout(() => this._loadAndPreprocess(retry + 1), 650 * (retry + 1));
      }
    };
    img.src = retry > 0 ? `${this.src}?r=${retry}` : this.src;
  }

  // ==========================================================
  // 【1】严格限距 1px 外缘去杂边（严禁全图递归 Flood-Fill，绝不误伤左袖/浅色外套/鞋子/眼睛！）
  // ==========================================================
  _preprocessOnce(img) {
    const w = img.naturalWidth || 773;
    const h = img.naturalHeight || 701;
    this.w = w;
    this.h = h;

    const cleanCanvas = document.createElement('canvas');
    cleanCanvas.width = w;
    cleanCanvas.height = h;
    const ctx = cleanCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const total = w * h;

    // 仅针对半透明边缘像素（0 < alpha < 245）及紧贴透明区 1px 内的外沿做轻度去杂边（0.8px 微收羽化 + 压暗冷蓝）
    const alphaCopy = new Uint8Array(total);
    for (let i = 0; i < total; i++) alphaCopy[i] = d[i * 4 + 3];

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const a = alphaCopy[idx];
        if (a === 0) continue;

        const minNeighborA = Math.min(
          alphaCopy[idx - 1],
          alphaCopy[idx + 1],
          alphaCopy[idx - w],
          alphaCopy[idx + w]
        );

        if (a < 245 || minNeighborA === 0) {
          const p = idx * 4;
          const avgA =
            (alphaCopy[idx - 1] +
              alphaCopy[idx + 1] +
              alphaCopy[idx - w] +
              alphaCopy[idx + w] +
              a * 3) /
            7;
          // 轻微向内羽化约 0.8px，保留主体 100% 实心无破洞
          const cleanA = a < 245 ? Math.max(0, Math.min(255, Math.round(avgA * 0.88 - 8))) : Math.round(avgA * 0.94);
          d[p + 3] = cleanA;

          // 半透明外缘 RGB 轻度压暗偏冷蓝，自然融入暗夜星空
          const ef = 1 - cleanA / 255;
          d[p] = Math.round(d[p] * (1 - 0.24 * ef) + 10 * ef);
          d[p + 1] = Math.round(d[p + 1] * (1 - 0.18 * ef) + 24 * ef);
          d[p + 2] = Math.round(d[p + 2] * (1 - 0.06 * ef) + 52 * ef);
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    // ==========================================================
    // 【2】夜景环境调色 + 路灯左上方冷白微光 + 头发/围巾停落微雪
    // ==========================================================
    const graded = document.createElement('canvas');
    graded.width = w;
    graded.height = h;
    const gc = graded.getContext('2d');

    gc.save();
    if ('filter' in gc) gc.filter = 'brightness(0.96) contrast(1.04) saturate(1.0)';
    gc.drawImage(cleanCanvas, 0, 0);
    gc.restore();

    gc.save();
    gc.globalCompositeOperation = 'source-atop';
    const nightGrad = gc.createLinearGradient(0, 0, 0, h);
    nightGrad.addColorStop(0, 'rgba(18, 42, 86, 0.08)');
    nightGrad.addColorStop(0.52, 'rgba(14, 34, 72, 0.14)');
    nightGrad.addColorStop(1, 'rgba(8, 20, 50, 0.26)');
    gc.fillStyle = nightGrad;
    gc.fillRect(0, 0, w, h);

    // 柔和暖光面光（承接左侧路灯暖光锥与右侧圣诞树暖光，让面部与衣着通透不发暗）
    const warmBounce = gc.createRadialGradient(w * 0.48, h * 0.34, w * 0.05, w * 0.48, h * 0.38, w * 0.56);
    warmBounce.addColorStop(0, 'rgba(255, 242, 218, 0.13)');
    warmBounce.addColorStop(0.55, 'rgba(255, 232, 198, 0.05)');
    warmBounce.addColorStop(1, 'rgba(255, 224, 184, 0)');
    gc.fillStyle = warmBounce;
    gc.fillRect(0, 0, w, h);

    // 左上方路灯顶部冷白微光
    const topLampGlow = gc.createRadialGradient(w * 0.34, h * 0.08, w * 0.04, w * 0.36, h * 0.14, w * 0.48);
    topLampGlow.addColorStop(0, 'rgba(238, 246, 255, 0.26)');
    topLampGlow.addColorStop(0.45, 'rgba(210, 230, 255, 0.11)');
    topLampGlow.addColorStop(1, 'rgba(180, 210, 255, 0)');
    gc.fillStyle = topLampGlow;
    gc.fillRect(0, 0, w, h);

    // 头发顶部与围巾褶皱停落雪点
    const snowSpecks = [
      { x: 0.24, y: 0.25, r: 3.1, a: 0.72 },
      { x: 0.32, y: 0.21, r: 2.3, a: 0.65 },
      { x: 0.61, y: 0.15, r: 3.3, a: 0.76 },
      { x: 0.7, y: 0.17, r: 2.4, a: 0.66 },
      { x: 0.77, y: 0.24, r: 2.1, a: 0.58 },
      { x: 0.22, y: 0.54, r: 2.7, a: 0.64 },
      { x: 0.36, y: 0.57, r: 2.2, a: 0.56 },
    ];
    for (const sp of snowSpecks) {
      const sx = sp.x * w;
      const sy = sp.y * h;
      const sg = gc.createRadialGradient(sx, sy, 0.3, sx, sy, sp.r * 1.9);
      sg.addColorStop(0, `rgba(244, 250, 255, ${sp.a})`);
      sg.addColorStop(0.6, `rgba(205, 228, 255, ${sp.a * 0.45})`);
      sg.addColorStop(1, 'rgba(205, 228, 255, 0)');
      gc.fillStyle = sg;
      gc.beginPath();
      gc.arc(sx, sy, sp.r * 1.9, 0, TAU);
      gc.fill();
    }
    gc.restore();

    this.gradedCanvas = graded;

    // ==========================================================
    // 【3】加强版右侧圣诞树呼吸轮廓光（男生右肩、右脸颊外沿与头顶右半边柔和冰蓝+暖金边缘反光！）
    // ==========================================================
    const rim = document.createElement('canvas');
    rim.width = w;
    rim.height = h;
    const rc = rim.getContext('2d');
    rc.drawImage(cleanCanvas, 0, 0);
    rc.globalCompositeOperation = 'destination-out';
    rc.drawImage(cleanCanvas, -6.0, 2.6);

    rc.globalCompositeOperation = 'source-in';
    const rimGrad = rc.createLinearGradient(w * 0.42, 0, w, h * 0.92);
    rimGrad.addColorStop(0, 'rgba(255, 238, 186, 0.96)');
    rimGrad.addColorStop(0.38, 'rgba(182, 230, 255, 0.94)');
    rimGrad.addColorStop(0.72, 'rgba(255, 226, 178, 0.88)');
    rimGrad.addColorStop(1, 'rgba(164, 218, 255, 0.55)');
    rc.fillStyle = rimGrad;
    rc.fillRect(0, 0, w, h);

    // 限制在右半侧及头顶右缘，提亮男生右肩/右脸颊/头顶右半边
    rc.globalCompositeOperation = 'destination-in';
    const sideMask = rc.createLinearGradient(w * 0.28, 0, w * 0.72, 0);
    sideMask.addColorStop(0, 'rgba(0,0,0,0)');
    sideMask.addColorStop(0.45, 'rgba(0,0,0,0.62)');
    sideMask.addColorStop(1, 'rgba(0,0,0,1)');
    rc.fillStyle = sideMask;
    rc.fillRect(0, 0, w, h);

    this.rimCanvas = rim;
  }

  hitTest(clientX, clientY) {
    if (!this.lastBounds) return false;
    const b = this.lastBounds;
    return clientX >= b.x0 && clientX <= b.x1 && clientY >= b.y0 && clientY <= b.y1;
  }

  // 控制玩偶特写彩蛋开关：推近特写到位自动飘出暖粉金小爱心，退出特写柔和淡出
  setFocused(focused) {
    if (focused && !this.isFocused) {
      this.isFocused = true;
      this.focusTime = 0;
      this.nextHeartAt = 0.35;
    } else if (!focused && this.isFocused) {
      this.isFocused = false;
    }
  }

  _spawnFocusHearts(count = 3) {
    for (let i = 0; i < count; i++) {
      this.focusHearts.push({
        ox: (i - (count - 1) * 0.5) * 24 + (Math.random() - 0.5) * 10,
        oy: -10 - i * 6,
        vx: (i - (count - 1) * 0.5) * 10 + (Math.random() - 0.5) * 8,
        vy: -(25 + Math.random() * 14),
        size: 0.92 + Math.random() * 0.36,
        life: 0,
        maxLife: 2.3 + Math.random() * 0.55,
        phase: Math.random() * TAU,
      });
    }
  }

  // 更亮更暖的粉金色小爱心
  _drawFloatingHeart(ctx, x, y, size, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.globalAlpha = alpha;
    const hg = ctx.createLinearGradient(-5, -7, 5, 4);
    hg.addColorStop(0, '#fff4d8');
    hg.addColorStop(0.45, '#ffc2dc');
    hg.addColorStop(1, '#ff98c4');
    ctx.fillStyle = hg;
    ctx.shadowColor = 'rgba(255, 208, 174, 0.86)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, 3.4);
    ctx.bezierCurveTo(0, 0, -5.5, -1, -5.5, -4.4);
    ctx.bezierCurveTo(-5.5, -7.5, -1.1, -7.9, 0, -4.6);
    ctx.bezierCurveTo(1.1, -7.9, 5.5, -7.5, 5.5, -4.4);
    ctx.bezierCurveTo(5.5, -1, 0, 0, 0, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 绘制玩偶接触阴影 + 玩偶主体 + 加强右侧呼吸轮廓光 + 鞋底前景融雪层
  renderDolls(ctx, dt, proj) {
    this.clock += dt;
    if (!this.ready || !proj || !proj.visible) {
      this.lastBounds = null;
      return;
    }

    const { cx, baseY, pixelH } = proj;
    const drawH = Math.max(48, pixelH);
    const drawW = drawH * (this.w / this.h);

    this.lastBounds = {
      x0: cx - drawW * 0.44,
      x1: cx + drawW * 0.39,
      y0: baseY - drawH * 0.94,
      y1: baseY + drawH * 0.02,
    };

    ctx.save();

    // 1. 压实的双层雪地接触阴影（两人臀部与鞋底正下方深蓝阴影加深，坐姿稳稳落雪）
    const outerShadow = ctx.createRadialGradient(cx, baseY - 1, drawW * 0.08, cx, baseY - 1, drawW * 0.62);
    outerShadow.addColorStop(0, 'rgba(3, 10, 28, 0.52)');
    outerShadow.addColorStop(0.62, 'rgba(4, 12, 34, 0.24)');
    outerShadow.addColorStop(1, 'rgba(5, 14, 38, 0)');
    ctx.save();
    ctx.translate(cx, baseY - 1);
    ctx.scale(1, 0.25);
    ctx.fillStyle = outerShadow;
    ctx.beginPath();
    ctx.arc(0, 0, drawW * 0.62, 0, TAU);
    ctx.fill();
    ctx.restore();

    const innerShadow = ctx.createRadialGradient(cx, baseY - 2, drawW * 0.04, cx, baseY - 2, drawW * 0.44);
    innerShadow.addColorStop(0, 'rgba(2, 7, 22, 0.82)');
    innerShadow.addColorStop(0.64, 'rgba(3, 10, 28, 0.46)');
    innerShadow.addColorStop(1, 'rgba(3, 10, 28, 0)');
    ctx.save();
    ctx.translate(cx, baseY - 2);
    ctx.scale(1, 0.2);
    ctx.fillStyle = innerShadow;
    ctx.beginPath();
    ctx.arc(0, 0, drawW * 0.44, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 2. 以底部中心 (cx, baseY) 为缩放锚点的 3.6 秒静谧呼吸微动效
    const breathPhase = (Math.sin((this.clock * TAU) / 3.6) + 1) * 0.5;
    const scaleY = 1.0 + breathPhase * 0.015;
    const scaleX = 1.0 - breathPhase * 0.004;

    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scaleX, scaleY);

    ctx.drawImage(this.gradedCanvas, -drawW * 0.5, -drawH, drawW, drawH);

    // 加强版右侧圣诞树呼吸轮廓光（冰蓝 + 暖金柔和反光）
    const rimBreath = 0.62 + 0.24 * Math.sin(this.clock * 2.15);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(0.95, rimBreath);
    ctx.drawImage(this.rimCanvas, -drawW * 0.5, -drawH, drawW, drawH);
    ctx.restore();

    ctx.restore();

    // 3. 鞋底最下沿前方：极柔和半透明冰蓝前景融雪层 + 细碎雪粒（微遮鞋底 2~3px，自然陷进雪地）
    const snowH = Math.max(7, drawH * 0.055);
    const driftG = ctx.createRadialGradient(cx, baseY + snowH * 0.25, drawW * 0.08, cx, baseY + snowH * 0.1, drawW * 0.55);
    driftG.addColorStop(0, 'rgba(138, 178, 226, 0.34)');
    driftG.addColorStop(0.5, 'rgba(92, 132, 188, 0.22)');
    driftG.addColorStop(1, 'rgba(46, 78, 136, 0)');
    ctx.save();
    ctx.translate(cx, baseY + 1);
    ctx.scale(1, 0.22);
    ctx.fillStyle = driftG;
    ctx.beginPath();
    ctx.arc(0, 0, drawW * 0.55, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(222, 238, 255, 0.52)';
    const grainOffsets = [-0.28, -0.19, -0.08, 0.04, 0.14, 0.24, 0.31];
    for (let i = 0; i < grainOffsets.length; i++) {
      const gx = cx + drawW * grainOffsets[i];
      const gy = baseY - 1.5 + Math.sin(i * 2.1) * 1.8;
      ctx.beginPath();
      ctx.arc(gx, gy, 0.95 + (i % 2) * 0.45, 0, TAU);
      ctx.fill();
    }

    // 4. 玩偶特写彩蛋：推近到位飘出明亮暖粉金小爱心，退出柔和淡出
    if (this.isFocused) {
      this.focusTime += dt;
      this.focusFade = Math.min(1, this.focusFade + dt * 2.4);
      if (this.focusTime >= this.nextHeartAt) {
        this._spawnFocusHearts(this.focusTime < 1.0 ? 3 : 2);
        this.nextHeartAt = this.focusTime + 2.45;
      }
    } else {
      this.focusFade = Math.max(0, this.focusFade - dt * 2.2);
    }

    const headMidX = cx - drawW * 0.02;
    const headTopY = baseY - drawH * 0.96;

    if (this.focusHearts.length > 0) {
      for (let i = this.focusHearts.length - 1; i >= 0; i--) {
        const h = this.focusHearts[i];
        h.life += dt;
        if (h.life >= h.maxLife || (!this.isFocused && this.focusFade <= 0.01)) {
          this.focusHearts.splice(i, 1);
          continue;
        }
        const frac = h.life / h.maxLife;
        const fadeIn = Math.min(1, frac / 0.16);
        const fadeOut = 1 - Math.pow(frac, 1.7);
        const alpha = fadeIn * fadeOut * this.focusFade * 0.94;
        if (alpha > 0.01) {
          const hx = headMidX + h.ox + h.vx * h.life + Math.sin(h.life * 3.4 + h.phase) * 5;
          const hy = headTopY + h.oy + h.vy * h.life;
          this._drawFloatingHeart(ctx, hx, hy, h.size, alpha);
        }
      }
    }

    ctx.restore();
  }

  // 仅初始化烘焙一次柔焦体积光锥贴图（每帧单次 drawImage，零分层边且 100% 锁定移动端 60fps）
  _bakeLampConeTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const ctx = c.getContext('2d');
    if ('filter' in ctx) ctx.filter = 'blur(12px)';

    const layers = [
      { tw: 18, bw: 112, op: 0.045 },
      { tw: 14, bw: 86, op: 0.06 },
      { tw: 10, bw: 60, op: 0.065 },
      { tw: 6, bw: 36, op: 0.055 },
    ];
    for (const l of layers) {
      const g = ctx.createLinearGradient(128, 16, 128, 356);
      g.addColorStop(0, `rgba(255, 238, 194, ${(l.op * 1.45).toFixed(4)})`);
      g.addColorStop(0.28, `rgba(255, 224, 170, ${(l.op * 0.96).toFixed(4)})`);
      g.addColorStop(0.72, `rgba(255, 206, 152, ${(l.op * 0.44).toFixed(4)})`);
      g.addColorStop(1, 'rgba(255, 198, 146, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(128 - l.tw, 16);
      ctx.lineTo(128 + l.tw, 16);
      ctx.quadraticCurveTo(128 + l.bw * 0.72, 204, 128 + l.bw, 344);
      ctx.quadraticCurveTo(128, 366, 128 - l.bw, 344);
      ctx.quadraticCurveTo(128 - l.bw * 0.72, 204, 128 - l.tw, 16);
      ctx.closePath();
      ctx.fill();
    }
    if ('filter' in ctx) ctx.filter = 'none';
    return c;
  }

  // 路灯极柔和向下暖黄光锥（单次离屏柔焦贴图绘制，零分层硬边、自然照亮下方雪地与玩偶边缘）
  renderLampCone(ctx, lampProj) {
    if (!lampProj || !lampProj.visible) return;
    const { headX, headY, groundX, groundY, botW } = lampProj;
    const h = Math.max(60, groundY - headY);
    const pulse = 0.94 + 0.06 * Math.sin(this.clock * 1.45);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    if (this.lampConeCanvas) {
      const drawW = botW * 2.55;
      const drawH = h * 1.18;
      const cx = (headX + groundX) * 0.5;
      ctx.globalAlpha = 0.88 * pulse;
      ctx.drawImage(this.lampConeCanvas, cx - drawW * 0.5, headY - h * 0.05, drawW, drawH);
      ctx.globalAlpha = 1;
    }

    // 雪地柔和暖黄落光池（贴合玩偶脚下与路灯底部雪面）
    ctx.save();
    ctx.translate(groundX + botW * 0.1, groundY + 2);
    ctx.scale(1, 0.24);
    const poolR = botW * 1.05;
    const poolG = ctx.createRadialGradient(0, 0, poolR * 0.05, 0, 0, poolR);
    poolG.addColorStop(0, `rgba(255, 228, 174, ${(0.15 * pulse).toFixed(3)})`);
    poolG.addColorStop(0.55, `rgba(255, 204, 154, ${(0.055 * pulse).toFixed(3)})`);
    poolG.addColorStop(1, 'rgba(255, 196, 148, 0)');
    ctx.fillStyle = poolG;
    ctx.beginPath();
    ctx.arc(0, 0, poolR, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // 计算任意屏幕坐标点落入路灯暖光光锥内的柔和权重 (0 ~ 1)
  _lampConeWeight(x, y, lampProj) {
    if (!lampProj || !lampProj.visible) return 0;
    const { headX, headY, groundX, groundY, topW, botW } = lampProj;
    const h = Math.max(60, groundY - headY);
    const t = (y - headY) / (h * 1.06);
    if (t < -0.02 || t > 1.05) return 0;
    const tc = Math.max(0, Math.min(1, t));
    const centerX = headX + (groundX - headX) * tc;
    const halfW = topW * 0.65 + (botW * 1.02 - topW * 0.65) * Math.pow(tc, 0.88);
    const dx = Math.abs(x - centerX);
    if (dx >= halfW) return 0;
    const radial = 1 - dx / halfW;
    const vert = tc < 0.08 ? tc / 0.08 : 1 - tc * 0.42;
    return radial * radial * Math.max(0, vert);
  }

  // 前景飘雪（穿光带出暖金光泽）+ 最前景 6 颗柔焦虚化大雪花景深层
  renderForegroundSnow(ctx, dt, viewW, viewH, lampProj = null) {
    ctx.save();
    for (const s of this.frontSnow) {
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(this.clock * 0.8 + s.phase) * 0.008) * dt;
      if (s.y > 1.04) {
        s.y = -0.04;
        s.x = Math.random();
      }
      if (s.x < -0.04) s.x = 1.04;
      if (s.x > 1.04) s.x = -0.04;

      const x = s.x * viewW;
      const y = s.y * viewH;
      const warm = this._lampConeWeight(x, y, lampProj);
      const r = s.r * (1.9 + warm * 0.65);
      const alpha = Math.min(0.96, s.alpha + warm * 0.42);

      const cr = Math.round(242 + (255 - 242) * warm);
      const cg = Math.round(248 + (242 - 248) * warm);
      const cb = Math.round(255 + (196 - 255) * warm);
      const mr = Math.round(202 + (255 - 202) * warm);
      const mg = Math.round(226 + (214 - 226) * warm);
      const mb = Math.round(255 + (146 - 255) * warm);

      const g = ctx.createRadialGradient(x, y, 0.1, x, y, r);
      g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`);
      g.addColorStop(0.52, `rgba(${mr}, ${mg}, ${mb}, ${(alpha * (0.45 + warm * 0.18)).toFixed(3)})`);
      g.addColorStop(1, `rgba(${mr}, ${mg}, ${mb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }

    // 最前景 6 颗大尺寸柔焦虚化缓慢飘雪（极低透明度，拉出镜头前景景深）
    for (const b of this.bokehSnow) {
      b.y += b.vy * dt;
      b.x += (b.vx + Math.sin(this.clock * 0.45 + b.phase) * 0.006) * dt;
      if (b.y > 1.1) {
        b.y = -0.1;
        b.x = Math.random();
      }
      if (b.x < -0.08) b.x = 1.08;
      if (b.x > 1.08) b.x = -0.08;

      const x = b.x * viewW;
      const y = b.y * viewH;
      const warm = this._lampConeWeight(x, y, lampProj) * 0.65;
      const cr = Math.round(226 + (255 - 226) * warm);
      const cg = Math.round(238 + (234 - 238) * warm);
      const cb = Math.round(255 + (196 - 255) * warm);
      const a = b.alpha * (1 + warm * 0.4);

      const g = ctx.createRadialGradient(x, y, b.r * 0.08, x, y, b.r);
      g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${a.toFixed(3)})`);
      g.addColorStop(0.48, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.56).toFixed(3)})`);
      g.addColorStop(0.82, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.16).toFixed(3)})`);
      g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, b.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}
