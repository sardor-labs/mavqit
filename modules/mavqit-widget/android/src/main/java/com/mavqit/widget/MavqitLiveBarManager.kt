package com.mavqit.widget

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import java.util.Locale

object MavqitLiveBarManager {
  const val ACTION_TICK = "com.mavqit.widget.ACTION_LIVE_BAR_TICK"

  private const val PREFS_NAME = "mavqit_widget_store"
  private const val KEY_LIVE_BAR_ENABLED = "live_bar_enabled"
  private const val CHANNEL_ID = "mavqit-live-bar-v1"
  private const val NOTIF_ID = 7790
  private const val TICK_REQUEST_CODE = 7721
  private const val OPEN_REQUEST_CODE = 7722

  private val ALL_KEYS = arrayOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha")
  private val ALL_LABELS = arrayOf("Bomdod", "Quyosh", "Peshin", "Asr", "Shom", "Xufton")

  private val FARZ_KEYS = arrayOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")
  private val FARZ_LABELS = arrayOf("Bomdod", "Peshin", "Asr", "Shom", "Xufton")
  private val EXP_COL_IDS = intArrayOf(
    R.id.lne_col_0, R.id.lne_col_1, R.id.lne_col_2, R.id.lne_col_3, R.id.lne_col_4
  )
  private val EXP_LBL_IDS = intArrayOf(
    R.id.lne_lbl_0, R.id.lne_lbl_1, R.id.lne_lbl_2, R.id.lne_lbl_3, R.id.lne_lbl_4
  )
  private val EXP_TIME_IDS = intArrayOf(
    R.id.lne_time_0, R.id.lne_time_1, R.id.lne_time_2, R.id.lne_time_3, R.id.lne_time_4
  )

  private val COLOR_PILL_EMERALD = Color.parseColor("#FF34D399")
  private val COLOR_PILL_GOLD = Color.parseColor("#FFE5B94C")
  private val COLOR_PILL_URGENT = Color.parseColor("#FFFB923C")
  private val COLOR_ACTIVE_LBL = Color.parseColor("#FFF5D780")
  private val COLOR_ACTIVE_TIME = Color.parseColor("#FFFFFFFF")
  private val COLOR_PAST_LBL = Color.parseColor("#66FFFFFF")
  private val COLOR_PAST_TIME = Color.parseColor("#73FFFFFF")
  private val COLOR_FUTURE_LBL = Color.parseColor("#A6FFFFFF")
  private val COLOR_FUTURE_TIME = Color.parseColor("#E6FFFFFF")

  fun isEnabled(context: Context): Boolean {
    return context.applicationContext
      .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .getBoolean(KEY_LIVE_BAR_ENABLED, false)
  }

  fun setEnabled(context: Context, enabled: Boolean) {
    val appCtx = context.applicationContext
    appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putBoolean(KEY_LIVE_BAR_ENABLED, enabled)
      .apply()
    if (enabled) {
      updateLiveBar(appCtx)
    } else {
      cancelLiveBar(appCtx)
    }
  }

