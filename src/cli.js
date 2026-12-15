#!/usr/bin/env node
import { createInterface } from "node:readline";
import { readFile, realpath, stat, mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { join, dirname, relative, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { provider } from "./provider.js";
import { roles, run } from "./agent.js";
import { validate, safeName } from "./paths.js";
import { clean, mint, muted, line, header, help, diff, report } from "./terminal.js";

// A pager can close the output early. End input cleanly so accepted drafts
// still reach the normal save path.
process.stdout.on("error", error => {
  if (error.code !== "EPIPE") throw error;
  process.stdin.destroy();
});

const { version } = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const files = new Map(), baseline = new Map(), history = [];

async function add(name) {
  safeName(name);
  if (files.has(name)) throw Error("Bu dosya zaten açık.");
  const full = await realpath(name), cwd = await realpath(".");
  const actual = relative(cwd, full).replaceAll("\\", "/");
  const info = await stat(full);
  if (isAbsolute(actual) || actual !== name || !info.isFile() || info.size > 240000) {
    throw Error("Proje köküne göre bir UTF-8 dosya yolu kullan. Dizinleri / ile ayır.");
  }
  const text = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(full));
  validate(files, name, text);
  baseline.set(name, text); files.set(name, text);
}

function changes() { return [...files].filter(([name, body]) => baseline.get(name) !== body); }
async function save() {
  if (!changes().length) return;
  const dir = await mkdtemp(join(tmpdir(), "support-ai-code-"));
  for (const [name, text] of changes()) {
    const target = join(dir, safeName(name));
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, text, { flag: "wx", mode: 0o600 });
  }
  line("\n  " + mint("Kaydedildi") + "  " + clean(dir));
}

async function demo() {
  line("\n  " + mint("DEMO") + "  " + muted("Çevrimdışı  ·  Sabit örnek  ·  Diske yazılmaz"));
  line("\n  Sepette sıfır adet girildiğinde toplam sıfır olmalı.\n");
  const source = await readFile(new URL("../examples/cart.js", import.meta.url), "utf8");
  files.set("cart.js", source);
  const script = [
    '<read_file path="cart.js"></read_file>',
    '<edit_file path="cart.js"><diff>\n<<<<<<< SEARCH\nquantity || 1\n=======\nquantity ?? 1\n>>>>>>> REPLACE\n</diff></edit_file>',
    "Sıfır değeri korunur. Varsayılan adet yalnızca null veya undefined için kullanılır."
  ];
  const text = await run({ files, task: "Preserve zero", generate: async () => script.shift(), event: report,
    approve({ path, before, after }) {
      line("\n" + diff(path, before, after) + "\n");
      line("  " + muted("Demo onayı") + "  " + mint("Yalnızca bellekte"));
      return true;
    }
  });
  if (!files.get("cart.js").includes("quantity ?? 1")) throw Error("Örnek değişiklik uygulanamadı.");
  line("\n  " + text + "\n");
}

async function main(args) {
  header(version);
  if (args.includes("--help") || args.includes("-h")) return help();
  if (args[0] === "--demo") return demo();
  const modelFlag = args.indexOf("--model");
  let model = "";
  if (modelFlag >= 0) {
    model = args[modelFlag + 1];
    if (!model) throw Error("--model için bir ad gir.");
    args.splice(modelFlag, 2);
  }
  const interactive = !args.length;
  let [role = "build", task, ...paths] = args;
  if (role !== "--models" && (!Object.hasOwn(roles, role) || !interactive && !task?.trim())) {
    help(); process.exitCode = 1; return;
  }
  for (const name of paths) await add(name);
  const backend = provider();
  let models;
  try { models = await backend.models(); }
  catch { throw Error("Model sunucusuna bağlanılamadı. SAC_BASE_URL değerini kontrol et veya --demo ile başla."); }
  if (!models.length) throw Error("Model bulunamadı. Ollama’yı kontrol et veya --demo ile başla.");
  if (role === "--models") return line(models.map(m => "  " + m).join("\n"));
  model ||= models[0];
  if (!models.includes(model)) throw Error("Seçili model listede yok. --models ile kontrol et.");
  const rl = createInterface({ input: process.stdin, output: process.stdout, historySize: 0, crlfDelay: Infinity });
  const input = rl[Symbol.asyncIterator]();
  let active, approved = false, exit = false;
  rl.on("SIGINT", () => { exit = true; active?.abort(); rl.close(); });
  async function ask(text) {
    process.stdout.write("\n  " + mint("› ") + clean(text) + " ");
    const { value, done } = await input.next();
    if (done) { exit = true; active?.abort(); return ""; }
    return value.trim();
  }
  const yes = async text => /^(e|y)$/i.test(await ask(text + " [e/H]"));
  function context() { line("\n  " + mint(roles[role].label) + "  ·  " + model + "  ·  " + muted(backend.public.endpoint)); }
  async function command(value) {
    const [cmd, ...rest] = value.split(/\s+/);
    const arg = rest.join(" ");
    switch (cmd) {
      case "/quit": exit = true; break;
      case "/help": help(); break;
      case "/clear": history.length = 0; approved = false; line("  Sohbet temizlendi. Dosyalar korundu."); break;
      case "/add": await add(arg); line("  " + clean(arg)); break;
      case "/files": line("  " + clean([...files.keys()].join("\n  ") || "Dosya yok")); break;
      case "/agent":
        if (Object.hasOwn(roles, arg)) { role = arg; context(); }
        else line("  " + Object.keys(roles).join("  "));
        break;
      case "/model":
        if (models.includes(arg)) { model = arg; approved = false; history.length = 0; context(); }
        else line("  " + models.join("\n  "));
        break;
      case "/diff":
        if (!changes().length) line("  Değişiklik yok.");
        for (const [path, body] of changes()) line(diff(path, baseline.get(path), body));
        break;
      default: help();
    }
  }
  context();
  if (interactive) line(muted("  /help  komutlar     /add  dosya ekle     /quit  kaydet ve çık\n"));
  try {
    do {
      try {
        if (interactive) task = await ask(roles[role].label);
        if (!task || exit) continue;
        if (interactive && task.startsWith("/")) { await command(task); continue; }
        if (task.length > 8000) throw Error("İsteği 8.000 karaktere kısalt.");
        if (!backend.public.loopback && !approved) {
          approved = await yes("Seçili içerik bu sohbet için " + backend.public.endpoint + " adresine gönderilsin mi?");
          if (!approved) continue;
        }
        active = new AbortController();
        const result = await run({ files, role, task, history, signal: active.signal,
          generate: data => backend.generate({ ...data, model }), event: report,
          ask: (q, options) => ask(q + (options ? "\n  " + options : "")),
          approve({ path, before, after }) {
            line(diff(path, before, after));
            return yes("Bu taslağı kabul ediyor musun?");
          }
        });
        line("\n" + clean(result) + "\n");
        history.push({ role: "user", text: task }, { role: "assistant", text: result });
        if (history.length > 16) history.splice(0, 2);
      } catch (e) {
        if (!interactive) throw e;
        if (!exit) line("  " + clean(e.message));
      } finally { active = null; }
    } while (interactive && !exit);
  } finally { rl.close(); await save(); }
}
main(process.argv.slice(2)).catch(error => {
  console.error(clean(error.message));
  process.exitCode = 1;
});
