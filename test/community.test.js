import test from "node:test";
import assert from "node:assert/strict";
import { run, edit } from "../src/agent.js";
import { validate } from "../src/paths.js";
import { provider } from "../src/provider.js";

import { fitHistory } from "../src/compact.js";

const file = "demo.js", old = "let n = 0", next = "let n = 1";
const read = "<read_file path=\"demo.js\"></read_file>";
const write = "<write_file><path>demo.js</path><content>let n = 1</content></write_file>";
async function session(messages, extra = {}) {
  const files = new Map([[file, old]]), prompts = [];
  const result = await run({ task: "change", files, generate: async ({prompt}) => {
    prompts.push(prompt); return messages.shift();
  }, approve: () => true, ...extra });
  return { files, result, prompts };
}
test("read, approve, write and report", async () => {
  const s = await session([read, write, "ok"]);
  assert.equal(s.files.get(file), next);
  assert.match(s.prompts[1], /let n = 0/);
  assert.match(s.prompts[2], /Accepted in memory/);
});
test("review, explain and rejection prevent changes", async () => {
  for (const extra of [{role:"review"}, {role:"explain"}, {approve:()=>false}]) {
    const s = await session([read, write, "done"], extra);
    assert.equal(s.files.get(file), old);
  }
  assert.equal((await session([write, "ok"])).files.get(file), old);
});
test("edits reject stale files during confirmation", async () => {
  const files = new Map([[file, old]]);
  await session([read, write, "ok"], {files, approve(){ files.set(file, "mine"); return true; }});
  assert.equal(files.get(file), "mine");
});
test("search is literal and questions resume with the response", async () => {
  const s = await session(["<grep><pattern>n =</pattern></grep>", "<ask_user><question>Which?</question></ask_user>", "done"], {ask:()=>"turquoise"});
  assert.match(s.prompts[1], /let n/);
  assert.match(s.prompts[2], /turquoise/);
});
test("SEARCH/REPLACE rejects ambiguous edits and keeps CRLF", () => {
  const diff = "<<<<<<< SEARCH\nx\n=======\ny\n>>>>>>> REPLACE";
  assert.equal(edit("x\r\n", diff), "y\r\n");
  assert.throws(() => edit("x x", diff));
  assert.throws(() => edit("z", diff));
});
test("unsafe paths and secret formats rejected", () => {
  for (const name of ["../x", "/x", "a//b", "a\\b", ".env", "key.p8", "x/.git/config", "con.txt", "C:/file", "dir/a.pem", "dir/.npmrc", "id_rsa", "bad\nfile", "a/../test"])
    assert.throws(() => validate(new Map(), name, "x"), name);
  assert.throws(() => validate(new Map(), "safe.txt", "-----BEGIN PRIVATE KEY-----"));
  assert.throws(() => validate(new Map([["demo.js",""]]), "DEMO.js", "x"));
});
test("stops at limit and on cancellation", async () => {
  await assert.rejects(session([read], {limit:1}), /Adım/);
  await assert.rejects(session([read], {signal:AbortSignal.abort()}), {name:"AbortError"});
});
test("history keeps recent turns", () => {
  assert.match(fitHistory([{role:"tool",text:"x".repeat(80000)}, {role:"user",text:"latest"}], 1000), /latest/);
});
test("Ollama and OpenAI-compatible adapters discover models and send the selected one", async () => {
  for (const kind of ["ollama","compatible"]) {
    const ollama = kind === "ollama";
    const p = provider({SAC_PROVIDER:kind}, async (url, opts) => {
      assert.equal(opts.redirect, "error");
      if (opts.method === "GET") return Response.json(ollama ? {models:[{name:"m"}]} : {data:[{id:"m"}]});
      assert.ok(url.endsWith(ollama ? "/api/chat" : "/v1/chat/completions"));
      assert.equal(JSON.parse(opts.body).model, "m");
      const message = {content:"reply"};
      return Response.json(ollama ? {message} : {choices:[{message}]});
    });
    assert.deepEqual(await p.models(), ["m"]);
    assert.equal(await p.generate({model:"m",prompt:"x",system:"s"}), "reply");
    await assert.rejects(p.generate({model:"bad"}));
  }
});
test("remote must be explicit and use HTTPS", () => {
  assert.throws(() => provider({SAC_BASE_URL:"https://example.org"}));
  assert.throws(() => provider({SAC_ALLOW_REMOTE:"1",SAC_BASE_URL:"http://example.org"}));
});
test("completion is tied to accepted drafts and repeated tool calls stop", async () => {
  const events = [];
  const extra = {event:e=>events.push(e)};
  await session(["Done"], extra);
  assert.deepEqual(events.at(-1).paths, []);
  const s = await session([read, write, write], extra);
  assert.deepEqual(events.at(-1).paths, [file]);
  assert.match(s.result,/tekrarladı/);
});
