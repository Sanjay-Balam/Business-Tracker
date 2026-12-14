// app.json holds the config. The development build (APP_VARIANT=development, set in eas.json) gets its own
// name and Android id, so it installs next to the real Salesbook app instead of replacing it.
module.exports = ({ config }) =>
  process.env.APP_VARIANT === 'development'
    ? { ...config, name: 'Salesbook (dev)', android: { ...config.android, package: 'com.salesbook.app.dev' } }
    : config;
