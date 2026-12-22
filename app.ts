const $ = (s: string): any => document.getElementById(s),
  c = $("sky"),
  g = c.getContext("2d"),
  pi = Math.PI,
  tau = pi * 2,
  AU = 6371,
  M = 5.972e24,
  T = Math.sqrt(AU ** 3 / 398600),
  V = AU / T;
let catalog: [string, number, number, string][] = [
  ["地球", 1, 6371, "#3485ce"],
  ["月球", 0.0123, 1737, "#adafb5"],
  ["火星", 0.107, 3390, "#d96e43"],
  ["木星", 317.8, 69911, "#ddac84"],
  ["太阳", 332946, 696340, "#ffab38"],
  ["小行星", 1e-6, 80, "#ab9381"],
  ["卫星", 1200, 3, "#57a6ff"],
  ["火箭", 550000, 30, "#f88251"],
  ["空间站", 420000, 55, "#83dce9"],
  ["撞击器", 10000, 2, "#ffc060"],
];
let seed = 42,
  rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  noise = Float32Array.from({ length: 65536 }, rand);
function n(x, y) {
  let a = Math.floor(x),
    b = Math.floor(y),
    u = x - a,
    v = y - b,
    f = (i, j) => noise[((a + i) & 255) + (((b + j) & 255) << 8)];
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  return (
    (f(0, 0) * (1 - u) + f(1, 0) * u) * (1 - v) +
    (f(0, 1) * (1 - u) + f(1, 1) * u) * v
  );
}
function fb(x, y) {
  return (
    0.48 * n(x, y) +
    0.26 * n(2 * x, 2 * y) +
    0.14 * n(4 * x, 4 * y) +
    0.08 * n(8 * x, 8 * y) +
    0.04 * n(16 * x, 16 * y)
  );
}
catalog.push(
  ["水星", 0.05527, 2439.4, "#a89385"],
  ["金星", 0.815, 6052, "#ffcd87"],
  ["土星", 95.16, 58232, "#ead39e"],
  ["天王星", 14.54, 25362, "#79dee5"],
  ["海王星", 17.15, 24622, "#4574e7"],
  ["木卫一", 0.01495, 1821.5, "#e8b34d"],
  ["木卫二", 0.008035, 1560.8, "#dfd6bf"],
  ["木卫三", 0.02481, 2631.2, "#ae9986"],
  ["木卫四", 0.01801, 2410.3, "#817c78"],
  ["土卫二", 0.00001809, 252.1, "#cdecff"],
  ["土卫六", 0.02252, 2574.8, "#e6a03b"],
  ["冥王星", 0.00218, 1188.3, "#d2ac97"],
  ["谷神星", 0.000157, 469.7, "#93949a"],
  ["阋神星", 0.00276, 1200, "#c8c3ca"],
  ["彗核", 1.7e-12, 2, "#91aabb"],
  ["红矮星", 49942, 139268, "#ff5e31"],
  ["蓝巨星", 3329460, 4178040, "#8dcfff"],
  ["白矮星", 199768, 6950, "#e3f2ff"],
);
catalog.push(
  ["TRAPPIST-1 b", 1.374, 7110, "#bd674c"],
  ["TRAPPIST-1 e", 0.692, 5861, "#419eb9"],
  ["TRAPPIST-1 g", 1.321, 7193, "#abc9ea"],
  ["55 Cancri e", 7.99, 11946, "#ff662a"],
  ["Kepler-22 b", 9.1, 13379, "#3dbca8"],
  ["GJ 1214 b", 8.41, 17046, "#858ceb"],
  ["红巨星", 332946, 13926800, "#ff6939"],
  ["红超巨星", 4994190, 348170000, "#ff4828"],
  ["中子星", 466124, 12, "#99eaff"],
  ["恒星级黑洞", 3329460, 29.53, "#ffa04a"],
  ["超大质量黑洞", 332946000000, 2953000, "#9f96ff"],
  ["褐矮星", 16647, 70000, "#be5337"],
);
catalog.push(
  ["微型黑洞", 0.4, 85, "#46efff"],
  ["白洞", 1.5, 1150, "#94caff"],
  ["水晶星", 0.35, 2800, "#d490ff"],
  ["聚尘星", 0.24, 1800, "#ffbd53"],
  ["潮汐之心", 0.65, 2500, "#4cffe0"],
  ["幽灵星", 0.16, 1900, "#9397ff"],
);
const lore = [
  "吞噬接触的物体，半径按质量的立方根增长。",
  "将周围物体推开，靠得越近斥力越强。",
  "有动能的撞击会产生双倍碎星，受总数上限限制。",
  "与碎星之间的引力额外增强 6 倍。",
  "每 600 秒模拟时间，引力在 0.2 至 3 倍之间起伏。",
  "与其他物体没有引力作用。接触时仍会碰撞。",
];
const hole = (i) => i == 37 || i == 38 || i == 40;
catalog.push(
  ["攻击飞碟", 2e17, 22000, "#42edff"],
  ["齐射母舰", 7e17, 42000, "#ff694a"],
  ["护盾卫星", 3e18, 35000, "#62a4ff"],
  ["碎星回收站", 1e19, 60000, "#ffc554"],
  ["造星工厂", 5e19, 120000, "#73ffbb"],
  ["引力核心", 6e22, 160000, "#c780ff"],
);
lore.push(
  "每 165 秒模拟时间向最近的非碎星天体发射一枚微型弹体。",
  "每 340 秒模拟时间向最近的天体扇形齐射三枚微型弹体。",
  "拦截距表面约 3300 km 内的微型弹体。",
  "收集距表面约 3300 km 内的碎星，吸收其质量。",
  "每 210 秒模拟时间将自身质量的 0.6% 释放为一颗碎星。",
  "自身与周围物体的相互引力增强至 20 倍。",
);
const groups: [string, number[]][] = [
  ["八大行星", [10, 11, 0, 2, 3, 12, 13, 14]],
  ["天然卫星", [1, 15, 16, 17, 18, 19, 20]],
  ["矮行星与小天体", [21, 22, 23, 5, 24]],
  ["系外行星", [28, 29, 30, 31, 32, 33]],
  ["恒星与褐矮星", [4, 25, 34, 35, 26, 39]],
  ["致密星与黑洞", [27, 36, 37, 38]],
  ["虚构天体", [40, 41, 42, 43, 44, 45]],
  ["常规人造物体", [6, 7, 8, 9]],
  ["特殊人造天体", [46, 47, 48, 49, 50, 51]],
];
const artificial = (i) => (i >= 6 && i <= 9) || i >= 46,
  stellar = (i) =>
    i == 4 || (i >= 25 && i <= 27) || (i >= 34 && i <= 39 && !hole(i)),
  giant = (i) => i == 3 || i == 33 || (i >= 12 && i <= 14);
