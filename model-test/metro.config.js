const { getDefaultConfig } = require('expo/metro-config');
const { resolve } = require('node:path');

// The questions, the instructions and the checks are the same files that the PC test uses.
const config = getDefaultConfig(__dirname);
config.watchFolders = ['shared/cases', 'mobile/src/ledger', 'mobile/scripts'].map((p) => resolve(__dirname, '..', p));
config.resolver.nodeModulesPaths = [resolve(__dirname, 'node_modules')];
module.exports = config;
