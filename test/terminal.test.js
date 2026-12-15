import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { clean } from "../src/terminal.js";

function execute(args, input = "") {
  return spawnSync(process.execPath, ["src/cli.js", ...args], { input, encoding: "utf8", timeout: 8000,
    env: { ...process.env, NO_COLOR: "1", SAC_PROVIDER: "ollama", SAC_BASE_URL: "http://127.0.0.1:1", SAC_MODELS: "alpha,beta", SAC_API_KEY: "" }
  });
}
test("offline demo uses the actual edit tool and never modifies the example", () => {
  const path = "examples/cart.js", before = readFileSync(path);
  const r = execute(["--demo"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Support AI™ Code/);
  assert.match(r.stdout, /quantity \?\? 1/);
  assert.match(r.stdout, /edit_file/);
  assert.deepEqual(readFileSync(path), before);
  assert.doesNotMatch(r.stdout, /Kaydedildi/);
});
test("interactive commands support model, files and agent switching without inference", () => {
  const r = execute([], "/add examples/labels.js\n/model beta\n/agent review\n/files\n/quit\n");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /İncele  ·  beta/);
  assert.match(r.stdout, /examples\/labels.js/);
});
test("interactive input closes on EOF", () => {
  assert.equal(execute([]).status, 0);
});
test("no terminal control sequences from untrusted model outputs", () => {
  assert.equal(clean("\x1b[2Jhello\rreset\u202e"), "helloreset");
});
test("unknown model and unsafe paths fail before inference", () => {
  assert.equal(execute(["--model", "absent", "explain", "x"]).status, 1);
  assert.equal(execute(["review", "x", "../bad"]).status, 1);
});

test("a pager closing the output early does not crash the CLI", () => {
  const source = [
    'process.argv = ["node", "src/cli.js", "--demo"]',
    'await import("./src/cli.js")',
    'process.stdout.emit("error", Object.assign(new Error("closed"), { code:"EPIPE" }))'
  ].join("; ");
  const child = spawnSync(process.execPath, ["--input-type=module", "-e", source], { encoding: "utf8", timeout: 8000 });
  assert.equal(child.status, 0, child.stderr);
});
