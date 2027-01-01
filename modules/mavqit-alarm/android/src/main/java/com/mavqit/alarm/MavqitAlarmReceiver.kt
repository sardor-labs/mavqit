package com.mavqit.alarm

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.util.Log
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

class MavqitAlarmReceiver : BroadcastReceiver() {
  companion object {
    private const val TAG = "MavqitAlarmReceiver"
    private const val WAKE_LOCK_TIMEOUT_MS = 10_000L
    private const val CHECKIN_CHANNEL_ID = "mavqit-checkin-v1"
    private const val DIRECT_NOTIF_BASE = 9300
    private const val CHECKIN_NOTIF_BASE = 9500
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
        val title = intent.getStringExtra(AlarmStore.EXTRA_TITLE) ?: "Mavqit"
        val body = intent.getStringExtra(AlarmStore.EXTRA_BODY) ?: ""
        val soundName = intent.getStringExtra(AlarmStore.EXTRA_SOUND_NAME) ?: "alarm_clock"
        val mode = intent.getStringExtra(AlarmStore.EXTRA_MODE) ?: "prayer"
        val vibrate = intent.getBooleanExtra(AlarmStore.EXTRA_VIBRATE, true)
        val loop = intent.getBooleanExtra(AlarmStore.EXTRA_LOOP, false)
        val fullScreen = intent.getBooleanExtra(AlarmStore.EXTRA_FULL_SCREEN, false)
        AlarmStore.removeWithoutCancel(context, id)

        try {
          if (mode == "checkin") {
            showCheckinNotification(context, id, title, body)
            return
          }

          val cleanSound = normalizeSoundName(soundName)
          val hasAudio = cleanSound != "vibrate" && cleanSound != "silent"
          val needsForegroundService = loop || fullScreen || hasAudio

          if (!needsForegroundService) {
            postDirectNotification(context, id, title, body, cleanSound, mode, vibrate, fullScreen)
            return
          }

          val serviceIntent = Intent(context, MavqitAlarmService::class.java).apply {
            this.action = MavqitAlarmService.ACTION_START
            putExtra(AlarmStore.EXTRA_ID, id)
            putExtra(AlarmStore.EXTRA_TITLE, title)
            putExtra(AlarmStore.EXTRA_BODY, body)
            putExtra(AlarmStore.EXTRA_SOUND_NAME, soundName)
            putExtra(AlarmStore.EXTRA_MODE, mode)
            putExtra(AlarmStore.EXTRA_VIBRATE, vibrate)
            putExtra(AlarmStore.EXTRA_LOOP, loop)
            putExtra(AlarmStore.EXTRA_FULL_SCREEN, fullScreen)
          }

          try {
            ContextCompat.startForegroundService(context, serviceIntent)
          } catch (e: Exception) {
            Log.e(TAG, "Failed to start MavqitAlarmService, using direct notification fallback: ${e.message}", e)
            postDirectNotification(context, id, title, body, cleanSound, mode, vibrate, fullScreen)
          }
        } finally {
          try {
            if (wakeLock.isHeld) wakeLock.release()
          } catch (_: Exception) {
            // Ignore wake lock release failure
          }
        }
      }

