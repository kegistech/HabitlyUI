package com.kegistech.habitly.share

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

/** Registers [HabitlyShareModule]; it runs through the New Architecture interop layer. */
class HabitlySharePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == HabitlyShareModule.NAME) HabitlyShareModule(reactContext) else null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    mapOf(
      HabitlyShareModule.NAME to ReactModuleInfo(
        HabitlyShareModule.NAME,
        HabitlyShareModule::class.java.name,
        false, // canOverrideExistingModule
        false, // needsEagerInit
        false, // isCxxModule
        false, // isTurboModule (legacy module via interop)
      ),
    )
  }
}
