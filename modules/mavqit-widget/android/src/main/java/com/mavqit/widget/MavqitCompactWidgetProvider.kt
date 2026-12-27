package com.mavqit.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import java.util.Locale

class MavqitCompactWidgetProvider : AppWidgetProvider() {
  companion object {
    const val ACTION_TICK = "com.mavqit.widget.ACTION_COMPACT_TICK"
    private const val TICK_REQUEST_CODE = 7711
    private const val OPEN_REQUEST_CODE = 7712

    private val PRAYER_KEYS = arrayOf("Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha")
    private val PRAYER_LABELS = arrayOf("Bomdod", "Quyosh", "Peshin", "Asr", "Shom", "Xufton")

    private val COLOR_PILL_EMERALD = Color.parseColor("#FF34D399")
    private val COLOR_PILL_GOLD = Color.parseColor("#FFE5B94C")
    private val COLOR_PILL_URGENT = Color.parseColor("#FFFB923C")

    fun updateAllWidgets(context: Context) {
      val appCtx = context.applicationContext
      val mgr = AppWidgetManager.getInstance(appCtx)
      val component = ComponentName(appCtx, MavqitCompactWidgetProvider::class.java)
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
      val intent = Intent(context, MavqitCompactWidgetProvider::class.java).apply {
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

    private fun buildRemoteViews(context: Context): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.mavqit_widget_compact)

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
        views.setOnClickPendingIntent(R.id.compact_root, openPI)
      }

      val raw = MavqitPrayerWidgetProvider.readPayload(context)
      if (raw.isNullOrEmpty()) {
        views.setTextViewText(R.id.tv_c_next_name, "Mavqit")
        views.setTextViewText(R.id.tv_c_next_time, "--:--")
        views.setTextViewText(R.id.tv_c_pill, "--")
        views.setTextViewText(R.id.tv_c_meta, "Ilovani oching")
        views.setTextViewText(R.id.tv_c_after, "")
        views.setProgressBar(R.id.compact_progress, 100, 0, false)
        return views
      }

      try {
        val root = JSONObject(raw)
        val cityName = root.optString("cityName", "Toshkent")
        val days: JSONArray = root.optJSONArray("days") ?: return views
        if (days.length() == 0) return views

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
          val dk = item.optString("dateKey", "")
          when (dk) {
            todayKey -> todayObj = item
            yesterdayKey -> yesterdayObj = item
            tomorrowKey -> tomorrowObj = item
          }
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
        val prevMs: Long

        if (nextIdx == -1) {
          // After Xufton: roll over to tomorrow's Bomdod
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
        val nextName = PRAYER_LABELS[nextIdx]
        val nextTime = displayObj.optString(PRAYER_KEYS[nextIdx], "--:--")

        val remainingSec = (targetMs - nowMs).coerceAtLeast(0L) / 1000L
        val totalMin = remainingSec / 60L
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
        val afterName = PRAYER_LABELS[afterIdx]
        val afterTime = if (nextIdx == 5) {
          tomorrowObj?.optString("Fajr", activeDayObj.optString("Fajr", "--:--"))
            ?: activeDayObj.optString("Fajr", "--:--")
        } else {
          displayObj.optString(PRAYER_KEYS[afterIdx], "--:--")
        }

        val metaText = if (hijriShort.isNotEmpty()) "$cityName · $hijriShort" else cityName

        views.setTextViewText(R.id.tv_c_next_name, nextName)
        views.setTextViewText(R.id.tv_c_next_time, nextTime)
        views.setTextViewText(R.id.tv_c_pill, countdownStr)
        views.setInt(R.id.tv_c_pill, "setBackgroundResource", pillBgRes)
        views.setTextColor(R.id.tv_c_pill, pillTextColor)
        views.setProgressBar(R.id.compact_progress, 100, progressPct, false)
        views.setTextViewText(R.id.tv_c_meta, metaText)
        views.setTextViewText(R.id.tv_c_after, "Keyingi: $afterName $afterTime")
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
