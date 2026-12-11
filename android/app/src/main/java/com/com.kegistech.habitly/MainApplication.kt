package com.kegistech.habitly

import android.app.Application
import android.content.Context
import androidx.multidex.MultiDex
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.kegistech.habitly.review.HabitlyReviewPackage
import com.kegistech.habitly.share.HabitlySharePackage
import com.kegistech.habitly.widget.HabitlyWidgetBridgePackage

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
          add(HabitlyWidgetBridgePackage())
          add(HabitlyReviewPackage())
          add(HabitlySharePackage())
        },
    )
  }

override fun attachBaseContext(base: Context) {
    super.attachBaseContext(base)
    MultiDex.install(this)
  }
  
  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}
