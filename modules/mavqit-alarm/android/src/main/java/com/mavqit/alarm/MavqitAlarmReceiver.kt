package com.mavqit.alarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.PowerManager
import android.util.Log
import androidx.core.content.ContextCompat

class MavqitAlarmReceiver : BroadcastReceiver() {
  companion object {
    private const val TAG = "MavqitAlarmReceiver"
    private const val WAKE_LOCK_TIMEOUT_MS = 10_000L
  }

  override fun onReceive(context: Context, intent: Intent?) {
    val action = intent?.action ?: return

    when (action) {
      AlarmStore.ACTION_TRIGGER -> {
        val powerManager = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val wakeLock = powerManager.newWakeLock(
          PowerManager.PARTIAL_WAKE_LOCK,
          "mavqit:alarm_trigger_wake"
        )
        try {
          wakeLock.acquire(WAKE_LOCK_TIMEOUT_MS)
        } catch (_: Exception) {
          // Ignore wake lock acquisition failures
        }

        val id = intent.getStringExtra(AlarmStore.EXTRA_ID) ?: "alarm_${System.currentTimeMillis()}"
        AlarmStore.removeWithoutCancel(context, id)

        val serviceIntent = Intent(context, MavqitAlarmService::class.java).apply {
          this.action = MavqitAlarmService.ACTION_START
          putExtra(AlarmStore.EXTRA_ID, id)
          putExtra(AlarmStore.EXTRA_TITLE, intent.getStringExtra(AlarmStore.EXTRA_TITLE) ?: "Mavqit")
          putExtra(AlarmStore.EXTRA_BODY, intent.getStringExtra(AlarmStore.EXTRA_BODY) ?: "")
          putExtra(AlarmStore.EXTRA_SOUND_NAME, intent.getStringExtra(AlarmStore.EXTRA_SOUND_NAME) ?: "alarm_clock")
          putExtra(AlarmStore.EXTRA_MODE, intent.getStringExtra(AlarmStore.EXTRA_MODE) ?: "prayer")
          putExtra(AlarmStore.EXTRA_VIBRATE, intent.getBooleanExtra(AlarmStore.EXTRA_VIBRATE, true))
          putExtra(AlarmStore.EXTRA_LOOP, intent.getBooleanExtra(AlarmStore.EXTRA_LOOP, false))
          putExtra(AlarmStore.EXTRA_FULL_SCREEN, intent.getBooleanExtra(AlarmStore.EXTRA_FULL_SCREEN, false))
        }

        try {
          ContextCompat.startForegroundService(context, serviceIntent)
        } catch (e: Exception) {
          Log.e(TAG, "Failed to start MavqitAlarmService: ${e.message}", e)
        }
      }

      AlarmStore.ACTION_STOP -> {
        MavqitAlarmService.stop(context)
      }

      AlarmStore.ACTION_SNOOZE -> {
        val title = intent.getStringExtra(AlarmStore.EXTRA_TITLE) ?: "Tahajjud vaqti"
        val body = intent.getStringExtra(AlarmStore.EXTRA_BODY) ?: "5 daqiqa o‘tdi — turish vaqti."
        val soundName = intent.getStringExtra(AlarmStore.EXTRA_SOUND_NAME) ?: "alarm_clock"
        MavqitAlarmService.stop(context)

        val snoozeSpec = AlarmSpec(
          id = "snooze_${System.currentTimeMillis()}",
          timestamp = System.currentTimeMillis() + 5 * 60_000L,
          title = title,
          body = body,
          soundName = soundName,
          mode = "alarm",
          vibrate = true,
          loop = true,
          fullScreen = true
        )
        AlarmStore.scheduleAndSave(context, snoozeSpec)
      }

      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED -> {
        AlarmStore.rescheduleAll(context)
      }
    }
  }
}