function surface(w: number, h = w) {
  let a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a;
}
let cache = new Map();
function sprite(i, col) {
  let key = i + col;
  if (cache.has(key)) return cache.get(key);
  let a = surface(512),
    p = a.getContext("2d"),
    rgb = col
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16));
  if (artificial(i)) {
    p.translate(256, 256);
    p.rotate(0.65);
    let rect = (x, y, w, h, k) => {
      p.fillStyle = k;
      p.fillRect(x, y, w, h);
    };
    if (i == 7) {
      p.fillStyle = "white";
      p.beginPath();
      p.moveTo(0, -240);
      p.quadraticCurveTo(100, -160, 54, 126);
      p.lineTo(-54, 126);
      p.quadraticCurveTo(-100, -160, 0, -240);
      p.fill();
      rect(-60, 40, 120, 55, col);
      rect(-30, 140, 60, 82, "orange");
      rect(-36, -100, 72, 72, "#364363");
    } else {
      rect(-235, -12, 470, 24, "#cedbef");
      if (i != 9)
        for (let x of [-230, 75])
          for (let j = 0; j < 3; j++)
            for (let k = 0; k < (i == 8 ? 8 : 4); k++)
              rect(x + 51 * j, (i == 8 ? -190 : -95) + 48 * k, 46, 43, col);
      rect(-65, -116, 130, 232, "#f2eee4");
      rect(-65, -50, 130, 68, col);
      rect(16, -116, 49, 232, "#23314c77");
    }
  } else {
    let d = p.createImageData(512, 512);
    for (let j = 0; j < 512; j++)
      for (let k = 0; k < 512; k++) {
        let x = k / 256 - 1,
          y = j / 256 - 1,
          z = 1 - x * x - y * y;
        if (z <= 0) continue;
        z = Math.sqrt(z);
        let u = 12 + x * 4 + z,
          v = 8 + y * 4,
          f = fb(u, v),
          r = n(u * 100, v * 100),
          l = Math.max(0, -0.65 * x - 0.52 * y + 0.55 * z),
          s = (0.08 + 0.99 * Math.sqrt(l)) * (0.48 + f + 0.12 * r),
          b = rgb;
        if (i == 0) {
          let h = fb(u * 1.3 + 5, v * 1.3) + 0.09 * (r - 0.5),
            w = Math.max(
              0,
              Math.min(1, (fb(u * 3 + 2, v * 4 + f * 3) - 0.54) * 5),
            );
          b =
            h > 0.555
              ? [82 + 100 * f, 105 + 90 * f, 69 + 52 * f]
              : rgb.map(
                  (q, t) => q * (0.44 + 0.5 * f + 0.2 * Number(h > 0.51)),
                );
          b = b.map((q) => q * (1 - w) + 255 * w);
          s += 0.12 * l;
        }
        if (i == 28 || i == 31) {
          let h = fb(u * 2.4, v * 2.4);
          s *= 0.55 + 0.5 * f;
          if (Math.abs(h - 0.49) < 0.035) ((b = [255, 185, 53]), (s = 1.3));
        }
        if (i == 29 || i == 32) {
          let h = fb(u + 11, v * 1.8);
          if (h > 0.58) b = [113, 145, 97];
          if (f > 0.585) b = [221, 236, 247];
        }
        if (i == 30) s *= 0.7 + 0.65 * fb(u * 3, v * 3);
        if (i == 33) s *= 0.7 + 0.46 * n(u * 0.4, v * 3 + f * 3);
        if (i == 11 || i == 20) s *= 0.88 + 0.25 * n(u * 0.5, v * 4 + f * 4);
        if (i == 12 || i == 13 || i == 14)
          s *=
            0.77 +
            0.28 * n(u * 0.2, v * 6 + f * 0.8) +
            0.08 * Math.sin(23 * v + f);
        if (i == 16 || i == 19) s *= Math.abs(f - 0.49) < 0.009 ? 0.63 : 1;
        if (i == 10 || i == 15 || i == 17 || i == 18 || (i >= 21 && i <= 24))
          s *= 0.39 + fb(u * 4 + i, v * 6) + 0.33 * r;
        if (i == 3)
          s *=
            0.65 +
            0.6 * n(u * 0.35, v * 6 + f * 2) +
            0.22 * Math.sin(18 * v + f * 6);
        if (stellar(i)) s = 0.68 + 0.6 * f + 0.28 * r + 0.16 * z;
        if (i == 1 || i == 5) s *= 0.48 + fb(u * 5, v * 5) + 0.23 * r;
        let idx = (j * 512 + k) * 4;
        for (let t = 0; t < 3; t++)
          d.data[idx + t] =
            b[t] * s +
            (i == 0 ? [62, 152, 255][t] * (1 - z) ** 4 * (0.3 + l) : 0);
        d.data[idx + 3] = 255;
      }
    p.putImageData(d, 0, 0);
  }
  if (cache.size > 40) cache.clear();
  cache.set(key, a);
  return a;
}
let W,
  H,
  S,
  X,
  Y,
  bodies: ViewBody[] = [],
  dust = [],
  elapsed = 0,
  paused = false,
  mode = "place",
  sel = 0,
  art = false,
  drag = null,
  back,
  compact = () => innerWidth <= 850;
