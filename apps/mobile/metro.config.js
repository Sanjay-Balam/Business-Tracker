const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The app never imports the API. Skipping it keeps Metro away from OneDrive "online-only"
// placeholder files there (e.g. apps/api/generated), which crash Metro's file scan on Windows.
config.resolver.blockList = [].concat(config.resolver.blockList ?? [], /[\\/]apps[\\/]api[\\/].*/);

module.exports = config;
