package com.kegistech.habitly.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Redraws widgets when the day changes (our midnight alarm), the time zone changes or the
 * clock is set. The widgets then compare the snapshot's date with today's local date and show
 * "open Habitly to update" instead of yesterday's completions.
 */
class WidgetTimeChangeReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      WidgetUpdater.ACTION_MIDNIGHT,
      Intent.ACTION_TIMEZONE_CHANGED,
      Intent.ACTION_TIME_CHANGED,
      Intent.ACTION_DATE_CHANGED -> {
        if (WidgetSnapshotStore.loadRaw(context) != null) {
          WidgetUpdater.scheduleMidnightRefresh(context)
        }
        // Keep the receiver alive until the (coroutine) widget update has finished.
        val pending = goAsync()
        WidgetUpdater.requestUpdate(context) { pending.finish() }
      }
    }
  }
}
