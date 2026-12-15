import { stripVTControlCharacters } from "node:util";
import { createTwoFilesPatch } from "diff";
import { roles } from "./agent.js";

export function clean(text) {
  return stripVTControlCharacters(String(text)).replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, "");
}
const enabled = process.env.NO_COLOR == null && (process.stdout.isTTY || process.env.FORCE_COLOR);
const ink = (number, text) => enabled ? "\x1b[" + number + "m" + text + "\x1b[0m" : text;
export const mint = text => ink("38;5;79", text);
export const muted = text => ink("38;5;245", text);
const bold = text => ink("1", text);
const title = "Support AI™ Code";
export const line = s => process.stdout.write(s + "\n");

export function header(version) {
  line("\n  " + mint("╭─╮") + "   " + bold(title) + "  " + muted("v" + version));
  line("  " + mint("╰─╯") + "   " + muted("Community  /  Terminal"));
}
export function help() {
  line("\n  " + bold("Ajanlar"));
  for (const [id, role] of Object.entries(roles)) {
    line("  " + mint(id.padEnd(10)) + role.label + muted(role.write ? "  ·  onaylı taslak" : "  ·  salt okunur"));
  }
  line("\n  " + bold("Başlangıç"));
  line('  sac-community review "Hatalı girdileri bul" examples/cart.js');
  line("  sac-community --demo     " + muted("Model gerektirmeyen örnek"));
  line("  sac-community --models   " + muted("Model listesini getir"));
  line("  sac-community            " + muted("Etkileşimli oturum"));
  line("\n  " + muted("Oturum komutları") + "  /add  /files  /agent  /model  /diff  /clear  /quit\n");
}
export function diff(path, before, after) {
  const text = createTwoFilesPatch(before === undefined ? "/dev/null" : "a/" + path, "b/" + path,
    before ?? "", after, "", "", { timeout: 1000 });
  if (!text) throw Error("Karşılaştırma süreyi aştı. Daha küçük bir değişiklik iste.");
  return clean(text).trimEnd().split("\n").map(row => {
    if (row.startsWith("---") || row.startsWith("+++") || row.startsWith("===")) return muted(row.trimEnd());
    if (row.startsWith("@@")) return ink("38;5;111", row);
    if (row.startsWith("-")) return ink("38;5;210", row);
    if (row.startsWith("+")) return mint(row);
    return row;
  }).join("\n");
}
export function report(e) {
  if (e.type === "tool") line("  " + mint("› ") + clean(e.name) + "  " + muted(clean(e.path || "")));
  if (e.type === "summary") {
    line("  " + muted("Taslaklar  ") + (e.paths.length ? mint(clean(e.paths.join(", "))) : "Değişiklik yok"));
  }
}
