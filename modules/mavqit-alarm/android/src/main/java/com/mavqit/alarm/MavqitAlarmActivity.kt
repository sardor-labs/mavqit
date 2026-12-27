package com.mavqit.alarm

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import java.lang.ref.WeakReference
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MavqitAlarmActivity : Activity() {
  private var alarmId: String = ""
  private var alarmTitle: String = "Tahajjud vaqti"
  private var alarmBody: String = ""
  private var soundName: String = "alarm_clock"

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    applyLockScreenFlags()
    MavqitAlarmService.activeActivityRef = WeakReference(this)
    readIntentData(intent)
    buildUi()
  }

  override fun onNewIntent(intent: Intent?) {
    super.onNewIntent(intent)
    if (intent != null) {
      setIntent(intent)
      readIntentData(intent)
      buildUi()
    }
  }

  private fun applyLockScreenFlags() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    }
    @Suppress("DEPRECATION")
    window.addFlags(
      WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
    )
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        val kgm = getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager
        kgm.requestDismissKeyguard(this, null)
      } catch (_: Exception) {
        // Safe to continue showing over lock screen
      }
    }
  }

  private fun readIntentData(src: Intent?) {
    alarmId = src?.getStringExtra(AlarmStore.EXTRA_ID) ?: ""
    alarmTitle = src?.getStringExtra(AlarmStore.EXTRA_TITLE) ?: "Tahajjud vaqti"
    alarmBody = src?.getStringExtra(AlarmStore.EXTRA_BODY) ?: ""
    soundName = src?.getStringExtra(AlarmStore.EXTRA_SOUND_NAME) ?: "alarm_clock"
  }

  private fun dp(value: Int): Int = TypedValue.applyDimension(
    TypedValue.COMPLEX_UNIT_DIP,
    value.toFloat(),
    resources.displayMetrics
  ).toInt()

  private fun roundedBg(fillColor: Int, strokeColor: Int, strokeWidthDp: Int, radiusDp: Int): GradientDrawable {
    return GradientDrawable().apply {
      shape = GradientDrawable.RECTANGLE
      cornerRadius = dp(radiusDp).toFloat()
      setColor(fillColor)
      setStroke(dp(strokeWidthDp), strokeColor)
    }
  }

  private fun buildUi() {
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setBackgroundColor(Color.parseColor("#050608"))
      setPadding(dp(28), dp(64), dp(28), dp(48))
    }

    // Top Gold Pill
    val badge = TextView(this).apply {
      text = "MAVQIT · BUDILNIK"
      setTextColor(Color.parseColor("#E5B94C"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      letterSpacing = 0.16f
      gravity = Gravity.CENTER
      setPadding(dp(18), dp(8), dp(18), dp(8))
      background = roundedBg(
        fillColor = Color.parseColor("#1D1A12"),
        strokeColor = Color.parseColor("#E5B94C"),
        strokeWidthDp = 1,
        radiusDp = 99
      )
    }
    root.addView(badge)

    // Flexible top spacer
    root.addView(
      LinearLayout(this),
      LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
    )

    // Current Time Clock
    val timeStr = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date())
    val clockView = TextView(this).apply {
      text = timeStr
      setTextColor(Color.parseColor("#E5B94C"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 72f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      gravity = Gravity.CENTER
      fontFeatureSettings = "tnum"
    }
    root.addView(clockView)

    // Title
    val titleView = TextView(this).apply {
      text = alarmTitle
      setTextColor(Color.parseColor("#F8FAFC"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 24f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      gravity = Gravity.CENTER
      setPadding(0, dp(12), 0, dp(8))
    }
    root.addView(titleView)

    // Body
    if (alarmBody.isNotEmpty()) {
      val bodyView = TextView(this).apply {
        text = alarmBody
        setTextColor(Color.parseColor("#A1A1AA"))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
        gravity = Gravity.CENTER
        setLineSpacing(dp(4).toFloat(), 1.0f)
        setPadding(dp(8), 0, dp(8), dp(16))
      }
      root.addView(bodyView)
    }

    // Flexible bottom spacer
    root.addView(
      LinearLayout(this),
      LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1.2f)
    )

    // Giant Emerald/Gold STOP Button
    val stopBtn = Button(this).apply {
      text = "TO‘XTATISH"
      isAllCaps = false
      setTextColor(Color.parseColor("#FFFFFF"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      background = roundedBg(
        fillColor = Color.parseColor("#065F46"),
        strokeColor = Color.parseColor("#E5B94C"),
        strokeWidthDp = 2,
        radiusDp = 18
      )
      setOnClickListener {
        MavqitAlarmService.stop(this@MavqitAlarmActivity)
        finish()
      }
    }
    val stopParams = LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      dp(62)
    ).apply {
      bottomMargin = dp(14)
    }
    root.addView(stopBtn, stopParams)

    // Snooze +5 min Button
    val snoozeBtn = Button(this).apply {
      text = "+5 daqiqa (Keyinroq)"
      isAllCaps = false
      setTextColor(Color.parseColor("#E2E8F0"))
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
      typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
      background = roundedBg(
        fillColor = Color.parseColor("#14161D"),
        strokeColor = Color.parseColor("#2E3342"),
        strokeWidthDp = 1,
        radiusDp = 16
      )
      setOnClickListener {
        val snoozeBroadcast = Intent(this@MavqitAlarmActivity, MavqitAlarmReceiver::class.java).apply {
          action = AlarmStore.ACTION_SNOOZE
          putExtra(AlarmStore.EXTRA_ID, alarmId)
          putExtra(AlarmStore.EXTRA_TITLE, alarmTitle)
          putExtra(AlarmStore.EXTRA_BODY, alarmBody)
          putExtra(AlarmStore.EXTRA_SOUND_NAME, if (soundName == "vibrate" || soundName == "silent") "alarm_clock" else soundName)
        }
        sendBroadcast(snoozeBroadcast)
        finish()
      }
    }
    val snoozeParams = LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      dp(52)
    )
    root.addView(snoozeBtn, snoozeParams)

    setContentView(root)
  }

  @Deprecated("Ignore back button while alarm is actively ringing")
  override fun onBackPressed() {
    // Prevent accidental dismissal without stopping alarm
  }

  override fun onDestroy() {
    if (MavqitAlarmService.activeActivityRef?.get() === this) {
      MavqitAlarmService.activeActivityRef = null
    }
    super.onDestroy()
  }
}
