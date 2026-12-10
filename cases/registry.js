export const cases = new Map([
  ["01", { title: "The Woman in the Leather Jacket", load: () => import("./case01.js") }],
  ["02", { title: "The Billion-Dollar Dinner", load: () => import("./case02.js") }],
  ["03", { title: "The Professor’s Paradox", load: () => import("./case03.js") }],
  ["04", { title: "The Woman Who Knew Too Much", load: () => import("./case04.js") }],
  ["05", { title: "The Summit of Secrets", load: () => import("./case05.js") }],
  ["06", { title: "The Final Keynote", load: () => import("./case06.js") }],
]);

export const firstPlayable = [...cases].find(([, entry]) => entry.load)[0];
