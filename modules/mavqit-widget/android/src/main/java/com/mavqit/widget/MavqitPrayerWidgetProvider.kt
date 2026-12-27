package com.mavqit.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Build
import android.text.SpannableString
import android.text.style.StyleSpan
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import java.util.Locale

class MavqitPrayerWidgetProvider : AppWidgetProvider() {
  companion object {
    const val ACTION_TICK = "com.mavqit.widget.ACTION_TICK"
    private const val PREFS_NAME = "mavqit_widget_store"
    private const val KEY_PAYLOAD = "widget_payload_json"
    private const val TICK_REQUEST_CODE = 7701
    private const val OPEN_REQUEST_CODE = 7702

    private val PRAYER_KEYS = arrayOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha")
    private val PRAYER_LABELS = arrayOf("Bomdod", "Quyosh", "Peshin", "Asr", "Shom", "Xufton")

    private val COL_IDS = intArrayOf(
      R.id.col_0, R.id.col_1, R.id.col_2, R.id.col_3, R.id.col_4, R.id.col_5
    )
    private val LBL_IDS = intArrayOf(
      R.id.lbl_0, R.id.lbl_1, R.id.lbl_2, R.id.lbl_3, R.id.lbl_4, R.id.lbl_5
    )
    private val TIME_IDS = intArrayOf(
      R.id.time_0, R.id.time_1, R.id.time_2, R.id.time_3, R.id.time_4, R.id.time_5
    )
    private val DOT_IDS = intArrayOf(
      R.id.dot_0, R.id.dot_1, R.id.dot_2, R.id.dot_3, R.id.dot_4, R.id.dot_5
    )

    private val COLOR_ACTIVE_LBL = Color.parseColor("#FFF5D780")
    private val COLOR_ACTIVE_TIME = Color.parseColor("#FFFFFFFF")
    private val COLOR_PAST_LBL = Color.parseColor("#66FFFFFF")
    private val COLOR_PAST_TIME = Color.parseColor("#73FFFFFF")
    private val COLOR_FUTURE_LBL = Color.parseColor("#A6FFFFFF")
    private val COLOR_FUTURE_TIME = Color.parseColor("#E6FFFFFF")

    private val COLOR_HALQA_EMERALD_TOP = Color.parseColor("#FF34D399")
    private val COLOR_HALQA_EMERALD_BOT = Color.parseColor("#E6A7F3D0")
    private val COLOR_HALQA_GOLD_TOP = Color.parseColor("#FFE5B94C")
    private val COLOR_HALQA_GOLD_BOT = Color.parseColor("#E6F5D780")
    private val COLOR_HALQA_URGENT_TOP = Color.parseColor("#FFFB923C")
    private val COLOR_HALQA_URGENT_BOT = Color.parseColor("#E6FED7AA")

    fun savePayload(context: Context, payloadJson: String) {
      context.applicationContext
        .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit()
        .putString(KEY_PAYLOAD, payloadJson)
        .apply()
    }

    fun readPayload(context: Context): String? {
      return context.applicationContext
        .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .getString(KEY_PAYLOAD, null)
    }

    fun updateAllWidgets(context: Context) {
      val appCtx = context.applicationContext
      val mgr = AppWidgetManager.getInstance(appCtx)
      val component = ComponentName(appCtx, MavqitPrayerWidgetProvider::class.java)
      val ids = mgr.getAppWidgetIds(component)
      if (ids.isEmpty()) {
        cancelTick(appCtx)
        return
      }
      val views = buildRemoteViews(appCtx)
      for (id in ids) {
        mgr.updateAppWidget(id, views)
      }
      scheduleNextMinuteTick(appCtx)
    }

    private fun buildTickPendingIntent(context: Context): PendingIntent {
      val intent = Intent(context, MavqitPrayerWidgetProvider::class.java).apply {
        action = ACTION_TICK
      }
      val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      return PendingIntent.getBroadcast(context, TICK_REQUEST_CODE, intent, flags)
    }

    private fun scheduleNextMinuteTick(context: Context) {
      val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
      val now = System.currentTimeMillis()
      val nextMin = ((now / 60_000L) + 1L) * 60_000L + 100L
      val tickPI = buildTickPendingIntent(context)
      val canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
      if (canExact) {
        try {
          am.setExact(AlarmManager.RTC, nextMin, tickPI)
          return
        } catch (_: Exception) {
          // Fall back to inexact RTC alarm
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
        // Ignore cancel failures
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
      val c = (calBase.clone() as Calendar).apply {
        set(Calendar.HOUR_OF_DAY, h)
        set(Calendar.MINUTE, m)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }
      return c.timeInMillis
    }

    private fun boldText(value: String): SpannableString {
      return SpannableString(value).apply {
        setSpan(StyleSpan(Typeface.BOLD), 0, value.length, 0)
      }
    }

    private fun buildRemoteViews(context: Context): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.mavqit_widget_shohona)

      // Tap anywhere on widget to open Mavqit
      val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
      if (launchIntent != null) {
        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        val openPI = PendingIntent.getActivity(
          context,
          OPEN_REQUEST_CODE,
          launchIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        views.setOnClickPendingIntent(R.id.widget_root, openPI)
      }

      val raw = readPayload(context)

      if (raw.isNullOrEmpty()) {
        views.setTextViewText(R.id.tv_city, "Mavqit")
        views.setTextViewText(R.id.tv_hijri, "Ilovani oching")
        views.setTextViewText(R.id.tv_countdown_top, "--:--")
        views.setTextViewText(R.id.tv_countdown_bot, "qoldi")
        return views
      }

      try {
        val root = JSONObject(raw)
        val cityName = root.optString("cityName", "Toshkent")
        val days: JSONArray = root.optJSONArray("days") ?: return views
        if (days.length() == 0) return views

        val nowMs = System.currentTimeMillis()
        val todayCal = Calendar.getInstance()
        val tomorrowCal = (todayCal.clone() as Calendar).apply { add(Calendar.DATE, 1) }

        val todayKey = formatDateKey(todayCal)
        val tomorrowKey = formatDateKey(tomorrowCal)

        var todayObj: JSONObject? = null
        var tomorrowObj: JSONObject? = null

        for (i in 0 until days.length()) {
          val item = days.optJSONObject(i) ?: continue
          val dk = item.optString("dateKey", "")
          if (dk == todayKey) todayObj = item
          else if (dk == tomorrowKey) tomorrowObj = item
        }

        if (todayObj == null) {
          todayObj = days.optJSONObject(0)
        }
        val activeDayObj = todayObj ?: return views

        val todayMillis = LongArray(6) { idx ->
          parseTimeMillis(todayCal, activeDayObj.optString(PRAYER_KEYS[idx], "00:00"))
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

        if (nextIdx == -1) {
          // After Xufton: roll over to tomorrow's Bomdod
          nextIdx = 0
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
        }

        val hijriShort = displayObj.optString("hijriShort", "")
        val nextName = PRAYER_LABELS[nextIdx]
        val nextTime = displayObj.optString(PRAYER_KEYS[nextIdx], "--:--")

        val remainingSec = (targetMs - nowMs).coerceAtLeast(0L) / 1000L
        val totalMin = remainingSec / 60L
        val remH = totalMin / 60L
        val remM = totalMin % 60L
        val countdownTop: String
        val countdownBot: String
        when {
          totalMin == 0L -> {
            countdownTop = "<1"
            countdownBot = "daq"
          }
          totalMin < 60L -> {
            countdownTop = "$totalMin"
            countdownBot = "daq"
          }
          else -> {
            countdownTop = String.format(Locale.US, "%d:%02d", remH, remM)
            countdownBot = "qoldi"
          }
        }

        val halqaBgRes: Int
        val halqaTopColor: Int
        val halqaBotColor: Int
        when {
          totalMin < 10L -> {
            halqaBgRes = R.drawable.mavqit_halqa_urgent
            halqaTopColor = COLOR_HALQA_URGENT_TOP
            halqaBotColor = COLOR_HALQA_URGENT_BOT
          }
          totalMin < 30L -> {
            halqaBgRes = R.drawable.mavqit_halqa_gold
            halqaTopColor = COLOR_HALQA_GOLD_TOP
            halqaBotColor = COLOR_HALQA_GOLD_BOT
          }
          else -> {
            halqaBgRes = R.drawable.mavqit_halqa_emerald
            halqaTopColor = COLOR_HALQA_EMERALD_TOP
            halqaBotColor = COLOR_HALQA_EMERALD_BOT
          }
        }

        views.setTextViewText(R.id.tv_city, cityName)
        views.setTextViewText(R.id.tv_hijri, hijriShort)
        views.setTextViewText(R.id.tv_next_name, nextName)
        views.setTextViewText(R.id.tv_next_time, nextTime)
        views.setInt(R.id.halqa_wrap, "setBackgroundResource", halqaBgRes)
        views.setTextViewText(R.id.tv_countdown_top, countdownTop)
        views.setTextColor(R.id.tv_countdown_top, halqaTopColor)
        views.setTextViewText(R.id.tv_countdown_bot, countdownBot)
        views.setTextColor(R.id.tv_countdown_bot, halqaBotColor)
        views.setProgressBar(R.id.timeline_progress, 100, nextIdx * 20, false)

        for (i in 0..5) {
          val label = PRAYER_LABELS[i]
          val timeVal = displayObj.optString(PRAYER_KEYS[i], "--:--")

          if (i == nextIdx) {
            views.setInt(COL_IDS[i], "setBackgroundResource", R.drawable.mavqit_widget_active_pill)
            views.setTextViewText(LBL_IDS[i], boldText(label))
            views.setTextColor(LBL_IDS[i], COLOR_ACTIVE_LBL)
            views.setTextViewText(TIME_IDS[i], boldText(timeVal))
            views.setTextColor(TIME_IDS[i], COLOR_ACTIVE_TIME)
            views.setImageViewResource(DOT_IDS[i], R.drawable.mavqit_dot_active)
          } else if (i < nextIdx) {
            views.setInt(COL_IDS[i], "setBackgroundResource", 0)
            views.setTextViewText(LBL_IDS[i], label)
            views.setTextColor(LBL_IDS[i], COLOR_PAST_LBL)
            views.setTextViewText(TIME_IDS[i], boldText(timeVal))
            views.setTextColor(TIME_IDS[i], COLOR_PAST_TIME)
            views.setImageViewResource(DOT_IDS[i], R.drawable.mavqit_dot_past)
          } else {
            views.setInt(COL_IDS[i], "setBackgroundResource", 0)
            views.setTextViewText(LBL_IDS[i], label)
            views.setTextColor(LBL_IDS[i], COLOR_FUTURE_LBL)
            views.setTextViewText(TIME_IDS[i], boldText(timeVal))
            views.setTextColor(TIME_IDS[i], COLOR_FUTURE_TIME)
            views.setImageViewResource(DOT_IDS[i], R.drawable.mavqit_dot_future)
          }
        }
      } catch (_: Exception) {
        // Keep layout defaults safely on malformed cache
      }

      return views
    }
  }

  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    updateAllWidgets(context)
  }

  override fun onEnabled(context: Context) {
    scheduleNextMinuteTick(context.applicationContext)
  }

  override fun onDisabled(context: Context) {
    cancelTick(context.applicationContext)
  }

  override fun onReceive(context: Context, intent: Intent?) {
    super.onReceive(context, intent)
    when (intent?.action) {
      ACTION_TICK,
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_TIME_CHANGED,
      Intent.ACTION_TIMEZONE_CHANGED,
      Intent.ACTION_DATE_CHANGED -> {
        updateAllWidgets(context)
      }
    }
  }
}
