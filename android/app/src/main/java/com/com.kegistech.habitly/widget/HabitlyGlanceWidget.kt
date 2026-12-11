package com.kegistech.habitly.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.LocalAppWidgetOptions
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.currentState
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxHeight
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.semantics.contentDescription
import androidx.glance.semantics.semantics
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextDecoration
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.kegistech.habitly.MainActivity
import com.kegistech.habitly.R
import com.kegistech.habitly.widget.WidgetSnapshotStore.Habit
import com.kegistech.habitly.widget.WidgetSnapshotStore.Snapshot
import com.kegistech.habitly.widget.WidgetSnapshotStore.WeekDay
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import androidx.glance.color.ColorProvider as DayNight

/**
 * Habitly "Today" home screen widget (Jetpack Glance). Same content, states and taps as the iOS
 * widget. One widget class serves the small, medium and large receivers: the layout follows the
 * widget's current size, so users can resize freely and the layout switches as it grows/shrinks.
 *
 * It only reads the snapshot written by the app (WidgetSnapshotStore). It never calls the API and
 * never computes streaks or progress itself.
 */
class HabitlyGlanceWidget : GlanceAppWidget() {

  /** Exact: recompose for each real size the launcher reports (portrait / landscape, resizing). */
  override val sizeMode: SizeMode = SizeMode.Exact

  override suspend fun provideGlance(context: Context, id: GlanceId) {
    provideContent {
      // WidgetUpdater bumps TICK whenever the snapshot changes, at midnight, or on a time zone
      // change, which makes a running session recompose and re-read the snapshot.
      val tick = currentState(TICK) ?: 0L
      val snapshot = remember(tick) { WidgetSnapshotStore.load(context) }
      val now = remember(tick) { System.currentTimeMillis() }
      WidgetContent(WidgetDisplay.resolve(snapshot, now), now)
    }
  }

  companion object {
    val TICK = longPreferencesKey("habitly_widget_tick")
  }
}

// region Palette: same values as the iOS widget (light) and the app theme (dark)

private fun dn(day: Long, night: Long) = DayNight(day = Color(day), night = Color(night))

private object P {
  val textPrimary = dn(0xFF0F172A, 0xFFF8FAFC)
  val textSecondary = dn(0xFF475569, 0xFF94A3B8)
  val textMuted = dn(0xCC475569, 0xCC94A3B8)
  val track = dn(0x140F172A, 0xB3334155)
  val success = dn(0xFF16A34A, 0xFF4ADE80)
  val successSoft = dn(0x6616A34A, 0x664ADE80)
  val brand = dn(0xFF00C9A7, 0xFF00C9A7)
  val brandSoft = dn(0x2E00C9A7, 0x2E00C9A7)
  val accent = dn(0xFF0284C7, 0xFF38BDF8)
  val accentSoft = dn(0x2E0284C7, 0x2E38BDF8)
  val streak = dn(0xFFD97706, 0xFFFBBF24)
  val streakSoft = dn(0x29D97706, 0x29FBBF24)
  val gold = dn(0xFFCA8A04, 0xFFFFD700)
  val goldSoft = dn(0x29CA8A04, 0x29FFD700)
  val cardTop = dn(0xFFFFFFFF, 0xFF1E293B)
}

private fun accentOf(hex: String): ColorProvider = try {
  ColorProvider(Color(android.graphics.Color.parseColor(expandHex(hex))))
} catch (e: IllegalArgumentException) {
  P.accent
}

private fun expandHex(hex: String) =
  if (hex.length == 4) "#" + hex.drop(1).map { "$it$it" }.joinToString("") else hex

// endregion

private enum class Layout { SMALL, MEDIUM, LARGE }

