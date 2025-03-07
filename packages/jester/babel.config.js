module.exports = {
  presets: [
    ["@babel/preset-env", { targets: { node: "current" } }],
    "@babel/preset-typescript",
    "@babel/preset-react",
  ],
  ignore: [], // Remove Babel's default ignore behavior

  // Ensure Babel transpiles files outside `jester`
  overrides: [
    {
      test: ["../**/*.ts", "../**/*.tsx", "../**/*.js", "../**/*.jsx"],
      presets: [
        ["@babel/preset-env", { targets: { node: "current" } }],
        "@babel/preset-typescript",
        "@babel/preset-react",
      ],
    },
  ],
};
