import SwiftUI
import WidgetKit

extension Color {
  init(hex: UInt32) {
    self.init(red: Double(hex >> 16 & 0xFF) / 255, green: Double(hex >> 8 & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
  }
  static let card = Color(hex: 0x161D30)
  static let highway = Color(hex: 0x0A0F1B)
  static let ink = Color(hex: 0x0D1220)
  static let light = Color(hex: 0xEEF1F8)
  static let strong = Color(hex: 0xF8FAFC)
  static let mute = Color(hex: 0xA9B4CC)
  static let streak = Color(hex: 0xFBBF24)
  static let frozen = Color(hex: 0x38BDF8)
  static let done = Color(hex: 0x6EE7B7)
  static let missed = Color(hex: 0x2A3550)
}

private func title(_ size: CGFloat) -> Font { .custom("BricolageGrotesque-96ptExtraBold", size: size) }

private struct Flame: View {
  let lit: Bool
  var size: CGFloat = 20
  var body: some View {
    Image(systemName: "flame.fill").font(.system(size: size)).foregroundStyle(lit ? Color.streak : .mute).accessibilityHidden(true)
  }
}

private struct Pill: View {
  let label: String
  var body: some View {
    Text(label).font(.system(size: 15, weight: .bold)).foregroundStyle(Color.ink).lineLimit(1)
      .padding(.horizontal, 18).padding(.vertical, 9).background(Color.light, in: Capsule())
  }
}

struct StreakView: View {
  let state: WidgetState
  let day: Day?

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      HStack(spacing: 6) {
        Flame(lit: day?.lit ?? true)
        Text(day?.unit ?? "Ghost Hands").font(.system(size: 13)).foregroundStyle(Color.mute).lineLimit(1).minimumScaleFactor(0.8)
      }
      Spacer(minLength: 4)
      if let day {
        Text(day.count).font(title(56)).foregroundStyle(Color.strong).lineLimit(1).minimumScaleFactor(0.5)
        Spacer(minLength: 4)
      }
      Text(day?.status ?? state.start).font(.system(size: 14, weight: .semibold))
        .foregroundStyle(day?.done == true ? Color.done : .streak).lineLimit(3).minimumScaleFactor(0.8)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    .padding(16)
  }
}

struct StreakCircle: View {
  let day: Day?
  var body: some View {
    ZStack {
      AccessoryWidgetBackground()
      VStack(spacing: 0) {
        Image(systemName: day?.done == true ? "checkmark" : "flame.fill").font(.system(size: 14, weight: .bold))
        Text(day?.count ?? "0").font(.system(size: 22, weight: .bold)).minimumScaleFactor(0.6).lineLimit(1)
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(day.map { "\($0.title), \($0.status)" } ?? "Ghost Hands")
  }
}

struct StreakLine: View {
  let state: WidgetState
  let day: Day?
  var body: some View {
    VStack(alignment: .leading, spacing: 1) {
      Label(day?.title ?? "Ghost Hands", systemImage: "flame.fill").font(.headline).lineLimit(1)
      Text(day?.status ?? state.start).font(.subheadline).lineLimit(2)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

private struct Dot: View {
  let kind: Character
  var body: some View {
    Group {
      switch kind {
      case "p": Circle().fill(Color.streak)
      case "f": Circle().fill(Color.frozen)
      case "t": Circle().strokeBorder(Color.streak, lineWidth: 2)
      default: Circle().fill(Color.missed)
      }
    }
    .frame(width: 26, height: 26)
  }
}

struct WeekView: View {
  let state: WidgetState
  let day: Day?

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      HStack(spacing: 8) {
        Flame(lit: day?.lit ?? true)
        Text(day?.title ?? "Ghost Hands").font(title(24)).foregroundStyle(Color.strong).lineLimit(1).minimumScaleFactor(0.7)
        Spacer(minLength: 8)
        if let day {
          Text(day.status).font(.system(size: 13, weight: .semibold)).foregroundStyle(day.done ? Color.done : .streak).lineLimit(1)
        }
      }
      Spacer(minLength: 6)
      if let day {
        HStack(spacing: 0) {
          ForEach(Array(zip(Array(day.week), day.letters).enumerated()), id: \.offset) { _, item in
            VStack(spacing: 2) {
              Dot(kind: item.0)
              Text(item.1).font(.system(size: 11)).foregroundStyle(Color.mute)
            }
            .frame(maxWidth: .infinity)
          }
        }
        .accessibilityHidden(true)
        Spacer(minLength: 6)
      }
      HStack(spacing: 12) {
        Text(state.resume?.title ?? state.start).font(.system(size: 14)).foregroundStyle(Color.light).lineLimit(2).minimumScaleFactor(0.9)
        Spacer(minLength: 0)
        Link(destination: appLink(state.resume?.open ?? "/library")) { Pill(label: state.resume?.label ?? state.play) }
      }
    }
    .padding(.horizontal, 16).padding(.vertical, 13)
  }
}

struct SongView: View {
  let entry: SongEntry

  var body: some View {
    GeometryReader { box in
      HStack(spacing: 0) {
        cover.frame(width: box.size.height, height: box.size.height).clipped().accessibilityHidden(true)
        VStack(alignment: .leading, spacing: 2) {
          Text(entry.state.texts["song"] ?? String(localized: "Song of the day")).font(.system(size: 12)).foregroundStyle(Color.mute)
          Text(entry.song?.title ?? "Ghost Hands").font(title(19)).foregroundStyle(Color.strong).lineLimit(2).minimumScaleFactor(0.8)
          Text(entry.song?.subtitle ?? "").font(.system(size: 13)).foregroundStyle(Color.mute).lineLimit(1)
          Spacer(minLength: 4)
          Pill(label: entry.state.play)
        }
        .padding(.horizontal, 14).padding(.vertical, 14)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
      }
    }
  }

  @ViewBuilder private var cover: some View {
    if let image = entry.cover {
      Image(uiImage: image).resizable().scaledToFill()
    } else {
      Notes()
    }
  }
}

/// Notes qui tombent dans les couloirs du jeu, à la place d'une image de morceau.
private struct Notes: View {
  private static let notes: [(lane: CGFloat, y: CGFloat, color: UInt32)] = [
    (0, 0.09, 0x38BDF8), (2, 0.16, 0xA78BFA), (1, 0.28, 0xFBBF24), (3, 0.37, 0xFB7185), (0, 0.47, 0x38BDF8),
    (1, 0.58, 0xFBBF24), (2, 0.58, 0xA78BFA), (3, 0.70, 0xFB7185), (0, 0.86, 0x38BDF8),
  ]

  var body: some View {
    Canvas { context, size in
      let lane = size.width / 4
      for note in Self.notes {
        let bar = CGRect(x: note.lane * lane + 4, y: note.y * size.height, width: lane - 8, height: 9)
        context.fill(Path(roundedRect: bar, cornerRadius: 4.5), with: .color(Color(hex: note.color)))
      }
      context.fill(Path(CGRect(x: 0, y: size.height * 0.79, width: size.width, height: 2)), with: .color(.light))
    }
    .background(Color.highway)
  }
}
