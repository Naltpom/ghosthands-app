const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
// `assets/joined/film.bin` : les images du film, lues par `src/members/pack.ts`.
config.resolver.assetExts.push('bin')

module.exports = config
