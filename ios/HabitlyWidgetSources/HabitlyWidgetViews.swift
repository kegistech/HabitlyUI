import SwiftUI
import WidgetKit

/// Localized string from the widget's Localizable.xcstrings.
func L(_ key: String) -> String { NSLocalizedString(key, comment: "") }

// MARK: - Root

struct HabitlyWidgetView: View {
  let entry: HabitlyEntry
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var scheme

  var body: some View {
    let display = entry.display
    let palette = WidgetPalette.resolve(scheme, theme: display.theme)
    content(display, palette)
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      .widgetURL(display.url)
      .habitlyBackground(palette)
  }

  @ViewBuilder
  private func content(_ display: WidgetDisplay, _ p: WidgetPalette) -> some View {
    switch display {
    case .openApp:
      MessageView(symbol: "sparkles", tint: p.brandStart, title: L("open_to_start"), subtitle: nil, palette: p)
    case .locked:
      LockedView(palette: p, compact: family == .systemSmall)
    case .outOfDate:
      MessageView(symbol: "arrow.clockwise", tint: p.accent, title: L("open_to_update"), subtitle: nil, palette: p)
    case .noHabits:
      MessageView(symbol: "plus.circle.fill", tint: p.brandStart, title: L("add_first"), subtitle: nil, palette: p)
    case .allDone(let s), .progress(let s):
      switch family {
      case .systemMedium: MediumView(snapshot: s, date: entry.date, palette: p)
      case .systemLarge: LargeView(snapshot: s, date: entry.date, palette: p)
      default: SmallView(snapshot: s, palette: p)
      }
    }
  }
}

// MARK: - Sizes

private struct SmallView: View {
  let snapshot: WidgetSnapshot
  let palette: WidgetPalette

