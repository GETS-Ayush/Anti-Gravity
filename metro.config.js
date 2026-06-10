const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add custom asset extensions to allow resolution of GLB and GLTF files in R3F
config.resolver.assetExts.push('glb', 'gltf', 'png', 'jpg');

module.exports = config;
