package com.kegistech.habitly.widget

import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver

/*
 * Three entries in the widget picker (small 2x2, medium 4x2, large 4x4) that share one Glance
 * widget. Each is resizable; the layout follows the size, not the entry it was added from.
 */

class HabitlySmallWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = HabitlyGlanceWidget()
}

class HabitlyMediumWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = HabitlyGlanceWidget()
}

class HabitlyLargeWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = HabitlyGlanceWidget()
}
