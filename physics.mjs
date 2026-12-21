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
  e.advance(1, 0);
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
    e.advance(0.001, 0);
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