@Composable
private fun WidgetContent(display: WidgetDisplay, now: Long) {
  val context = LocalContext.current
  val size = LocalSize.current
  val layout = when {
    size.width >= 220.dp && size.height >= 220.dp -> Layout.LARGE
    size.width >= 220.dp -> Layout.MEDIUM
    else -> Layout.SMALL
  }
  // Lock screen / hub hosts: hide habit names (counts stay), like privacySensitive on iOS.
  val options = LocalAppWidgetOptions.current
  val onKeyguard = options.getInt(AppWidgetManager.OPTION_APPWIDGET_HOST_CATEGORY, -1) ==
    AppWidgetProviderInfo.WIDGET_CATEGORY_KEYGUARD

  Box(
    modifier = GlanceModifier
      .fillMaxSize()
      .appWidgetBackground()
      .background(ImageProvider(R.drawable.widget_background))
      .cornerRadius(R.dimen.widget_radius)
      .padding(14.dp)
      .clickable(actionStartActivity(linkIntent(context, display.url))),
  ) {
    when (display) {
      WidgetDisplay.OpenApp ->
        MessageView(R.drawable.widget_ic_sparkle, P.brand, P.brandSoft, context.getString(R.string.widget_open_to_start))
      WidgetDisplay.Locked -> LockedView(compact = layout == Layout.SMALL)
      WidgetDisplay.OutOfDate ->
        MessageView(R.drawable.widget_ic_refresh, P.accent, P.accentSoft, context.getString(R.string.widget_open_to_update))
      is WidgetDisplay.NoHabits ->
        MessageView(R.drawable.widget_ic_add_circle, P.brand, P.brandSoft, context.getString(R.string.widget_add_first))
      is WidgetDisplay.AllDone -> SizedView(layout, display.snapshot, now, !onKeyguard)
      is WidgetDisplay.Progress -> SizedView(layout, display.snapshot, now, !onKeyguard)
    }
  }
}

/** Explicit intent to MainActivity with the deep link, handled by src/services/deepLinks.ts. */
private fun linkIntent(context: Context, url: String): Intent =
  Intent(Intent.ACTION_VIEW, Uri.parse(url), context, MainActivity::class.java)
    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)

@Composable
private fun SizedView(layout: Layout, snapshot: Snapshot, now: Long, showNames: Boolean) {
  when (layout) {
    Layout.SMALL -> SmallView(snapshot)
    Layout.MEDIUM -> MediumView(snapshot, now, showNames)
    Layout.LARGE -> LargeView(snapshot, now, showNames)
  }
}

// region Sizes

@Composable
private fun SmallView(snapshot: Snapshot) {
  val context = LocalContext.current
  Column(modifier = GlanceModifier.fillMaxSize().semantics { contentDescription = a11ySummary(context, snapshot) }) {
    Row(modifier = GlanceModifier.fillMaxWidth()) {
      ProgressRing(snapshot, 56.dp)
      Spacer(GlanceModifier.defaultWeight())
      StreakBadge(snapshot.currentStreak)
    }
    Spacer(GlanceModifier.defaultWeight())
    if (snapshot.isAllDone) {
      Text(
        context.getString(R.string.widget_all_done),
        style = TextStyle(color = P.success, fontSize = 14.sp, fontWeight = FontWeight.Bold),
        maxLines = 2,
      )
    } else {
      Text(
        doneText(context, snapshot),
        style = TextStyle(color = P.textPrimary, fontSize = 17.sp, fontWeight = FontWeight.Bold),
        maxLines = 1,
      )
      Text(
        context.getString(R.string.widget_today),
        style = TextStyle(color = P.textSecondary, fontSize = 12.sp, fontWeight = FontWeight.Medium),
        maxLines = 1,
      )
    }
  }
}

@Composable
private fun MediumView(snapshot: Snapshot, now: Long, showNames: Boolean) {
  val context = LocalContext.current
  val size = LocalSize.current
  val pending = snapshot.habits.filter { it.status != "done" }
  // Up to 3 rows, fewer when the launcher gives a short widget.
  val rows = (((size.height.value - 28f - 18f) / 24f).toInt()).coerceIn(1, 3)

  Row(modifier = GlanceModifier.fillMaxSize()) {
    Column(
      modifier = GlanceModifier.width(104.dp).fillMaxHeight()
        .semantics { contentDescription = a11ySummary(context, snapshot) },
    ) {
      Text(
        headerDate(now),
        style = TextStyle(color = P.textSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold),
        maxLines = 1,
      )
      Spacer(GlanceModifier.height(4.dp))
      ProgressRing(snapshot, 50.dp)
      Spacer(GlanceModifier.defaultWeight())
      Text(
        doneText(context, snapshot),
        style = TextStyle(color = P.textPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold),
        maxLines = 1,
      )
      StreakBadge(snapshot.currentStreak)
    }
    Spacer(GlanceModifier.width(12.dp))
    Column(modifier = GlanceModifier.defaultWeight().fillMaxHeight()) {
      when {
        snapshot.isAllDone -> {
          Spacer(GlanceModifier.defaultWeight())
          AllDoneBanner()
          Spacer(GlanceModifier.defaultWeight())
        }
        !showNames -> {
          SectionLabel(context.getString(R.string.widget_up_next))
          Spacer(GlanceModifier.height(6.dp))
          Text(
            context.getString(R.string.widget_left_format, pending.size),
            style = TextStyle(color = P.textPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold),
            maxLines = 1,
          )
        }
        else -> {
          SectionLabel(context.getString(R.string.widget_up_next))
          pending.take(rows).forEach { habit ->
            Spacer(GlanceModifier.height(6.dp))
            HabitRow(habit)
          }
          if (pending.size > rows) {
            Spacer(GlanceModifier.height(4.dp))
            MoreLabel(pending.size - rows)
          }
        }
      }
    }
  }
}