      AlarmStore.ACTION_CHECKIN_YES,
      AlarmStore.ACTION_CHECKIN_NO -> {
        val dateKey = intent.getStringExtra(AlarmStore.EXTRA_DATE_KEY) ?: ""
        val prayerKey = intent.getStringExtra(AlarmStore.EXTRA_PRAYER_KEY) ?: ""
        val notifId = intent.getIntExtra(AlarmStore.EXTRA_NOTIF_ID, -1)
        val status = if (action == AlarmStore.ACTION_CHECKIN_YES) "yes" else "no"
        AlarmStore.recordCheckin(context, dateKey, prayerKey, status)
        if (notifId != -1) {
          try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.cancel(notifId)
          } catch (_: Exception) {
            // Ignore cancel failure
          }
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

  private fun normalizeSoundName(raw: String): String {
    val clean = if (raw.contains(".")) raw.substring(0, raw.lastIndexOf('.')) else raw
    return when (clean) {
      "adhan_modern", "alarm_clock", "notif_drop", "notif_chime", "notif_soft", "vibrate", "silent" -> clean
      else -> "notif_soft"
    }
  }

  private fun postDirectNotification(
    context: Context,
    id: String,
    title: String,
    body: String,
    cleanSound: String,
    mode: String,
    shouldVibrate: Boolean,
    fullScreen: Boolean
  ) {
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val isSilent = cleanSound == "silent"
    val isVibrateOnly = cleanSound == "vibrate"
    val isAlarm = mode == "alarm" || cleanSound == "alarm_clock" || fullScreen
    val useAlarmUsage = isAlarm || mode == "prayer"
    val channelId = "mavqit-direct-$cleanSound-v2"

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(channelId) == null) {
      val channelLabel = when (cleanSound) {
        "adhan_modern" -> "Namoz vaqtlari (Zamonaviy Azon)"
        "alarm_clock" -> "Tahajjud uyg‘otgichi"
        "notif_drop" -> "Namoz vaqtlari (Klassik)"
        "notif_chime" -> "Namoz vaqtlari (Ksilofon)"
        "notif_soft" -> "Namoz vaqtlari va eslatmalar"
        "vibrate" -> "Namoz vaqtlari (Tebranish)"
        else -> "Namoz vaqtlari (Jim)"
      }
      val importance = if (isSilent) {
        NotificationManager.IMPORTANCE_LOW
      } else {
        NotificationManager.IMPORTANCE_HIGH
      }
      val channel = NotificationChannel(channelId, channelLabel, importance).apply {
        lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
        if (useAlarmUsage) {
          setBypassDnd(true)
        }
        if (isSilent) {
          setSound(null, null)
          enableVibration(false)
        } else if (isVibrateOnly) {
          setSound(null, null)
          enableVibration(true)
          vibrationPattern = longArrayOf(0, 300, 180, 300)
        } else {
          enableVibration(shouldVibrate)
          if (shouldVibrate) {
            vibrationPattern = if (isAlarm) {
              longArrayOf(0, 700, 300, 700, 300, 700)
            } else {
              longArrayOf(0, 220, 120, 220)
            }
          }
          val rawResId = context.resources.getIdentifier(cleanSound, "raw", context.packageName)
          if (rawResId != 0) {
            val soundUri = Uri.Builder()
              .scheme(ContentResolver.SCHEME_ANDROID_RESOURCE)
              .authority(context.packageName)
              .appendPath("raw")
              .appendPath(cleanSound)
              .build()
            val attrs = AudioAttributes.Builder()
              .setUsage(
                if (useAlarmUsage) AudioAttributes.USAGE_ALARM else AudioAttributes.USAGE_NOTIFICATION
              )
              .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
              .build()
            setSound(soundUri, attrs)
          }
        }
      }
      nm.createNotificationChannel(channel)
    }

    val notifId = DIRECT_NOTIF_BASE + (id.hashCode() and 0x7FFF)
    val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
    val contentPI = launchIntent?.let {
      it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      PendingIntent.getActivity(context, "$id-direct-open".hashCode(), it, piFlags)
    }
    val customIcon = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    val smallIcon = if (customIcon != 0) customIcon else context.applicationInfo.icon

    val builder = NotificationCompat.Builder(context, channelId)
      .setSmallIcon(smallIcon)
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(NotificationCompat.BigTextStyle().bigText(body))
      .setCategory(if (isAlarm) NotificationCompat.CATEGORY_ALARM else NotificationCompat.CATEGORY_REMINDER)
      .setPriority(if (isSilent) NotificationCompat.PRIORITY_LOW else NotificationCompat.PRIORITY_HIGH)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setAutoCancel(true)
      .setColor(if (isAlarm) 0xFF818CF8.toInt() else 0xFF065F46.toInt())
      .apply {
        if (contentPI != null) setContentIntent(contentPI)
      }

    if (fullScreen) {
      val alarmIntent = Intent(context, MavqitAlarmActivity::class.java).apply {
        addFlags(
          Intent.FLAG_ACTIVITY_NEW_TASK or
            Intent.FLAG_ACTIVITY_CLEAR_TOP or
            Intent.FLAG_ACTIVITY_SINGLE_TOP
        )
        putExtra(AlarmStore.EXTRA_ID, id)
        putExtra(AlarmStore.EXTRA_TITLE, title)
        putExtra(AlarmStore.EXTRA_BODY, body)
        putExtra(AlarmStore.EXTRA_SOUND_NAME, cleanSound)
      }
      val alarmPI = PendingIntent.getActivity(context, "$id-direct-fs".hashCode(), alarmIntent, piFlags)
      builder.setFullScreenIntent(alarmPI, true)
    }

    nm.notify(notifId, builder.build())
  }

