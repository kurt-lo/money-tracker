// Expo Router brings in gesture-handler for drawer menus, which this app does not use. Building it on
// Windows fails because one of its file paths is longer than 260 characters.
// Remove this if a screen ever needs it.
module.exports = {
  dependencies: {
    'react-native-gesture-handler': { platforms: { android: null } },
  },
};
