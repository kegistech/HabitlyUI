import SwiftUI

/// Widget colours. Dark mode uses the app's Today palette (sent in the snapshot's `theme`,
/// with the same values as fallback). Light mode uses matching light tones of the same palette.
struct WidgetPalette {
  let backgroundTop: Color
  let backgroundBottom: Color
  let textPrimary: Color
  let textSecondary: Color
  let track: Color
  let success: Color
  let brandStart: Color
  let brandEnd: Color
  let accent: Color
  let streak: Color
  let gold: Color
  let border: Color

  static func resolve(_ scheme: ColorScheme, theme: WidgetSnapshot.Theme?) -> WidgetPalette {
    let brandStart = Color(hex: theme?.brandStart, fallback: "#00C9A7")
    let brandEnd = Color(hex: theme?.brandEnd, fallback: "#00D26A")
    if scheme == .dark {
      return WidgetPalette(
        backgroundTop: Color(hex: theme?.card, fallback: "#1E293B"),
        backgroundBottom: Color(hex: theme?.cardEnd, fallback: "#172033"),
        textPrimary: Color(hex: theme?.textPrimary, fallback: "#F8FAFC"),
        textSecondary: Color(hex: theme?.textSecondary, fallback: "#94A3B8"),
        track: Color(hex: "#334155", fallback: "#334155").opacity(0.7),
        success: Color(hex: theme?.success, fallback: "#4ADE80"),
        brandStart: brandStart,
        brandEnd: brandEnd,
        accent: Color(hex: theme?.accent, fallback: "#38BDF8"),
        streak: Color(hex: "#FBBF24", fallback: "#FBBF24"),
        gold: Color(hex: "#FFD700", fallback: "#FFD700"),
        border: Color(hex: "#94A3B8", fallback: "#94A3B8").opacity(0.12)
      )
    }
    // Light: slate text on near-white, darker status tones for readable contrast.
    return WidgetPalette(
      backgroundTop: Color(hex: "#FFFFFF", fallback: "#FFFFFF"),
      backgroundBottom: Color(hex: "#F1F5F9", fallback: "#F1F5F9"),
      textPrimary: Color(hex: "#0F172A", fallback: "#0F172A"),
      textSecondary: Color(hex: "#475569", fallback: "#475569"),
      track: Color(hex: "#0F172A", fallback: "#0F172A").opacity(0.08),
      success: Color(hex: "#16A34A", fallback: "#16A34A"),
      brandStart: brandStart,
      brandEnd: brandEnd,
      accent: Color(hex: "#0284C7", fallback: "#0284C7"),
      streak: Color(hex: "#D97706", fallback: "#D97706"),
      gold: Color(hex: "#CA8A04", fallback: "#CA8A04"),
      border: Color(hex: "#0F172A", fallback: "#0F172A").opacity(0.08)
    )
  }
}

extension Color {
  /// `#RGB` or `#RRGGBB`; anything else uses `fallback`.
  init(hex: String?, fallback: String) {
    let value = Color.parse(hex) ?? Color.parse(fallback) ?? (0.22, 0.74, 0.97)
    self.init(.sRGB, red: value.0, green: value.1, blue: value.2, opacity: 1)
  }

  private static func parse(_ hex: String?) -> (Double, Double, Double)? {
    guard var s = hex?.trimmingCharacters(in: .whitespaces), s.hasPrefix("#") else { return nil }
    s.removeFirst()
    if s.count == 3 { s = s.map { "\($0)\($0)" }.joined() }
    guard s.count == 6, let n = UInt32(s, radix: 16) else { return nil }
    return (Double((n >> 16) & 0xFF) / 255, Double((n >> 8) & 0xFF) / 255, Double(n & 0xFF) / 255)
  }
}
