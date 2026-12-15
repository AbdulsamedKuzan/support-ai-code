// SAC history utilities adapted for the terminal.
/*
  Araç çıktısını modele göndermeden önce küçültür (rtk, headroom gibi
  projelerin fikri: aynı bilgi, çok daha az token).
   - ANSI renk kodları ve \r ile yazılan ilerleme satırları atılır
   - art arda tekrar eden satırlar "(×N)" olur
   - çok uzunsa baştan ve sondan tutulur, ortası özetlenir
*/
export const stripAnsi = (s) => String(s).replace(/\x1b\[[0-9;]*[A-Za-z]/g, "");
import { parseResponse } from "./protocol.js";

export const approxTokens = (s) => Math.ceil(String(s || "").length / 4);

export function compactOutput(text, { maxChars = 12000, head = 80, tail = 160 } = {}) {
  let s = stripAnsi(String(text ?? ""));
  // \r ile üzerine yazılan ilerleme çubuklarında yalnız son hâl kalsın
  s = s.split("\n").map((l) => (l.includes("\r") ? l.split("\r").filter(Boolean).pop() || "" : l)).join("\n");
  const lines = s.split("\n");
  const outLines = [];
  for (let i = 0; i < lines.length; i++) {
    let n = 1;
    while (i + n < lines.length && lines[i + n] === lines[i]) n++;
    outLines.push(n > 2 ? `${lines[i]}  (×${n})` : lines[i]);
    if (n === 2) outLines.push(lines[i]);
    i += n - 1;
  }
  let result = outLines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd();
  if (result.length <= maxChars) return result;
  const all = result.split("\n");
  if (all.length > head + tail) {
    const cut = all.length - head - tail;
    result = [...all.slice(0, head), `… [${cut} satır kısaltıldı] …`, ...all.slice(-tail)].join("\n");
  }
  if (result.length > maxChars) {
    const half = Math.floor(maxChars / 2);
    result = `${result.slice(0, half)}\n… [${result.length - maxChars} karakter kısaltıldı] …\n${result.slice(-half)}`;
  }
  return result;
}

/**
 * Konuşma geçmişini bütçeye sığdırır. En yeni turlar korunur; eskilerin
 * araç sonuçları önce kırpılır, yine sığmazsa en eski turlar düşer.
 * @param {{role:string,text:string}[]} turns
 */
export function fitHistory(turns, budgetTokens, state = null) {
  if (!state) return fitCore(turns, budgetTokens);
  // Sıkıştırma: geçmiş bütçeyi aşınca en eski turlar bir kerede dökümle özetlenir ve bütçenin
  // %60'ına inilir; kesim noktası (state.cut) sonraki turlarda sabit kalır. Her turda biraz
  // daha atmak yerine böyle yapınca isteğin başı turdan tura değişmiyor (önbellek tutuyor)
  // ve kaç kez sıkıştırıldığı sayılabiliyor (state.compactions).
  const tok = turns.map((x) => approxTokens(`### ${x.role}\n${x.text}`) + 1);
  const size = (from) => tok.slice(from).reduce((a, b) => a + b, 0);
  let start = Math.min(state.cut || 0, Math.max(0, turns.length - 2));
  if (size(start) > budgetTokens) {
    const target = Math.floor(budgetTokens * 0.6);
    while (start < turns.length - 2 && size(start) > target) start++;
    state.cut = start;
    state.compactions = (state.compactions || 0) + 1;
  }
  state.used = Math.min(budgetTokens, size(start));
  if (!start) return fitCore(turns, budgetTokens);
  const digest = digestTurns(turns.slice(0, start), Math.min(12000, budgetTokens));
  return `${digest}\n\n${fitCore(turns.slice(start), Math.max(1000, budgetTokens - approxTokens(digest)))}`;
}

/** Geçmişin (kesim noktasından sonrası) yaklaşık token sayısı; sağlayıcı kendi geçmişini tutuyorsa da. */
export function historyTokens(turns) {
  return turns.reduce((a, x) => a + approxTokens(`### ${x.role}\n${x.text}`) + 1, 0);
}

function fitCore(turns, budgetTokens) {
  const render = (arr) => arr.map((x) => `### ${x.role}\n${x.text}`).join("\n\n");
  let arr = turns.slice();
  if (approxTokens(render(arr)) <= budgetTokens) return render(arr);
  // 1) son 4 tur dışındaki araç sonuçlarını kısalt
  arr = arr.map((x, i) => (i < arr.length - 4 && x.role === "tool" ? { ...x, text: compactOutput(x.text, { maxChars: 600, head: 8, tail: 8 }) } : x));
  // 2) hâlâ büyükse en eskiden at; atılanların kısa dökümü başa yazılır
  const dropped = [];
  while (arr.length > 2 && approxTokens(render(arr)) > budgetTokens) { dropped.push(turns[dropped.length]); arr.shift(); }
  let s = render(arr);
  const digest = dropped.length ? digestTurns(dropped, Math.min(12000, budgetTokens)) : "";
  if (approxTokens(s) + approxTokens(digest) > budgetTokens) s = s.slice(-(budgetTokens * 4 - digest.length));
  return digest ? `${digest}\n\n${s}` : `[Önceki konuşmanın eski kısmı bağlam sınırı için kısaltıldı]\n\n${s}`;
}

const clip = (s, n) => { const t = String(s ?? "").replace(/\s+\n/g, "\n").trim(); return t.length > n ? `${t.slice(0, n)}…` : t; };
const targetOf = (p = {}) => String(p.path || p.pattern || p.command || p.url || p.agent || p.name || "").split("\n")[0].slice(0, 120);

/**
 * Bağlam penceresinden düşen turların kısa dökümü. Kullanıcının istekleri aynen (kırpılarak),
 * ajanın notları ve yaptığı işlemler (başarısızlar işaretli) kalır; uzun oturumda asıl görev,
 * kararlar ve denenmiş yollar unutulmaz. Model yazmaz; ek çağrı ve maliyet yok.
 * @param {{role:string,text?:string,visible?:string,calls?:object[],results?:object[]}[]} turns
 */
export function digestTurns(turns, maxChars = 12000) {
  const asks = [];
  const notes = [];
  const acts = [];
  const failed = new Set();
  for (const t of turns) {
    if (t.role === "tool") for (const r of t.results || []) if (r.isError) failed.add(r.id);
  }
  for (const t of turns) {
    if (t.role === "user") { asks.push(clip(t.text, 1500)); continue; }
    if (t.role !== "assistant") continue;
    const calls = t.calls || (t.visible === undefined ? parseResponse(t.text).calls.map((c) => ({ name: c.name, input: c.params })) : []);
    const note = t.visible !== undefined ? t.visible : (t.calls ? t.text : parseResponse(t.text).text);
    if (String(note || "").trim()) notes.push(clip(note, 300));
    for (const c of calls) acts.push(`${c.name} ${targetOf(c.input)}${c.id && failed.has(c.id) ? "  (failed)" : ""}`.trim());
  }
  const head = "[Earlier part of this session, condensed to fit the context window. Re-read files before relying on their contents.]";
  const parts = [head];
  if (asks.length) parts.push(`User requests (oldest first):\n${asks.map((a, k) => `${k + 1}. ${a}`).join("\n")}`);
  const tail = (list, n) => (list.length > n ? [`… ${list.length - n} earlier`, ...list.slice(-n)] : list);
  if (notes.length) parts.push(`Your notes:\n${tail(notes, 20).map((x) => `- ${x}`).join("\n")}`);
  if (acts.length) parts.push(`Actions taken:\n${tail(acts, 80).map((x) => `- ${x}`).join("\n")}`);
  let out = parts.join("\n\n");
  if (out.length > maxChars) out = `${out.slice(0, maxChars)}\n…`;
  return out;
}