  private fun ensureChannel(context: Context, nm: NotificationManager) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(CHANNEL_ID) == null) {
      val ch = NotificationChannel(
        CHANNEL_ID,
        "Jonli namoz satri",
        NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "Bildirishnoma pardasida keyingi namoz vaqti doim ko‘rinib turadi"
        setShowBadge(false)
        enableLights(false)
        enableVibration(false)
        setSound(null, null)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      }
      nm.createNotificationChannel(ch)
    }
  }

  private fun buildTickPendingIntent(context: Context): PendingIntent {
    val intent = Intent(context, MavqitLiveBarReceiver::class.java).apply {
      action = ACTION_TICK
    }
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    return PendingIntent.getBroadcast(context, TICK_REQUEST_CODE, intent, flags)
  }

  private fun scheduleNextMinuteTick(context: Context) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val now = System.currentTimeMillis()
    val nextMin = ((now / 60_000L) + 1L) * 60_000L + 150L
    val tickPI = buildTickPendingIntent(context)
    val canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
    if (canExact) {
      try {
        am.setExact(AlarmManager.RTC, nextMin, tickPI)
        return
      } catch (_: Exception) {
        // Fall back to inexact RTC
      }
    }
    try {
      am.set(AlarmManager.RTC, nextMin, tickPI)
    } catch (_: Exception) {
      // Ignore scheduling failures
    }
  }

  private fun cancelTick(context: Context) {
    val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    try {
      am.cancel(buildTickPendingIntent(context))
    } catch (_: Exception) {
      // Ignore
    }
  }

  fun cancelLiveBar(context: Context) {
    val appCtx = context.applicationContext
    cancelTick(appCtx)
    try {
      val nm = appCtx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      nm.cancel(NOTIF_ID)
    } catch (_: Exception) {
      // Ignore
    }
  }

  private fun formatDateKey(cal: Calendar): String {
    return String.format(
      Locale.US,
      "%04d-%02d-%02d",
      cal.get(Calendar.YEAR),
      cal.get(Calendar.MONTH) + 1,
      cal.get(Calendar.DAY_OF_MONTH)
    )
  }

  private fun parseTimeMillis(calBase: Calendar, hhmm: String): Long {
    val parts = hhmm.split(":")
    val h = parts.getOrNull(0)?.toIntOrNull() ?: 0
    val m = parts.getOrNull(1)?.toIntOrNull() ?: 0
    return (calBase.clone() as Calendar).apply {
      set(Calendar.HOUR_OF_DAY, h)
      set(Calendar.MINUTE, m)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
  }

  fun updateLiveBar(context: Context) {
    val appCtx = context.applicationContext
    if (!isEnabled(appCtx)) {
      cancelLiveBar(appCtx)
      return
    }
    val raw = MavqitPrayerWidgetProvider.readPayload(appCtx)
    if (raw.isNullOrEmpty()) return

    try {
      val root = JSONObject(raw)
      val cityName = root.optString("cityName", "Toshkent")
      val days: JSONArray = root.optJSONArray("days") ?: return
      if (days.length() == 0) return

      val nowMs = System.currentTimeMillis()
      val todayCal = Calendar.getInstance()
      val yesterdayCal = (todayCal.clone() as Calendar).apply { add(Calendar.DATE, -1) }
      val tomorrowCal = (todayCal.clone() as Calendar).apply { add(Calendar.DATE, 1) }

      val todayKey = formatDateKey(todayCal)
      val yesterdayKey = formatDateKey(yesterdayCal)
      val tomorrowKey = formatDateKey(tomorrowCal)

      var yesterdayObj: JSONObject? = null
      var todayObj: JSONObject? = null
      var tomorrowObj: JSONObject? = null

      for (i in 0 until days.length()) {
        val item = days.optJSONObject(i) ?: continue
        when (item.optString("dateKey", "")) {
          todayKey -> todayObj = item
          yesterdayKey -> yesterdayObj = item
          tomorrowKey -> tomorrowObj = item
        }
      }
      val activeDayObj = todayObj ?: days.optJSONObject(0) ?: return

      val todayMillis = LongArray(6) { idx ->
        parseTimeMillis(todayCal, activeDayObj.optString(ALL_KEYS[idx], "00:00"))
      }

      var nextIdx = -1
      for (i in 0..5) {
        if (todayMillis[i] > nowMs) {
          nextIdx = i
          break
        }
      }

      val displayObj: JSONObject
      val targetMs: Long
      val prevMs: Long

      if (nextIdx == -1) {
        nextIdx = 0
        prevMs = todayMillis[5]
        if (tomorrowObj != null) {
          displayObj = tomorrowObj
          targetMs = parseTimeMillis(tomorrowCal, tomorrowObj.optString("Fajr", "06:00"))
        } else {
          displayObj = activeDayObj
          targetMs = todayMillis[0] + 24L * 60L * 60L * 1000L
        }
      } else {
        displayObj = activeDayObj
        targetMs = todayMillis[nextIdx]
        prevMs = if (nextIdx == 0) {
          if (yesterdayObj != null) {
            parseTimeMillis(yesterdayCal, yesterdayObj.optString("Isha", "19:00"))
          } else {
            todayMillis[5] - 24L * 60L * 60L * 1000L
          }
        } else {
          todayMillis[nextIdx - 1]
        }
      }

      val hijriShort = displayObj.optString("hijriShort", "")
      val nextName = ALL_LABELS[nextIdx]
      val nextTime = displayObj.optString(ALL_KEYS[nextIdx], "--:--")

      val totalMin = ((targetMs - nowMs).coerceAtLeast(0L) / 1000L) / 60L
      val remH = totalMin / 60L
      val remM = totalMin % 60L
      val countdownStr = when {
        totalMin == 0L -> "< 1 daq"
        totalMin < 60L -> "${totalMin} daq"
        remM == 0L -> "${remH} soat"
        else -> "${remH}s ${remM}d"
      }

      val pillBgRes: Int
      val pillTextColor: Int
      when {
        totalMin < 10L -> {
          pillBgRes = R.drawable.mavqit_pill_urgent
          pillTextColor = COLOR_PILL_URGENT
        }
        totalMin < 30L -> {
          pillBgRes = R.drawable.mavqit_pill_gold
          pillTextColor = COLOR_PILL_GOLD
        }
        else -> {
          pillBgRes = R.drawable.mavqit_pill_emerald
          pillTextColor = COLOR_PILL_EMERALD
        }
      }

      val span = (targetMs - prevMs).coerceAtLeast(60_000L)
      val elapsed = (nowMs - prevMs).coerceIn(0L, span)
      val progressPct = ((elapsed.toDouble() / span.toDouble()) * 100.0).toInt().coerceIn(5, 98)

      val afterIdx = if (nextIdx == 5) 0 else nextIdx + 1
      val afterName = ALL_LABELS[afterIdx]
      val afterTime = if (nextIdx == 5) {
        tomorrowObj?.optString("Fajr", activeDayObj.optString("Fajr", "--:--"))
          ?: activeDayObj.optString("Fajr", "--:--")
      } else {
        displayObj.optString(ALL_KEYS[afterIdx], "--:--")
      }

      val metaText = if (hijriShort.isNotEmpty()) "$cityName · $hijriShort" else cityName
      val afterText = "Keyingi: $afterName $afterTime"

      val compact = RemoteViews(appCtx.packageName, R.layout.mavqit_notif_live_compact).apply {
        setTextViewText(R.id.tv_ln_name, nextName)
        setTextViewText(R.id.tv_ln_time, nextTime)
        setTextViewText(R.id.tv_ln_pill, countdownStr)
        setInt(R.id.tv_ln_pill, "setBackgroundResource", pillBgRes)
        setTextColor(R.id.tv_ln_pill, pillTextColor)
        setProgressBar(R.id.ln_progress, 100, progressPct, false)
        setTextViewText(R.id.tv_ln_meta, metaText)
        setTextViewText(R.id.tv_ln_after, afterText)
      }

      val nextFarzKey = when (nextIdx) {
        0 -> "Fajr"
        1, 2 -> "Dhuhr"
        3 -> "Asr"
        4 -> "Maghrib"
        else -> "Isha"
      }
      val activeFarzIdx = FARZ_KEYS.indexOf(nextFarzKey).coerceAtLeast(0)

      val expanded = RemoteViews(appCtx.packageName, R.layout.mavqit_notif_live_expanded).apply {
        setTextViewText(R.id.tv_lne_name, nextName)
        setTextViewText(R.id.tv_lne_time, nextTime)
        setTextViewText(R.id.tv_lne_pill, countdownStr)
        setInt(R.id.tv_lne_pill, "setBackgroundResource", pillBgRes)
        setTextColor(R.id.tv_lne_pill, pillTextColor)
        setProgressBar(R.id.lne_progress, 100, progressPct, false)
        setTextViewText(R.id.tv_lne_meta, metaText)
        setTextViewText(R.id.tv_lne_after, afterText)

        for (i in 0..4) {
          val tVal = displayObj.optString(FARZ_KEYS[i], "--:--")
          setTextViewText(EXP_LBL_IDS[i], FARZ_LABELS[i])
          setTextViewText(EXP_TIME_IDS[i], tVal)
          if (i == activeFarzIdx) {
            setInt(EXP_COL_IDS[i], "setBackgroundResource", R.drawable.mavqit_widget_active_pill)
            setTextColor(EXP_LBL_IDS[i], COLOR_ACTIVE_LBL)
            setTextColor(EXP_TIME_IDS[i], COLOR_ACTIVE_TIME)
          } else if (i < activeFarzIdx) {
            setInt(EXP_COL_IDS[i], "setBackgroundResource", 0)
            setTextColor(EXP_LBL_IDS[i], COLOR_PAST_LBL)
            setTextColor(EXP_TIME_IDS[i], COLOR_PAST_TIME)
          } else {
            setInt(EXP_COL_IDS[i], "setBackgroundResource", 0)
            setTextColor(EXP_LBL_IDS[i], COLOR_FUTURE_LBL)
            setTextColor(EXP_TIME_IDS[i], COLOR_FUTURE_TIME)
          }
        }
      }

      val nm = appCtx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      ensureChannel(appCtx, nm)

      val launchIntent = appCtx.packageManager.getLaunchIntentForPackage(appCtx.packageName)
      val openPI = launchIntent?.let {
        it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        PendingIntent.getActivity(
          appCtx,
          OPEN_REQUEST_CODE,
          it,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
      }

      val customIcon = appCtx.resources.getIdentifier("notification_icon", "drawable", appCtx.packageName)
      val smallIcon = if (customIcon != 0) customIcon else appCtx.applicationInfo.icon

      val notif = NotificationCompat.Builder(appCtx, CHANNEL_ID)
        .setSmallIcon(smallIcon)
        .setContentTitle("$nextName $nextTime · $countdownStr")
        .setContentText(metaText)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setSilent(true)
        .setShowWhen(false)
        .setPriority(NotificationCompat.PRIORITY_LOW)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setStyle(NotificationCompat.DecoratedCustomViewStyle())
        .setCustomContentView(compact)
        .setCustomBigContentView(expanded)
        .apply {
          if (openPI != null) setContentIntent(openPI)
        }
        .build()

      try {
        nm.notify(NOTIF_ID, notif)
      } catch (_: SecurityException) {
        // Notification permission not granted yet
        cancelTick(appCtx)
        return
      }

      scheduleNextMinuteTick(appCtx)
    } catch (_: Exception) {
      // Ignore malformed cache safely
    }
  }
}
