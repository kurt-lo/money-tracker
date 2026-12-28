const { AndroidConfig, withAndroidColors, withAndroidStyles } = require('expo/config-plugins');

const colors = require('../src/components/colors.json');

const name = 'launch_background';
const value = `@color/${name}`;

/** Opens the app on its own dark color instead of white. Runs before each Android build. */
module.exports = function withLaunchScreen(config) {
  config = withAndroidColors(config, (mod) => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, { name, value: colors.surface.night });
    return mod;
  });
  return withAndroidStyles(config, (mod) => {
    const set = (theme, item, targetApi) => {
      mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
        add: true,
        name: item,
        value,
        targetApi,
        parent: { name: theme },
      });
    };
    set('AppTheme', 'android:windowBackground');
    set('Theme.App.SplashScreen', 'android:windowBackground');
    // Android 12 and later draw their own launch screen with this color.
    set('Theme.App.SplashScreen', 'android:windowSplashScreenBackground', '31');
    return mod;
  });
};