  private fun showCheckinNotification(context: Context, id: String, title: String, body: String) {
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(CHECKIN_CHANNEL_ID) == null) {
      val channel = NotificationChannel(
        CHECKIN_CHANNEL_ID,
        "Namoz nazorati",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Namozdan 30 daqiqa keyin «O‘qidingizmi?» eslatmasi"
        lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
        enableVibration(true)
        vibrationPattern = longArrayOf(0, 180, 100, 180)
        val rawResId = context.resources.getIdentifier("notif_soft", "raw", context.packageName)
        if (rawResId != 0) {
          val soundUri = Uri.Builder()
            .scheme(ContentResolver.SCHEME_ANDROID_RESOURCE)
            .authority(context.packageName)
            .appendPath("raw")
            .appendPath("notif_soft")
            .build()
          val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
          setSound(soundUri, attrs)
        }
      }
      nm.createNotificationChannel(channel)
    }

    // Parse "checkin-YYYY-MM-DD-PrayerKey"
    val parts = id.split("-")
    val dateKey = if (parts.size >= 5) "${parts[1]}-${parts[2]}-${parts[3]}" else ""
    val prayerKey = if (parts.size >= 5) parts[4] else ""
    val notifId = CHECKIN_NOTIF_BASE + (id.hashCode() and 0x7FFF)

    val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

    val yesIntent = Intent(context, MavqitAlarmReceiver::class.java).apply {
      action = AlarmStore.ACTION_CHECKIN_YES
      putExtra(AlarmStore.EXTRA_DATE_KEY, dateKey)
      putExtra(AlarmStore.EXTRA_PRAYER_KEY, prayerKey)
      putExtra(AlarmStore.EXTRA_NOTIF_ID, notifId)
    }
    val yesPI = PendingIntent.getBroadcast(context, "$id-yes".hashCode(), yesIntent, piFlags)

    val noIntent = Intent(context, MavqitAlarmReceiver::class.java).apply {
      action = AlarmStore.ACTION_CHECKIN_NO
      putExtra(AlarmStore.EXTRA_DATE_KEY, dateKey)
      putExtra(AlarmStore.EXTRA_PRAYER_KEY, prayerKey)
      putExtra(AlarmStore.EXTRA_NOTIF_ID, notifId)
    }
    val noPI = PendingIntent.getBroadcast(context, "$id-no".hashCode(), noIntent, piFlags)

    val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
    val contentPI = launchIntent?.let {
      it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      PendingIntent.getActivity(context, "$id-open".hashCode(), it, piFlags)
    }

    val customIcon = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    val smallIcon = if (customIcon != 0) customIcon else context.applicationInfo.icon

    try {
      val compactViews = RemoteViews(context.packageName, R.layout.mavqit_notif_checkin_compact).apply {
        setTextViewText(R.id.tv_ci_title, title)
        setOnClickPendingIntent(R.id.btn_ci_yes, yesPI)
        setOnClickPendingIntent(R.id.btn_ci_no, noPI)
      }

      val expandedViews = RemoteViews(context.packageName, R.layout.mavqit_notif_checkin_expanded).apply {
        setTextViewText(R.id.tv_ci_title, title)
        setTextViewText(R.id.tv_ci_sub, body)
        setOnClickPendingIntent(R.id.btn_ci_yes, yesPI)
        setOnClickPendingIntent(R.id.btn_ci_no, noPI)
      }

      val notif = NotificationCompat.Builder(context, CHECKIN_CHANNEL_ID)
        .setSmallIcon(smallIcon)
        .setContentTitle(title)
        .setContentText(body)
        .setCustomContentView(compactViews)
        .setCustomBigContentView(expandedViews)
        .setCustomHeadsUpContentView(expandedViews)
        .setStyle(NotificationCompat.DecoratedCustomViewStyle())
        .setGroup("mavqit_checkin_$id")
        .setGroupAlertBehavior(NotificationCompat.GROUP_ALERT_ALL)
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setAutoCancel(true)
        .setColor(0xFFE5B94C.toInt())
        .apply {
          if (contentPI != null) setContentIntent(contentPI)
        }
        .build()

      nm.notify(notifId, notif)
    } catch (e: Exception) {
      Log.w(TAG, "Custom check-in RemoteViews failed, using standard actions fallback: ${e.message}")
      val fallbackNotif = NotificationCompat.Builder(context, CHECKIN_CHANNEL_ID)
        .setSmallIcon(smallIcon)
        .setContentTitle(title)
        .setContentText(body)
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setAutoCancel(true)
        .setColor(0xFFE5B94C.toInt())
        .apply {
          if (contentPI != null) setContentIntent(contentPI)
        }
        .addAction(0, "Ha, o‘qidim ✓", yesPI)
        .addAction(0, "Yo‘q", noPI)
        .build()
      nm.notify(notifId, fallbackNotif)
    }
  }
}
