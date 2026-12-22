import ImageIO
import SwiftUI
import WidgetKit

/// Morceau du jour, lu sur l'API par le widget lui-même.
struct SongOfTheDay: Codable {
  let title, subtitle, play: String
  let image: String?

  private static let api = "https://music.chapote.fr"
  private static let coverPixels = 480

  static func fetch() async -> SongOfTheDay? {
    struct Answer: Decodable { let song: SongOfTheDay? }
    guard let url = URL(string: api + "/api/music/app/widget/song"),
          let (data, _) = try? await URLSession.shared.data(from: url) else { return nil }
    return (try? JSONDecoder().decode(Answer.self, from: data))?.song
  }

  /// Réduite avant d'être décodée : une extension a peu de mémoire.
  func cover() async -> UIImage? {
    guard let image, let url = URL(string: Self.api + image),
          let (data, _) = try? await URLSession.shared.data(from: url),
          let source = CGImageSourceCreateWithData(data as CFData, nil),
          let small = CGImageSourceCreateThumbnailAtIndex(source, 0, [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: Self.coverPixels,
          ] as CFDictionary) else { return nil }
    return UIImage(cgImage: small)
  }
}

/// Dernier morceau reçu, pour rester affiché sans réseau.
private struct SavedSong: Codable {
  let song: SongOfTheDay
  let cover: Data?

  var image: UIImage? { cover.flatMap(UIImage.init(data:)) }

  private static let file = URL.applicationSupportDirectory.appending(path: "song.json")

  static func load() -> SavedSong? {
    (try? Data(contentsOf: file)).flatMap { try? JSONDecoder().decode(SavedSong.self, from: $0) }
  }

  func save() {
    try? FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
    try? JSONEncoder().encode(self).write(to: Self.file)
  }
}

struct SongEntry: TimelineEntry {
  let date: Date
  var state = WidgetState()
  var song: SongOfTheDay?
  var cover: UIImage?
}

struct SongProvider: TimelineProvider {
  private static let hours: TimeInterval = 3 * 3600
  private static let retry: TimeInterval = 15 * 60

  func placeholder(in context: Context) -> SongEntry { SongEntry(date: .now) }

  func getSnapshot(in context: Context, completion: @escaping (SongEntry) -> Void) {
    Task { completion(await entry().0) }
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<SongEntry>) -> Void) {
    Task {
      let (entry, fresh) = await entry()
      let next = !fresh ? Date.now + Self.retry : min(parisMidnight(), Date.now + Self.hours)
      completion(Timeline(entries: [entry], policy: .after(next)))
    }
  }

  private func entry() async -> (SongEntry, fresh: Bool) {
    let last = SavedSong.load()
    guard let song = await SongOfTheDay.fetch() else {
      return (SongEntry(date: .now, state: .load(), song: last?.song, cover: last?.image), false)
    }
    let cover = last?.song.image == song.image && last?.image != nil ? last?.image : await song.cover()
    SavedSong(song: song, cover: cover?.jpegData(compressionQuality: 0.88)).save()
    return (SongEntry(date: .now, state: .load(), song: song, cover: cover), true)
  }

  /// Le morceau change à minuit, heure de Paris.
  private func parisMidnight() -> Date {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "Europe/Paris") ?? .current
    return calendar.nextDate(after: .now, matching: DateComponents(hour: 0, minute: 1), matchingPolicy: .nextTime) ?? .now + Self.hours
  }
}
