package com.mavqit.alarm

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MavqitAlarmModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("MavqitAlarm")

    Function("isAvailable") {
      true
    }

    AsyncFunction("scheduleAlarm") { id: String,
                                     timestamp: Double,
                                     title: String,
                                     body: String,
                                     soundName: String,
                                     mode: String,
                                     vibrate: Boolean,
                                     loop: Boolean,
                                     fullScreen: Boolean ->
      val spec = AlarmSpec(
        id = id,
        timestamp = timestamp.toLong(),
        title = title,
        body = body,
        soundName = soundName,
        mode = mode,
        vibrate = vibrate,
        loop = loop,
        fullScreen = fullScreen
      )
      AlarmStore.scheduleAndSave(ctx, spec)
      true
    }

    AsyncFunction("cancelAlarm") { id: String ->
      AlarmStore.cancel(ctx, id)
      true
    }

    AsyncFunction("cancelAllAlarms") {
      AlarmStore.cancelAll(ctx)
      true
    }

    AsyncFunction("stopRinging") {
      MavqitAlarmService.stop(ctx)
      true
    }

    AsyncFunction("getScheduledAlarms") {
      AlarmStore.getAll(ctx).map { it.toMap() }
    }
  }
}
