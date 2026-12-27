package com.mavqit.alarm

import android.content.Context
import expo.modules.core.arguments.ReadableArguments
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

    AsyncFunction("scheduleAlarm") { params: ReadableArguments ->
      val id = params.getString("id") ?: "alarm_${System.currentTimeMillis()}"
      val timestamp = (params.get("timestamp") as? Number)?.toLong() ?: 0L
      val spec = AlarmSpec(
        id = id,
        timestamp = timestamp,
        title = params.getString("title") ?: "Mavqit",
        body = params.getString("body") ?: "",
        soundName = params.getString("soundName") ?: "alarm_clock",
        mode = params.getString("mode") ?: "prayer",
        vibrate = params.getBoolean("vibrate", true),
        loop = params.getBoolean("loop", false),
        fullScreen = params.getBoolean("fullScreen", false)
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

    AsyncFunction("getPendingCheckins") {
      AlarmStore.getPendingCheckinsJson(ctx)
    }

    AsyncFunction("clearPendingCheckins") {
      AlarmStore.clearPendingCheckins(ctx)
      true
    }
  }
}