function resize() {
  W = innerWidth;
  H = innerHeight;
  let d = Math.min(devicePixelRatio, 2);
  c.width = W * d;
  c.height = H * d;
  c.style.width = W + "px";
  c.style.height = H + "px";
  g.setTransform(d, 0, 0, d, 0, 0);
  back = surface(W, H);
  let p = back.getContext("2d");
  p.fillStyle = "#040710";
  p.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 3)
    for (let x = 0; x < W; x += 3) {
      let h = fb(x / 185, y / 170),
        q = Math.exp(-1 * ((y + 0.5 * x - H * 0.85) / 230) ** 2) * h ** 3;
      p.fillStyle = "rgba(55,91,145," + q + ")";
      p.fillRect(x, y, 3, 3);
    }
  for (let j = 0; j < (W * H) / 370; j++) {
    p.fillStyle = "rgba(207,228,255," + rand() ** 2 + ")";
    p.beginPath();
    p.arc(rand() * W, rand() * H, 0.22 + rand() ** 5 * 1.1, 0, tau);
    p.fill();
  }
}
function camera() {
  S = Math.min((W - (compact() ? 0 : 248)) / 8, H / 7.9);
  X = (W + (compact() ? 0 : 230)) / 2;
  Y = H * 0.47;
}
function obj(
  i,
  x,
  y,
  vx,
  vy,
  m = catalog[i][1],
  r = catalog[i][2],
  col = catalog[i][3],
) {
  return {
    i,
    x,
    y,
    vx,
    vy,
    m: artificial(i) ? m / M : m,
    r: r / (artificial(i) ? 6371000 : 6371),
    col,
    path: [],
  };
}
function emptyScene() {
  engine.reset_world();
  drag = null;
  bodies = [];
  dust = [];
  elapsed = 0;
  $("report").textContent = "";
}
function reset() {
  speedInput.value = "";
  emptyScene();
  camera();
  $("grav").value = 1;
  $("boost").value = 2;
  $("tidal").value = 1;
  setMode("place");
}
let timer;
function say(t) {
  $("report").textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($("report").textContent = ""), 5200);
}
function burst(a, b, level, secondary) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x),
    edge = giant(a.i) ? a.r * 0.25 : radial(a, angle),
    x = a.x + edge * Math.cos(angle),
    y = a.y + edge * Math.sin(angle);
  const power = (0.5 + 1.6 * level) * (secondary ? 0.38 : 1);
  dust.push({ x, y, dx: 0, dy: 0, age: 0, life: 0.46, flash: true, power });
  for (let k = 0; k < (secondary ? 12 : 180) * power; k++) {
    const spark = k % 3 !== 0,
      t = angle + (rand() - 0.5) * 3.55,
      s = ((spark ? 120 + rand() * 380 : 35 + rand() * 128) * power) / S;
    dust.push({
      x,
      y,
      age: 0,
      life: spark ? 0.35 + rand() * 0.95 : 2.4 + rand() * 2.6,
      spark,
      dx: s * Math.cos(t),
      dy: s * Math.sin(t),
      spin: rand() * 9 - 4.5,
      rot: rand() * tau,
      size: (spark ? 0.6 + rand() * 1.4 : 1.7 + rand() ** 2 * 6) * power,
      color: spark
        ? rand() < 0.5
          ? "#ffe9ab"
          : "#ff9345"
        : [b.col, a.col, "#ad9383", "#808899"][k % 4],
    });
  }
  if (dust.length > 900) dust.splice(0, dust.length - 900);
}
function debris(dt) {
  for (let q of dust) {
    q.age += dt;
    let u = q.age / q.life;
    if (u >= 1) continue;
    let t = q.age / (1 + q.age * 0.48);
    g.save();
    g.translate(X + S * (q.x + q.dx * t), Y + S * (q.y + q.dy * t));
    g.globalAlpha = 1 - u * u;
    if (q.flash) {
      let r = (25 + 80 * u) * q.power,
        light = g.createRadialGradient(0, 0, 0, 0, 0, r);
      light.addColorStop(0, "#fff9da");
      light.addColorStop(0.28, "#ffad55aa");
      light.addColorStop(1, "#ff572200");
      g.globalAlpha = 1 - u;
      circle(0, 0, r, light);
    } else if (q.spark) {
      g.rotate(Math.atan2(q.dy, q.dx));
      g.fillStyle = q.color;
      g.fillRect(-10 * (1 - u), 0, 11 * (1 - u), q.size);
    } else {
      g.rotate(q.rot + q.spin * t);
      g.scale(q.size, q.size * (0.66 + 0.24 * Math.sin(q.age * 4 + q.rot)));
      g.beginPath();
      g.moveTo(-1, -0.25);
      g.lineTo(-0.35, -1);
      g.lineTo(0.8, -0.55);
      g.lineTo(1, 0.3);
      g.lineTo(0.1, 0.93);
      g.lineTo(-0.85, 0.68);
      g.closePath();
      g.fillStyle = q.color;
      g.fill();
      g.fillStyle = "#100e1e99";
      g.beginPath();
      g.moveTo(-0.85, 0.68);
      g.lineTo(0, -0.2);
      g.lineTo(0.8, -0.55);
      g.lineTo(1, 0.3);
      g.lineTo(0.1, 0.93);
      g.fill();
      g.fillStyle = u < 0.23 ? "#ffc077" : "#ffffff88";
      g.beginPath();
      g.moveTo(-1, -0.25);
      g.lineTo(-0.35, -1);
      g.lineTo(0.8, -0.55);
      g.lineTo(0, -0.2);
      g.fill();
    }
    g.restore();
  }
  dust = dust.filter((q) => q.age < q.life);
}
const launchScale = [
  1, 1.25, 1.12, 0.78, 0.62, 1.65, 1.18, 1.55, 0.88, 2, 1.21, 1.04, 0.82, 0.91,
  0.89, 1.33, 1.35, 1.19, 1.23, 1.48, 1.2, 1.39, 1.52, 1.37, 2.4, 0.72, 0.51,
  0.97, 1.04, 1.13, 1.01, 0.93, 0.89, 0.94, 0.48, 0.42, 1.4, 0.7, 0.35, 0.81,
  1.65, 1.08, 1.34, 1.19, 1.22, 1.76, 1.36, 0.94, 1.02, 0.86, 0.69, 0.73,
];
let audioCtx,
  master,
  sound = true,
  lastHit = -1;
function unlock() {
  if (!sound) return;
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
      master = audioCtx.createGain();
      master.gain.value = 0.34;
      master
        .connect(audioCtx.createDynamicsCompressor())
        .connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch {
    sound = false;
    $("sound").title = "无音频";
  }
}
addEventListener("pointerdown", unlock);
$("sound").onclick = () => {
  sound = !sound;
  if (sound) unlock();
  if (master) master.gain.value = sound ? 0.34 : 0;
  $("sound").setAttribute("aria-pressed", String(sound));
  $("sound").title = sound ? "音效开" : "音效关";
};
function impactSound(a, b, v) {
  if (!sound || !master) return;
  const ctx = audioCtx,
    t = ctx.currentTime;
  if (t - lastHit < 0.055) return;
  lastHit = t;
  const metal = artificial(a.i) || artificial(b.i),
    star = stellar(a.i) || stellar(b.i),
    gas = giant(a.i) || giant(b.i);
  const strength = Math.min(1, 0.28 + v / 22) * (a.chunk || b.chunk ? 0.45 : 1);
  const duration = star ? 2.2 : metal ? 0.72 : gas ? 1.7 : 1.1;
  const pitch = [
    95, 168, 121, 62, 48, 214, 530, 345, 422, 678, 147, 110, 68, 81, 77, 159,
    189, 138, 152, 205, 144, 182, 217, 176, 253, 58, 39, 103, 127, 118, 114,
    131, 88, 91, 52, 41, 235, 35, 29, 71, 57, 305, 720, 136, 186, 450, 432, 274,
    650, 350, 244, 102,
  ];
  function voice(node, level, len) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(level * strength, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    node.connect(gain).connect(master);
  }
  for (let i of [a.i, b.i]) {
    const osc = ctx.createOscillator(),
      freq = pitch[i] * (1 + Math.min(v, 60) * 0.009);
    osc.type = artificial(i) ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq * 1.6, t);
    osc.frequency.exponentialRampToValueAtTime(
      freq * (artificial(i) ? 0.82 : 0.42),
      t + duration * 0.45,
    );
    voice(osc, 0.52, duration);
    osc.start(t);
    osc.stop(t + duration);
  }
  const buf = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate,
    ),
    data = buf.getChannelData(0);
  for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  src.buffer = buf;
  filter.type = metal ? "bandpass" : "lowpass";
  filter.frequency.setValueAtTime(
    (metal ? 4200 : star ? 900 : gas ? 650 : 2400) + Math.min(3000, v * 65),
    t,
  );
  filter.frequency.exponentialRampToValueAtTime(
    metal ? 520 : 100,
    t + duration * 0.72,
  );
  src.connect(filter);
  voice(filter, 1.2, duration);
  src.start(t);
}
function bodyName(a) {
  return a.round
    ? "微型弹体"
    : a.chunk
      ? "碎星"
      : catalog[a.i][0] + (a.piece ? " · " + a.piece : "");
}
const samples = 256;
function profile(a, theta) {
  if (!a.shape) return 1;
  const u = (theta / tau + 2) * samples,
    j = Math.floor(u),
    t = u - j;
  return a.shape[j % samples] * (1 - t) + a.shape[(j + 1) % samples] * t;
}
// Invert the area-preserving stretch to test the original damaged outline.
function localRay(a, t) {
  const z = a.tide;
  if (!z) return { angle: t, factor: 1 };
  const x = Math.cos(t),
    y = Math.sin(t),
    u = z.yy * x - z.xy * y,
    v = z.xx * y - z.xy * x;
  return { angle: Math.atan2(v, u), factor: 1 / Math.hypot(u, v) };
}
function radial(a, t) {
  if (!a.tide) return a.r * profile(a, t);
  const p = localRay(a, t);
  return a.r * p.factor * profile(a, p.angle);
}
function tideExample(id) {
  if (bodies.length) {
    say("请先清空场景，再加载双星演示");
    return;
  }
  const a = obj(id, 0, 0, 0, 0),
    b = obj(id, 0, 0, 0, 0);
  const d = 3.05 * a.r,
    angle = -0.32,
    speed = Math.sqrt((gravity() * a.m) / (2 * d));
  for (const [q, sign] of [
    [a, -1],
    [b, 1],
  ] as const) {
    q.x = sign * d * 0.5 * Math.cos(angle);
    q.y = sign * d * 0.5 * Math.sin(angle);
    q.vx = -sign * speed * Math.sin(angle);
    q.vy = sign * speed * Math.cos(angle);
  }
  register(a);
  register(b);
  $("home").click();
  S = Math.min(S, H / (5 * a.r), (W - (compact() ? 0 : 260)) / (6.3 * a.r));
  if (compact()) $("panel").classList.add("closed");
  if (paused) $("play").click();
}
$("gasDemo").onclick = () => tideExample(3);
$("starDemo").onclick = () => tideExample(4);

