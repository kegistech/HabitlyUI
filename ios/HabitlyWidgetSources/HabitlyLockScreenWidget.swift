import SwiftUI
import WidgetKit

// Lock Screen widgets (iOS 16+). The whole file is gated with @available, and the widget is only
// added to the bundle on iOS 16+, so iOS 15.1 keeps working with the Home Screen widget only.
//
// Design for the Lock Screen: the system draws these in a single tint (monochrome / vibrant),
// so nothing relies on colour. Important parts use `.widgetAccentable()`, text is kept very short,
// and habit names are `.privacySensitive()` (hidden when the phone is locked if the user chose
// to hide sensitive data).

@available(iOS 16.0, *)
struct HabitlyLockScreenWidget: Widget {
  let kind = "HabitlyLockScreenWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: HabitlyProvider()) { entry in
      HabitlyLockScreenView(entry: entry)
    }
    .configurationDisplayName(Text("lock_widget_name"))
    .description(Text("lock_widget_description"))
    .supportedFamilies([.accessoryCircular, .accessoryRectangular, .accessoryInline])
  }
}

@available(iOS 16.0, *)
struct HabitlyLockScreenView: View {
  let entry: HabitlyEntry
  @Environment(\.widgetFamily) private var family

  var body: some View {
    let display = entry.display
    content(display)
      .widgetURL(display.url)
      .lockScreenBackground()
  }

  @ViewBuilder
  private func content(_ display: WidgetDisplay) -> some View {
    switch family {
    case .accessoryCircular: LockCircularView(display: display)
    case .accessoryRectangular: LockRectangularView(display: display)
    default: LockInlineView(display: display)
    }
  }
}

// MARK: - Circular: progress ring with "completed/total"

@available(iOS 16.0, *)
private struct LockCircularView: View {
  let display: WidgetDisplay

  var body: some View {
    switch display {
    case .progress(let s), .allDone(let s):
      Gauge(value: s.progress) {
        Text(L("today"))
      } currentValueLabel: {
        if s.isAllDone {
          Image(systemName: "checkmark")
            .font(.system(size: 16, weight: .heavy))
        } else {
          Text(verbatim: "\(s.completedCount)/\(s.totalCount)")
            .font(.system(size: 14, weight: .bold))
            .minimumScaleFactor(0.5)
            .lineLimit(1)
        }
      }
      .gaugeStyle(.accessoryCircularCapacity)
      .widgetAccentable()
      .accessibilityElement(children: .ignore)
      .accessibilityLabel(s.accessibilitySummary)
    case .locked:
      LockCircleIcon(symbol: "lock.fill", caption: L("pro_short"), accessibility: L("pro_required"))
    case .noHabits:
      LockCircleIcon(symbol: "plus", caption: nil, accessibility: L("add_habit_short"))
    case .openApp, .outOfDate:
      LockCircleIcon(symbol: "arrow.clockwise", caption: nil, accessibility: L("open_app_short"))
    }
  }
}

@available(iOS 16.0, *)
private struct LockCircleIcon: View {
  let symbol: String
  let caption: String?
  let accessibility: String

