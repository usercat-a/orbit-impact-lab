import fs from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { execFileSync } from "node:child_process";
const target = "wasm32-unknown-unknown";
execFileSync("cargo", ["build", "--locked", "--release", "--target", target], {
  stdio: "inherit",
});
const wasm = fs.readFileSync(
  (process.env.CARGO_TARGET_DIR || "target") +
    "/" +
    target +
    "/release/orbit.wasm",
);
const source = ["engine", "app"]
  .map((name) => fs.readFileSync(name + ".ts", "utf8"))
  .join("\n");
const script = stripTypeScriptTypes(source).replace(
  "__ORBIT_WASM__",
  wasm.toString("base64"),
);
const html = fs
  .readFileSync("page.html", "utf8")
  .replace("__SCRIPT__", () => script);

fs.writeFileSync("index.html", html);