  var body: some View {
    let allDone = snapshot.isAllDone
    VStack(alignment: .leading, spacing: 6) {
      HStack(alignment: .top) {
        ProgressRing(snapshot: snapshot, palette: palette, size: 58, lineWidth: 7)
        Spacer(minLength: 4)
        StreakBadge(streak: snapshot.currentStreak, palette: palette)
      }
      Spacer(minLength: 0)
      if allDone {
        Text(L("all_done"))
          .font(.system(size: 14, weight: .heavy))
          .foregroundColor(palette.success)
          .lineLimit(2)
          .minimumScaleFactor(0.8)
      } else {
        Text(snapshot.doneText)
          .font(.system(size: 17, weight: .heavy))
          .foregroundColor(palette.textPrimary)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
        Text(L("today"))
          .font(.system(size: 12, weight: .semibold))
          .foregroundColor(palette.textSecondary)
          .lineLimit(1)
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(snapshot.accessibilitySummary)
  }
}

private struct MediumView: View {
  let snapshot: WidgetSnapshot
  let date: Date
  let palette: WidgetPalette

  var body: some View {
    let pending = snapshot.habits.filter { $0.status != "done" }
    HStack(alignment: .top, spacing: 14) {
      VStack(alignment: .leading, spacing: 6) {
        Text(WidgetFormat.headerDate(date))
          .font(.system(size: 12, weight: .bold))
          .foregroundColor(palette.textSecondary)
          .lineLimit(1)
          .minimumScaleFactor(0.8)
        ProgressRing(snapshot: snapshot, palette: palette, size: 56, lineWidth: 7)
        Spacer(minLength: 0)
        Text(snapshot.doneText)
          .font(.system(size: 15, weight: .heavy))
          .foregroundColor(palette.textPrimary)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
        StreakBadge(streak: snapshot.currentStreak, palette: palette)
      }
      .frame(width: 104, alignment: .leading)
      .accessibilityElement(children: .ignore)
      .accessibilityLabel(snapshot.accessibilitySummary)

      VStack(alignment: .leading, spacing: 7) {
        if snapshot.isAllDone {
          Spacer(minLength: 0)
          AllDoneBanner(palette: palette)
          Spacer(minLength: 0)
        } else {
          SectionLabel(text: L("up_next"), palette: palette)
          ForEach(pending.prefix(3), id: \.id) { habit in
            HabitRow(habit: habit, palette: palette)
          }
          if pending.count > 3 {
            MoreLabel(count: pending.count - 3, palette: palette)
          }
          Spacer(minLength: 0)
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
    }
  }
}

private struct LargeView: View {
  let snapshot: WidgetSnapshot
  let date: Date
  let palette: WidgetPalette

  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      HStack(alignment: .firstTextBaseline) {
        VStack(alignment: .leading, spacing: 2) {
          Text(L("today"))
            .font(.system(size: 20, weight: .black))
            .foregroundColor(palette.textPrimary)
          Text(WidgetFormat.headerDate(date))
            .font(.system(size: 12, weight: .semibold))
            .foregroundColor(palette.textSecondary)
            .lineLimit(1)
        }
        Spacer(minLength: 4)
        StreakBadge(streak: snapshot.currentStreak, palette: palette)
      }

      VStack(alignment: .leading, spacing: 6) {
        HStack {
          Text(snapshot.isAllDone ? L("all_done") : snapshot.doneText)
            .font(.system(size: 14, weight: .heavy))
            .foregroundColor(snapshot.isAllDone ? palette.success : palette.textPrimary)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
          Spacer(minLength: 4)
          Text(WidgetFormat.percent(snapshot.progress))
            .font(.system(size: 12, weight: .bold))
            .foregroundColor(palette.textSecondary)
        }
        ProgressBar(progress: snapshot.progress, done: snapshot.isAllDone, palette: palette)
      }
      .accessibilityElement(children: .ignore)
      .accessibilityLabel(snapshot.accessibilitySummary)

      VStack(alignment: .leading, spacing: 7) {
        ForEach(snapshot.habits.prefix(6), id: \.id) { habit in
          HabitRow(habit: habit, palette: palette)
        }
        if snapshot.habits.count > 6 {
          MoreLabel(count: snapshot.habits.count - 6, palette: palette)
        }
      }

      Spacer(minLength: 0)

      if !snapshot.weeklyProgress.isEmpty {
        SectionLabel(text: L("this_week"), palette: palette)
        WeekStrip(days: snapshot.weeklyProgress, today: snapshot.date, palette: palette)
      }
    }
  }
}

// MARK: - States

private struct LockedView: View {
  let palette: WidgetPalette
  let compact: Bool

  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      ZStack {
        Circle().fill(palette.gold.opacity(0.16))
        Image(systemName: "lock.fill")
          .font(.system(size: 18, weight: .bold))
          .foregroundColor(palette.gold)
      }
      .frame(width: 40, height: 40)
      Spacer(minLength: 0)
      Text(L("pro_required"))
        .font(.system(size: compact ? 15 : 17, weight: .heavy))
        .foregroundColor(palette.textPrimary)
        .lineLimit(2)
        .minimumScaleFactor(0.8)
      Text(L("tap_to_upgrade"))
        .font(.system(size: 11, weight: .bold))
        .foregroundColor(palette.gold)
        .lineLimit(1)
        .minimumScaleFactor(0.8)
        .padding(.horizontal, 10)
        .padding(.vertical, 4)
        .background(Capsule().fill(palette.gold.opacity(0.14)))
    }
    .accessibilityElement(children: .combine)
  }
}

private struct MessageView: View {
  let symbol: String
  let tint: Color
  let title: String
  let subtitle: String?
  let palette: WidgetPalette

  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      ZStack {
        Circle().fill(tint.opacity(0.18))
        Image(systemName: symbol)
          .font(.system(size: 18, weight: .bold))
          .foregroundColor(tint)
      }
      .frame(width: 40, height: 40)
      Spacer(minLength: 0)
      Text(title)
        .font(.system(size: 15, weight: .heavy))
        .foregroundColor(palette.textPrimary)
        .lineLimit(3)
        .minimumScaleFactor(0.8)
      if let subtitle {
        Text(subtitle)
          .font(.system(size: 12, weight: .semibold))
          .foregroundColor(palette.textSecondary)
          .lineLimit(2)
      }
    }
    .accessibilityElement(children: .combine)
  }
}

private struct AllDoneBanner: View {
  let palette: WidgetPalette

  var body: some View {
    HStack(spacing: 8) {
      Image(systemName: "checkmark.seal.fill")
        .font(.system(size: 20, weight: .bold))
        .foregroundColor(palette.success)
      Text(L("all_done"))
        .font(.system(size: 15, weight: .heavy))
        .foregroundColor(palette.textPrimary)
        .lineLimit(2)
        .minimumScaleFactor(0.8)
    }
    .accessibilityElement(children: .combine)
  }
}

// MARK: - Building blocks

