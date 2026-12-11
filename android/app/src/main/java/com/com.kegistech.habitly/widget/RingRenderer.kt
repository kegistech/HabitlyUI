package com.kegistech.habitly.widget

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF

/**
 * Draws the progress ring as white bitmaps (track + arc). The widget tints them with day/night
 * colours, so the ring follows light and dark mode like the rest of the widget.
 * Glance has no determinate circular progress view, hence the small bitmaps.
 */
object RingRenderer {
  private const val STROKE_RATIO = 0.13f

  fun track(sizePx: Int): Bitmap = draw(sizePx, 360f)

  fun arc(sizePx: Int, progress: Float): Bitmap = draw(sizePx, 360f * progress.coerceIn(0f, 1f))

  private fun draw(sizePx: Int, sweep: Float): Bitmap {
    val size = sizePx.coerceIn(48, 240)
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    if (sweep <= 0f) return bitmap
    val stroke = size * STROKE_RATIO
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = stroke
      strokeCap = Paint.Cap.ROUND
      color = Color.WHITE
    }
    val inset = stroke / 2f
    Canvas(bitmap).drawArc(RectF(inset, inset, size - inset, size - inset), -90f, sweep, false, paint)
    return bitmap
  }
}
