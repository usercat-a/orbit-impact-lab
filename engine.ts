// Mirrors the numeric ABI in src/bridge.rs. Wasm owns the simulation.
// The renderer only keeps visual state such as trails, labels and cooled scars.
interface Engine {
  memory: WebAssembly.Memory;
  reset_world(): void;
  spawn(
    kind: number,
    color: number,
    x: number,
    y: number,
    vx: number,
    vy: number,
    m: number,
    r: number,
  ): number;
  remove_body(id: number): void;
  configure(gravity: number, boost: number, tide: number): void;
  set_phase_seconds(seconds: number): void;
  progress(index: number): number;
  advance(seconds: number, fire: number): number;
  snapshot(): number;
  rows(): number;
  events(): number;
  event_count(): number;
  forecast(
    id: number,
    i: number,
    x: number,
    y: number,
    vx: number,
    vy: number,
    r: number,
    chunk: number,
  ): number;
  points(): number;
}
interface ViewBody {
  id?: number;
  i: number;
  col: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  m: number;
  r: number;
  path: number[][];
  revision?: number;
  shape?: Float64Array;
  extent?: number;
  piece?: number;
  round?: boolean;
  chunk?: boolean;
  flash?: number;
  next?: number;
  damage?: number;
  phase?: number;
  tide?: { xx: number; xy: number; yy: number; stretch: number };
  skin?: HTMLCanvasElement;
  crust?: { src: HTMLCanvasElement; span: number; x: number; y: number };
  scars?: Array<Record<string, any>>;
}
const wasmBytes = Uint8Array.from(atob("__ORBIT_WASM__"), (ch) =>
  ch.charCodeAt(0),
);
const engine = new WebAssembly.Instance(new WebAssembly.Module(wasmBytes))
  .exports as unknown as Engine;
