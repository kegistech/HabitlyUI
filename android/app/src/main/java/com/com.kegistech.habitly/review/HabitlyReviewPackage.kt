package com.kegistech.habitly.review

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

/** Registers [HabitlyReviewModule]; it runs through the New Architecture interop layer. */
class HabitlyReviewPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == HabitlyReviewModule.NAME) HabitlyReviewModule(reactContext) else null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    mapOf(
      HabitlyReviewModule.NAME to ReactModuleInfo(
        HabitlyReviewModule.NAME,
        HabitlyReviewModule::class.java.name,
        false, // canOverrideExistingModule
        false, // needsEagerInit
        false, // isCxxModule
        false, // isTurboModule (legacy module via interop)
      ),
    )
  }
}
