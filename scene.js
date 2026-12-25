// ============================================================
// 🌌 暗夜蓝粉油画雪景 + 写实暖光路灯 + 原版可爱 Q 版双人玩偶
// - 完美同步原生 Retina 超清 Snowletter 银杉画布
// - 树生长完成后拉远到更完整舒展的全景构图
// ============================================================

import * as THREE from './vendor/three.module.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function createGlowTexture(innerColor, midColor, outerColor = 'rgba(0,0,0,0)') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, midColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftBokehTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 60);
  g.addColorStop(0, 'rgba(218, 232, 255, 0.22)');
  g.addColorStop(0.75, 'rgba(196, 214, 250, 0.16)');
  g.addColorStop(0.92, 'rgba(235, 240, 255, 0.24)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDarkOilSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');

  // 干净深邃的冬夜星空渐变（无生硬椭圆笔触块，完美衬托粉色极光竖向垂幕与远山剪影）
  const bg = ctx.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, '#020510');
  bg.addColorStop(0.35, '#040a1a');
  bg.addColorStop(0.68, '#081229');
  bg.addColorStop(0.9, '#0d152e');
  bg.addColorStop(1, '#091024');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // 极柔和的大尺度星夜冷暖微雾（无边缘感）
  const hazeA = ctx.createRadialGradient(260, 320, 40, 260, 320, 420);
  hazeA.addColorStop(0, 'rgba(130, 82, 152, 0.08)');
  hazeA.addColorStop(1, 'rgba(10, 18, 40, 0)');
  ctx.fillStyle = hazeA;
  ctx.fillRect(0, 0, 1024, 1024);

  const hazeB = ctx.createRadialGradient(780, 290, 40, 780, 290, 440);
  hazeB.addColorStop(0, 'rgba(118, 92, 168, 0.075)');
  hazeB.addColorStop(1, 'rgba(10, 18, 40, 0)');
  ctx.fillStyle = hazeB;
  ctx.fillRect(0, 0, 1024, 1024);

  // 细碎克制的冬夜繁星
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 640;
    const r = 0.42 + Math.random() * 1.05;
    const alpha = 0.16 + Math.random() * 0.44;
    ctx.fillStyle = i % 5 === 0 ? `rgba(255, 214, 236, ${alpha.toFixed(2)})` : `rgba(218, 236, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 2 层连绵柔和的深夜蓝黑远山剪影（无硬描边线！纯大气柔化剪影 + 山顶微弱极光粉紫漫反射）
function createMountainRangeTexture({ seed = 1, topHex = '#09132a', botHex = '#030816', auraBlush = 'rgba(220, 134, 198, 0.14)', blurPx = 4, peaks = [] }) {
  const w = 2048;
  const h = 640;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const ridgeY = (x) => {
    const u = x / w;
    let y = h * 0.56;
    for (const p of peaks) {
      const d = (u - p.cx) / p.rx;
      y -= p.amp * Math.exp(-d * d * 2.0);
    }
    y += Math.sin(u * Math.PI * 5 + seed) * 8 + Math.sin(u * Math.PI * 11 + seed * 1.9) * 3;
    return Math.max(h * 0.12, Math.min(h * 0.78, y));
  };

  ctx.save();
  if ('filter' in ctx && blurPx > 0) ctx.filter = `blur(${blurPx}px)`;
  ctx.beginPath();
  ctx.moveTo(-20, h + 20);
  for (let x = -20; x <= w + 20; x += 8) {
    ctx.lineTo(x, ridgeY(Math.max(0, Math.min(w, x))));
  }
  ctx.lineTo(w + 20, h + 20);
  ctx.closePath();

  // 从极光照射到的暗紫蓝山脊顶部柔和过渡到深夜蓝黑山体底部（无生硬描边！）
  const grad = ctx.createLinearGradient(0, h * 0.12, 0, h * 0.85);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.45, botHex);
  grad.addColorStop(1, '#020612');
  ctx.fillStyle = grad;
  ctx.fill();

  // 在山脊内部上方叠一层极宽极柔的极光粉紫环境光晕（宽度 70px，零线条感）
  ctx.clip();
  const blushG = ctx.createLinearGradient(0, h * 0.1, 0, h * 0.62);
  blushG.addColorStop(0, auraBlush);
  blushG.addColorStop(0.55, 'rgba(140, 96, 178, 0.04)');
  blushG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = blushG;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 真实 3D 起伏雪原高度场（在圣诞树底与双人玩偶脚下自然平滑托底，周围起伏出饱满丝绒雪丘！）
function sampleSnowTerrainHeight(x, z) {
  const waveA = Math.sin(x * 0.24 + 0.55) * Math.cos(z * 0.21 - 0.35) * 0.72;
  const waveB = Math.sin(x * 0.44 - z * 0.28 + 1.8) * 0.36;
  const waveC = Math.cos(x * 0.14 + z * 0.36 - 0.6) * 0.46;
  const rawHills = waveA + waveB + waveC;

  // 远景向地平线缓缓微微抬升，自然衔接远山剪影
  const backLift = Math.max(0, -z - 1.5) * 0.088;

  // 在圣诞树底 (1.1, 0.22) 与左侧玩偶 (-3.8, 1.65) 处柔和压平，确保礼盒与玩偶稳稳贴地不穿模
  const dTree = Math.hypot((x - 1.1) / 3.9, (z - 0.22) / 3.1);
  const dDoll = Math.hypot((x + 3.85) / 2.6, (z - 1.65) / 2.4);
  const treeFlat = Math.min(1, dTree * dTree);
  const dollFlat = Math.min(1, dDoll * dDoll);
  const flatMask = Math.min(treeFlat, dollFlat);

  return -3.66 + backLift + rawHills * (0.16 + 0.84 * flatMask);
}

// 真实 3D 起伏雪原网格 + 实时 3D 法线光照与微晶雪粉着色器（彻底告别 2D 纸片贴图感！）
function create3DSnowTerrainMesh() {
  const segX = 128;
  const segZ = 88;
  const geo = new THREE.PlaneGeometry(58, 44, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) - 5.5;
    pos.setZ(i, z);
    pos.setY(i, sampleSnowTerrainHeight(x, z));
  }
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTreeLightPos: { value: new THREE.Vector3(1.02, -2.55, 0.28) },
      uLampLightPos: { value: new THREE.Vector3(-4.15, -1.55, 0.72) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision mediump float;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      uniform float uTime;
      uniform vec3 uTreeLightPos;
      uniform vec3 uLampLightPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // 1. 细腻 3D 雪面微起伏法线扰动（还原真实干爽绵密积雪颗粒触感，无条纹无塑料感）
        float n1 = valueNoise(vWorldPos.xz * 2.4);
        float n2 = valueNoise(vWorldPos.xz * 8.5 + vec2(4.2, -3.1));
        vec3 microN = normalize(N + vec3((n1 - 0.5) * 0.08 + (n2 - 0.5) * 0.04, 0.0, (n2 - 0.5) * 0.08));

        // 2. 冷月光 + 天空粉色极光双重 3D 体积漫反射（让雪丘受光脊面与背光谷地自然雕琢出立体起伏！）
        vec3 moonDir = normalize(vec3(-0.22, 0.78, 0.42));
        vec3 auroraDir = normalize(vec3(0.32, 0.58, -0.68));
        float moonDiff = clamp(dot(microN, moonDir), 0.0, 1.0);
        float auroraDiff = clamp(dot(microN, auroraDir), 0.0, 1.0);
        float upSlope = clamp(microN.y * 0.5 + 0.5, 0.0, 1.0);

        vec3 valleyCol = vec3(0.024, 0.046, 0.118);   // 深蓝紫暗谷 #060c1e
        vec3 midSnow   = vec3(0.075, 0.118, 0.235);   // 深靛蓝中坡 #131e3c
        vec3 crestSnow = vec3(0.165, 0.215, 0.365);   // 受光冷蓝雪脊 #2a375d
        vec3 pinkBlush = vec3(0.24, 0.15, 0.28);      // 粉色极光微弱漫反射

        vec3 col = mix(valleyCol, midSnow, smoothstep(0.22, 0.72, moonDiff * 0.7 + upSlope * 0.3));
        col = mix(col, crestSnow, pow(moonDiff, 1.85) * 0.65);
        col += pinkBlush * pow(auroraDiff, 1.7) * 0.24;

        // 丝绒掠射菲涅尔柔光（雪丘轮廓脊面在低角度下呈现天鹅绒般冷银微光）
        float fresnel = pow(1.0 - max(0.0, dot(microN, V)), 3.2);
        col += vec3(0.16, 0.22, 0.38) * fresnel * 0.42;

        // 3. 圣诞树底真实 3D 暖琥珀金点光源（紧贴树干与 8 个礼盒脚下自然烘暖 3D 雪坡！）
        vec3 toTree = uTreeLightPos - vWorldPos;
        float treeDist = length(vec3(toTree.x * 0.85, toTree.y * 1.45, toTree.z * 0.95));
        float treeAtten = 1.0 / (1.0 + 0.14 * treeDist * treeDist + 0.032 * treeDist * treeDist * treeDist);
        float treePulse = 0.94 + 0.06 * sin(uTime * 1.25);
        vec3 warmAmber = vec3(1.0, 0.71, 0.41);
        vec3 warmCore  = vec3(1.0, 0.84, 0.58);
        col += mix(warmAmber, warmCore, clamp(treeAtten * 1.4, 0.0, 1.0)) * treeAtten * 0.74 * treePulse;

        // 4. 左侧路灯真实 3D 暖黄地面落光
        vec3 toLamp = uLampLightPos - vWorldPos;
        float lampDist = length(vec3(toLamp.x * 0.9, toLamp.y * 1.25, toLamp.z * 0.9));
        float lampAtten = 1.0 / (1.0 + 0.22 * lampDist * lampDist + 0.04 * lampDist * lampDist * lampDist);
        col += vec3(1.0, 0.81, 0.58) * lampAtten * 0.38;

        // 5. 程序化微晶雪粉闪烁（雪地表面极细腻的微小雪晶反光颗粒，靠近树底偏暖金、远处偏冷银白）
        vec2 glintCell = floor(vWorldPos.xz * 18.0);
        float rnd = hash21(glintCell);
        if (rnd > 0.945) {
          vec2 localUv = fract(vWorldPos.xz * 18.0) - 0.5;
          float dotMask = smoothstep(0.26, 0.03, length(localUv));
          float tw = 0.42 + 0.58 * sin(uTime * (1.1 + rnd * 1.6) + rnd * 42.0);
          vec3 glintCol = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.88, 0.64), clamp(treeAtten * 2.2, 0.0, 1.0));
          col += glintCol * dotMask * tw * (0.28 + treeAtten * 0.65);
        }

        // 6. 远景深度大气雾融入深夜远山（无缝衔接远山地平线）
        float fogDist = max(0.0, -vWorldPos.z - 5.0);
        float fogFactor = clamp(1.0 - exp(-fogDist * 0.095), 0.0, 0.88);
        vec3 fogCol = vec3(0.016, 0.034, 0.088);
        col = mix(col, fogCol, fogFactor);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, mat };
}

// 树底暖琥珀金径向光晕贴图（中心柔暖金 #ffbe78 -> 暖橙 -> 融入深蓝雪地，不发灰不过曝）
function createWarmTreePoolTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.translate(256, 128);
  ctx.scale(1, 0.5);
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 248);
  g.addColorStop(0, 'rgba(255, 210, 146, 0.68)');
  g.addColorStop(0.22, 'rgba(255, 186, 116, 0.46)');
  g.addColorStop(0.5, 'rgba(228, 138, 84, 0.2)');
  g.addColorStop(0.76, 'rgba(148, 92, 118, 0.065)');
  g.addColorStop(1, 'rgba(40, 32, 68, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 248, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 浪漫流动的「粉色极光」轻量 WebGL 着色器材质（3 层清晰柔美的竖向垂幕光柱：樱花粉/玫瑰粉 -> 薰衣草紫 -> 淡冰蓝）
function createPinkAuroraMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision mediump float;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uBoost;

      float hash(float n) {
        return fract(sin(n) * 43758.5453123);
      }

      float noise1D(float x) {
        float i = floor(x);
        float f = fract(x);
        float u = f * f * (3.0 - 2.0 * f);
        return mix(hash(i), hash(i + 1.0), u);
      }

      // 单层真实极光竖向垂幕（弯曲波浪下沿 + 清晰优雅的竖向极光光柱 + 向上柔滑羽化进星夜）
      vec4 auroraCurtain(vec2 uv, float t, float speed, float yOffset, float freq, float phase, float heightScale, float strength) {
        float x = uv.x;
        // 底部丝带缓慢蜿蜒起伏（参考图那种跨过夜空两翼的飘逸曲线）
        float wave =
          sin(x * freq + t * speed + phase) * 0.085 +
          sin(x * freq * 1.85 - t * speed * 0.68 + phase * 1.5) * 0.044 +
          sin(x * freq * 3.2 + t * speed * 0.42) * 0.016;

        float baseY = yOffset + wave;
        float dy = uv.y - baseY;

        // 下沿柔和收束（略明亮）+ 向上拉出长而优雅的垂幕光柱
        float bottomEdge = smoothstep(-0.04, 0.055, dy);
        float verticalFade = exp(-max(0.0, dy) * heightScale) * smoothstep(0.99, 0.56, uv.y);

        // 真实极光竖向垂幕条纹（多频叠加出清晰修长的竖向流光柱，对比度提升约 40%，柔美不刺眼）
        float drift = x * 13.0 + wave * 4.2 + t * speed * 0.42 + phase;
        float fineRays =
          noise1D(drift * 2.15) * 0.48 +
          noise1D(drift * 4.8 - t * 0.09) * 0.32 +
          (0.5 + 0.5 * sin(x * 34.0 + wave * 11.0 - t * speed * 0.72 + phase)) * 0.20;
        float rays = mix(0.16, 1.18, smoothstep(0.14, 0.84, fineRays));

        // 丝带底边微亮收束光带（还原极光下缘通透柔和的发光层次）
        float ribbonFold = exp(-pow((dy - 0.055) * 9.0, 2.0)) * 0.56;

        // 缓慢呼吸明暗节拍
        float breath = 0.82 + 0.18 * sin(t * 0.34 + x * 3.1 + phase);

        // 左右两端柔和消融
        float edgeMask = smoothstep(0.0, 0.13, x) * smoothstep(1.0, 0.87, x);

        float alpha = (bottomEdge * verticalFade * rays + ribbonFold * bottomEdge * rays) * breath * edgeMask * strength;

        // 高级浪漫配色（严禁刺眼荧光粉）：下沿通透樱花粉/玫瑰粉 -> 中段柔和薰衣草紫 -> 上沿淡冰蓝消融
        float hMix = clamp(dy * 2.15, 0.0, 1.0);
        vec3 roseBright = vec3(1.0, 0.67, 0.83);     // 丝带底边微亮柔樱粉
        vec3 sakuraPink = vec3(1.0, 0.533, 0.722);   // rgba(255, 136, 184)
        vec3 lavender   = vec3(0.690, 0.502, 0.941); // rgba(176, 128, 240)
        vec3 paleIce    = vec3(0.55, 0.77, 0.98);    // 顶沿淡冰蓝

        vec3 col = mix(roseBright, sakuraPink, smoothstep(0.0, 0.2, hMix));
        col = mix(col, lavender, smoothstep(0.22, 0.72, hMix));
        col = mix(col, paleIce, smoothstep(0.66, 1.0, hMix) * 0.68);

        return vec4(col, alpha);
      }

      void main() {
        float t = uTime;
        // 3 层交错缓慢起伏的粉色极光垂幕（整体不透明度与光柱存在感提升约 40%，梦幻清晰且依然柔和克制）
        vec4 c1 = auroraCurtain(vUv, t,  0.14, 0.24, 5.4, 0.7, 1.95, 0.48);
        vec4 c2 = auroraCurtain(vUv, t, -0.10, 0.36, 4.2, 2.8, 1.78, 0.39);
        vec4 c3 = auroraCurtain(vUv, t,  0.09, 0.17, 6.8, 4.6, 2.45, 0.28);

        vec3 color = (c1.rgb * c1.a + c2.rgb * c2.a + c3.rgb * c3.a) * uBoost;
        float alpha = clamp((c1.a + c2.a * 0.88 + c3.a * 0.8) * uBoost, 0.0, 0.76);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

// 440 粒雪地碎钻微闪雪晶单次 GPU 绘制材质（20% 极缓慢克制闪烁，靠近树底暖金密集、远处冷银白稀疏）
function createSnowCrystalMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aPhase;
      attribute float aTwinkle;
      attribute vec3 aColor;
      varying vec3 vColor;
      varying float vAlpha;
      uniform float uTime;
      uniform float uPixelRatio;

      void main() {
        vColor = aColor;
        // 约 20% 颗粒做极缓慢克制的微弱闪烁，其余保持温润稳定的积雪反光
        float tw = mix(1.0, 0.32 + 0.68 * (0.5 + 0.5 * sin(uTime * 1.25 + aPhase)), aTwinkle);
        vAlpha = aAlpha * tw;

        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = aSize * uPixelRatio * (13.2 / max(4.0, -mvPos.z));
      }
    `,
    fragmentShader: `
      precision mediump float;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.08, d);
        gl_FragColor = vec4(vColor, vAlpha * soft);
      }
    `,
  });
}

function createSoftShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 64, 10, 128, 64, 120);
  g.addColorStop(0, 'rgba(3, 7, 22, 0.72)');
  g.addColorStop(0.45, 'rgba(5, 10, 28, 0.36)');
  g.addColorStop(0.8, 'rgba(8, 14, 36, 0.1)');
  g.addColorStop(1, 'rgba(8, 14, 36, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoodyStreetlampTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext('2d');

  // 柔和无硬边的扩散光雾（去掉尖锐多边形截断线）
  ctx.save();
  ctx.translate(256, 430);
  ctx.scale(0.95, 1.45);
  const softBeam = ctx.createRadialGradient(0, -140, 10, 0, -20, 210);
  softBeam.addColorStop(0, 'rgba(255, 236, 200, 0.42)');
  softBeam.addColorStop(0.35, 'rgba(246, 194, 224, 0.16)');
  softBeam.addColorStop(0.72, 'rgba(130, 174, 238, 0.05)');
  softBeam.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = softBeam;
  ctx.beginPath();
  ctx.arc(0, -20, 210, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#0a0f22';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 202);
  ctx.lineTo(256, 748);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(182, 212, 252, 0.24)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(253.5, 214);
  ctx.lineTo(253.5, 735);
  ctx.stroke();

  const halo = ctx.createRadialGradient(256, 168, 4, 256, 168, 86);
  halo.addColorStop(0, 'rgba(255, 250, 232, 0.96)');
  halo.addColorStop(0.32, 'rgba(255, 218, 176, 0.44)');
  halo.addColorStop(0.65, 'rgba(245, 172, 214, 0.14)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(256, 168, 86, 0, Math.PI * 2);
  ctx.fill();

  const glassGrad = ctx.createLinearGradient(256, 142, 256, 198);
  glassGrad.addColorStop(0, '#fffdf0');
  glassGrad.addColorStop(0.6, '#ffe0aa');
  glassGrad.addColorStop(1, '#f8b8d6');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.moveTo(234, 144);
  ctx.lineTo(278, 144);
  ctx.lineTo(270, 198);
  ctx.lineTo(242, 198);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#090e20';
  ctx.beginPath();
  ctx.moveTo(222, 145);
  ctx.quadraticCurveTo(256, 108, 290, 145);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ChristmasScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.isPortrait = window.innerHeight > window.innerWidth * 1.05;

    // 圣诞树在 3D 空间中的锚点（同步给原生 Retina 超清 Snowletter 层）
    this.treeCenter = new THREE.Vector3(1.1, 0.25, 0.22);
    this.treeWorldHeight = 9.2;

    this.mode = 'intro';
    this.camPos = new THREE.Vector3(-0.35, 0.28, 13.8);
    this.camLook = new THREE.Vector3(0.55, 0.22, 0.2);
    this.desiredPos = this.camPos.clone();
    this.desiredLook = this.camLook.clone();
    this.camLerpSpeed = 2.6;
    this.glideTrack = null;

    this.dragOffset = { x: 0, y: 0, z: 0 };
    this.targetDrag = { x: 0, y: 0, z: 0 };
    this.mouseParallax = { x: 0, y: 0 };
    this.targetParallax = { x: 0, y: 0 };

    this.auroraBoost = { active: false, t: 0, duration: 2.2 };

    this.bokehOrbs = [];

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    this._initRenderer();
    this._initScene();
    this._buildDarkOilBackdrop();
    this._buildStreetlamps();
    this._buildCuteCoupleDolls();
    this._buildSnowAndBokeh();
    this._updateResponsiveFraming(true);
    this._bindEvents();
    requestAnimationFrame(() => this._animate());
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#030816');
    this.scene.fog = new THREE.FogExp2('#060c20', 0.017);

    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 80);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.texLoader = new THREE.TextureLoader();
    this.glowPink = createGlowTexture('rgba(255,238,250,0.95)', 'rgba(244,142,204,0.48)');
    this.glowBlue = createGlowTexture('rgba(235,248,255,0.95)', 'rgba(122,202,255,0.52)');
    this.glowGold = createGlowTexture('rgba(255,248,224,0.95)', 'rgba(245,204,136,0.52)');
    this.softBokehTex = createSoftBokehTexture();
  }

  _buildDarkOilBackdrop() {
    // 1. 深邃星夜底图
    const skyMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 52),
      new THREE.MeshBasicMaterial({ map: createDarkOilSkyTexture(), depthWrite: false })
    );
    skyMesh.position.set(0, 2.4, -18.5);
    this.scene.add(skyMesh);

    // 2. 浪漫流动「粉色极光」天空幕布（位于远山、圣诞树、金星、流星与飘雪之后，自然舒展在夜空上半部）
    this.auroraMaterial = createPinkAuroraMaterial();
    this.auroraMesh = new THREE.Mesh(new THREE.PlaneGeometry(56, 26), this.auroraMaterial);
    this.auroraMesh.position.set(0.2, 5.4, -14.8);
    this.scene.add(this.auroraMesh);

    // 3. 2 层连绵深夜蓝黑远山剪影（柔焦无硬边，自然分隔天空粉色极光与前景起伏雪原）
    const farMountainTex = createMountainRangeTexture({
      seed: 1.4,
      topHex: '#0a142c',
      botHex: '#040918',
      auraBlush: 'rgba(226, 142, 202, 0.16)',
      blurPx: 6,
      peaks: [
        { cx: 0.14, rx: 0.13, amp: 162 },
        { cx: 0.34, rx: 0.14, amp: 122 },
        { cx: 0.56, rx: 0.15, amp: 148 },
        { cx: 0.78, rx: 0.14, amp: 184 },
        { cx: 0.95, rx: 0.11, amp: 126 },
      ],
    });
    this.farMountainMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 14.2),
      new THREE.MeshBasicMaterial({ map: farMountainTex, transparent: true, depthWrite: false })
    );
    this.farMountainMesh.position.set(0, 0.55, -11.6);
    this.scene.add(this.farMountainMesh);

    const nearMountainTex = createMountainRangeTexture({
      seed: 4.2,
      topHex: '#060d20',
      botHex: '#030714',
      auraBlush: 'rgba(166, 122, 204, 0.11)',
      blurPx: 3,
      peaks: [
        { cx: 0.08, rx: 0.14, amp: 136 },
        { cx: 0.27, rx: 0.15, amp: 168 },
        { cx: 0.48, rx: 0.14, amp: 108 },
        { cx: 0.69, rx: 0.15, amp: 170 },
        { cx: 0.9, rx: 0.14, amp: 142 },
      ],
    });
    this.nearMountainMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 12.2),
      new THREE.MeshBasicMaterial({ map: nearMountainTex, transparent: true, depthWrite: false })
    );
    this.nearMountainMesh.position.set(0.2, -0.58, -8.6);
    this.scene.add(this.nearMountainMesh);

    // 4. 圣诞树背后极柔和粉紫氛围底光（与天空粉色极光遥相呼应）
    const treeBackAura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowPink,
        color: '#b584cf',
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    treeBackAura.position.set(this.treeCenter.x, this.treeCenter.y + 0.35, -3.2);
    treeBackAura.scale.set(10.8, 12.2, 1);
    this.scene.add(treeBackAura);

    // 5. 真正 3D 立体起伏雪原地形网格（实时 3D 法线光照 + 树底/路灯真实 3D 暖光 + 微晶雪粉，零 2D 纸片贴图感！）
    const terrain = create3DSnowTerrainMesh();
    this.snowTerrainMesh = terrain.mesh;
    this.snowTerrainMaterial = terrain.mat;
    this.scene.add(this.snowTerrainMesh);

    // 6. 树底「暖琥珀金柔光池」（叠加在 3D 雪丘之上，与 3D 地形暖点光源融合出浓郁温馨的树底暖光）
    const warmPoolTex = createWarmTreePoolTexture();
    this.treeWarmPool = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: warmPoolTex,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.treeWarmPool.position.set(this.treeCenter.x - 0.08, -3.52, 0.35);
    this.treeWarmPool.scale.set(7.4, 2.25, 1);
    this.scene.add(this.treeWarmPool);

    // 7. 精准贴合 3D 起伏雪丘表面的 680 粒碎钻雪晶微闪（树底暖金密集、远处雪坡冷银白稀疏）
    this._buildSnowfieldCrystals();
  }

  _buildSnowfieldCrystals() {
    const count = 680;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    const phase = new Float32Array(count);
    const twinkle = new Float32Array(count);

    const cWarmGold = new THREE.Color('#ffe4b0');
    const cSoftAmber = new THREE.Color('#ffbe78');
    const cSilver = new THREE.Color('#eef5ff');
    const cCoolIce = new THREE.Color('#c6e0ff');
    const cPinkFrost = new THREE.Color('#f4cee8');

    const treeX = this.treeCenter.x - 0.08;
    const treeZ = 0.25;

    for (let i = 0; i < count; i++) {
      let x;
      let z;
      let distToTree;

      if (i < 290) {
        // 树底暖光池周边高密度碎钻雪晶（完全贴合 3D 地形高度，随镜头 3D 旋转呈现真实立体透视！）
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.pow(Math.random(), 0.72);
        x = treeX + Math.cos(ang) * rad * 4.8;
        z = treeZ + Math.sin(ang) * rad * 3.8;
        distToTree = rad;
      } else {
        // 散布在整个 3D 起伏雪丘表面的细腻雪晶
        x = (Math.random() - 0.5) * 32;
        z = -12.5 + Math.random() * 20.5;
        distToTree = Math.min(1.6, Math.hypot((x - treeX) / 4.6, (z - treeZ) / 4.0));
      }

      const y = sampleSnowTerrainHeight(x, z) + 0.045;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      // 靠近树底暖光呈暖金、远离树底呈冷银白/淡粉雪晶
      const warmMix = Math.max(0, 1 - distToTree * 0.88);
      const baseCol = new THREE.Color();
      if (warmMix > 0.26) {
        baseCol.copy(i % 2 === 0 ? cWarmGold : cSoftAmber).lerp(cSilver, (1 - warmMix) * 0.4);
      } else if (i % 7 === 0) {
        baseCol.copy(cPinkFrost);
      } else {
        baseCol.copy(i % 2 === 0 ? cSilver : cCoolIce);
      }
      col[i * 3] = baseCol.r;
      col[i * 3 + 1] = baseCol.g;
      col[i * 3 + 2] = baseCol.b;

      size[i] = 1.45 + Math.random() * 2.05;
      alpha[i] = (0.28 + Math.random() * 0.48) * (0.68 + warmMix * 0.52);
      phase[i] = Math.random() * Math.PI * 2;
      twinkle[i] = Math.random() < 0.24 ? 1.0 : 0.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aTwinkle', new THREE.BufferAttribute(twinkle, 1));

    this.snowCrystalMaterial = createSnowCrystalMaterial();
    this.snowCrystals = new THREE.Points(geo, this.snowCrystalMaterial);
    this.scene.add(this.snowCrystals);
  }

  _buildStreetlamps() {
    const lampTex = createMoodyStreetlampTexture();

    this.mainLamp = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 6.2),
      new THREE.MeshBasicMaterial({ map: lampTex, transparent: true, depthWrite: false })
    );
    this.mainLamp.position.set(-4.08, -0.35, 0.45);
    this.scene.add(this.mainLamp);

    this.lampGroundGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowGold,
        color: '#f5cde2',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.lampGroundGlow.position.set(-3.7, -2.96, 1.05);
    this.lampGroundGlow.scale.set(3.8, 1.15, 1);
    this.scene.add(this.lampGroundGlow);

    const farLamp = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 3.6),
      new THREE.MeshBasicMaterial({ map: lampTex, transparent: true, opacity: 0.44, depthWrite: false })
    );
    farLamp.position.set(-1.55, -0.58, -3.2);
    this.scene.add(farLamp);
  }

  // 玩偶 3D 空间锚点（由原生 2D 高清 CoupleDollsStage 精确同步投影绘制，确保严格层级与像素级泛洪清洗/轮廓光融合！）
  _buildCuteCoupleDolls() {
    this.dollAnchor = new THREE.Vector3(-3.62, -3.14, 1.65);
    this.dollWorldHeight = 1.72;
  }

  _computeDollScreenProjection() {
    if (!this.dollAnchor) return null;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const base3 = this.dollAnchor.clone().project(this.camera);
    if (base3.z > 1) return { visible: false };
    const top3 = this.dollAnchor.clone().add(new THREE.Vector3(0, this.dollWorldHeight, 0)).project(this.camera);

    const cx = (base3.x * 0.5 + 0.5) * w;
    const baseY = (-base3.y * 0.5 + 0.5) * h;
    const topY = (-top3.y * 0.5 + 0.5) * h;
    const pixelH = Math.max(48, Math.abs(baseY - topY));
    return { visible: true, cx, baseY, pixelH };
  }

  _computeLampScreenProjection() {
    if (!this.mainLamp) return null;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const lx = this.mainLamp.position.x;
    const lz = this.mainLamp.position.z;
    const head3 = new THREE.Vector3(lx, this.mainLamp.position.y + 1.72, lz).project(this.camera);
    const ground3 = new THREE.Vector3(lx, this.mainLamp.position.y - 2.95, lz).project(this.camera);
    if (head3.z > 1 || ground3.z > 1) return { visible: false };

    const headX = (head3.x * 0.5 + 0.5) * w;
    const headY = (-head3.y * 0.5 + 0.5) * h;
    const groundX = (ground3.x * 0.5 + 0.5) * w;
    const groundY = (-ground3.y * 0.5 + 0.5) * h;
    const spanH = Math.max(80, groundY - headY);
    return {
      visible: true,
      headX,
      headY,
      groundX,
      groundY,
      topW: spanH * 0.08,
      botW: spanH * 0.62,
    };
  }

  _buildSnowAndBokeh() {
    const count = 420;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    this.snowVelocities = new Float32Array(count * 3);

    const cWhite = new THREE.Color('#eef4ff');
    const cBlue = new THREE.Color('#a6d8ff');
    const cPink = new THREE.Color('#f6bede');

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 28;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 2] = -10 + Math.random() * 17;

      this.snowVelocities[i * 3] = (Math.random() - 0.5) * 0.16;
      this.snowVelocities[i * 3 + 1] = -(0.3 + Math.random() * 0.68);
      this.snowVelocities[i * 3 + 2] = Math.random() * Math.PI * 2;

      const pick = i % 6 === 0 ? cPink : i % 3 === 0 ? cBlue : cWhite;
      col[i * 3] = pick.r;
      col[i * 3 + 1] = pick.g;
      col[i * 3 + 2] = pick.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    this.snowParticles = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.13,
        map: this.glowBlue,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.scene.add(this.snowParticles);

    for (let i = 0; i < 32; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.softBokehTex,
          color: i % 3 === 0 ? '#f6d2e8' : '#cfe4ff',
          transparent: true,
          opacity: 0.16 + Math.random() * 0.26,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const scale = 0.26 + Math.random() * 0.54;
      sp.scale.set(scale, scale, 1);
      sp.position.set(
        (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 11,
        -4 + Math.random() * 9.5
      );
      this.scene.add(sp);
      this.bokehOrbs.push({
        sprite: sp,
        fallSpeed: 0.12 + Math.random() * 0.22,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  _computeTreeScreenProjection() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    const c3 = this.treeCenter.clone().project(this.camera);
    const top3 = this.treeCenter.clone().add(new THREE.Vector3(0, this.treeWorldHeight * 0.5, 0)).project(this.camera);
    const bot3 = this.treeCenter.clone().add(new THREE.Vector3(0, -this.treeWorldHeight * 0.5, 0)).project(this.camera);

    const anchorX = (c3.x * 0.5 + 0.5) * w;
    const anchorY = (-c3.y * 0.5 + 0.5) * h;
    const topY = (-top3.y * 0.5 + 0.5) * h;
    const botY = (-bot3.y * 0.5 + 0.5) * h;
    const pixelH = Math.max(220, Math.abs(botY - topY));

    const scale = pixelH / 548;
    const yaw = -(this.camPos.x - this.treeCenter.x) * 0.085;
    const pitch = (this.camPos.y - this.treeCenter.y) * 0.06;

    return { anchorX, anchorY, scale, yaw, pitch };
  }

  // 更远更完整的全景构图（左侧路灯小玩偶与右侧圣诞树、7张挂卡、8个礼盒清晰分离、互不遮挡！）
  _getOverviewPose() {
    if (this.isPortrait) {
      return {
        pos: new THREE.Vector3(-0.3, 0.25, 16.0),
        look: new THREE.Vector3(-0.12, 0.0, 0.28),
      };
    }
    return {
      pos: new THREE.Vector3(-0.36, 0.28, 12.75),
      look: new THREE.Vector3(-0.2, 0.12, 0.25),
    };
  }

  _updateResponsiveFraming(snap = false) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.isPortrait = h > w * 1.05;
    this.camera.fov = this.isPortrait ? 56 : 46;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    // 响应式摆放小玩偶与路灯：与树底最左侧礼盒拉开清晰间距，视觉与点击互不重叠
    const dollX = this.isPortrait ? -2.62 : -3.92;
    if (this.dollAnchor) this.dollAnchor.set(dollX, -3.14, 1.65);
    if (this.mainLamp) this.mainLamp.position.set(dollX - 0.44, -0.35, 0.45);
    if (this.lampGroundGlow) this.lampGroundGlow.position.set(dollX - 0.08, -2.96, 1.05);
    if (this.snowTerrainMaterial) {
      this.snowTerrainMaterial.uniforms.uLampLightPos.value.set(dollX - 0.2, -1.55, 0.85);
    }

    // 竖屏/横屏自适应地平线、远山与粉色极光高度，确保手机竖屏（390x844）比例同样舒展协调
    if (this.auroraMesh) {
      this.auroraMesh.position.y = this.isPortrait ? 6.8 : 5.4;
      this.auroraMesh.scale.set(this.isPortrait ? 0.95 : 1.0, this.isPortrait ? 1.24 : 1.0, 1);
    }
    if (this.farMountainMesh) {
      this.farMountainMesh.position.y = this.isPortrait ? 0.85 : 0.45;
    }
    if (this.nearMountainMesh) {
      this.nearMountainMesh.position.y = this.isPortrait ? -0.25 : -0.52;
    }
    if (this.snowCrystalMaterial) {
      this.snowCrystalMaterial.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
    }

    if (this.mode === 'intro') {
      const d = this.isPortrait ? 1.18 : 1.0;
      // 开场镜头略偏左，让圣诞树优雅地站在雾玻璃右侧、不与 Christmas 字迹重叠穿模！
      const introPosX = this.isPortrait ? -0.68 : -1.78;
      const introLookX = this.isPortrait ? -0.25 : -1.25;
      this.desiredPos.set(introPosX, 0.26, 12.6 * d);
      this.desiredLook.set(introLookX, 0.22, 0.2);
    } else if (this.mode === 'free') {
      const ov = this._getOverviewPose();
      this.desiredPos.copy(ov.pos);
      this.desiredLook.copy(ov.look);
    }
    if (snap) {
      this.camPos.copy(this.desiredPos);
      this.camLook.copy(this.desiredLook);
    }
  }

  // 穿窗直抵圣诞树 → 纯正面纵深推进 + 垂直摇臂升空 + 大气拉远全景（零横向侧移，杜绝树体贴图视差穿帮！）
  enterFromFrostedGlass() {
    this.mode = 'free';
    this.targetDrag = { x: 0, y: 0, z: 0 };

    const introPosX = this.isPortrait ? -0.68 : -1.78;
    const introLookX = this.isPortrait ? -0.25 : -1.25;
    const introZ = this.isPortrait ? 12.6 * 1.18 : 12.6;
    const ov = this._getOverviewPose();

    const posPts = this.isPortrait
      ? [
          new THREE.Vector3(introPosX, 0.26, introZ),
          new THREE.Vector3(0.72, -0.85, 12.35), // 1. 适当减小特写倍率约 12%，确保树尖全程不被上沿裁切
          new THREE.Vector3(0.82, 0.65, 13.05),  // 2. 纯正面沿树身平滑升空，追随慢镜双螺旋光带盘旋
          new THREE.Vector3(0.52, 1.65, 14.45),  // 3. 高位见证树顶金星完整绽放与粉色极光（上方留足余白）
          ov.pos.clone(),                         // 4. 舒展直拉远定格完整全景
        ]
      : [
          new THREE.Vector3(introPosX, 0.26, introZ),
          new THREE.Vector3(0.78, -0.95, 9.65),  // 1. 减小最大缩放倍率约 12% 并微调垂焦，树尖与树底皆从容入画
          new THREE.Vector3(0.88, 0.75, 10.25),  // 2. 纯正面垂直平滑升空，追随双螺旋光带缠绕冲顶
          new THREE.Vector3(0.62, 1.85, 11.35),  // 3. 攀升至高位见证树顶金星完整绽放与粉色极光（零裁切）
          ov.pos.clone(),                         // 4. 大气直拉远定格完整全景
        ];

    const lookPts = this.isPortrait
      ? [
          new THREE.Vector3(introLookX, 0.22, 0.2),
          new THREE.Vector3(0.86, 0.05, 0.22),
          new THREE.Vector3(0.86, 0.65, 0.22),
          new THREE.Vector3(0.58, 1.05, 0.22),
          ov.look.clone(),
        ]
      : [
          new THREE.Vector3(introLookX, 0.22, 0.2),
          new THREE.Vector3(0.98, 0.02, 0.22),
          new THREE.Vector3(0.98, 0.72, 0.22),
          new THREE.Vector3(0.72, 1.12, 0.22),
          ov.look.clone(),
        ];

    this.glideTrack = {
      t: 0,
      duration: 12.6,
      posCurve: new THREE.CatmullRomCurve3(posPts, false, 'centripetal', 0.5),
      lookCurve: new THREE.CatmullRomCurve3(lookPts, false, 'centripetal', 0.5),
    };
    this.desiredPos.copy(ov.pos);
    this.desiredLook.copy(ov.look);
  }

  focusSubtleForPhoto() {
    this.mode = 'photo';
    this.glideTrack = null;
    const ov = this._getOverviewPose();
    this.desiredPos.set(ov.pos.x, ov.pos.y, ov.pos.z - 0.6);
    this.desiredLook.copy(ov.look);
    this.camLerpSpeed = 2.4;
  }

  focusOnDolls() {
    this.mode = 'dolls';
    this.glideTrack = null;
    this.targetDrag = { x: 0, y: 0, z: 0 };
    const dx = this.dollAnchor ? this.dollAnchor.x : -3.92;
    // 回调玩偶特写放大倍率约 22%，保证素材像素边缘锐利清晰不发糊，上方预留小气泡与爱心呼吸空间
    this.desiredPos.set(dx + 0.14, -2.18, this.isPortrait ? 6.25 : 5.35);
    this.desiredLook.set(dx + 0.04, -2.32, 1.65);
    this.camLerpSpeed = 2.6;
  }

  pulseAuroraBoost(duration = 2.2) {
    this.auroraBoost = { active: true, t: 0, duration };
  }

  returnToFreeOverview() {
    this.mode = 'free';
    this.glideTrack = null;
    const ov = this._getOverviewPose();
    this.desiredPos.copy(ov.pos);
    this.desiredLook.copy(ov.look);
    this.camLerpSpeed = 2.3;
  }

  _sampleGlideTrack(track, tNorm) {
    // 丝滑平滑曲线采样（起止柔和加减速，中段连贯无顿挫）
    const u = tNorm < 0.5 ? 2 * tNorm * tNorm : 1 - Math.pow(-2 * tNorm + 2, 2) / 2;
    const clamped = Math.min(1, Math.max(0, u));
    return {
      pos: track.posCurve.getPoint(clamped),
      look: track.lookCurve.getPoint(clamped),
    };
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this._updateResponsiveFraming(false);
    });

    let isDown = false;
    let lastPos = { x: 0, y: 0 };
    let movedDist = 0;
    let pinchStartDist = 0;

    const onDown = (e) => {
      if (e.target !== this.canvas) return;
      if (e.touches && e.touches.length === 2) {
        pinchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        isDown = false;
        return;
      }
      isDown = true;
      movedDist = 0;
      const pt = e.touches ? e.touches[0] : e;
      lastPos = { x: pt.clientX, y: pt.clientY };
    };

    const onMove = (e) => {
      if (e.touches && e.touches.length === 2 && pinchStartDist > 0) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const delta = pinchStartDist - dist;
        pinchStartDist = dist;
        this.glideTrack = null;
        this.targetDrag.z = Math.max(-5.2, Math.min(4.2, this.targetDrag.z + delta * 0.015));
        return;
      }

      const pt = e.touches ? e.touches[0] : e;
      if (!e.touches) {
        const nx = (pt.clientX / window.innerWidth) * 2 - 1;
        const ny = -(pt.clientY / window.innerHeight) * 2 + 1;
        this.targetParallax.x = nx * 0.45;
        this.targetParallax.y = ny * 0.26;
        if (this.mode !== 'intro' && this.callbacks.onHoverTest) {
          this.callbacks.onHoverTest(pt.clientX, pt.clientY);
        }
      }

      if (!isDown) return;
      const dx = pt.clientX - lastPos.x;
      const dy = pt.clientY - lastPos.y;
      movedDist += Math.hypot(dx, dy);
      lastPos = { x: pt.clientX, y: pt.clientY };

      if (movedDist > 7 && this.mode !== 'intro') {
        this.glideTrack = null;
        this.targetDrag.x = Math.max(-4.2, Math.min(4.2, this.targetDrag.x - dx * 0.012));
        this.targetDrag.y = Math.max(-2.2, Math.min(2.6, this.targetDrag.y + dy * 0.01));
      }
    };

    const onUp = (e) => {
      pinchStartDist = 0;
      if (!isDown) return;
      isDown = false;
      if (movedDist < 10) {
        const pt = e.changedTouches ? e.changedTouches[0] : e;
        this._handleSceneTap(pt.clientX, pt.clientY);
      }
    };

    window.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    window.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp, { passive: true });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (this.mode === 'intro') return;
        this.glideTrack = null;
        this.targetDrag.z = Math.max(-5.2, Math.min(4.2, this.targetDrag.z + e.deltaY * 0.0038));
      },
      { passive: false }
    );
  }

  _handleSceneTap(clientX, clientY) {
    if (this.mode === 'intro') {
      if (this.callbacks.onIntroTap) this.callbacks.onIntroTap();
      return;
    }

    if (this.callbacks.onCustomHitTest && this.callbacks.onCustomHitTest(clientX, clientY)) {
      return;
    }

    if (this.mode === 'dolls') {
      this.returnToFreeOverview();
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    this.dragOffset.x = lerp(this.dragOffset.x, this.targetDrag.x, 0.07);
    this.dragOffset.y = lerp(this.dragOffset.y, this.targetDrag.y, 0.07);
    this.dragOffset.z = lerp(this.dragOffset.z, this.targetDrag.z, 0.07);
    this.mouseParallax.x = lerp(this.mouseParallax.x, this.targetParallax.x, 0.05);
    this.mouseParallax.y = lerp(this.mouseParallax.y, this.targetParallax.y, 0.05);

    if (this.glideTrack) {
      this.glideTrack.t += dt;
      const tNorm = Math.min(1, this.glideTrack.t / this.glideTrack.duration);
      const sample = this._sampleGlideTrack(this.glideTrack, tNorm);
      this.desiredPos.copy(sample.pos);
      this.desiredLook.copy(sample.look);
      if (tNorm >= 1) this.glideTrack = null;
    }

    const swayX = this.glideTrack ? 0 : Math.sin(this.elapsed * 0.22) * 0.06;
    const swayY = this.glideTrack ? 0 : Math.cos(this.elapsed * 0.18) * 0.04;

    const targetPos = new THREE.Vector3(
      this.desiredPos.x + swayX + this.dragOffset.x + this.mouseParallax.x,
      this.desiredPos.y + swayY + this.dragOffset.y + this.mouseParallax.y,
      this.desiredPos.z + this.dragOffset.z
    );
    const targetLook = new THREE.Vector3(
      this.desiredLook.x + this.dragOffset.x * 0.25,
      this.desiredLook.y + this.dragOffset.y * 0.18,
      this.desiredLook.z
    );

    const k = 1 - Math.exp(-(this.glideTrack ? 4.0 : this.camLerpSpeed) * dt);
    this.camPos.lerp(targetPos, k);
    this.camLook.lerp(targetLook, k);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.camera.updateMatrixWorld();

    if (this.mainLamp) {
      const ldx = this.camera.position.x - this.mainLamp.position.x;
      const ldz = this.camera.position.z - this.mainLamp.position.z;
      this.mainLamp.rotation.y = Math.atan2(ldx, ldz) * 0.85;
    }

    if (this.snowParticles) {
      const attr = this.snowParticles.geometry.attributes.position;
      const arr = attr.array;
      const count = arr.length / 3;
      for (let i = 0; i < count; i++) {
        arr[i * 3] +=
          (this.snowVelocities[i * 3] +
            Math.sin(this.elapsed * 0.75 + this.snowVelocities[i * 3 + 2]) * 0.18) *
          dt;
        arr[i * 3 + 1] += this.snowVelocities[i * 3 + 1] * dt;
        if (arr[i * 3 + 1] < -7.5) {
          arr[i * 3 + 1] = 8.2;
          arr[i * 3] = (Math.random() - 0.5) * 28;
        }
      }
      attr.needsUpdate = true;
    }

    for (const b of this.bokehOrbs) {
      b.sprite.position.y -= b.fallSpeed * dt;
      b.sprite.position.x += Math.sin(this.elapsed * 0.5 + b.swayPhase) * 0.12 * dt;
      if (b.sprite.position.y < -6.2) {
        b.sprite.position.y = 6.5;
        b.sprite.position.x = (Math.random() - 0.5) * 18;
      }
    }

    if (this.auroraMaterial) {
      this.auroraMaterial.uniforms.uTime.value = this.elapsed;
      let boost = 1.0;
      if (this.auroraBoost && this.auroraBoost.active) {
        this.auroraBoost.t += dt;
        const p = Math.min(1, this.auroraBoost.t / this.auroraBoost.duration);
        boost = 1.0 + Math.sin(p * Math.PI) * 0.48;
        if (p >= 1) this.auroraBoost.active = false;
      }
      this.auroraMaterial.uniforms.uBoost.value = boost;
    }
    if (this.snowTerrainMaterial) {
      this.snowTerrainMaterial.uniforms.uTime.value = this.elapsed;
    }
    if (this.snowCrystalMaterial) {
      this.snowCrystalMaterial.uniforms.uTime.value = this.elapsed;
    }
    if (this.treeWarmPool) {
      this.treeWarmPool.material.opacity = 0.52 + Math.sin(this.elapsed * 1.15) * 0.05;
    }

    this.renderer.render(this.scene, this.camera);

    if (this.callbacks.onFrame) {
      const treeProj = this._computeTreeScreenProjection();
      const dollProj = this._computeDollScreenProjection();
      const lampProj = this._computeLampScreenProjection();
      this.callbacks.onFrame(dt, treeProj, this.mouseParallax, dollProj, this.mode, lampProj);
    }
  }
}
