package com.kegistech.habitly.widget

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import java.util.TimeZone

/**
 * Stores and reads the widget snapshot written by the app (src/services/widgets/widgetSnapshot.ts).
 * Keep the field names and version in step with that file.
 *
 * Safety rules for widgets:
 *  - missing, unreadable or unknown-version data -> [load] returns null (show the signed-out / open-app state)
 *  - data from another local day, or written under a different UTC offset -> [Freshness.STALE]
 *    (never show yesterday's completions as today's)
 */
object WidgetSnapshotStore {
  const val PREFS_NAME = "habitly_widget"
  private const val KEY_SNAPSHOT = "snapshot"
  const val SUPPORTED_VERSION = 1
  /** Allow a little clock drift before treating an "updated in the future" snapshot as suspicious. */
  private const val FUTURE_TOLERANCE_MS = 5 * 60 * 1000L

  data class Habit(val id: Long, val name: String, val icon: String, val color: String, val status: String)
  data class WeekDay(val date: String, val completed: Int, val total: Int, val status: Int)
  data class Theme(
    val background: String,
    val card: String,
    val cardEnd: String,
    val textPrimary: String,
    val textSecondary: String,
    val success: String,
    val accent: String,
    val brandStart: String,
    val brandEnd: String,
  )

  data class Snapshot(
    val version: Int,
    val updatedAtMillis: Long?,
    val date: String,
    val utcOffsetMinutes: Int,
    val isPro: Boolean,
    val completedCount: Int,
    val totalCount: Int,
    val currentStreak: Int?,
    val habits: List<Habit>,
    val weeklyProgress: List<WeekDay>,
    val theme: Theme?,
  )

  enum class Freshness { CURRENT, STALE }

  /** Parses and checks a snapshot; returns null when it is not usable. */
  fun parse(json: String?): Snapshot? {
    if (json.isNullOrBlank()) return null
    return try {
      val o = JSONObject(json)
      val version = o.optInt("version", -1)
      val date = o.optString("date", "")
      if (version != SUPPORTED_VERSION || !DATE_REGEX.matches(date)) return null
      Snapshot(
        version = version,
        updatedAtMillis = parseIsoMillis(o.optString("updatedAt", "")),
        date = date,
        utcOffsetMinutes = o.optInt("utcOffsetMinutes", 0),
        isPro = o.optBoolean("isPro", false),
        completedCount = o.optInt("completedCount", 0).coerceAtLeast(0),
        totalCount = o.optInt("totalCount", 0).coerceAtLeast(0),
        currentStreak = if (o.isNull("currentStreak") || !o.has("currentStreak")) null else o.optInt("currentStreak", 0).coerceAtLeast(0),
        habits = parseHabits(o.optJSONArray("habits")),
        weeklyProgress = parseWeek(o.optJSONArray("weeklyProgress")),
        theme = o.optJSONObject("theme")?.let(::parseTheme),
      )
    } catch (e: Exception) {
      null
    }
  }

  fun save(context: Context, json: String) {
    prefs(context).edit().putString(KEY_SNAPSHOT, json).apply()
  }

  fun clear(context: Context) {
    prefs(context).edit().remove(KEY_SNAPSHOT).apply()
  }

  fun loadRaw(context: Context): String? = prefs(context).getString(KEY_SNAPSHOT, null)

  /** The stored snapshot, or null when there is none or it cannot be used. */
  fun load(context: Context): Snapshot? = parse(loadRaw(context))

  /** CURRENT only when the snapshot is for today's local date in the current time zone. */
  fun freshness(snapshot: Snapshot, nowMillis: Long = System.currentTimeMillis(), zone: TimeZone = TimeZone.getDefault()): Freshness {
    val today = localDayKey(nowMillis, zone)
    val offsetNow = zone.getOffset(nowMillis) / 60000
    val updated = snapshot.updatedAtMillis
    return when {
      snapshot.date != today -> Freshness.STALE
      snapshot.utcOffsetMinutes != offsetNow -> Freshness.STALE
      updated != null && updated - nowMillis > FUTURE_TOLERANCE_MS -> Freshness.STALE
      else -> Freshness.CURRENT
    }
  }