@Composable
private fun LargeView(snapshot: Snapshot, now: Long, showNames: Boolean) {
  val context = LocalContext.current
  val size = LocalSize.current
  val hasWeek = snapshot.weeklyProgress.size == 7
  // Up to 6 rows; fewer on short launchers so the week strip always fits.
  val fixed = 28f + 44f + 34f + (if (hasWeek) 62f else 0f) + 18f
  val rows = (((size.height.value - fixed) / 25f).toInt()).coerceIn(1, 6)

  Column(modifier = GlanceModifier.fillMaxSize()) {
    Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
      Column(modifier = GlanceModifier.defaultWeight()) {
        Text(
          context.getString(R.string.widget_today),
          style = TextStyle(color = P.textPrimary, fontSize = 20.sp, fontWeight = FontWeight.Bold),
          maxLines = 1,
        )
        Text(
          headerDate(now),
          style = TextStyle(color = P.textSecondary, fontSize = 12.sp, fontWeight = FontWeight.Medium),
          maxLines = 1,
        )
      }
      StreakBadge(snapshot.currentStreak)
    }
    Spacer(GlanceModifier.height(10.dp))

    Column(modifier = GlanceModifier.fillMaxWidth().semantics { contentDescription = a11ySummary(context, snapshot) }) {
      Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(
          if (snapshot.isAllDone) context.getString(R.string.widget_all_done) else doneText(context, snapshot),
          style = TextStyle(
            color = if (snapshot.isAllDone) P.success else P.textPrimary,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
          ),
          maxLines = 1,
          modifier = GlanceModifier.defaultWeight(),
        )
        Text(
          percent(snapshot.progress),
          style = TextStyle(color = P.textSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold),
          maxLines = 1,
        )
      }
      Spacer(GlanceModifier.height(6.dp))
      LinearProgressIndicator(
        progress = snapshot.progress,
        modifier = GlanceModifier.fillMaxWidth().height(6.dp).cornerRadius(3.dp),
        color = if (snapshot.isAllDone) P.success else P.brand,
        backgroundColor = P.track,
      )
    }
    Spacer(GlanceModifier.height(10.dp))

    if (showNames) {
      // Own column: Glance keeps at most 10 children per Row/Column/Box and drops the rest,
      // which would cut off the week strip below.
      Column(modifier = GlanceModifier.fillMaxWidth()) {
        snapshot.habits.take(rows).forEach { habit ->
          HabitRow(habit, bottomPadding = 7.dp)
        }
        if (snapshot.habits.size > rows) MoreLabel(snapshot.habits.size - rows)
      }
    } else if (!snapshot.isAllDone) {
      Text(
        context.getString(R.string.widget_left_format, snapshot.totalCount - snapshot.completedCount),
        style = TextStyle(color = P.textPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold),
        maxLines = 1,
      )
    }

    Spacer(GlanceModifier.defaultWeight())

    if (hasWeek) {
      SectionLabel(context.getString(R.string.widget_this_week))
      Spacer(GlanceModifier.height(6.dp))
      WeekStrip(snapshot.weeklyProgress, snapshot.date)
    }
  }
}

// endregion

// region States

@Composable
private fun LockedView(compact: Boolean) {
  val context = LocalContext.current
  Column(modifier = GlanceModifier.fillMaxSize()) {
    IconCircle(R.drawable.widget_ic_lock, P.gold, P.goldSoft)
    Spacer(GlanceModifier.defaultWeight())
    Text(
      context.getString(R.string.widget_pro_required),
      style = TextStyle(color = P.textPrimary, fontSize = if (compact) 15.sp else 17.sp, fontWeight = FontWeight.Bold),
      maxLines = 2,
    )
    Spacer(GlanceModifier.height(6.dp))
    Box(
      modifier = GlanceModifier
        .background(ImageProvider(R.drawable.widget_pill), colorFilter = ColorFilter.tint(P.goldSoft))
        .padding(horizontal = 10.dp, vertical = 4.dp),
    ) {
      Text(
        context.getString(R.string.widget_tap_to_upgrade),
        style = TextStyle(color = P.gold, fontSize = 11.sp, fontWeight = FontWeight.Bold),
        maxLines = 1,
      )
    }
  }
}