private struct ProgressRing: View {
  let snapshot: WidgetSnapshot
  let palette: WidgetPalette
  let size: CGFloat
  let lineWidth: CGFloat

  var body: some View {
    let done = snapshot.isAllDone
    ZStack {
      Circle().stroke(palette.track, lineWidth: lineWidth)
      Circle()
        .trim(from: 0, to: CGFloat(max(snapshot.progress, 0.001)))
        .stroke(
          done
            ? AnyShapeStyle(palette.success)
            : AnyShapeStyle(AngularGradient(gradient: Gradient(colors: [palette.brandStart, palette.brandEnd, palette.brandStart]), center: .center)),
          style: StrokeStyle(lineWidth: lineWidth, lineCap: .round)
        )
        .rotationEffect(.degrees(-90))
      if done {
        Image(systemName: "checkmark")
          .font(.system(size: size * 0.32, weight: .heavy))
          .foregroundColor(palette.success)
      } else {
        Text(WidgetFormat.percent(snapshot.progress))
          .font(.system(size: size * 0.24, weight: .heavy))
          .foregroundColor(palette.textPrimary)
          .minimumScaleFactor(0.6)
          .lineLimit(1)
          .padding(lineWidth)
      }
    }
    .frame(width: size, height: size)
  }
}

private struct ProgressBar: View {
  let progress: Double
  let done: Bool
  let palette: WidgetPalette

  var body: some View {
    GeometryReader { geo in
      ZStack(alignment: .leading) {
        Capsule().fill(palette.track)
        Capsule()
          .fill(done
            ? AnyShapeStyle(palette.success)
            : AnyShapeStyle(LinearGradient(gradient: Gradient(colors: [palette.brandStart, palette.brandEnd]), startPoint: .leading, endPoint: .trailing)))
          .frame(width: max(geo.size.width * CGFloat(progress), progress > 0 ? 6 : 0))
      }
    }
    .frame(height: 6)
  }
}

private struct StreakBadge: View {
  let streak: Int?
  let palette: WidgetPalette

  var body: some View {
    if let streak {
      HStack(spacing: 3) {
        Image(systemName: "flame.fill")
          .font(.system(size: 12, weight: .bold))
        Text("\(streak)")
          .font(.system(size: 13, weight: .heavy))
          .lineLimit(1)
      }
      .foregroundColor(palette.streak)
      .padding(.horizontal, 8)
      .padding(.vertical, 3)
      .background(Capsule().fill(palette.streak.opacity(0.16)))
      .accessibilityElement(children: .ignore)
      .accessibilityLabel(String(format: L("a11y_streak"), streak))
    }
  }
}

private struct HabitRow: View {
  let habit: WidgetSnapshot.Habit
  let palette: WidgetPalette

  var body: some View {
    let color = Color(hex: habit.color, fallback: "#38BDF8")
    HStack(spacing: 8) {
      Image(systemName: statusSymbol)
        .font(.system(size: 15, weight: .bold))
        .foregroundColor(habit.status == "done" ? palette.success : color)
        .frame(width: 18)
      Text(habit.name)
        .font(.system(size: 14, weight: .semibold))
        .strikethrough(habit.status == "done", color: palette.textSecondary.opacity(0.6))
        .foregroundColor(habit.status == "done" ? palette.textSecondary : palette.textPrimary)
        .lineLimit(1)
        .truncationMode(.tail)
      Spacer(minLength: 0)
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(habit.name), \(statusLabel)")
  }

  private var statusSymbol: String {
    switch habit.status {
    case "done": return "checkmark.circle.fill"
    case "partial": return "circle.lefthalf.fill"
    default: return "circle"
    }
  }

  private var statusLabel: String {
    switch habit.status {
    case "done": return L("status_done")
    case "partial": return L("status_partial")
    default: return L("status_pending")
    }
  }
}

private struct WeekStrip: View {
  let days: [WidgetSnapshot.WeekDay]
  let today: String
  let palette: WidgetPalette

