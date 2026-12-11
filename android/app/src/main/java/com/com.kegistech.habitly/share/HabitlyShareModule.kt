package com.kegistech.habitly.share

import android.content.ClipData
import android.content.Intent
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File

/** FileProvider of our own, so it never clashes with a library's provider in the merged manifest. */
class HabitlyShareFileProvider : FileProvider()

/**
 * Opens the Android share sheet for a file the app wrote to its cache folder (the Stats report
 * card PNG and the CSV export; see src/services/stats/shareFile.ts). Only files inside
 * `cacheDir/habitly_share/` can be shared (res/xml/habitly_share_paths.xml).
 * Resolves `true` once the sheet was opened; rejects when the file is missing.
 */
class HabitlyShareModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun shareFile(path: String, mimeType: String, title: String, promise: Promise) {
    try {
      val file = File(path.removePrefix("file://"))
      if (!file.exists()) {
        promise.reject("E_NO_FILE", "File not found")
        return
      }
      val authority = "${reactContext.packageName}.habitly.share"
      val uri = FileProvider.getUriForFile(reactContext, authority, file)
      val send = Intent(Intent.ACTION_SEND).apply {
        type = mimeType
        putExtra(Intent.EXTRA_STREAM, uri)
        clipData = ClipData.newRawUri(file.name, uri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      val chooser = Intent.createChooser(send, title).apply {
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      val activity = reactContext.currentActivity
      if (activity != null) {
        activity.startActivity(chooser)
      } else {
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        reactContext.startActivity(chooser)
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("E_SHARE", e.message, e)
    }
  }

  companion object {
    const val NAME = "HabitlyShare"
  }
}
