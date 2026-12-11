package com.kegistech.habitly.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * JS -> native bridge for the widget snapshot (used by src/services/widgets/widgetBridge.ts).
 * Validates the JSON before saving, so widgets never read a broken or unknown-version snapshot.
 */
class HabitlyWidgetBridgeModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun setSnapshot(json: String, promise: Promise) {
    if (WidgetSnapshotStore.parse(json) == null) {
      promise.reject("E_INVALID_SNAPSHOT", "Widget snapshot is missing fields or has an unsupported version")
      return
    }
    try {
      WidgetSnapshotStore.save(reactContext, json)
      WidgetUpdater.requestUpdate(reactContext)
      WidgetUpdater.scheduleMidnightRefresh(reactContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_SAVE_FAILED", e.message, e)
    }
  }

  @ReactMethod
  fun clearSnapshot(promise: Promise) {
    try {
      WidgetSnapshotStore.clear(reactContext)
      WidgetUpdater.cancelMidnightRefresh(reactContext)
      WidgetUpdater.requestUpdate(reactContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_CLEAR_FAILED", e.message, e)
    }
  }

  @ReactMethod
  fun getSnapshot(promise: Promise) {
    try {
      promise.resolve(WidgetSnapshotStore.loadRaw(reactContext))
    } catch (e: Exception) {
      promise.reject("E_READ_FAILED", e.message, e)
    }
  }

  /** True when the launcher can show the system "Add widget" dialog (Android 8+, launcher support). */
  @ReactMethod
  fun isPinSupported(promise: Promise) {
    promise.resolve(pinManager() != null)
  }

  /**
   * Asks the launcher to show its "Add widget" dialog for one widget size ("small", "medium", "large").
   * Resolves false when not supported; the user then follows the manual steps shown in the app.
   */
  @ReactMethod
  fun requestPin(size: String, promise: Promise) {
    val manager = pinManager()
    if (manager == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      promise.resolve(false)
      return
    }
    val receiver = when (size) {
      "small" -> HabitlySmallWidgetReceiver::class.java
      "large" -> HabitlyLargeWidgetReceiver::class.java
      else -> HabitlyMediumWidgetReceiver::class.java
    }
    try {
      promise.resolve(manager.requestPinAppWidget(ComponentName(reactContext, receiver), null, null))
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }

  /** Number of Habitly widgets placed on the home screen (all sizes); 0 when none. */
  @ReactMethod
  fun getInstalledWidgetCount(promise: Promise) {
    try {
      val manager = AppWidgetManager.getInstance(reactContext)
      if (manager == null) {
        promise.resolve(0)
        return
      }
      val receivers = listOf(
        HabitlySmallWidgetReceiver::class.java,
        HabitlyMediumWidgetReceiver::class.java,
        HabitlyLargeWidgetReceiver::class.java,
      )
      promise.resolve(receivers.sumOf { manager.getAppWidgetIds(ComponentName(reactContext, it)).size })
    } catch (e: Exception) {
      promise.resolve(-1)
    }
  }

  private fun pinManager(): AppWidgetManager? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return null
    val manager = AppWidgetManager.getInstance(reactContext) ?: return null
    return if (manager.isRequestPinAppWidgetSupported) manager else null
  }

  companion object {
    const val NAME = "HabitlyWidgetBridge"
  }
}
