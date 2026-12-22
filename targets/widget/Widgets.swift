import SwiftUI
import WidgetKit

struct DayEntry: TimelineEntry {
  let date: Date
  let state: WidgetState
}

/// Une entrée par jour déjà calculé : la série passe à minuit sans réveiller l'app, qui recharge tout quand elle change.
struct DayProvider: TimelineProvider {
  func placeholder(in context: Context) -> DayEntry { DayEntry(date: .now, state: WidgetState()) }

  func getSnapshot(in context: Context, completion: @escaping (DayEntry) -> Void) {
    completion(DayEntry(date: .now, state: .load()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<DayEntry>) -> Void) {
    let state = WidgetState.load()
    let today = Calendar.current.startOfDay(for: .now)
    let midnights = (1..<max(state.days.count, 2)).compactMap { Calendar.current.date(byAdding: .day, value: $0, to: today) }
    completion(Timeline(entries: ([.now] + midnights).map { DayEntry(date: $0, state: state) }, policy: .atEnd))
  }
}

struct StreakWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "streak", provider: DayProvider()) { StreakFamily(entry: $0) }
      .configurationDisplayName("Streak")
      .description("Your day streak, and whether today is done.")
      .supportedFamilies([.systemSmall, .accessoryCircular, .accessoryRectangular, .accessoryInline])
      .contentMarginsDisabled()
  }
}

private struct StreakFamily: View {
  @Environment(\.widgetFamily) private var family
  let entry: DayEntry

  var body: some View {
    let day = entry.state.day(at: entry.date)
    Group {
      switch family {
      case .accessoryCircular: StreakCircle(day: day)
      case .accessoryRectangular: StreakLine(state: entry.state, day: day)
      case .accessoryInline: Label(day.map { "\($0.title) · \($0.status)" } ?? "Ghost Hands", systemImage: "flame.fill")
      default: StreakView(state: entry.state, day: day)
      }
    }
    .widgetURL(appLink(day?.open ?? "/"))
    .containerBackground(Color.card, for: .widget)
  }
}

struct WeekWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "week", provider: DayProvider()) { entry in
      let day = entry.state.day(at: entry.date)
      WeekView(state: entry.state, day: day)
        .widgetURL(appLink(day == nil ? "/" : "/progress"))
        .containerBackground(Color.card, for: .widget)
    }
    .configurationDisplayName("My week")
    .description("Your week of practice, and your last song.")
    .supportedFamilies([.systemMedium])
    .contentMarginsDisabled()
  }
}

struct SongWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "song", provider: SongProvider()) { entry in
      SongView(entry: entry)
        .widgetURL(appLink(entry.song?.play ?? "/library"))
        .containerBackground(Color.card, for: .widget)
    }
    .configurationDisplayName("Song of the day")
    .description("A new song to play every day.")
    .supportedFamilies([.systemMedium])
    .contentMarginsDisabled()
  }
}

@main
struct GhostHandsWidgets: WidgetBundle {
  var body: some Widget {
    StreakWidget()
    SongWidget()
    WeekWidget()
  }
}
