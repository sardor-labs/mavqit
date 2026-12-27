package com.mavqit.widget

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MavqitWidgetModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("MavqitWidget")

    Function("isAvailable") {
      true
    }

    AsyncFunction("syncWidgetData") { payloadJson: String ->
      MavqitPrayerWidgetProvider.savePayload(ctx, payloadJson)
      MavqitPrayerWidgetProvider.updateAllWidgets(ctx)
      MavqitCompactWidgetProvider.updateAllWidgets(ctx)
      MavqitLiveBarManager.updateLiveBar(ctx)
      true
    }

    AsyncFunction("setLiveBarEnabled") { enabled: Boolean ->
      MavqitLiveBarManager.setEnabled(ctx, enabled)
      true
    }
  }
}
