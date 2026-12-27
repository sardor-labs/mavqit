package com.mavqit.alarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.app.AlarmManagerCompat
import org.json.JSONArray
import org.json.JSONObject

data class AlarmSpec(
  val id: String,
  val timestamp: Long,
  val title: String,
  val body: String,
  val soundName: String,
  val mode: String,
  val vibrate: Boolean,
  val loop: Boolean,
  val fullScreen: Boolean
) {
  fun toJson(): JSONObject = JSONObject().apply {
    put("id", id)
    put("timestamp", timestamp)
    put("title", title)
    put("body", body)
    put("soundName", soundName)
    put("mode", mode)
    put("vibrate", vibrate)
    put("loop", loop)
    put("fullScreen", fullScreen)
  }

  fun toMap(): Map<String, Any> = mapOf(
    "id" to id,
    "timestamp" to timestamp.toDouble(),
    "title" to title,
    "body" to body,
    "soundName" to soundName,
    "mode" to mode,
    "vibrate" to vibrate,
    "loop" to loop,
    "fullScreen" to fullScreen
  )

  companion object {
    fun fromJson(obj: JSONObject): AlarmSpec? {
      return try {
        val id = obj.getString("id")
        val timestamp = obj.getLong("timestamp")
        AlarmSpec(
          id = id,
          timestamp = timestamp,
          title = obj.optString("title", "Mavqit"),
          body = obj.optString("body", ""),
          soundName = obj.optString("soundName", "alarm_clock"),
          mode = obj.optString("mode", "prayer"),
          vibrate = obj.optBoolean("vibrate", true),
          loop = obj.optBoolean("loop", false),
          fullScreen = obj.optBoolean("fullScreen", false)
        )
      } catch (_: Exception) {
        null
      }
    }
  }
}

object AlarmStore {
  const val ACTION_TRIGGER = "com.mavqit.alarm.ACTION_TRIGGER"
  const val ACTION_STOP = "com.mavqit.alarm.ACTION_STOP"
  const val ACTION_SNOOZE = "com.mavqit.alarm.ACTION_SNOOZE"
  const val ACTION_CHECKIN_YES = "com.mavqit.alarm.ACTION_CHECKIN_YES"
  const val ACTION_CHECKIN_NO = "com.mavqit.alarm.ACTION_CHECKIN_NO"

  const val EXTRA_ID = "id"
  const val EXTRA_TITLE = "title"
  const val EXTRA_BODY = "body"
  const val EXTRA_SOUND_NAME = "soundName"
  const val EXTRA_MODE = "mode"
  const val EXTRA_VIBRATE = "vibrate"
  const val EXTRA_LOOP = "loop"
  const val EXTRA_FULL_SCREEN = "fullScreen"
  const val EXTRA_DATE_KEY = "dateKey"
  const val EXTRA_PRAYER_KEY = "prayerKey"
  const val EXTRA_NOTIF_ID = "notifId"

  private const val PREFS_NAME = "mavqit_native_alarms"
  private const val KEY_ALARMS = "scheduled_alarms_json"
  private const val CHECKIN_PREFS_NAME = "mavqit_checkin_store"
  private const val KEY_CHECKINS = "pending_checkins_json"
  private const val TAG = "MavqitAlarmStore"

  private fun prefs(context: Context) =
    context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  @Synchronized
  private fun readAllRaw(context: Context): MutableList<AlarmSpec> {
    val raw = prefs(context).getString(KEY_ALARMS, null) ?: return mutableListOf()
    val list = mutableListOf<AlarmSpec>()
    try {
      val arr = JSONArray(raw)
      for (i in 0 until arr.length()) {
        val obj = arr.optJSONObject(i) ?: continue
        AlarmSpec.fromJson(obj)?.let { list.add(it) }
      }
    } catch (e: Exception) {
      Log.w(TAG, "Failed to parse stored alarms: ${e.message}")
    }
    return list
  }

  @Synchronized
  private fun writeAllRaw(context: Context, list: List<AlarmSpec>) {
    val arr = JSONArray()
    for (spec in list) {
      arr.put(spec.toJson())
    }
    prefs(context).edit().putString(KEY_ALARMS, arr.toString()).apply()
  }

  fun buildTriggerPendingIntent(context: Context, spec: AlarmSpec): PendingIntent {
    val intent = Intent(context, MavqitAlarmReceiver::class.java).apply {
      action = ACTION_TRIGGER
      data = Uri.parse("mavqit://alarm/${Uri.encode(spec.id)}")
      putExtra(EXTRA_ID, spec.id)
      putExtra(EXTRA_TITLE, spec.title)
      putExtra(EXTRA_BODY, spec.body)
      putExtra(EXTRA_SOUND_NAME, spec.soundName)
      putExtra(EXTRA_MODE, spec.mode)
      putExtra(EXTRA_VIBRATE, spec.vibrate)
      putExtra(EXTRA_LOOP, spec.loop)
      putExtra(EXTRA_FULL_SCREEN, spec.fullScreen)
    }
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    return PendingIntent.getBroadcast(context, spec.id.hashCode(), intent, flags)
  }

  private fun buildShowAppPendingIntent(context: Context, requestCode: Int): PendingIntent {
    val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
      ?: Intent(context, MavqitAlarmActivity::class.java)
    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    return PendingIntent.getActivity(context, requestCode, launchIntent, flags)
  }