function coreDemo(hit: boolean) {
  if (bodies.length) return say("请先清空场景，再开始演示");
  $("rate").value = "300×";
  $("grav").value = 1;
  register(obj(3, 0, 0, 0, 0));
  register(obj(0, -15, hit ? 0 : -8.5, 14, 0));
  camera();
  S = Math.min((W - (compact() ? 0 : 260)) / 37, H / 38);
  if (compact()) $("panel").classList.add("closed");
  if (paused) $("play").click();
}
$("flyby").onclick = () => coreDemo(false);
$("coreHit").onclick = () => coreDemo(true);

function refreshOutline(a) {
  const path = new Path2D();
  a.extent = a.piece ? 0 : 1;
  for (let j = 0; j < samples; j++) {
    const t = (j * tau) / samples,
      l = a.shape[j];
    path.lineTo(l * Math.cos(t), l * Math.sin(t));
    a.extent = Math.max(a.extent, l);
  }
  path.closePath();
  a.outline = path;
  a.skin = null;
}
function buildSkin(a, inherited = null) {
  if (!a.skin) {
    const skin = surface(a.piece ? 384 : 640),
      ctx = skin.getContext("2d");
    const unit = skin.width / (2 * a.extent + 0.04);
    ctx.translate(skin.width / 2, skin.width / 2);
    ctx.scale(unit, unit);
    ctx.save();
    ctx.clip(a.outline);
    // Keep a clipped copy of the original fragment, never the whole planet.
    // Later dents invalidate the draw cache but not this piece's crust.
    const firstCut = !!inherited;
    inherited ??= a.crust;
    if (a.piece) {
      const rock = ctx.createRadialGradient(0, 0, 0, 0, 0, a.extent);
      rock.addColorStop(0, "#d55d36");
      rock.addColorStop(0.55, "#713125");
      rock.addColorStop(1, "#35232c");
      ctx.fillStyle = rock;
      ctx.fillRect(-a.extent, -a.extent, 2 * a.extent, 2 * a.extent);
    }
    if (inherited) {
      const { src, span, x, y } = inherited;
      ctx.drawImage(src, -span - x, -span - y, 2 * span, 2 * span);
    } else if (!a.piece) renderBody(ctx, a.i, a.col, 0, 0, a.extent + 0.004);
    ctx.restore();
    ctx.lineWidth = 0.009;
    ctx.strokeStyle = a.i === 0 ? "#74ceffba" : "#fff4ce55";
    ctx.stroke(a.outline);
    a.skin = skin;
    if (firstCut) a.crust = { src: skin, span: a.extent + 0.02, x: 0, y: 0 };
  }
}
function damagedSurface(a, x, y, r) {
  buildSkin(a);
  if (a.i == 0 && !a.piece) {
    g.save();
    g.translate(x, y);
    g.scale(r, r);
    g.shadowBlur = Math.min(48, r * 0.18);
    g.shadowColor = a.col;
    g.fillStyle = a.col;
    g.fill(a.outline);
    g.restore();
  }
  const span = (a.extent + 0.02) * r;
  g.drawImage(a.skin, x - span, y - span, span * 2, span * 2);
}