@Composable
private fun MessageView(icon: Int, tint: ColorProvider, soft: ColorProvider, title: String) {
  Column(modifier = GlanceModifier.fillMaxSize()) {
    IconCircle(icon, tint, soft)
    Spacer(GlanceModifier.defaultWeight())
    Text(title, style = TextStyle(color = P.textPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold), maxLines = 3)
  }
}

@Composable
private fun AllDoneBanner() {
  val context = LocalContext.current
  Row(verticalAlignment = Alignment.CenterVertically) {
    Image(
      ImageProvider(R.drawable.widget_ic_verified),
      contentDescription = null,
      modifier = GlanceModifier.size(22.dp),
      colorFilter = ColorFilter.tint(P.success),
    )
    Spacer(GlanceModifier.width(8.dp))
    Text(
      context.getString(R.string.widget_all_done),
      style = TextStyle(color = P.textPrimary, fontSize = 15.sp, fontWeight = FontWeight.Bold),
      maxLines = 2,
    )
  }
}

// endregion

// region Building blocks

@Composable
private fun IconCircle(icon: Int, tint: ColorProvider, soft: ColorProvider) {
  Box(
    modifier = GlanceModifier.size(40.dp)
      .background(ImageProvider(R.drawable.widget_dot), colorFilter = ColorFilter.tint(soft)),
    contentAlignment = Alignment.Center,
  ) {
    Image(ImageProvider(icon), contentDescription = null, modifier = GlanceModifier.size(22.dp), colorFilter = ColorFilter.tint(tint))
  }
}

@Composable
private fun ProgressRing(snapshot: Snapshot, size: Dp) {
  val context = LocalContext.current
  val px = (size.value * context.resources.displayMetrics.density).toInt()
  val done = snapshot.isAllDone
  Box(modifier = GlanceModifier.size(size), contentAlignment = Alignment.Center) {
    Image(
      ImageProvider(RingRenderer.track(px)),
      contentDescription = null,
      modifier = GlanceModifier.size(size),
      colorFilter = ColorFilter.tint(P.track),
    )
    if (snapshot.progress > 0f) {
      Image(
        ImageProvider(RingRenderer.arc(px, snapshot.progress)),
        contentDescription = null,
        modifier = GlanceModifier.size(size),
        colorFilter = ColorFilter.tint(if (done) P.success else P.brand),
      )
    }
    if (done) {
      Image(
        ImageProvider(R.drawable.widget_ic_check),
        contentDescription = null,
        modifier = GlanceModifier.size(size * 0.4f),
        colorFilter = ColorFilter.tint(P.success),
      )
    } else {
      Text(
        percent(snapshot.progress),
        style = TextStyle(color = P.textPrimary, fontSize = (size.value * 0.24f).sp, fontWeight = FontWeight.Bold),
        maxLines = 1,
      )
    }
  }
}

@Composable
private fun StreakBadge(streak: Int?) {
  if (streak == null) return
  val context = LocalContext.current
  Row(
    modifier = GlanceModifier
      .background(ImageProvider(R.drawable.widget_pill), colorFilter = ColorFilter.tint(P.streakSoft))
      .padding(horizontal = 8.dp, vertical = 3.dp)
      .semantics { contentDescription = context.getString(R.string.widget_a11y_streak, streak) },
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Image(
      ImageProvider(R.drawable.widget_ic_flame),
      contentDescription = null,
      modifier = GlanceModifier.size(13.dp),
      colorFilter = ColorFilter.tint(P.streak),
    )
    Spacer(GlanceModifier.width(3.dp))
    Text(
      streak.toString(),
      style = TextStyle(color = P.streak, fontSize = 13.sp, fontWeight = FontWeight.Bold),
      maxLines = 1,
    )
  }
}

