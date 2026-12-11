import Foundation

/// Widget snapshot written by the app (src/services/widgets/widgetSnapshot.ts) into the App Group.
/// Keep field names and `supportedVersion` in step with that file.
///
/// Add this file to BOTH targets: the app (HabitlyUI) and, later, the widget extension.
///
/// Safety rules for widgets:
///  - missing, unreadable or unknown-version data -> `WidgetSnapshotStore.load()` returns nil
///  - data from another local day, or written under a different UTC offset -> `.stale`
///    (never show yesterday's completions as today's)
struct WidgetSnapshot: Codable, Equatable {
  struct Habit: Codable, Equatable {
    let id: Int
    let name: String
    let icon: String    // "activity" | "check" (same icons as the Today card)
    let color: String   // "#RRGGBB"
    let status: String  // "done" | "partial" | "pending"
  }

  struct WeekDay: Codable, Equatable {
    let date: String    // "YYYY-MM-DD"
    let completed: Int
    let total: Int
    let status: Int     // 0 none, 1 some, 2 all
  }

  struct Theme: Codable, Equatable {
    let mode: String
    let background: String
    let card: String
    let cardEnd: String
    let textPrimary: String
    let textSecondary: String
    let success: String
    let accent: String
    let brandStart: String
    let brandEnd: String
  }

  let version: Int
  let updatedAt: String
  let date: String
  let utcOffsetMinutes: Int
  let isPro: Bool
  let completedCount: Int
  let totalCount: Int
  let currentStreak: Int?
  let habits: [Habit]
  let weeklyProgress: [WeekDay]
  let theme: Theme?

  enum Freshness { case current, stale }

  static let supportedVersion = 1
  private static let futureTolerance: TimeInterval = 5 * 60

  /// `.current` only when the snapshot is for today's local date in the current time zone.
  func freshness(now: Date = Date(), calendar: Calendar = .current) -> Freshness {
    let zone = calendar.timeZone
    if date != WidgetSnapshot.dayKey(for: now, calendar: calendar) { return .stale }
    if utcOffsetMinutes != zone.secondsFromGMT(for: now) / 60 { return .stale }
    if let updated = WidgetSnapshot.parseISO(updatedAt), updated.timeIntervalSince(now) > WidgetSnapshot.futureTolerance {
      return .stale
    }
    return .current
  }

  /// Basic checks so widgets never read a half-written or unknown snapshot.
  var isValid: Bool {
    version == WidgetSnapshot.supportedVersion
      && date.range(of: #"^\d{4}-\d{2}-\d{2}$"#, options: .regularExpression) != nil
      && completedCount >= 0 && totalCount >= 0
      && (weeklyProgress.isEmpty || weeklyProgress.count == 7)
  }

  static func dayKey(for date: Date, calendar: Calendar = .current) -> String {
    let c = calendar.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
  }

  /// Start of the next local day, for the widget timeline's midnight entry.
  static func nextMidnight(after date: Date = Date(), calendar: Calendar = .current) -> Date {
    let start = calendar.startOfDay(for: date)
    return calendar.date(byAdding: .day, value: 1, to: start) ?? date.addingTimeInterval(24 * 60 * 60)
  }

  static func parseISO(_ value: String) -> Date? {
    let f = ISO8601DateFormatter()
    f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return f.date(from: value)
  }

  static func decode(_ json: String) -> WidgetSnapshot? {
    guard let data = json.data(using: .utf8),
          let snapshot = try? JSONDecoder().decode(WidgetSnapshot.self, from: data),
          snapshot.isValid else { return nil }
    return snapshot
  }
}

/// Reads and writes the snapshot in the shared App Group.
enum WidgetSnapshotStore {
  static let appGroupId = "group.com.kegistech.habitly"
  static let snapshotKey = "widget_snapshot"

  /// nil when the App Group capability is missing (Xcode steps not done yet).
  static var defaults: UserDefaults? {
    guard FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroupId) != nil else { return nil }
    return UserDefaults(suiteName: appGroupId)
  }

  static func loadRaw() -> String? { defaults?.string(forKey: snapshotKey) }

  /// The stored snapshot, or nil when there is none or it cannot be used.
  static func load() -> WidgetSnapshot? { loadRaw().flatMap(WidgetSnapshot.decode) }
}
