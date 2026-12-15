export const boards = {
  Green: ["#eeeed2", "#779556"],
  Brown: ["#f0d9b5", "#b58863"],
  Blue: ["#e0e7ec", "#8ba2ad"],
  Charcoal: ["#d6d8df", "#474d57"],
  Sand: ["#faf0df", "#c3a57a"],
  Olive: ["#edead8", "#737f4d"],
  Burgundy: ["#f3e9de", "#782733"],
  Teal: ["#dce9e4", "#39736f"],
  Lavender: ["#f0edf9", "#81709e"],
  Terracotta: ["#fae8d8", "#b75f47"],
  Navy: ["#dce6f0", "#293f5b"],
  Stone: ["#d8dfe3", "#68717a"],
  Rust: ["#f5e4d7", "#984c30"],
  Cobalt: ["#dbe6f0", "#2b4d76"],
  "Warm Grey": ["#eee9e3", "#817870"],
  Forest: ["#e5eee6", "#345b40"],
  Walnut: ["#f6dfbd", "#ac7756"],
  Sage: ["#ebefd4", "#74936a"],
  Marine: ["#daeff6", "#5382a1"],
  Slate: ["#e1e6ee", "#727f94"],
  Rose: ["#ffe4dc", "#b87079"],
  Dusk: ["#ede2ff", "#8771ac"],
  Pine: ["#ddebdc", "#426958"],
  Amber: ["#ffedbd", "#c48b42"],
  Glacier: ["#defafa", "#549697"],
  Mocha: ["#ebd8c9", "#755346"],
  Coral: ["#fff0d9", "#d57558"],
  Ink: ["#e2e8f5", "#39496d"],
  Moss: ["#f2efc6", "#848a46"],
  Plum: ["#f5dcee", "#854d72"],
  Graphite: ["#eee", "#646464"],
} as const;
export type Theme = keyof typeof boards;
export const themes = Object.keys(boards) as Theme[];
export function savedCoordinates() {
  try {
    return localStorage.getItem("mistichess.coordinates") !== "false";
  } catch {
    return true;
  }
}
export function savedTheme(): Theme {
  try {
    const saved = localStorage.getItem("mistichess.board");
    return themes.find((name) => name === saved) ?? "Walnut";
  } catch {
    return "Walnut";
  }
}
