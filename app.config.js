const fs = require('fs')

// Firebase (notifications Android) : google-services.json hors dépôt public, donné par la variable de fichier EAS
// GOOGLE_SERVICES_JSON, ou posé à la racine pour un build local.
function googleServicesFile() {
  if (process.env.GOOGLE_SERVICES_JSON) return process.env.GOOGLE_SERVICES_JSON
  return fs.existsSync(__dirname + '/google-services.json') ? './google-services.json' : null
}

module.exports = ({ config }) => {
  const file = googleServicesFile()
  return file ? { ...config, android: { ...config.android, googleServicesFile: file } } : config
}
