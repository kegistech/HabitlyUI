package com.kegistech.habitly.widget

import com.kegistech.habitly.widget.WidgetSnapshotStore.Freshness
import com.kegistech.habitly.widget.WidgetSnapshotStore.Snapshot

/** Deep links handled by src/services/deepLinks.ts (same as the iOS widgets). */
object WidgetLinks {
  const val TODAY = "habitly://today"
  const val PAYWALL = "habitly://subscription"
}

/** What a widget shows. Same rules and order as WidgetDisplay in the iOS widget. */
sealed class WidgetDisplay {
  /** Not signed in, or no snapshot yet. */
  data object OpenApp : WidgetDisplay()
  /** Not Pro: no habit data, tap opens the paywall. */
  data object Locked : WidgetDisplay()
  /** Snapshot from another day or time zone: never shown as today. */
  data object OutOfDate : WidgetDisplay()
  data class NoHabits(val snapshot: Snapshot) : WidgetDisplay()
  data class AllDone(val snapshot: Snapshot) : WidgetDisplay()
  data class Progress(val snapshot: Snapshot) : WidgetDisplay()

  val url: String get() = if (this is Locked) WidgetLinks.PAYWALL else WidgetLinks.TODAY

  companion object {
    fun resolve(snapshot: Snapshot?, nowMillis: Long = System.currentTimeMillis()): WidgetDisplay = when {
      snapshot == null -> OpenApp
      !snapshot.isPro -> Locked
      WidgetSnapshotStore.freshness(snapshot, nowMillis) != Freshness.CURRENT -> OutOfDate
      snapshot.totalCount == 0 -> NoHabits(snapshot)
      snapshot.completedCount >= snapshot.totalCount -> AllDone(snapshot)
      else -> Progress(snapshot)
    }
  }
}

val Snapshot.progress: Float
  get() = if (totalCount > 0) (completedCount.toFloat() / totalCount).coerceIn(0f, 1f) else 0f

val Snapshot.isAllDone: Boolean
  get() = totalCount > 0 && completedCount >= totalCount
