"use strict";

const pluginModule = require("./dist/LocalizationKeysWebpackPlugin.js");

const LocalizationKeysWebpackPlugin =
  pluginModule.default ??
  pluginModule.LocalizationKeysWebpackPlugin ??
  pluginModule;

module.exports = LocalizationKeysWebpackPlugin;
module.exports.default = LocalizationKeysWebpackPlugin;
module.exports.LocalizationKeysWebpackPlugin = LocalizationKeysWebpackPlugin;
