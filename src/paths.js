// SAC secret-file filter, extended for virtual workspace imports.
const SECRET_FILE = /(^|\/)(\.env(\.(?!example$|sample$|template$|dist$)[\w.-]+)?|\.npmrc|\.pypirc|\.netrc|id_(rsa|ed25519|ecdsa)(\.pub)?|[^/]+\.(pem|key|p12|pfx|keystore|jks))$/i;

export function safeName(path) {
  if (typeof path !== "string" || !path || path.length > 165 || SECRET_FILE.test(path) ||
      /[\\:*?"<>|\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(path) ||
      path.split("/").some(part => !part || /^[. -]|[. ]$|^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(part)) ||
      /(?:credentials?|service[-_]?account|secrets?|authkey|\.p8$|\.crt$)/i.test(path)) {
    throw Error("Dosya adı güvenli değil veya gizli veri içerebilir.");
  }
  return path;
}

export function validate(files, name, text) {
  safeName(name);
  if (typeof text !== "string" || text.includes("\0") || text.length > 60000) throw Error("Yalnızca 60.000 karaktere kadar metin ekleyebilirsin.");
  if (/-----BEGIN [\w ]*PRIVATE KEY-----|(?:ghp_|github_pat_|sk-[a-z]+-)[A-Za-z0-9_-]{20,}/i.test(text)) throw Error("Olası anahtar içeren dosya reddedildi.");
  if (!files.has(name) && files.size >= 40) throw Error("En fazla 40 dosya ekleyebilirsin.");
  let total = text.length;
  for (const [key, value] of files) {
    if (key === name) continue;
    const a = key.toLowerCase(), b = name.toLowerCase();
    if (a === b || a.startsWith(b + "/") || b.startsWith(a + "/")) throw Error("Dosya adı çakışıyor.");
    total += value.length;
  }
  if (total > 300000) throw Error("Çalışma alanı 300.000 karakteri aşıyor.");
}
