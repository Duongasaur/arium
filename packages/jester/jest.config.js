const path = require("path");
const { pathsToModuleNameMapper } = require("ts-jest");

/**  -  Get the working directory  -  */
const WORKING_DIR = path.resolve(process.cwd());
/*********************************** */

/** Default settings */
const DEFAULTS = {
  env: "jsdom", // Default to jsdom (can be "node")
  language: "typescript", // Default to TypeScript (can be "javascript")
};

/** Read CLI arguments for customization */
const args = process.argv.slice(2);
const testingEnvironment = args.includes("--node") ? "node" : DEFAULTS.env;
const language = args.includes("--javascript") ? "javascript" : DEFAULTS.language;

/** Dynamically load tsconfig.json only for TypeScript projects */
let pathAliases = {};
if (language === "typescript") {
  try {
    const { compilerOptions } = require(path.join(WORKING_DIR, "tsconfig.json"));
    pathAliases = compilerOptions.paths ?? {};
  } catch (err) {
    console.warn("⚠️ Warning: tsconfig.json not found or invalid. Falling back to default paths.");
  }
}

module.exports = {
  preset: language === "typescript" ? "ts-jest" : undefined,
  reporters: [
    [
      "jest-nyancat-reporter",
      {
        suppressErrorReporter: false,
      },
    ],
  ],
  roots: [WORKING_DIR],
  testEnvironment: testingEnvironment,
  transform: {
    "^.+\\.(ts|tsx|js|jsx)$": language === "typescript" ? "babel-jest" : "babel-jest",
  },
  testMatch: [
    "**/__tests__/**/*.(ts|tsx|js|jsx)",
    "**/?(*.)+(spec|test).(ts|tsx|js|jsx)",
  ],
  moduleDirectories: ["node_modules", WORKING_DIR],
  moduleNameMapper: pathsToModuleNameMapper(pathAliases, { prefix: WORKING_DIR + "/" }),
  setupFilesAfterEnv: ["<rootDir>/setup.js"],
};