function markImpact(a, b, angle, energy) {
  if (
    energy <= 0 ||
    artificial(a.i) ||
    a.chunk ||
    a.round ||
    a.i == 41 ||
    a.i == 45
  )
    return;
  const kind = stellar(a.i)
    ? "flare"
    : giant(a.i) || a.i == 33
      ? "cloud"
      : [16, 19, 21, 23, 24, 30, 42].includes(a.i)
        ? "ice"
        : "rock";
  const specific = energy / (a.m * M);
  const power = Math.min(
    1,
    0.085 +
      0.105 * Math.log10(1 + specific * 1e4) +
      0.06 * Math.min(1, energy / 1e21),
  );
  const size = Math.min(1.08, power * (b.chunk ? 0.55 : 1));
  if (b.chunk && size < 0.14) return;
  const m = {
    kind,
    angle,
    at: elapsed,
    size,
    life:
      (kind == "rock" ? 13000 : kind == "ice" ? 4800 : 2400) * (0.24 + size),
    lines: new Path2D(),
    veins: new Path2D(),
    rim: new Path2D(),
  };
  // Store the scar in the local coordinate system of the surviving sphere.
  let seedLocal = (Math.random() * 4294967296) >>> 0;
  const jitter = () =>
    (seedLocal = (Math.imul(seedLocal, 1664525) + 1013904223) >>> 0) /
    4294967296;
  function branch(x, y, theta, len, depth) {
    const p = depth ? m.veins : m.lines,
      steps = depth ? 6 : 15;
    p.moveTo(x, y);
    for (let j = 0; j < steps; j++) {
      let dir = theta + (jitter() - 0.5) * 1.48,
        step = (len / steps) * (0.55 + jitter());
      x += step * Math.cos(dir);
      y += step * Math.sin(dir);
      p.lineTo(x, y);
      theta += (jitter() - 0.5) * 0.43;
      if (!depth && (j == 3 || j == 7 || j == 11))
        branch(
          x,
          y,
          theta + (jitter() > 0.5 ? 1 : -1) * (0.55 + 0.58 * jitter()),
          len * (0.13 + jitter() * 0.24),
          1,
        );
    }
  }
  if (kind == "rock" || kind == "ice") {
    const count = 4 + Math.floor(size * 6);
    for (let k = 0; k < count; k++)
      branch(
        0,
        0,
        pi - 1.78 + (3.56 * (k + jitter() * 0.55)) / count,
        0.46 + 0.8 * jitter(),
        0,
      );
    for (let k = 0; k < 48; k++) {
      let theta = (k * tau) / 48,
        d = 0.14 * (0.76 + 0.4 * jitter());
      m.rim.lineTo(0.77 * d * Math.cos(theta), d * Math.sin(theta));
    }
    m.rim.closePath();
  }
  a.scars ??= [];
  a.scars.push(m);
  if (a.scars.length > 12) {
    let min = 0;
    const weight = (q) => q.size / (1 + (elapsed - q.at) / q.life);
    for (let k = 1; k < a.scars.length; k++)
      if (weight(a.scars[k]) < weight(a.scars[min])) min = k;
    a.scars.splice(min, 1);
  }
}
function drawScars(a, x, y, r) {
  if (!a.scars || r < 7) return;
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  if (a.outline) g.clip(a.outline);
  else {
    g.beginPath();
    g.arc(0, 0, 0.998, 0, tau);
    g.clip();
  }
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const m of a.scars) {
    const age = (elapsed - m.at) / m.life,
      heat = Math.max(0, 1 - age),
      ice = m.kind == "ice";
    g.save();
    g.rotate(m.angle);
    g.translate(profile(a, m.angle) - 0.155 * m.size, 0);
    g.scale(m.size, m.size);
    function bloom(radius, color, alpha) {
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, radius);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color.slice(0, 7) + "00");
      g.globalAlpha = alpha;
      g.fillStyle = grad;
      g.fillRect(-radius, -radius, 2 * radius, 2 * radius);
    }
    function stroke(p, width, color, alpha) {
      g.globalAlpha = alpha;
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke(p);
    }
    if (m.fracture) {
      const grad = g.createLinearGradient(-0.19, 0, 0.18, 0);
      grad.addColorStop(0, "#210f0800");
      grad.addColorStop(0.66, "#371511");
      grad.addColorStop(1, "#120b09");
      g.fillStyle = grad;
      g.fillRect(-0.19, -3, 0.4, 6);
      if (heat > 0) {
        g.globalAlpha = heat;
        const fire = g.createLinearGradient(-0.13, 0, 0.16, 0);
        fire.addColorStop(0, "#ff380000");
        fire.addColorStop(0.76, "#fa4812");
        fire.addColorStop(1, "#ffdc76");
        g.fillStyle = fire;
        g.fillRect(-0.13, -3, 0.32, 6);
      }
      g.restore();
      continue;
    }
    if (m.kind == "flare" || m.kind == "cloud") {
      if (heat > 0) {
        g.scale(0.7, 1.32);
        bloom(
          0.45 + age * 0.55,
          m.kind == "flare" ? "#fff5af" : "#291c32",
          heat,
        );
        g.globalAlpha = heat * 0.65;
        g.strokeStyle = "#ffdcac";
        g.lineWidth = 0.014;
        for (let j = 0; j < 5; j++) {
          g.beginPath();
          g.arc(
            0,
            0,
            0.1 + j * 0.065 + age * 0.55,
            1 + j * 0.4 + age * 4,
            3.3 + j * 0.4 + age * 4,
          );
          g.stroke();
        }
        bloom(0.23, "#fffada", heat ** 4);
      }
      g.restore();
      continue;
    }
    bloom(0.74, ice ? "#274761" : "#1b0e11", 0.87);
    stroke(m.veins, 0.009, "#140e17", 0.58);
    stroke(m.lines, 0.028, "#130f13", 0.82);
    stroke(m.rim, 0.041, ice ? "#efffff" : "#b49078", 0.63);
    g.globalAlpha = 0.92;
    g.fillStyle = "#181117";
    g.fill(m.rim);
    if (heat > 0) {
      const lava = ice ? "#42caff" : "#ff3806",
        core = ice ? "#deffff" : "#ffdb64";
      bloom(0.58, lava, heat * 0.89);
      stroke(m.lines, 0.086, lava, 0.21 * heat);
      stroke(m.lines, 0.045, lava, 0.51 * heat);
      stroke(m.lines, 0.021, lava, heat);
      stroke(m.veins, 0.012, lava, heat * 0.85);
      stroke(m.veins, 0.005, core, heat ** 2);
      stroke(m.lines, 0.009, core, heat ** 1.6);
      stroke(m.rim, 0.025, core, heat);
      bloom(0.2, lava, heat);
      bloom(0.135, core, heat ** 1.5);
      if (age < 0.12) {
        g.beginPath();
        g.arc(0, 0, 0.14 + age * 8, 0, tau);
        g.strokeStyle = core;
        g.lineWidth = 0.018;
        g.globalAlpha = 0.7 * (1 - age / 0.12);
        g.stroke();
      }
    }
    g.restore();
  }
  g.restore();
}

function boost() {
  return Math.max(1, Math.min(10, +$("boost").value || 1));
}
function gravity() {
  return Math.max(0, Math.min(100, +$("grav").value));
}
function machine(ctx, i, col, x, y, r, flash) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  function oval(w, h, y, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(0, y, w, h, 0, 0, tau);
    ctx.fill();
  }
  const shell = ctx.createLinearGradient(0, -0.45, 0, 0.52);
  shell.addColorStop(0, "#eff7ff");
  shell.addColorStop(0.45, "#7888a9");
  shell.addColorStop(0.53, "#212d44");
  shell.addColorStop(1, col);
  ctx.shadowColor = col;
  ctx.shadowBlur = flash ? 16 : 5;
  if (i < 48) {
    oval(0.56, 0.52, -0.19, col);
    oval(0.32, 0.17, -0.39, "#ffffffb0");
    oval(1.29, 0.42, 0.05, shell);
    for (let k = -3; k <= 3; k++) oval(0.079, 0.064, 0.18 - 0.012 * k * k, col);
    if (i == 47)
      for (let k = -1; k <= 1; k++) {
        ctx.save();
        ctx.translate(k * 0.47, 0);
        oval(0.14, 0.12, 0.46, col);
        ctx.restore();
      }
  } else {
    ctx.rotate(elapsed * 0.001);
    for (let k = 0; k < i - 45; k++) {
      ctx.rotate(tau / (i - 45));
      ctx.fillStyle = shell;
      ctx.fillRect(0.28, -0.14, 0.93, 0.28);
      ctx.fillStyle = col;
      ctx.fillRect(0.9, -0.34, 0.23, 0.68);
    }
    oval(0.7, 0.7, 0, shell);
    oval(0.45, 0.45, 0, col);
    oval(0.21, 0.21, 0, "white");
    ctx.strokeStyle = col;
    ctx.lineWidth = 0.046;
    ctx.beginPath();
    ctx.arc(0, 0, 1.34, 0, tau);
    ctx.stroke();
  }
  ctx.restore();
}