  var body: some View {
    HStack(spacing: 0) {
      ForEach(days, id: \.date) { day in
        VStack(spacing: 4) {
          ZStack {
            Circle().fill(fill(for: day))
            if day.status == 2 {
              Image(systemName: "checkmark")
                .font(.system(size: 9, weight: .heavy))
                .foregroundColor(palette.backgroundTop)
            }
          }
          .frame(width: 18, height: 18)
          .overlay(Circle().stroke(day.date == today ? palette.brandStart : .clear, lineWidth: 2).padding(-3))
          Text(WidgetFormat.weekdayLetter(day.date))
            .font(.system(size: 10, weight: day.date == today ? .heavy : .semibold))
            .foregroundColor(day.date == today ? palette.textPrimary : palette.textSecondary)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(WidgetFormat.weekdayName(day.date) + ", " + String(format: L("a11y_progress"), day.completed, day.total))
      }
    }
  }

  private func fill(for day: WidgetSnapshot.WeekDay) -> Color {
    switch day.status {
    case 2: return palette.success
    case 1: return palette.success.opacity(0.4)
    default: return palette.track
    }
  }
}

private struct SectionLabel: View {
  let text: String
  let palette: WidgetPalette

  var body: some View {
    Text(text.uppercased())
      .font(.system(size: 10, weight: .bold))
      .kerning(1.2)
      .foregroundColor(palette.textSecondary.opacity(0.8))
      .lineLimit(1)
  }
}

private struct MoreLabel: View {
  let count: Int
  let palette: WidgetPalette

  var body: some View {
    Text(String(format: L("more_format"), count))
      .font(.system(size: 12, weight: .bold))
      .foregroundColor(palette.textSecondary)
      .lineLimit(1)
  }
}

// MARK: - Helpers

extension WidgetSnapshot {
  var progress: Double { totalCount > 0 ? min(1, Double(completedCount) / Double(totalCount)) : 0 }
  var isAllDone: Bool { totalCount > 0 && completedCount >= totalCount }
  var doneText: String { String(format: L("done_format"), completedCount, totalCount) }
  var accessibilitySummary: String {
    var parts = [String(format: L("a11y_progress"), completedCount, totalCount)]
    if let streak = currentStreak { parts.append(String(format: L("a11y_streak"), streak)) }
    return parts.joined(separator: ", ")
  }
}

enum WidgetFormat {
  private static let dayParser: DateFormatter = {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    return f
  }()

  static func headerDate(_ date: Date) -> String {
    let f = DateFormatter()
    f.setLocalizedDateFormatFromTemplate("EEEMMMd")
    return f.string(from: date)
  }

  static func percent(_ value: Double) -> String {
    let f = NumberFormatter()
    f.numberStyle = .percent
    f.maximumFractionDigits = 0
    return f.string(from: NSNumber(value: value)) ?? "\(Int(value * 100))%"
  }

  static func weekdayLetter(_ key: String) -> String {
    guard let d = dayParser.date(from: key) else { return "" }
    let cal = Calendar.current
    return cal.veryShortWeekdaySymbols[cal.component(.weekday, from: d) - 1]
  }

  static func weekdayName(_ key: String) -> String {
    guard let d = dayParser.date(from: key) else { return key }
    let cal = Calendar.current
    return cal.weekdaySymbols[cal.component(.weekday, from: d) - 1]
  }
}

// MARK: - Background (gated: containerBackground is iOS 17+)

extension View {
  @ViewBuilder
  func habitlyBackground(_ palette: WidgetPalette) -> some View {
    let gradient = LinearGradient(
      gradient: Gradient(colors: [palette.backgroundTop, palette.backgroundBottom]),
      startPoint: .topLeading,
      endPoint: .bottomTrailing
    )
    if #available(iOS 17.0, *) {
      containerBackground(for: .widget) { gradient }
    } else {
      padding(14).background(gradient)
    }
  }
}

// MARK: - Previews

#if DEBUG
struct HabitlyWidget_Previews: PreviewProvider {
  static func entry(_ snapshot: WidgetSnapshot?) -> HabitlyEntry {
    HabitlyEntry(date: Date(), snapshot: snapshot, isSample: false)
  }

  static var previews: some View {
    let sample = WidgetSnapshot.sample
    Group {
      HabitlyWidgetView(entry: entry(sample)).previewContext(WidgetPreviewContext(family: .systemSmall))
      HabitlyWidgetView(entry: entry(sample)).previewContext(WidgetPreviewContext(family: .systemMedium))
      HabitlyWidgetView(entry: entry(sample)).previewContext(WidgetPreviewContext(family: .systemLarge))
        .environment(\.colorScheme, .light)
      HabitlyWidgetView(entry: entry(nil)).previewContext(WidgetPreviewContext(family: .systemSmall))
    }
  }
}
#endif
