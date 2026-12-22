/** Extension des widgets iPhone. @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: 'widget',
  name: 'GhostHandsWidgets',
  displayName: 'Ghost Hands',
  bundleIdentifier: '.widget',
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit'],
  entitlements: { 'keychain-access-groups': ['$(AppIdentifierPrefix)fr.chapote.ghosthands.widgets'] },
}
