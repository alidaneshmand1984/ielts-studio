const baseAppJson = require('./app.json');

module.exports = () => {
  const baseUrl = (process.env.EXPO_BASE_URL || '').replace(/\/+$/, '');
  return {
    ...baseAppJson.expo,
    experiments: {
      ...(baseAppJson.expo.experiments || {}),
      ...(baseUrl ? { baseUrl } : {}),
    },
  };
};
