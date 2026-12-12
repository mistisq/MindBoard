export const boards = {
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
export function savedTheme(): Theme {
  try {
    const saved = localStorage.getItem("mistichess.board");
    return themes.find((name) => name === saved) ?? "Walnut";
  } catch {
    return "Walnut";
  }
}
