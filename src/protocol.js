// Adapted from SAC for the Community in-memory workspace.
export const TOOLS = {
  ask_user: { kind:"question", params:["question","options"] },
  read_file: { kind: "read", params: ["path", "start_line", "end_line"] },
  list_dir: { kind: "read", params: [] },
  grep: { kind: "read", params: ["pattern"] },
  write_file: { kind: "write", params: ["path", "content"] },
  edit_file: { kind: "write", params: ["path", "diff"] },
};
const NAMES = Object.keys(TOOLS);
// Ham içerik taşıyan parametreler: içlerinde başka etiket geçse bile son kapanışa kadar alınır.
const RAW = { write_file: "content", edit_file: "diff" };

/**
 * Model cevabını metin parçaları ve araç çağrılarına ayırır.
 * @returns {{ text: string, calls: {name:string, params:Record<string,string>, raw:string}[] }}
 */
export function parseResponse(input) {
  const src = String(input || "");
  const calls = [];
  const textParts = [];
  const open = new RegExp(`<(${NAMES.join("|")})(\\s[^>]*)?>`, "g");
  let pos = 0;
  let m;
  while ((m = open.exec(src))) {
    const name = m[1];
    const close = `</${name}>`;
    const end = src.indexOf(close, m.index + m[0].length);
    if (end < 0) break; // kapanmamış etiket: araç sayılmaz (akış kesilmiş olabilir)
    textParts.push(src.slice(pos, m.index));
    const body = src.slice(m.index + m[0].length, end);
    calls.push({ name, params: parseParams(name, body, m[2] || ""), raw: src.slice(m.index, end + close.length) });
    pos = end + close.length;
    open.lastIndex = pos;
  }
  textParts.push(src.slice(pos));
  const text = textParts.join("")
    // araç bloklarını saran boş kod çitlerini temizle (```xml … ```)
    .replace(/```[a-z]*\s*```/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text, calls };
}

function parseParams(name, body, attrs) {
  const params = {};
  // <tool path="…"> biçimini de kabul et
  for (const a of attrs.matchAll(/(\w+)\s*=\s*"([^"]*)"/g)) params[a[1]] = a[2];
  const raw = RAW[name];
  let rest = body;
  if (raw) {
    const o = rest.indexOf(`<${raw}>`);
    const c = rest.lastIndexOf(`</${raw}>`);
    if (o >= 0 && c > o) {
      params[raw] = trimOneNewline(rest.slice(o + raw.length + 2, c));
      rest = rest.slice(0, o) + rest.slice(c + raw.length + 3);
    }
  }
  for (const p of TOOLS[name].params) {
    if (p === raw || params[p] !== undefined) continue;
    const r = rest.match(new RegExp(`<${p}>([\\s\\S]*?)</${p}>`));
    if (r) params[p] = r[1].trim();
  }
  return params;
}

function trimOneNewline(s) {
  return s.replace(/^\r?\n/, "").replace(/\r?\n$/, "");
}

/** SEARCH/REPLACE bloklarını ayıklar (Aider biçimi). "SEARCH ALL": eşleşen her yer değişir. */
export function parseDiff(diff) {
  const blocks = [];
  const re = /<{5,9} ?SEARCH( ALL)?[ \t]*\r?\n([\s\S]*?)\r?\n?={5,9}\s*\r?\n([\s\S]*?)\r?\n?>{5,9} ?REPLACE/g;
  let m;
  while ((m = re.exec(String(diff || "")))) blocks.push(m[1] ? { search: m[2], replace: m[3], all: true } : { search: m[2], replace: m[3] });
  return blocks;
}
