const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */

// iOS layout fix: send every `import ... from 'react-native-linear-gradient'`
// to our wrapper (see the comment at the top of that file). The wrapper itself
// imports 'react-native-linear-gradient/index.js', which is not redirected.
const LINEAR_GRADIENT_COMPAT = path.resolve(
  __dirname,
  'src/components/ui/LinearGradientCompat.tsx',
);

const config = {
  resolver: {
    resolveRequest: (context, moduleName, platform) => {
      if (
        moduleName === 'react-native-linear-gradient' &&
        context.originModulePath !== LINEAR_GRADIENT_COMPAT
      ) {
        return { type: 'sourceFile', filePath: LINEAR_GRADIENT_COMPAT };
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
