#!/usr/bin/env node
const jest = require("jest");
const path = require("path");

const args = process.argv.slice(2);

/** Detect if the user wants node or jsdom */
const configPath = path.join(__dirname, "jest.config.js");

jest.run(["--config", configPath, ...args]);