function renderBody(ctx, i, col, x, y, r, flash = 0) {
  if (i >= 46) return machine(ctx, i, col, x, y, r, flash);
  if (hole(i)) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.24);
    const glow = ctx.createRadialGradient(
      0,
      0,
      r * 0.78,
      0,
      0,
      r * (2.35 + flash),
    );
    glow.addColorStop(0, col);
    glow.addColorStop(0.28, col + "66");
    glow.addColorStop(1, col + "00");
    ctx.fillStyle = glow;
    ctx.fillRect(-4 * r, -4 * r, 8 * r, 8 * r);
    const disk = (front) => {
      for (let k = 0; k < 23; k++) {
        ctx.strokeStyle = k < 3 ? "#fff5cf" : col;
        ctx.globalAlpha =
          (1 - k / 24) * (0.64 + 0.36 * Math.sin(k * 3 + elapsed * 0.011));
        ctx.lineWidth = 0.078 * r;
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          r * (1.12 + k * 0.073),
          r * (0.16 + k * 0.013),
          0,
          front ? 0 : pi,
          front ? pi : tau,
        );
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    disk(false);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.lineWidth = 0.064 * r;
    ctx.strokeStyle = "#ffefcc";
    ctx.stroke();
    disk(true);
    ctx.restore();
    return;
  }
  function ring(start) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.32);
    for (let j = 0; j < 16; j++) {
      ctx.strokeStyle =
        j == 10 ? "#00000000" : j % 3 ? "#dec796bb" : "#ffedcb99";
      ctx.lineWidth = r * 0.047;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        r * (1.25 + j * 0.045),
        r * (0.25 + j * 0.012),
        0,
        start,
        start + pi,
      );
      ctx.stroke();
    }
    ctx.restore();
  }
  if (i >= 41) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r, r);
    const phase = (elapsed % 600) / 600;
    const grad = ctx.createRadialGradient(-0.22, -0.27, 0.04, 0, 0, 1);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.45, i == 41 ? "#ffffff" : col);
    grad.addColorStop(1, i == 41 ? col : "#152039");
    ctx.globalAlpha *= i == 45 ? 0.52 : 1;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, tau);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 0.035;
    ctx.stroke();
    if (i == 42) {
      for (let j = 0; j < 9; j++) {
        ctx.rotate(tau / 9);
        ctx.beginPath();
        ctx.moveTo(0, -1);
        ctx.lineTo(0.643, -0.766);
        ctx.lineTo(0.13, -0.25);
        ctx.closePath();
        ctx.fillStyle = j % 2 ? "#fff7" : "#31177488";
        ctx.fill();
      }
    } else if (i == 43) {
      for (let j = 0; j < 42; j++) {
        let angle = j * 2.4 + tau * phase,
          d = 1.18 + 0.44 * Math.sin(j * 22) ** 2;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(
          d * Math.cos(angle),
          d * Math.sin(angle) * 0.69,
          0.018 + (0.034 * (j % 3)) / 2,
          0,
          tau,
        );
        ctx.fill();
      }
    } else {
      for (let j = 0; j < 3; j++) {
        ctx.save();
        let u = (phase + j / 3) % 1;
        ctx.globalAlpha *= 1 - u;
        if (i == 45) ctx.setLineDash([0.12, 0.1]);
        ctx.beginPath();
        ctx.arc(0, 0, 1 + u * 0.74, 0, tau);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    return;
  }
  if (i == 12) ring(pi);
  ctx.drawImage(sprite(i, col), x - r, y - r, r * 2, r * 2);
  if (i == 12) ring(0);
}
function choose(i) {
  sel = i;
  let [name, m, r, col] = catalog[i];
  $("nameText").textContent = name;
  $("color").value = col;
  $("massLabel").innerHTML =
    "质量 " +
    (art ? "(kg)" : "(地球质量)") +
    '<input type=number id="mass" step="any" value="' +
    m +
    '">';
  $("radLabel").innerHTML =
    "半径 " +
    (art ? "(m)" : "(km)") +
    '<input type=number id="rad" step="any" value="' +
    r +
    '">';
  for (let e of $("grid").children) e.className = e.title === name ? "on" : "";
  $("lore").textContent = lore[i - 40] || "";
  $("nameText").nextElementSibling.textContent =
    i >= 46 ? "自动运行" : i >= 40 ? "虚构" : hole(i) ? "接触吞噬" : "可自定义";
  setMode(tool);
}
const picker = document.createElement("select"),
  category = $("category"),
  thumbs = new Map();
groups.forEach(([label, ids], idx) => {
  const group = document.createElement("optgroup");
  group.label = label;
  for (let id of ids) group.append(new Option(catalog[id][0], String(id)));
  picker.append(group);
});
function library(v, id = v ? 6 : 0) {
  art = v;
  const index = groups.findIndex(([, ids]) => ids.includes(id));
  category.replaceChildren();
  groups.forEach(([name, ids], idx) => {
    if (artificial(ids[0]) === v) category.add(new Option(name, String(idx)));
  });
  category.value = index;
  $("natural").className = v ? "" : "active";
  $("made").className = v ? "active" : "";
  $("grid").replaceChildren();
  for (let i of groups[index][1]) {
    let [name, m, r, col] = catalog[i],
      e = document.createElement("button");
    e.title = name;
    if (!thumbs.has(i)) {
      let thumb = surface(100);
      renderBody(
        thumb.getContext("2d"),
        i,
        col,
        50,
        50,
        hole(i) ? 18 : i == 12 ? 26 : i >= 41 ? 30 : 44,
      );
      thumbs.set(i, thumb.toDataURL());
    }
    e.innerHTML = '<img src="' + thumbs.get(i) + '">' + name;
    e.onclick = () => choose(i);
    $("grid").append(e);
  }
  choose(id);
  const selected = $("grid").querySelector(".on");
  $("grid").scrollTop = Math.max(
    0,
    selected.offsetTop -
      $("grid").firstChild.offsetTop +
      80 -
      $("grid").clientHeight,
  );
}
category.onchange = () => library(art, groups[+category.value][1][0]);
picker.onchange = () => {
  let i = +picker.value;
  library(artificial(i), i);
};
const velocity = document.createElement("span"),
  speedHelp = document.createElement("small");
