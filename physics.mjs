import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const html = readFileSync(
  new URL("index.html", import.meta.url),
  "utf8",
);
const wasm = Buffer.from(
  html.match(/atob\(\s*["']([A-Za-z0-9+/=]+)["']/)[1],
  "base64",
);
const e = new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
function init(g = 1) {
  e.reset_world();
  e.configure(g, 2, 1);
}
function rows() {
  const n = e.snapshot();
  return Array.from({ length: n }, (_, i) => [
    ...new Float64Array(e.memory.buffer, e.rows() + 160 * i, 20),
  ]);
}
function total() {
  return rows().reduce(
    ([m, x, y], q) => [m + q[7], x + q[5] * q[7], y + q[6] * q[7]],
    [0, 0, 0],
  );
}
function conserved(before) {
  total().forEach((x, i) => assert.ok(Math.abs(before[i] - x) < 1e-9));
}
test("No gravity gives uniform motion and an empty world can reset", () => {
  init(0);
  assert.equal(rows().length, 0);
  const id = e.spawn(0, 0, 0, 0, 1, 0, 1, 1);
  e.advance(100, 0);
  assert.ok(rows()[0][3] > 0);
  assert.equal(rows()[0][5], 1);
  e.remove_body(id);
  assert.equal(rows().length, 0);
});
test("Collision ejects physical debris while conserving momentum and mass", () => {
  init();
  e.spawn(0, 0, 0, 0, 0, 0, 1, 1);
  e.spawn(1, 0, 1.27, 0, -1, 0, 0.0123, 0.273);
  const before = total();
  e.advance(2.401, 0);
  conserved(before);
  assert.ok(rows().some((q) => q[9]));
  assert.ok(rows().some((q) => q[12] > 0));
});
test("Rock splits after repeated impacts", () => {
  init(0);
  e.spawn(0, 0, 0, 0, 0, 0, 1, 1);
  for (let i = 0; i < 12; i++) {
    const a = rows().find((q) => !q[9]);
    e.spawn(
      1,
      0,
      a[3] + 0.01,
      a[4],
      a[5] - 1.4,
      a[6],
      a[7] * 0.012,
      a[8] * 0.25,
    );
    const before = total();
    e.advance(2.401, 0);
    conserved(before);
    if (rows().filter((q) => q[11] > 0).length === 2) return;
    for (const q of rows()) if (q[9]) e.remove_body(q[0]);
  }
  assert.fail("Expected two independent bodies");
});
test("Tidal stretch decays after removing companion", () => {
  init();
  e.spawn(3, 0, 0, 0, 0, 0, 1, 1);
  const id = e.spawn(3, 0, 3.1, 0, 0, 0, 1, 1);
  e.advance(200, 0);
  assert.ok(rows()[0][16] > 1.1);
  e.remove_body(id);
  e.advance(2400, 0);
  assert.equal(rows()[0][16], 1);
});
test("Black hole absorbs mass without ejecta", () => {
  init();
  e.spawn(40, 0, 0, 0, 0, 0, 0.4, 0.01);
  e.spawn(0, 0, 1, 0, 0, 0, 1, 1);
  e.advance(1, 0);
  assert.equal(rows().length, 1);
  assert.equal(rows()[0][7], 1.4);
});
test("Automatic fire respects switch and launches three projectiles", () => {
  init(0);
  e.spawn(47, 0, 0, 0, 0, 0, 1e-7, 0.01);
  e.spawn(0, 0, 4, 0, 0, 0, 1, 1);
  e.advance(1, 0);
  assert.equal(rows().length, 2);
  e.advance(1, 1);
  assert.equal(rows().filter((q) => q[10]).length, 3);
});
test("Repeated cuts keep finite visible remnants and conserve mass", () => {
  init(0);
  e.spawn(0,0,0,0,0,0,1,1);
  let splits = 0;
  for(let k=0;k<180;k++) {
    const a = rows().filter(q=>!q[9]).sort((a,b)=>b[7]-a[7])[0];
    assert.ok(a);
    e.spawn(1,0,a[3]+a[8]*0.0001,a[4],a[5]-2,a[6],a[7]*0.02,a[8]*0.26);
    const before=total();
    e.advance(2.401,0);
    conserved(before);
    const state=rows();
    const pieces=state.filter(q=>q[11]);
    splits=Math.max(splits,pieces.length);
    assert.ok(pieces.length<=24);
    for (const q of pieces) {
      const shape = new Float64Array(e.memory.buffer, q[17], 256);
      assert.ok(Math.max(...shape) - Math.min(...shape) > 0.001, "Fragment reset to a sphere");
    }
    assert.ok(state.filter(q=>q[9]).length<=64);
    for(const q of state) assert.ok(q.every(Number.isFinite)&&q[8]>0);
  }
  assert.ok(splits>=4, String(splits));
});
test("Independent impacts fill but never exceed the debris budget",()=>{
  init(0);
  for(let i=0;i<12;i++){
    e.spawn(0,0,i*100,0,0,0,1,1);
    e.spawn(1,0,i*100+1,0,-2,0,.01,.2);
    const before=total();
    e.advance(2.401,0);
    conserved(before);
    assert.equal(rows().filter(q=>q[9]).length, Math.min(32*(i+1),64));
  }
});
test("Denting a fragment reuses its clipped crust, never a new globe", () => {
  // Exercise the built renderer with a recording canvas instead of a browser.
  const draws = [];
  const ctx = {
    translate(){}, scale(){}, save(){}, clip(){}, fillRect(){}, restore(){}, stroke(){},
    createRadialGradient(){ return {addColorStop(){}}; },
    drawImage(src){ draws.push(src); },
  };
  const surface = width => ({ width, getContext: () => ctx });
  const code = html.slice(html.indexOf("function refreshOutline("), html.indexOf("function damagedSurface("));
  const [outline, paint] = Function("surface","renderBody","Path2D","samples","tau",
    code + "\nreturn [refreshOutline, buildSkin];")(
      surface, () => assert.fail("Rendered a fresh planet"), class {lineTo(){} closePath(){}}, 256, 2*Math.PI);
  const a = {piece: 1, i: 0, shape: new Float64Array(256).fill(.7)};
  const parent = surface(640);
  outline(a);
  paint(a, {src:parent, span:1, x:.2, y:0});
  const cut = a.skin;
  a.shape[0] = .4;
  outline(a);
  paint(a);
  assert.equal(draws[0], parent);
  assert.equal(draws[1], cut);
  const orphan = {piece: 2, i: 0, shape:a.shape};
  outline(orphan);
  paint(orphan);
  assert.equal(draws.length, 2);
});
test("All five gas envelopes allow free transit without a collision",()=>{
  for(const kind of [3,12,13,14,33]){
    init(0);
    e.spawn(kind,0,0,0,0,0,100,10);
    e.spawn(0,0,-14,4,14,0,1,1);
    for(let i=0;i<400;i++){
      e.advance(5,0);
      assert.equal(e.event_count(),0);
    }
    assert.equal(rows().length,2);
    assert.ok(rows()[1][3]>10);
    assert.equal(rows()[1][5],14);
  }
});
test("Grazing Jupiter demo bends the path but releases Earth intact",()=>{
  init();
  e.spawn(3,0,0,0,0,0,317.8,69911/6371);
  e.spawn(0,0,-15,-8.5,14,0,1,1);
  let min=Infinity;
  for(let i=0;i<450;i++){
    e.advance(5,0);
    assert.equal(e.event_count(),0);
    const [a,b]=rows();
    min=Math.min(min,Math.hypot(a[3]-b[3],a[4]-b[4]));
  }
  assert.ok(min<10 && min>4);
  assert.ok(rows()[1][3]>11 && rows()[1][6]>0);
});
test("Core demo contacts only at depth and keeps both planets during ejection",()=>{
  init();
  e.set_phase_seconds(720);
  e.spawn(3,0,0,0,0,0,317.8,69911/6371);
  e.spawn(0,0,-15,0,14,0,1,1);
  const before=total();
  for(let i=0;i<200 && e.progress(0)<0;i++) e.advance(5,0);
  let [a,b]=rows();
  assert.ok(e.progress(0)>=0 && e.progress(0)<0.02);
  const separation=Math.abs(a[3]-b[3]);
  assert.ok(separation>3 && separation<4.1);
  e.advance(360,0);
  assert.equal(rows().filter(q=>!q[9]).length,2);
  assert.ok(rows().filter(q=>q[9]).length>=8);
  assert.ok(Math.abs(e.progress(0)-.5)<.02);
  assert.ok(Math.abs(rows()[0][3]-rows()[1][3])<.55*separation);
  conserved(before);
  e.advance(361,0);
  assert.ok(!rows().some(q=>q[1]===0));
  conserved(before);
});
test("Removing a partner cancels compression without leaving a locked body",()=>{
  init(0);
  e.spawn(0,0,0,0,0,0,1,1);
  const id=e.spawn(1,0,1,0,-1,0,.01,.2);
  e.advance(1,0);
  assert.ok(e.progress(0)>0);
  e.remove_body(id);
  e.advance(3,0);
  assert.equal(e.progress(0),-1);
  assert.equal(rows()[0][7],1);
});
test("Two simultaneous collisions resolve independently",()=>{
  init(0);
  for (const x of [0,50]){
    e.spawn(0,0,x,0,0,0,1,1);
    e.spawn(1,0,x+1,0,0,0,.01,.2);
  }
  const before=total();
  e.advance(1,0);
  assert.equal(rows().length,4);
  e.advance(1.5,0);
  assert.equal(rows().length,2);
  conserved(before);
});
test("Compression deforms both bodies and emits three waves before merger",()=>{
  init(0);
  e.set_phase_seconds(100);
  e.spawn(0,0,0,0,0,0,1,1);
  e.spawn(1,0,1.25,0,-2,0,.02,.3);
  const before=total();
  let count=0;
  for(const dt of [25,21,21]){
    e.advance(dt,0);
    conserved(before);
    const main=rows().filter(q=>!q[9]);
    assert.equal(main.length,2);
    for(const q of main) {
      assert.ok(q[16]>1.05);
      assert.ok(q[12]>0);
    }
    const chunks=rows().filter(q=>q[9]);
    assert.ok(chunks.length>count);
    assert.ok(chunks.some(q=>q[6]>0)&&chunks.some(q=>q[6]<0));
    count=chunks.length;
  }
  assert.ok(count>=18 && count<=24);
});
test("A third body rebounds and dents a compressing planet",()=>{
  init(0);
  e.set_phase_seconds(100);
  e.spawn(0,0,0,0,0,0,1,1);
  e.spawn(1,0,1.25,0,-1,0,.02,.3);
  e.advance(10,0);
  const id=e.spawn(2,0,-1,0,2,0,.01,.15);
  const before=total();
  e.advance(1,0);
  conserved(before);
  assert.ok(rows().find(q=>q[0]===id)[5]<0);
  assert.ok(rows()[0][12]>0);
  assert.ok(e.progress(0)>0 && e.progress(0)<.2);
});
