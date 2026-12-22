import Foundation
import Security

/// Ce que les widgets affichent un jour donné. `week` : p(layed), f(rozen), t(oday) ou m(issed), un caractère par jour.
struct Day: Codable {
  let day, count, unit, title, status, open, week: String
  let done, lit: Bool
  let letters: [String]
}

struct Resume: Codable { let title, label, open: String }

/// État préparé par l'app (src/widget/model.ts) : textes déjà traduits et prochains jours déjà calculés, pour que les
/// widgets restent justes sans ouvrir l'app.
struct WidgetState: Codable {
  var texts: [String: String] = [:]
  var resume: Resume?
  var days: [Day] = []

  static func load() -> WidgetState {
    let query: [CFString: Any] = [
      kSecClass: kSecClassGenericPassword,
      kSecAttrService: "gh.widgets",
      kSecAttrAccount: "state",
      kSecAttrAccessGroup: "HRF57Z699R.fr.chapote.ghosthands.widgets",
      kSecReturnData: true,
    ]
    var found: CFTypeRef?
    guard SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess, let data = found as? Data else { return WidgetState() }
    return (try? JSONDecoder().decode(WidgetState.self, from: data)) ?? WidgetState()
  }

  /// Le jour demandé, ou le dernier calculé quand l'app n'a pas été ouverte depuis longtemps.
  func day(at date: Date) -> Day? {
    let iso = isoDay(date, .current)
    return days.first { $0.day >= iso } ?? days.last
  }

  var start: String { texts["start"] ?? String(localized: "Open Ghost Hands to start your streak.") }
  var play: String { texts["play"] ?? String(localized: "Play") }
}

func isoDay(_ date: Date, _ zone: TimeZone) -> String {
  let format = DateFormatter()
  format.locale = Locale(identifier: "en_US_POSIX")
  format.timeZone = zone
  format.dateFormat = "yyyy-MM-dd"
  return format.string(from: date)
}

func appLink(_ path: String) -> URL { URL(string: "ghosthands://\(path)") ?? URL(string: "ghosthands://")! }
