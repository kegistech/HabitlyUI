package com.kegistech.habitly.widget

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

/** Registers [HabitlyWidgetBridgeModule]; it runs through the New Architecture interop layer. */
class HabitlyWidgetBridgePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == HabitlyWidgetBridgeModule.NAME) HabitlyWidgetBridgeModule(reactContext) else null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    mapOf(
      HabitlyWidgetBridgeModule.NAME to ReactModuleInfo(
        HabitlyWidgetBridgeModule.NAME,
        HabitlyWidgetBridgeModule::class.java.name,
        false, // canOverrideExistingModule
        false, // needsEagerInit
        false, // isCxxModule
        false, // isTurboModule (legacy module via interop)
      ),
    )
  }
}