  fun localDayKey(millis: Long, zone: TimeZone = TimeZone.getDefault()): String {
    val c = Calendar.getInstance(zone).apply { timeInMillis = millis }
    return String.format(
      java.util.Locale.US,
      "%04d-%02d-%02d",
      c.get(Calendar.YEAR),
      c.get(Calendar.MONTH) + 1,
      c.get(Calendar.DAY_OF_MONTH),
    )
  }

  /** Start of the next local day (plus one second), for the midnight refresh alarm. */
  fun nextLocalMidnightMillis(nowMillis: Long = System.currentTimeMillis(), zone: TimeZone = TimeZone.getDefault()): Long {
    val c = Calendar.getInstance(zone).apply {
      timeInMillis = nowMillis
      add(Calendar.DAY_OF_MONTH, 1)
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 1)
      set(Calendar.MILLISECOND, 0)
    }
    return c.timeInMillis
  }

  private val DATE_REGEX = Regex("""^\d{4}-\d{2}-\d{2}$""")
  private val COLOR_REGEX = Regex("""^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$""")
  private const val FALLBACK_ACCENT = "#38BDF8"

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  private fun safeColor(value: String?, fallback: String = FALLBACK_ACCENT) =
    if (value != null && COLOR_REGEX.matches(value)) value else fallback

  private fun parseHabits(arr: JSONArray?): List<Habit> {
    if (arr == null) return emptyList()
    val out = ArrayList<Habit>(arr.length())
    for (i in 0 until arr.length()) {
      val h = arr.optJSONObject(i) ?: continue
      val status = h.optString("status", "pending")
      out.add(
        Habit(
          id = h.optLong("id", 0),
          name = h.optString("name", ""),
          icon = if (h.optString("icon") == "check") "check" else "activity",
          color = safeColor(h.optString("color", null)),
          status = if (status == "done" || status == "partial") status else "pending",
        ),
      )
    }
    return out
  }

  private fun parseWeek(arr: JSONArray?): List<WeekDay> {
    if (arr == null || arr.length() != 7) return emptyList()
    val out = ArrayList<WeekDay>(7)
    for (i in 0 until arr.length()) {
      val d = arr.optJSONObject(i) ?: return emptyList()
      val date = d.optString("date", "")
      if (!DATE_REGEX.matches(date)) return emptyList()
      val status = d.optInt("status", 0)
      out.add(
        WeekDay(
          date = date,
          completed = d.optInt("completed", 0).coerceAtLeast(0),
          total = d.optInt("total", 0).coerceAtLeast(0),
          status = if (status in 0..2) status else 0,
        ),
      )
    }
    return out
  }

  private fun parseTheme(t: JSONObject) = Theme(
    background = safeColor(t.optString("background", null), "#0F172A"),
    card = safeColor(t.optString("card", null), "#1E293B"),
    cardEnd = safeColor(t.optString("cardEnd", null), "#172033"),
    textPrimary = safeColor(t.optString("textPrimary", null), "#F8FAFC"),
    textSecondary = safeColor(t.optString("textSecondary", null), "#94A3B8"),
    success = safeColor(t.optString("success", null), "#4ADE80"),
    accent = safeColor(t.optString("accent", null), FALLBACK_ACCENT),
    brandStart = safeColor(t.optString("brandStart", null), "#00C9A7"),
    brandEnd = safeColor(t.optString("brandEnd", null), "#00D26A"),
  )

  /** Parses `2026-12-04T09:15:00.000Z` (JS `toISOString()`); null if it cannot. */
  private fun parseIsoMillis(value: String): Long? {
    if (value.isBlank()) return null
    return try {
      val f = java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", java.util.Locale.US)
      f.timeZone = TimeZone.getTimeZone("UTC")
      f.parse(value)?.time
    } catch (e: Exception) {
      null
    }
  }
}