velocity.id = "velocity";
speedHelp.id = "speedHelp";
velocity.innerHTML =
  '初速 <input type="number" aria-label="发射初速度（千米每秒）" placeholder="自动" min="0" step="any" inputmode="decimal"> km/s';
const speedInput = velocity.querySelector("input");
function speedNote() {
  speedHelp.textContent = !speedInput.validity.valid
    ? "请输入非负数"
    : speedInput.value === ""
      ? "拖动调速 ×" + launchScale[sel] + " · 输入数值可固定初速"
      : "拖动定方向 · 清空数值恢复自动调速";
}
speedInput.oninput = speedNote;
speedInput.onkeydown = (e) => {
  if (e.key == "Enter") speedInput.blur();
};
let tool = "place";
function setMode(m) {
  drag = null;
  mode = m;
  if (m == "place" || m == "launch") tool = m;
  for (let id of ["place", "launch", "move", "remove"])
    $(id).className = id == m ? "on" : "";
  c.style.cursor = m == "move" ? "grab" : "crosshair";
  $("hint").textContent =
    m == "place"
      ? "放置"
      : m == "launch"
        ? "发射"
        : m == "move"
          ? "拖动画面　·　滚轮缩放"
          : "点击移除物体";
  if (m == "launch" || m == "place") {
    picker.value = String(sel);
    picker.setAttribute("aria-label", m == "place" ? "放置物体" : "发射物体");
    $("hint").append(picker);
    if (m == "place") $("hint").append("点击放置，初速度为零");
    else {
      speedNote();
      $("hint").prepend(speedHelp);
      $("hint").append(velocity);
    }
  }
}
for (let id of ["place", "launch", "move", "remove"])
  $(id).onclick = () => setMode(id);