function register(a: ViewBody) {
  a.id = engine.spawn(
    a.i,
    parseInt(a.col.substring(1), 16),
    a.x,
    a.y,
    a.vx,
    a.vy,
    a.m,
    a.r,
  );
  if (a.id) bodies.push(a);
}
function settingsForEngine() {
  engine.configure(gravity(), boost(), +$("tidal").value);
}
function tick(dt: number) {
  settingsForEngine();
  engine.set_phase_seconds(2.4 * parseInt($("rate").value));
  elapsed = engine.advance(dt * T, Number($("autoFire").checked));
  const count = engine.snapshot();
  const data = new Float64Array(
    engine.memory.buffer,
    engine.rows(),
    20 * count,
  );
  const history = new Map<number, ViewBody>(bodies.map((a) => [a.id, a]));
  const current = new Map<number, ViewBody>();
  for (let i = 0; i < count; i++) {
    const [
      id,
      kind,
      color,
      x,
      y,
      vx,
      vy,
      m,
      r,
      chunk,
      round,
      piece,
      damage,
      xx,
      xy,
      yy,
      stretch,
      ptr,
      revision,
      next,
    ] = data.subarray(i * 20, i * 20 + 20);
    const old = history.get(id);
    const a: ViewBody = {
      ...old,
      id,
      i: kind,
      x,
      y,
      vx,
      vy,
      m,
      r,
      chunk: !!chunk,
      round: !!round,
      piece,
      damage,
      phase: engine.progress(i),
      revision,
      next,
      path: old?.path ?? [],
      col: "#" + color.toString(16).padStart(6, "0"),
      tide: stretch > 1 ? { xx, xy, yy, stretch } : null,
    };
    if (next > (old?.next ?? 0)) a.flash = 1;
    if (ptr && revision !== old?.revision) {
      a.shape = new Float64Array(engine.memory.buffer, ptr, samples).slice();
      refreshOutline(a);
    }
    current.set(id, a);
  }
  const logs = new Float64Array(
    engine.memory.buffer,
    engine.events(),
    engine.event_count() * 12,
  );
  for (let j = 0; j < logs.length; j += 12) {
    const [type, id, other, angle, energy, speed, n, at, ia, ib, secondary] =
      logs.subarray(j, j + 12);
    const old = history.get(id),
      a = current.get(id);
    if (type === 5 || type === 6) {
      const first = a ?? old, second = current.get(other) ?? history.get(other);
      if (!first || !second) continue;
      const small = first.chunk || second.chunk;
      burst(first, second, Math.min(1, Math.log10(1+energy/1e7)/27), true);
      if (type === 6 || ia === 0) {
        if (!small) {
          markImpact(first, second, angle, energy);
          markImpact(second, first, angle+pi, energy);
        }
        impactSound(first, second, speed);
      }
      if (type === 5 && n > 0) say("挤压喷射 · 第 " + (ia+1) + " 波 · " + n + " 颗碎星");
      if (type === 6 && !small) say("挤压中再次碰撞 · 反弹");
      continue;
    }
    if (type === 4) {
      const first = old ?? a, second = history.get(other) ?? current.get(other);
      if (first && second) {
        impactSound(first, second, speed);
        const core = giant(first.i) || giant(second.i);
        say(core ? "撞到固态核 · 开始挤压" : "表面接触 · 开始挤压");
      }
      continue;
    }
    if (type === 3) {
      if (a) a.flash = 1;
      dust.push({
        x: other,
        y: angle,
        dx: 0,
        dy: 0,
        age: 0,
        life: 0.28,
        flash: true,
        power: 0.34,
      });
    } else if (type === 2) {
      const child = current.get(other);
      if (!child) continue;
      if (old?.shape && child.shape) {
        buildSkin(old);
        const k = (n * logs[j + 8]) / child.r;
        buildSkin(child, {
          src: old.skin,
          span: (old.extent + 0.02) * k,
          x: Math.cos(angle) * speed * k,
          y: Math.sin(angle) * speed * k,
        });
      }
      child.scars = [
        { angle, kind: "rock", size: 0.7, at, life: 5200, fracture: true },
      ];
      say(catalog[child.i][0] + " 已断裂 · 形成两个独立天体");
    } else {
      const source = old ?? a,
        target = history.get(other);
      if (!source) continue;
      const b = target ?? {
        ...source,
        i: ib,
        x: source.x + Math.cos(angle) * source.r,
        y: source.y + Math.sin(angle) * source.r,
        chunk: !!secondary,
      };
      if (!(source.phase >= 0)) impactSound(source, b, speed);
      if (hole(ia)) {
        if (a) a.flash = 1;
        if (!secondary)
          say(
            bodyName(source) + (hole(ib) ? " 合并 " : " 吞噬 ") + bodyName(b),
          );
        continue;
      }
      const level = Math.min(1, Math.log10(1 + energy / 1e7) / 27);
      burst(source, b, level, secondary);
      if (a && !(source.phase >= 0)) markImpact(a, b, angle, energy);
      if (!secondary)
        say(
          bodyName(source) +
            " 与 " +
            bodyName(b) +
            " 碰撞 · " +
            speed.toFixed(2) +
            " km/s · " +
            (n ? "生成 " + n + " 颗碎星" : "合并") +
            " · 撞击动能 " +
            energy.toExponential(2) +
            " J",
        );
    }
  }
  bodies = Array.from(current.values());
}
function predict(a: ViewBody, _others: ViewBody[], ghost: boolean) {
  settingsForEngine();
  const len = engine.forecast(
    a.id ?? 0,
    a.i,
    a.x,
    a.y,
    a.vx,
    a.vy,
    a.r,
    Number(!!a.chunk),
  );
  const pts = new Float64Array(engine.memory.buffer, engine.points(), len);
  g.beginPath();
  g.moveTo(X + a.x * S, Y + a.y * S);
  for (let i = 0; i < len; i += 2) g.lineTo(X + pts[i] * S, Y + pts[i + 1] * S);
  g.strokeStyle = ghost ? "#ffc471" : "#8bb4df55";
  g.setLineDash([4, 6]);
  g.stroke();
  g.setLineDash([]);
}
