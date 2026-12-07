package com.kegistech.habitly.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.state.updateAppWidgetState
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/**
 * Redraws every placed Habitly widget, and keeps a midnight alarm so widgets switch to
 * "out of date" at the start of a new day even when the app is closed.
 * Safe to call when no widget is placed (it then does nothing).
 *
 * Battery: there is no periodic refresh (updatePeriodMillis = 0). Widgets redraw only when the
 * app writes a new snapshot, on time / time zone changes, and once after local midnight via an
 * inexact, non-waking alarm.
 */
object WidgetUpdater {
  const val ACTION_MIDNIGHT = "com.kegistech.habitly.widget.MIDNIGHT"
  private const val MIDNIGHT_REQUEST_CODE = 41201
  private const val TAG = "HabitlyWidget"

  private val RECEIVERS = listOf(
    HabitlySmallWidgetReceiver::class.java,
    HabitlyMediumWidgetReceiver::class.java,
    HabitlyLargeWidgetReceiver::class.java,
  )

  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

  /** Redraws all placed widgets in the background; [onDone] runs when finished (or failed). */
  fun requestUpdate(context: Context, onDone: (() -> Unit)? = null) {
    val app = context.applicationContext
    scope.launch {
      try {
        updateAll(app)
      } catch (e: Throwable) {
        // Catch everything (also Errors such as NoClassDefFoundError): a widget problem must never
        // crash the app. The widget simply keeps its last picture.
        Log.w(TAG, "widget update failed", e)
      } finally {
        onDone?.invoke()
      }
    }
  }

  private suspend fun updateAll(context: Context) {
    val appWidgets = AppWidgetManager.getInstance(context) ?: return
    val glance = GlanceAppWidgetManager(context)
    val widget = HabitlyGlanceWidget()
    val tick = System.currentTimeMillis()
    for (receiver in RECEIVERS) {
      for (appWidgetId in appWidgets.getAppWidgetIds(ComponentName(context, receiver))) {
        val id = glance.getGlanceIdBy(appWidgetId)
        // A new tick makes a running Glance session recompose and re-read the snapshot.
        updateAppWidgetState(context, id) { it[HabitlyGlanceWidget.TICK] = tick }
        widget.update(context, id)
      }
    }
  }

  /** Schedules (or replaces) an inexact alarm just after the next local midnight. No permission needed. */
  fun scheduleMidnightRefresh(context: Context) {
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    alarm.set(AlarmManager.RTC, WidgetSnapshotStore.nextLocalMidnightMillis(), midnightIntent(context))
  }

  fun cancelMidnightRefresh(context: Context) {
    val alarm = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    alarm.cancel(midnightIntent(context))
  }

  private fun midnightIntent(context: Context): PendingIntent {
    val intent = Intent(context, WidgetTimeChangeReceiver::class.java).setAction(ACTION_MIDNIGHT)
    return PendingIntent.getBroadcast(
      context,
      MIDNIGHT_REQUEST_CODE,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