  var body: some View {
    ZStack {
      AccessoryWidgetBackground()
      VStack(spacing: 1) {
        Image(systemName: symbol)
          .font(.system(size: caption == nil ? 20 : 16, weight: .bold))
          .widgetAccentable()
        if let caption {
          Text(caption)
            .font(.system(size: 11, weight: .bold))
            .lineLimit(1)
            .minimumScaleFactor(0.6)
        }
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(accessibility)
  }
}

// MARK: - Rectangular: next pending habit and progress

@available(iOS 16.0, *)
private struct LockRectangularView: View {
  let display: WidgetDisplay

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      switch display {
      case .progress(let s):
        Text(L("up_next"))
          .font(.system(size: 12, weight: .semibold))
          .foregroundStyle(.secondary)
          .lineLimit(1)
        if let next = s.habits.first(where: { $0.status != "done" }) {
          Text(next.name)
            .font(.system(size: 15, weight: .bold))
            .lineLimit(1)
            .privacySensitive()
            .widgetAccentable()
        }
        ProgressLine(snapshot: s)
      case .allDone(let s):
        Label {
          Text(L("all_done_short")).lineLimit(1)
        } icon: {
          Image(systemName: "checkmark.circle.fill")
        }
        .font(.system(size: 15, weight: .bold))
        .widgetAccentable()
        ProgressLine(snapshot: s)
      case .locked:
        Label {
          Text(L("pro_required")).lineLimit(1).minimumScaleFactor(0.8)
        } icon: {
          Image(systemName: "lock.fill")
        }
        .font(.system(size: 15, weight: .bold))
        .widgetAccentable()
        Text(L("tap_to_upgrade"))
          .font(.system(size: 12, weight: .semibold))
          .foregroundStyle(.secondary)
          .lineLimit(1)
      case .noHabits:
        Label(L("add_habit_short"), systemImage: "plus.circle")
          .font(.system(size: 15, weight: .bold))
          .lineLimit(1)
          .widgetAccentable()
      case .openApp, .outOfDate:
        Label(L("open_app_short"), systemImage: "arrow.clockwise")
          .font(.system(size: 15, weight: .bold))
          .lineLimit(1)
          .widgetAccentable()
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

@available(iOS 16.0, *)
private struct ProgressLine: View {
  let snapshot: WidgetSnapshot

  var body: some View {
    Gauge(value: snapshot.progress) {
      Text(snapshot.doneText)
    } currentValueLabel: {
      Text(verbatim: "\(snapshot.completedCount)/\(snapshot.totalCount)")
    }
    .gaugeStyle(.accessoryLinearCapacity)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(snapshot.accessibilitySummary)
  }
}

// MARK: - Inline: streak and remaining habit count

@available(iOS 16.0, *)
private struct LockInlineView: View {
  let display: WidgetDisplay

  var body: some View {
    switch display {
    case .progress(let s):
      line(streak: s.currentStreak, rest: String(format: L("left_format"), max(0, s.totalCount - s.completedCount)))
    case .allDone(let s):
      line(streak: s.currentStreak, rest: L("all_done_short"))
    case .locked:
      Text(Image(systemName: "lock.fill")) + Text(verbatim: " " + L("pro_required"))
    case .noHabits:
      Text(verbatim: L("add_habit_short"))
    case .openApp, .outOfDate:
      Text(verbatim: L("open_app_short"))
    }
  }

  /// "🔥 7 · 2 left" (the streak part is left out when it is unknown).
  private func line(streak: Int?, rest: String) -> Text {
    guard let streak else { return Text(verbatim: rest) }
    return Text(Image(systemName: "flame.fill")) + Text(verbatim: " \(streak) · \(rest)")
  }
}

// MARK: - Background (iOS 17 requires containerBackground; the Lock Screen draws its own)

extension View {
  @ViewBuilder
  func lockScreenBackground() -> some View {
    if #available(iOS 17.0, *) {
      containerBackground(for: .widget) { Color.clear }
    } else {
      self
    }
  }
}

// MARK: - Previews

#if DEBUG
@available(iOS 16.0, *)
struct HabitlyLockScreen_Previews: PreviewProvider {
  static var previews: some View {
    let entry = HabitlyEntry(date: Date(), snapshot: .sample, isSample: false)
    Group {
      HabitlyLockScreenView(entry: entry).previewContext(WidgetPreviewContext(family: .accessoryCircular))
      HabitlyLockScreenView(entry: entry).previewContext(WidgetPreviewContext(family: .accessoryRectangular))
      HabitlyLockScreenView(entry: entry).previewContext(WidgetPreviewContext(family: .accessoryInline))
    }
  }
}
#endif