  private fun scheduleOnAlarmManager(context: Context, spec: AlarmSpec) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val triggerPI = buildTriggerPendingIntent(context, spec)
    val canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager.canScheduleExactAlarms()

    if (canExact) {
      try {
        val showPI = buildShowAppPendingIntent(context, spec.id.hashCode() + 1)
        val info = AlarmManager.AlarmClockInfo(spec.timestamp, showPI)
        alarmManager.setAlarmClock(info, triggerPI)
        return
      } catch (se: SecurityException) {
        Log.w(TAG, "setAlarmClock denied, falling back to setAndAllowWhileIdle: ${se.message}")
      } catch (e: Exception) {
        Log.w(TAG, "setAlarmClock failed, falling back: ${e.message}")
      }
    }

    AlarmManagerCompat.setAndAllowWhileIdle(
      alarmManager,
      AlarmManager.RTC_WAKEUP,
      spec.timestamp,
      triggerPI
    )
  }

  private fun cancelOnAlarmManager(context: Context, id: String) {
    val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val dummy = AlarmSpec(
      id = id,
      timestamp = 0L,
      title = "",
      body = "",
      soundName = "",
      mode = "prayer",
      vibrate = false,
      loop = false,
      fullScreen = false
    )
    alarmManager.cancel(buildTriggerPendingIntent(context, dummy))
  }

  @Synchronized
  fun scheduleAndSave(context: Context, spec: AlarmSpec) {
    val appCtx = context.applicationContext
    val now = System.currentTimeMillis()
    if (spec.timestamp <= now + 500L) {
      return
    }
    val list = readAllRaw(appCtx).filter { it.id != spec.id && it.timestamp > now - 1000L }.toMutableList()
    list.add(spec)
    writeAllRaw(appCtx, list)
    scheduleOnAlarmManager(appCtx, spec)
  }

  @Synchronized
  fun removeWithoutCancel(context: Context, id: String) {
    val appCtx = context.applicationContext
    val now = System.currentTimeMillis()
    val list = readAllRaw(appCtx).filter { it.id != id && it.timestamp > now - 1000L }
    writeAllRaw(appCtx, list)
  }

  @Synchronized
  fun cancel(context: Context, id: String) {
    val appCtx = context.applicationContext
    cancelOnAlarmManager(appCtx, id)
    removeWithoutCancel(appCtx, id)
  }

  @Synchronized
  fun cancelAll(context: Context) {
    val appCtx = context.applicationContext
    val list = readAllRaw(appCtx)
    for (spec in list) {
      try {
        cancelOnAlarmManager(appCtx, spec.id)
      } catch (_: Exception) {
        // Ignore individual cancel failure
      }
    }
    writeAllRaw(appCtx, emptyList())
  }

  @Synchronized
  fun getAll(context: Context): List<AlarmSpec> {
    val appCtx = context.applicationContext
    val now = System.currentTimeMillis()
    val valid = readAllRaw(appCtx).filter { it.timestamp > now - 1000L }.sortedBy { it.timestamp }
    writeAllRaw(appCtx, valid)
    return valid
  }

  @Synchronized
  fun rescheduleAll(context: Context) {
    val appCtx = context.applicationContext
    val valid = getAll(appCtx)
    for (spec in valid) {
      try {
        scheduleOnAlarmManager(appCtx, spec)
      } catch (e: Exception) {
        Log.w(TAG, "Failed to reschedule alarm ${spec.id}: ${e.message}")
      }
    }
  }

  private fun checkinPrefs(context: Context) =
    context.applicationContext.getSharedPreferences(CHECKIN_PREFS_NAME, Context.MODE_PRIVATE)

  @Synchronized
  fun recordCheckin(context: Context, dateKey: String, prayerKey: String, status: String) {
    if (dateKey.isEmpty() || prayerKey.isEmpty()) return
    val appCtx = context.applicationContext
    val raw = checkinPrefs(appCtx).getString(KEY_CHECKINS, null)
    val kept = mutableListOf<JSONObject>()
    if (!raw.isNullOrEmpty()) {
      try {
        val arr = JSONArray(raw)
        for (i in 0 until arr.length()) {
          val obj = arr.optJSONObject(i) ?: continue
          if (obj.optString("dateKey") == dateKey && obj.optString("prayerKey") == prayerKey) {
            continue
          }
          kept.add(obj)
        }
      } catch (_: Exception) {
        // Ignore corrupt previous array
      }
    }
    kept.add(
      JSONObject().apply {
        put("dateKey", dateKey)
        put("prayerKey", prayerKey)
        put("status", status)
        put("ts", System.currentTimeMillis())
      }
    )
    val trimmed = if (kept.size > 50) kept.subList(kept.size - 50, kept.size) else kept
    val outArr = JSONArray()
    for (o in trimmed) outArr.put(o)
    checkinPrefs(appCtx).edit().putString(KEY_CHECKINS, outArr.toString()).apply()
  }

  @Synchronized
  fun getPendingCheckinsJson(context: Context): String {
    return checkinPrefs(context).getString(KEY_CHECKINS, "[]") ?: "[]"
  }

  @Synchronized
  fun clearPendingCheckins(context: Context) {
    checkinPrefs(context).edit().remove(KEY_CHECKINS).apply()
  }
}