@Composable
private fun HabitRow(habit: Habit, bottomPadding: Dp = 0.dp) {
  val context = LocalContext.current
  val done = habit.status == "done"
  val (icon, label) = when (habit.status) {
    "done" -> R.drawable.widget_ic_check_circle to R.string.widget_status_done
    "partial" -> R.drawable.widget_ic_half_circle to R.string.widget_status_partial
    else -> R.drawable.widget_ic_circle to R.string.widget_status_pending
  }
  Row(
    modifier = GlanceModifier.fillMaxWidth().padding(bottom = bottomPadding).semantics { contentDescription = "${habit.name}, ${context.getString(label)}" },
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Image(
      ImageProvider(icon),
      contentDescription = null,
      modifier = GlanceModifier.size(17.dp),
      colorFilter = ColorFilter.tint(if (done) P.success else accentOf(habit.color)),
    )
    Spacer(GlanceModifier.width(8.dp))
    // maxLines = 1 ends long names with "…" (RemoteViews TextView ellipsizes at the end).
    Text(
      habit.name,
      style = TextStyle(
        color = if (done) P.textSecondary else P.textPrimary,
        fontSize = 14.sp,
        fontWeight = FontWeight.Medium,
        textDecoration = if (done) TextDecoration.LineThrough else TextDecoration.None,
      ),
      maxLines = 1,
      modifier = GlanceModifier.defaultWeight(),
    )
  }
}

@Composable
private fun WeekStrip(days: List<WeekDay>, today: String) {
  val context = LocalContext.current
  Row(modifier = GlanceModifier.fillMaxWidth()) {
    days.forEach { day ->
      val isToday = day.date == today
      Column(
        modifier = GlanceModifier.defaultWeight().semantics {
          contentDescription = weekdayName(day.date) + ", " +
            context.getString(R.string.widget_a11y_progress, day.completed, day.total)
        },
        horizontalAlignment = Alignment.CenterHorizontally,
      ) {
        Box(modifier = GlanceModifier.size(24.dp), contentAlignment = Alignment.Center) {
          if (isToday) {
            Image(
              ImageProvider(R.drawable.widget_ring_outline),
              contentDescription = null,
              modifier = GlanceModifier.size(24.dp),
              colorFilter = ColorFilter.tint(P.brand),
            )
          }
          Image(
            ImageProvider(R.drawable.widget_dot),
            contentDescription = null,
            modifier = GlanceModifier.size(18.dp),
            colorFilter = ColorFilter.tint(
              when (day.status) {
                2 -> P.success
                1 -> P.successSoft
                else -> P.track
              },
            ),
          )
          if (day.status == 2) {
            Image(
              ImageProvider(R.drawable.widget_ic_check),
              contentDescription = null,
              modifier = GlanceModifier.size(11.dp),
              colorFilter = ColorFilter.tint(P.cardTop),
            )
          }
        }
        Spacer(GlanceModifier.height(3.dp))
        Text(
          weekdayLetter(day.date),
          style = TextStyle(
            color = if (isToday) P.textPrimary else P.textSecondary,
            fontSize = 10.sp,
            fontWeight = if (isToday) FontWeight.Bold else FontWeight.Medium,
          ),
          maxLines = 1,
        )
      }
    }
  }
}

@Composable
private fun SectionLabel(text: String) {
  Text(
    text.uppercase(Locale.getDefault()),
    style = TextStyle(color = P.textMuted, fontSize = 10.sp, fontWeight = FontWeight.Bold),
    maxLines = 1,
  )
}

@Composable
private fun MoreLabel(count: Int) {
  val context = LocalContext.current
  Text(
    context.getString(R.string.widget_more_format, count),
    style = TextStyle(color = P.textSecondary, fontSize = 12.sp, fontWeight = FontWeight.Bold),
    maxLines = 1,
  )
}


// endregion

// region Formatting (follows the phone's language, like the iOS widget)

private fun doneText(context: Context, s: Snapshot) =
  context.getString(R.string.widget_done_format, s.completedCount, s.totalCount)

private fun a11ySummary(context: Context, s: Snapshot): String {
  val parts = mutableListOf(context.getString(R.string.widget_a11y_progress, s.completedCount, s.totalCount))
  s.currentStreak?.let { parts.add(context.getString(R.string.widget_a11y_streak, it)) }
  return parts.joinToString(", ")
}

private fun percent(value: Float): String =
  NumberFormat.getPercentInstance(Locale.getDefault()).apply { maximumFractionDigits = 0 }.format(value.toDouble())

private fun headerDate(now: Long): String {
  val locale = Locale.getDefault()
  val pattern = android.text.format.DateFormat.getBestDateTimePattern(locale, "EEEMMMd")
  return SimpleDateFormat(pattern, locale).format(Date(now))
}

private fun parseDay(key: String): Date? = try {
  SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { isLenient = false }.parse(key)
} catch (e: Exception) {
  null
}

private fun weekdayLetter(key: String): String =
  parseDay(key)?.let { SimpleDateFormat("EEEEE", Locale.getDefault()).format(it) } ?: ""

private fun weekdayName(key: String): String =
  parseDay(key)?.let { SimpleDateFormat("EEEE", Locale.getDefault()).format(it) } ?: key

// endregion
