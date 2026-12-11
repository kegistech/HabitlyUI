package com.kegistech.habitly.review

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.android.play.core.review.ReviewManagerFactory

/**
 * Google Play In-App Review: the Play rating sheet shown over the app (used by
 * src/services/review/inAppReview.ts). Google decides whether the sheet really appears (quota,
 * already reviewed, app not installed from Play) and never says, so the promise resolves `true`
 * once the flow has finished and `false` when it could not start. It never rejects.
 */
class HabitlyReviewModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun requestReview(promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null || activity.isFinishing) {
      promise.resolve(false)
      return
    }
    try {
      val manager = ReviewManagerFactory.create(activity)
      manager.requestReviewFlow().addOnCompleteListener { request ->
        val current = reactContext.currentActivity
        if (!request.isSuccessful || current == null || current.isFinishing) {
          promise.resolve(false)
          return@addOnCompleteListener
        }
        manager.launchReviewFlow(current, request.result).addOnCompleteListener {
          promise.resolve(true)
        }
      }
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }

  companion object {
    const val NAME = "HabitlyReview"
  }
}
