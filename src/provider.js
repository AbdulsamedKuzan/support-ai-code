// Only the operator selects the model server. No model-supplied URLs or keys.
export function provider(env = process.env, request = fetch) {
  const kind = env.SAC_PROVIDER || "ollama";
  const local = kind === "ollama";
  if (!["ollama", "compatible"].includes(kind)) throw Error("SAC_PROVIDER must be ollama or compatible.");
  const base = new URL(env.SAC_BASE_URL || (local ? "http://127.0.0.1:11434" : "http://127.0.0.1:1234/v1"));
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
  if (base.search || base.hash || base.username || base.password ||
      !(base.protocol === "https:" || (loopback && base.protocol === "http:")) ||
      (!loopback && env.SAC_ALLOW_REMOTE !== "1")) throw Error("Use loopback, or explicitly opt in to a trusted HTTPS endpoint.");
  const root = base.href.replace(/\/+$/, "");
  const configured = (env.SAC_MODELS || "").split(",").map(x => x.trim()).filter(Boolean);
  const valid = name => typeof name === "string" && /^[\w./:@+-]{1,160}$/.test(name);
  if (configured.some(m => !valid(m))) throw Error("Invalid SAC_MODELS.");
  let allowed = new Set(configured);
  async function call(path, payload, signal) {
    const headers = { "Content-Type": "application/json" };
    if (env.SAC_API_KEY) headers.Authorization = "Bearer " + env.SAC_API_KEY;
    const timeout = AbortSignal.timeout(payload ? 180000 : 6000);
    const response = await request(root + path, {
      method: payload ? "POST" : "GET", headers, redirect: "error",
      body: JSON.stringify(payload), signal: signal ? AbortSignal.any([signal, timeout]) : timeout
    });
    if (!response.ok) throw Error("Model servisi HTTP " + response.status + ". Modeli ve servis ayarlarını kontrol et.");
    const chunks = [];
    let bytes = 0;
    for await (const chunk of response.body) {
      bytes += chunk.length;
      if (bytes > 2000000) throw Error("Model yanıtı çok büyük.");
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  }
  return {
    public: { kind, endpoint: base.origin, loopback },
    async models() {
      if (!configured.length) {
        const body = await call(local ? "/api/tags" : "/models");
        const list = local ? body.models.map(m => m.name) : body.data.map(m => m.id);
        allowed = new Set(list.filter(valid).slice(0, 250));
      }
      return [...allowed];
    },
    async generate({ model, prompt, system, signal }) {
      if (!allowed.has(model)) throw Error("Model listesinde bulunamadı.");
      if (typeof prompt !== "string" || prompt.length > 160000 || typeof system !== "string" || system.length > 5000) throw Error("Geçersiz istek.");
      const messages = [{ role: "system", content: system }, { role: "user", content: prompt }];
      const data = await call(local ? "/api/chat" : "/chat/completions", {
        model, messages, stream: false, ...(local ? { options: { temperature: 0.2, num_ctx: 32768 } } : {})
      }, signal);
      const choice = data.choices?.[0];
      if ((local ? data.done_reason : choice?.finish_reason) === "length") throw Error("Model yanıtı yarım kaldı.");
      const text = local ? data.message?.content : choice?.message?.content;
      if (typeof text !== "string" || !text.trim() || text.length > 90000) throw Error("Kullanılabilir yanıt yok.");
      return text;
    }
  };
}