$("natural").onclick = () => library(false);
$("made").onclick = () => library(true, 46);
$("open").onclick = () => $("panel").classList.toggle("closed");
$("play").onclick = () => {
  paused = !paused;
  $("play").textContent = paused ? "▶" : "Ⅱ";
};
onkeydown = (e) => {
  if (
    e.code == "Space" &&
    !["INPUT", "SELECT"].includes((e.target as HTMLElement).tagName)
  ) {
    e.preventDefault();
    $("play").click();
  }
  if (e.key == "Escape") drag = null;
};
$("reset").onclick = reset;
$("clear").onclick = emptyScene;
function zoom(f, x = W / 2, y = H / 2) {
  let s = Math.max(0.0001, Math.min(S * f, 1e8));
  X = x + ((X - x) * s) / S;
  Y = y + ((Y - y) * s) / S;
  S = s;
}
$("plus").onclick = () => zoom(1.4);
$("minus").onclick = () => zoom(1 / 1.4);
$("home").onclick = () => {
  camera();
  if (!bodies.length) return;
  let bounds = (k) => [
      Math.min(...bodies.map((a) => a[k] - a.r * (a.tide?.stretch || 1))),
      Math.max(...bodies.map((a) => a[k] + a.r * (a.tide?.stretch || 1))),
    ],
    [l, r] = bounds("x"),
    [t, b] = bounds("y");
  S = Math.min(
    ((W - (compact() ? 0 : 250)) * 0.76) / (r - l),
    (H * 0.62) / (b - t),
    1e8,
  );
  X -= (S * (l + r)) / 2;
  Y -= (S * (t + b)) / 2;
};
c.onwheel = (e) => {
  e.preventDefault();
  if (!drag) zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
};
c.oncontextmenu = (e) => e.preventDefault();
let pts = new Map(),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function shot() {
  let { x, y, u, v } = drag;
  if (drag.m == "place") {
    x = u;
    y = v;
  }
  const scale =
    drag.speed == null
      ? launchScale[sel] / 110
      : drag.speed / V / (Math.hypot(u - x, v - y) || 1);
  return obj(
    sel,
    (x - X) / S,
    (y - Y) / S,
    (u - x) * scale,
    (v - y) * scale,
    +$("mass").value,
    +$("rad").value,
    $("color").value,
  );
}
c.onpointerdown = (e) => {
  let { x, y } = e;
  c.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x, y });
  if (pts.size > 1) {
    drag = null;
    return;
  }
  if (compact() && !$("panel").classList.contains("closed")) {
    $("panel").classList.add("closed");
    return;
  }
  if (!e.button && mode == "launch" && !speedInput.validity.valid) {
    speedInput.reportValidity();
    return;
  }
  let m = e.button ? "move" : mode;
  if (m == "remove") {
    let i = bodies.findLastIndex(
      (a) =>
        Math.hypot(a.x * S + X - x, a.y * S + Y - y) <
        Math.max(
          18,
          radial(a, Math.atan2(y - Y - a.y * S, x - X - a.x * S)) * S,
        ),
    );
    if (i >= 0) {
      engine.remove_body(bodies[i].id);
      bodies.splice(i, 1);
    }
    return;
  }
  if (
    m != "move" &&
    !(
      +$("mass").value > 0 &&
      +$("mass").value <= 1e40 &&
      +$("rad").value > 0 &&
      +$("rad").value <= 1e13
    )
  )
    return say("请填写有效的正数质量和半径");
  drag = {
    x,
    y,
    u: x,
    v: y,
    m,
    speed:
      m == "launch" && speedInput.value !== ""
        ? speedInput.valueAsNumber
        : null,
  };
};
c.onpointermove = (e) => {
  if (!pts.has(e.pointerId)) return;
  let { x, y } = e,
    old = pts.get(e.pointerId);
  pts.set(e.pointerId, { x, y });
  if (pts.size == 2) {
    let other = [...pts.entries()].find(([id]) => id != e.pointerId)[1];
    zoom(dist(e, other) / Math.max(1, dist(old, other)), other.x, other.y);
    X += (x - old.x) * 0.5;
    Y += (y - old.y) * 0.5;
    return;
  }
  if (!drag) return;
  if (drag.m == "move") {
    X += x - drag.u;
    Y += y - drag.v;
  }
  drag.u = x;
  drag.v = y;
};
c.onpointerup = (e) => {
  pts.delete(e.pointerId);
  if (drag && drag.m != "move") {
    drag.u = e.x;
    drag.v = e.y;
    if (drag.m == "launch" && dist(drag, e) < 4) {
      drag = null;
      return say("请按住并拖动，松开发射");
    }
    register(shot());
    if ((+$("rad").value / (art ? 6371000 : 6371)) * S > H * 0.6)
      $("home").click();
  }
  drag = null;
};
c.onpointercancel = (e) => {
  pts.delete(e.pointerId);
  drag = null;
};
function circle(x, y, r, col) {
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}
function draw(a, ghost = false) {
  let x = X + a.x * S,
    y = Y + a.y * S,
    r = Math.max(
      a.i == 40
        ? 10
        : hole(a.i)
          ? 16
          : artificial(a.i)
            ? 15
            : a.chunk
              ? 3.5
              : 5,
      a.r * S,
    );
  if (x < -3 * r || x > W + 2 * r || y < -2 * r || y > H + 2 * r) return;
  if (a.chunk && r < 6) {
    circle(x, y, r, a.col);
    circle(x-r*.25, y-r*.25, r*.38, "#ffffff70");
    return;
  }
  const z = a.tide;
  if (z) {
    g.save();
    g.translate(x, y);
    g.transform(z.xx, z.xy, z.xy, z.yy, 0, 0);
    g.translate(-x, -y);
  }
  if (!a.shape && (a.i == 0 || stellar(a.i))) {
    let R = r * (stellar(a.i) ? 1.8 : 1.22),
      grad = g.createRadialGradient(x, y, r * 0.97, x, y, R);
    grad.addColorStop(0, a.col + "bb");
    grad.addColorStop(0.3, a.col + "38");
    grad.addColorStop(1, a.col + "00");
    circle(x, y, R, grad);
  }
  if (a.round) {
    circle(x, y, 7, a.col + "55");
    circle(x, y, 4, a.col);
    circle(x, y, 2, "white");
    return;
  }
  if (a.i == 48 || a.i == 49) {
    circle(x, y, (a.r + 0.52) * S, a.col + "16");
    g.strokeStyle = a.col + "88";
    g.beginPath();
    g.arc(x, y, (a.r + 0.52) * S, 0, tau);
    g.stroke();
  }
  if (a.piece && a.extent) r = Math.max(r, 4 / a.extent);
  if (a.shape) damagedSurface(a, x, y, r);
  else renderBody(g, a.i, a.col, x, y, r, a.flash);
  if (!ghost) drawScars(a, x, y, r);
  if (a.flash && !paused) a.flash = Math.max(0, a.flash - 0.022);
  if (z) g.restore();
  if (!ghost && $("names").checked && (!a.chunk || r > 13)) {
    g.fillStyle = "#dce5f4";
    g.textAlign = "center";
    g.font = "13px sans-serif";
    g.fillText(
      bodyName(a) +
        (z && z.stretch > 1.015
          ? "  ↔ +" + Math.round((z.stretch - 1) * 100) + "%"
          : "") +
        (a.damage >= 0.01
          ? "  断裂 " + Math.min(99, Math.floor(a.damage * 100)) + "%"
          : ""),
      x,
      y + r * profile(a, pi / 2) * (z ? Math.hypot(z.xy, z.yy) : 1) + 21,
    );
  }
}
let prev = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  let aiming = drag?.m == "launch";
  if (bodies.length && !paused && !aiming)
    tick((dt * parseInt($("rate").value)) / T);
  g.drawImage(back, 0, 0);
  if ($("tracks").checked) {
    if (bodies.length <= 8)
      for (let a of bodies)
        if (!a.round && !(a.phase >= 0) && bodies.some((b) => b.m > a.m * 5))
          predict(a, bodies, false);
    for (let a of bodies) {
      if (!paused && !aiming) {
        a.path.push([a.x, a.y]);
        if (a.path.length > (a.round ? 12 : a.chunk ? 18 : 460)) a.path.shift();
      }
      g.beginPath();
      for (let [x, y] of a.path) g.lineTo(X + x * S, Y + y * S);
      g.strokeStyle = a.col + (a.chunk ? "60" : "aa");
      g.stroke();
    }
  }
  // Draw gas behind transiting bodies. The solid core does not stretch with the clouds.
  for (const a of bodies) if (giant(a.i)) {
    draw(a);
    const x = X + a.x*S, y = Y + a.y*S, r = a.r*S/4;
    if (r >= 3) {
      g.save();
      circle(x,y,r,"#682a2680");
      g.beginPath();
      g.arc(x,y,r,0,tau);
      g.strokeStyle = "#ffda8a";
      g.setLineDash([5,4]);
      g.lineWidth = 1.6;
      g.stroke();
      g.restore();
    }
  }
  for (const a of bodies) if (!giant(a.i)) draw(a);
  for (const a of bodies) {
    if (a.chunk || a.round) continue;
    const t = a.phase ?? -1;
    const transit = t < 0 && !giant(a.i) && bodies.some(b => giant(b.i) &&
      Math.hypot(b.x-a.x,b.y-a.y) < radial(b, Math.atan2(a.y-b.y,a.x-b.x))+a.r);
    if (t < 0 && !transit) continue;
    const x = X+a.x*S, y = Y+a.y*S, radius = Math.max(7,a.r*S);
    if (x < -radius || x > W+radius || y < -radius || y > H+radius) continue;
    g.save();
    const tint = transit ? "#95efff" : "#ffd08b";
    g.lineWidth = 2;
    g.strokeStyle = tint;
    g.beginPath();
    g.arc(x,y,radius+4,-pi/2,-pi/2+tau*(transit ? 1 : t));
    g.stroke();
    // Label the smaller body only, leaving the target visible.
    if (transit || !bodies.some(b => b !== a && b.phase === t && (b.m>a.m || (b.m===a.m && b.id<a.id)))) {
      const label = transit ? "穿越气层" : (t<.2 ? "接触" : t<.7 ? "挤压" : "聚合") + "  " + Math.floor(100*t) + "%";
      const top = Math.max(70, y-radius-35);
      g.fillStyle = "#081324e6";
      g.fillRect(x-48,top,96,24);
      g.fillStyle = tint;
      g.font = "bold 13px sans-serif";
      g.textAlign = "center";
      g.fillText(label,x,top+17);
    }
    g.restore();
  }
  debris(paused || aiming ? 0 : dt);
  if (drag?.m == "place") {
    g.globalAlpha = 0.65;
    draw(shot(), true);
    g.globalAlpha = 1;
  }
  if (aiming) {
    let a = shot();
    predict(a, bodies, true);
    g.globalAlpha = 0.72;
    draw(a, true);
    g.globalAlpha = 1;
    let { x, y, u, v } = drag;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = "#ffc168";
    g.stroke();
    circle(u, v, 4, "#ffc168");
    g.fillStyle = "#ffcf87";
    g.textAlign = "center";
    g.font = "14px monospace";
    g.fillText(
      (drag.speed ?? (Math.hypot(a.vx, a.vy) * V).toFixed(2)) + " km/s",
      Math.min(W - 55, Math.max(55, u)),
      v - 14,
    );
  }
  $("stats").textContent =
    bodies.length +
    " 个物体　·　" +
    bodies.filter((q) => q.chunk).length +
    " 颗碎星　·　" +
    ((100 * AU) / S).toPrecision(3) +
    " km / 100 px";
  $("time").textContent = [elapsed / 3600, (elapsed / 60) % 60, elapsed % 60]
    .map((x) => String(Math.floor(x)).padStart(2, "0"))
    .join(":");
  requestAnimationFrame(frame);
}
resize();
reset();
library(false);
if (compact()) $("panel").classList.add("closed");
onresize = () => {
  resize();
  camera();
  $("panel").classList.toggle("closed", compact());
};
requestAnimationFrame(frame);
