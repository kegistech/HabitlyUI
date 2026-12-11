import SwiftUI
import WidgetKit

// MARK: - Deep links (handled by src/services/deepLinks.ts in the app)

enum WidgetLinks {
  static let today = URL(string: "habitly://today")!
  static let paywall = URL(string: "habitly://subscription")!
}

// MARK: - What a widget shows

enum WidgetDisplay {
  /// Not signed in, or no snapshot yet.
  case openApp
  /// Not Pro: no habit data, tap opens the paywall.
  case locked
  /// Snapshot is from another day or time zone: never show it as today.
  case outOfDate
  /// Pro, no habits today.
  case noHabits(WidgetSnapshot)
  /// Pro, every habit done.
  case allDone(WidgetSnapshot)
  /// Pro, some habits still open.
  case progress(WidgetSnapshot)

  static func resolve(_ snapshot: WidgetSnapshot?, at date: Date) -> WidgetDisplay {
    guard let snapshot else { return .openApp }
    guard snapshot.isPro else { return .locked }
    guard snapshot.freshness(now: date) == .current else { return .outOfDate }
    if snapshot.totalCount == 0 { return .noHabits(snapshot) }
    if snapshot.completedCount >= snapshot.totalCount { return .allDone(snapshot) }
    return .progress(snapshot)
  }

  var url: URL {
    if case .locked = self { return WidgetLinks.paywall }
    return WidgetLinks.today
  }

  var theme: WidgetSnapshot.Theme? {
    switch self {
    case .noHabits(let s), .allDone(let s), .progress(let s): return s.theme
    default: return nil
    }
  }
}

// MARK: - Timeline

struct HabitlyEntry: TimelineEntry {
  let date: Date
  let snapshot: WidgetSnapshot?
  /// True for the widget gallery / placeholder: shows sample data instead of the user's.
  let isSample: Bool

  var display: WidgetDisplay {
    isSample ? .progress(snapshot ?? .sample) : WidgetDisplay.resolve(snapshot, at: date)
  }
}

struct HabitlyProvider: TimelineProvider {
  func placeholder(in context: Context) -> HabitlyEntry {
    HabitlyEntry(date: Date(), snapshot: .sample, isSample: true)
  }

  func getSnapshot(in context: Context, completion: @escaping (HabitlyEntry) -> Void) {
    if context.isPreview {
      completion(HabitlyEntry(date: Date(), snapshot: .sample, isSample: true))
    } else {
      completion(HabitlyEntry(date: Date(), snapshot: WidgetSnapshotStore.load(), isSample: false))
    }
  }

  /// One entry now and one at the next local midnight, so the widget switches to "out of date"
  /// exactly at midnight even if WidgetKit does not reload it. The app reloads the timeline
  /// whenever it writes a new snapshot.
  func getTimeline(in context: Context, completion: @escaping (Timeline<HabitlyEntry>) -> Void) {
    let now = Date()
    let snapshot = WidgetSnapshotStore.load()
    let midnight = WidgetSnapshot.nextMidnight(after: now)
    let entries = [
      HabitlyEntry(date: now, snapshot: snapshot, isSample: false),
      HabitlyEntry(date: midnight, snapshot: snapshot, isSample: false),
    ]
    completion(Timeline(entries: entries, policy: .after(midnight.addingTimeInterval(60))))
  }
}

// MARK: - Widget

struct HabitlyWidget: Widget {
  let kind = "HabitlyTodayWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: HabitlyProvider()) { entry in
      HabitlyWidgetView(entry: entry)
    }
    .configurationDisplayName(Text("widget_name"))
    .description(Text("widget_description"))
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}

@main
struct HabitlyWidgetBundle: WidgetBundle {
  var body: some Widget {
    HabitlyWidget()
    // Lock Screen widgets need iOS 16; on iOS 15 only the Home Screen widget is offered.
    if #available(iOS 16.0, *) {
      HabitlyLockScreenWidget()
    }
  }
}

// MARK: - Sample data (gallery, placeholder, previews)

extension WidgetSnapshot {
  static var sample: WidgetSnapshot {
    let today = Date()
    let calendar = Calendar.current
    let sunday = calendar.date(byAdding: .day, value: -(calendar.component(.weekday, from: today) - 1), to: today) ?? today
    let week = (0..<7).map { i -> WeekDay in
      let day = calendar.date(byAdding: .day, value: i, to: sunday) ?? today
      let status = i < 3 ? 2 : (i == 3 ? 1 : 0)
      return WeekDay(date: WidgetSnapshot.dayKey(for: day), completed: status == 2 ? 4 : (status == 1 ? 2 : 0), total: 4, status: status)
    }
    return WidgetSnapshot(
      version: WidgetSnapshot.supportedVersion,
      updatedAt: ISO8601DateFormatter().string(from: today),
      date: WidgetSnapshot.dayKey(for: today),
      utcOffsetMinutes: TimeZone.current.secondsFromGMT(for: today) / 60,
      isPro: true,
      completedCount: 2,
      totalCount: 5,
      currentStreak: 6,
      habits: [
        Habit(id: 1, name: "Drink water", icon: "check", color: "#00C9A7", status: "done"),
        Habit(id: 2, name: "Read 10 pages", icon: "activity", color: "#6366F1", status: "partial"),
        Habit(id: 3, name: "Meditate 5 minutes", icon: "activity", color: "#A78BFA", status: "pending"),
        Habit(id: 4, name: "Take a walk", icon: "check", color: "#F472B6", status: "done"),
        Habit(id: 5, name: "Plan tomorrow", icon: "activity", color: "#F59E0B", status: "pending"),
      ],
      weeklyProgress: week,
      theme: nil
    )
  }
}
