import ExpoModulesCore
import Security
import WidgetKit

/// Trousseau partagé avec l'extension (targets/widget) : contrairement à un App Group, il ne demande aucun réglage chez
/// Apple. Ce groupe ne contient que l'état des widgets, l'extension n'a pas accès à la session.
private let stateQuery: [CFString: Any] = [
  kSecClass: kSecClassGenericPassword,
  kSecAttrService: "gh.widgets",
  kSecAttrAccount: "state",
  kSecAttrAccessGroup: "HRF57Z699R.fr.chapote.ghosthands.widgets",
]

public class HomeWidgetsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("HomeWidgets")

    Function("setState") { (json: String) in
      let value: [CFString: Any] = [
        kSecValueData: Data(json.utf8),
        kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlock,
      ]
      if SecItemUpdate(stateQuery as CFDictionary, value as CFDictionary) == errSecItemNotFound {
        SecItemAdd(stateQuery.merging(value) { $1 } as CFDictionary, nil)
      }
      WidgetCenter.shared.reloadAllTimelines()
    }
  }
}
