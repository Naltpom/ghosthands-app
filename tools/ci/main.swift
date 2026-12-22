import CoreText
import SwiftUI

let out = CommandLine.arguments[1]
CTFontManagerRegisterFontsForURL(URL(fileURLWithPath: CommandLine.arguments[2]) as CFURL, .process, nil)

func day(_ status: String, _ done: Bool, _ week: String, _ lit: Bool = true) -> Day {
  let json: [String: Any] = ["day": "2026-12-22", "count": lit ? "12" : "0", "unit": "jours d’affilée", "title": "12 jours", "status": status, "open": "/", "week": week, "done": done, "lit": lit, "letters": ["M", "J", "V", "S", "D", "L", "M"]]
  return try! JSONDecoder().decode(Day.self, from: JSONSerialization.data(withJSONObject: json))
}

@MainActor func shot(_ name: String, _ view: some View, _ w: CGFloat, _ h: CGFloat, _ bg: Color = .card) {
  let r = ImageRenderer(content: view.frame(width: w, height: h).background(bg).clipShape(RoundedRectangle(cornerRadius: 22)).environment(\.colorScheme, .dark))
  r.scale = 2
  if let png = r.uiImage?.pngData() { try! png.write(to: URL(fileURLWithPath: "\(out)/\(name).png")) } else { print("échec \(name)") }
}

Task { @MainActor in
  let state = WidgetState(texts: ["start": "Connectez-vous pour garder une série.", "song": "Morceau du jour", "play": "Jouer"],
    resume: Resume(title: "The Nutcracker - Russian Dance (Trepak), Op. 71", label: "Continuer", open: "/play/7"))
  let empty = WidgetState()
  let todo = day("Jouez 1 min", false, "ppfpppt"), done = day("Fait aujourd’hui", true, "mpfpppp"), lost = day("Jouez 1 min", false, "ppppmmt", false)
  shot("streak-empty", StreakView(state: empty, day: nil), 158, 158)
  shot("streak-todo", StreakView(state: state, day: todo), 158, 158)
  shot("streak-done", StreakView(state: state, day: done), 141, 141)
  shot("streak-lost", StreakView(state: state, day: lost), 170, 170)
  shot("week-empty", WeekView(state: empty, day: nil), 338, 158)
  shot("week-todo", WeekView(state: state, day: todo), 338, 158)
  shot("week-small", WeekView(state: state, day: done), 292, 141)
  shot("lock-line", StreakLine(state: state, day: todo), 160, 72, .gray)
  shot("song-empty", SongView(entry: SongEntry(date: .now)), 338, 158)
  let song = await SongOfTheDay.fetch()
  print("morceau", song?.title ?? "aucun")
  let demo = try! JSONDecoder().decode(SongOfTheDay.self, from: Data(#"{"title":"Autumn - Allegro (The Four Seasons)","subtitle":"Antonio Vivaldi","play":"/play/650","image":"/api/music/app/sheets/650/cover.jpg"}"#.utf8))
  let cover = await demo.cover()
  print("image", cover?.size ?? .zero)
  shot("song", SongView(entry: SongEntry(date: .now, state: state, song: demo, cover: cover)), 338, 158)
  shot("song-small", SongView(entry: SongEntry(date: .now, state: state, song: demo, cover: cover)), 292, 141)
  exit(0)
}
RunLoop.main.run()
