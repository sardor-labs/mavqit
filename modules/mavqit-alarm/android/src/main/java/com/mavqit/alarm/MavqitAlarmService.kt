package com.mavqit.alarm

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import androidx.core.app.NotificationCompat
import java.lang.ref.WeakReference

class MavqitAlarmService : Service() {
  companion object {
    const val ACTION_START = "com.mavqit.alarm.SERVICE_START"

    private const val ACTIVE_CHANNEL_ID = "mavqit-active-alarm-v1"
    private const val POSTED_CHANNEL_ID = "mavqit-posted-prayer-v1"
    private const val NOTIF_ID_ACTIVE = 9001
    private const val NOTIF_ID_DONE_BASE = 9100
    private const val AUTO_STOP_LOOP_MS = 180_000L
    private const val SILENT_STOP_MS = 1_500L
    private const val TAG = "MavqitAlarmService"

    @Volatile
    var activeActivityRef: WeakReference<MavqitAlarmActivity>? = null

    @Volatile
    private var activeServiceRef: WeakReference<MavqitAlarmService>? = null

    fun stop(context: Context) {
      activeServiceRef?.get()?.releaseResources()
      activeActivityRef?.get()?.let { activity ->
        try {
          activity.finish()
        } catch (_: Exception) {
          // Ignore
        }
      }
      activeActivityRef = null
      try {
        context.applicationContext.stopService(
          Intent(context.applicationContext, MavqitAlarmService::class.java)
        )
      } catch (_: Exception) {
        // Ignore
      }
      try {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.cancel(NOTIF_ID_ACTIVE)
      } catch (_: Exception) {
        // Ignore
      }
    }
  }

  private var mediaPlayer: MediaPlayer? = null
  private var vibrator: Vibrator? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private val autoStopHandler = Handler(Looper.getMainLooper())
  private var stopRunnable: Runnable? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    activeServiceRef = WeakReference(this)
    ensureSilentChannels()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent == null || intent.action == AlarmStore.ACTION_STOP) {
      stopSelf()
      return START_NOT_STICKY
    }

    val id = intent.getStringExtra(AlarmStore.EXTRA_ID) ?: "alarm_${System.currentTimeMillis()}"
    val title = intent.getStringExtra(AlarmStore.EXTRA_TITLE) ?: "Mavqit"
    val body = intent.getStringExtra(AlarmStore.EXTRA_BODY) ?: ""
    val soundName = intent.getStringExtra(AlarmStore.EXTRA_SOUND_NAME) ?: "alarm_clock"
    val mode = intent.getStringExtra(AlarmStore.EXTRA_MODE) ?: "prayer"
    val shouldVibrate = intent.getBooleanExtra(AlarmStore.EXTRA_VIBRATE, true)
    val shouldLoop = intent.getBooleanExtra(AlarmStore.EXTRA_LOOP, false)
    val isFullScreen = intent.getBooleanExtra(AlarmStore.EXTRA_FULL_SCREEN, false)

    // Cancel any previous playback before starting new alarm
    releaseResources()
    acquireWakeLock()

    val smallIconRes = resolveSmallIcon()

    val stopIntent = Intent(this, MavqitAlarmReceiver::class.java).apply {
      action = AlarmStore.ACTION_STOP
      putExtra(AlarmStore.EXTRA_ID, id)
    }
    val stopPI = PendingIntent.getBroadcast(
      this,
      NOTIF_ID_ACTIVE + 1,
      stopIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val snoozeIntent = Intent(this, MavqitAlarmReceiver::class.java).apply {
      action = AlarmStore.ACTION_SNOOZE
      putExtra(AlarmStore.EXTRA_ID, id)
      putExtra(AlarmStore.EXTRA_TITLE, title)
      putExtra(AlarmStore.EXTRA_BODY, body)
      putExtra(AlarmStore.EXTRA_SOUND_NAME, if (soundName == "vibrate" || soundName == "silent") "alarm_clock" else soundName)
    }
    val snoozePI = PendingIntent.getBroadcast(
      this,
      NOTIF_ID_ACTIVE + 2,
      snoozeIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val activityIntent = Intent(this, MavqitAlarmActivity::class.java).apply {
      addFlags(
        Intent.FLAG_ACTIVITY_NEW_TASK or
          Intent.FLAG_ACTIVITY_CLEAR_TOP or
          Intent.FLAG_ACTIVITY_SINGLE_TOP
      )
      putExtra(AlarmStore.EXTRA_ID, id)
      putExtra(AlarmStore.EXTRA_TITLE, title)
      putExtra(AlarmStore.EXTRA_BODY, body)
      putExtra(AlarmStore.EXTRA_SOUND_NAME, soundName)
    }
    val activityPI = PendingIntent.getActivity(
      this,
      NOTIF_ID_ACTIVE + 3,
      activityIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val appLaunchIntent = packageManager.getLaunchIntentForPackage(packageName)
    val contentPI = if (isFullScreen || appLaunchIntent == null) {
      activityPI
    } else {
      PendingIntent.getActivity(
        this,
        NOTIF_ID_ACTIVE + 4,
        appLaunchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

    val builder = NotificationCompat.Builder(this, ACTIVE_CHANNEL_ID)
      .setSmallIcon(smallIconRes)
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(NotificationCompat.BigTextStyle().bigText(body))
      .setCategory(
        if (isFullScreen || mode == "alarm") {
          NotificationCompat.CATEGORY_ALARM
        } else {
          NotificationCompat.CATEGORY_REMINDER
        }
      )
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(shouldLoop)
      .setAutoCancel(!shouldLoop)
      .setSilent(true)
      .setColor(if (mode == "alarm") 0xFF818CF8.toInt() else 0xFF065F46.toInt())
      .setContentIntent(contentPI)
      .addAction(0, "To‘xtatish", stopPI)

    if (isFullScreen) {
      builder.addAction(0, "+5 daqiqa", snoozePI)
      builder.setFullScreenIntent(activityPI, true)
    }

    val notification = builder.build()
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        startForeground(
          NOTIF_ID_ACTIVE,
          notification,
          ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
        )
      } else {
        startForeground(NOTIF_ID_ACTIVE, notification)
      }
    } catch (e: Exception) {
      Log.e(TAG, "startForeground failed, posting direct tray notification fallback: ${e.message}", e)
      postTrayNotification(id, title, body, mode)
    }

    if (isFullScreen) {
      try {
        startActivity(activityIntent)
      } catch (e: Exception) {
        Log.w(TAG, "Direct startActivity blocked, relying on fullScreenIntent: ${e.message}")
      }
    }

    if (shouldVibrate) {
      startVibration(shouldLoop)
    }

    val hasAudio = soundName.isNotEmpty() && soundName != "vibrate" && soundName != "silent"
    val audioStarted = if (hasAudio) {
      startAlarmAudio(id, title, body, soundName, shouldLoop)
    } else {
      false
    }

    if (!audioStarted) {
      postTrayNotification(id, title, body, mode)
      if (shouldLoop) {
        // Still keep the full-screen alarm active with vibration for up to 3 minutes
        scheduleAutoStop(AUTO_STOP_LOOP_MS)
      } else {
        scheduleAutoStop(SILENT_STOP_MS)
      }
    } else if (shouldLoop) {
      scheduleAutoStop(AUTO_STOP_LOOP_MS)
    }

    return START_NOT_STICKY
  }

  private fun startAlarmAudio(
    id: String,
    title: String,
    body: String,
    soundName: String,
    shouldLoop: Boolean
  ): Boolean {
    val cleanName = if (soundName.contains(".")) {
      soundName.substring(0, soundName.lastIndexOf('.'))
    } else {
      soundName
    }
    val resId = resources.getIdentifier(cleanName, "raw", packageName)
    if (resId == 0) {
      Log.w(TAG, "Raw sound resource not found: $cleanName")
      return false
    }

    return try {
      val afd = resources.openRawResourceFd(resId) ?: return false
      val player = MediaPlayer()
      val attrs = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()

      player.setAudioAttributes(attrs)
      player.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
      afd.close()
      player.isLooping = shouldLoop
      player.setVolume(1.0f, 1.0f)

      if (!shouldLoop) {
        player.setOnCompletionListener {
          postTrayNotification(id, title, body, "prayer")
          releaseResources()
          stopForegroundSafe()
          stopSelf()
        }
      }
      player.setOnErrorListener { _, what, extra ->
        Log.e(TAG, "MediaPlayer error what=$what extra=$extra")
        postTrayNotification(id, title, body, "prayer")
        releaseResources()
        stopForegroundSafe()
        stopSelf()
        true
      }

      player.prepare()
      player.start()
      mediaPlayer = player
      true
    } catch (e: Exception) {
      Log.e(TAG, "Failed to play raw sound $cleanName: ${e.message}", e)
      false
    }
  }

  private fun startVibration(shouldLoop: Boolean) {
    try {
      val vib = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
        vm.defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
      }
      vibrator = vib
      val pattern = if (shouldLoop) {
        longArrayOf(0, 700, 300, 700, 300)
      } else {
        longArrayOf(0, 250, 150, 250)
      }
      val repeatIndex = if (shouldLoop) 0 else -1

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val effect = VibrationEffect.createWaveform(pattern, repeatIndex)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          val vibAttrs = VibrationAttributes.Builder()
            .setUsage(VibrationAttributes.USAGE_ALARM)
            .build()
          vib.vibrate(effect, vibAttrs)
        } else {
          val audioAttrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
          @Suppress("DEPRECATION")
          vib.vibrate(effect, audioAttrs)
        }
      } else {
        @Suppress("DEPRECATION")
        vib.vibrate(pattern, repeatIndex)
      }
    } catch (e: Exception) {
      Log.w(TAG, "Vibration failed: ${e.message}")
    }
  }

  private fun postTrayNotification(id: String, title: String, body: String, mode: String) {
    try {
      val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
      val contentPI = launchIntent?.let {
        PendingIntent.getActivity(
          this,
          NOTIF_ID_DONE_BASE + id.hashCode(),
          it,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
      }

      val notif = NotificationCompat.Builder(this, POSTED_CHANNEL_ID)
        .setSmallIcon(resolveSmallIcon())
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setAutoCancel(true)
        .setSilent(true)
        .setColor(if (mode == "alarm") 0xFF818CF8.toInt() else 0xFF065F46.toInt())
        .apply {
          if (contentPI != null) setContentIntent(contentPI)
        }
        .build()

      nm.notify(NOTIF_ID_DONE_BASE + (id.hashCode() and 0x7FFF), notif)
    } catch (e: Exception) {
      Log.w(TAG, "Failed to post tray notification: ${e.message}")
    }
  }

  private fun ensureSilentChannels() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    if (nm.getNotificationChannel(ACTIVE_CHANNEL_ID) == null) {
      val activeChannel = NotificationChannel(
        ACTIVE_CHANNEL_ID,
        "Mavqit faol budilnik",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Budilnik va azon chalinayotgan paytdagi boshqaruv bildirishnomasi"
        setSound(null, null)
        enableVibration(false)
        lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
      }
      nm.createNotificationChannel(activeChannel)
    }

    if (nm.getNotificationChannel(POSTED_CHANNEL_ID) == null) {
      val postedChannel = NotificationChannel(
        POSTED_CHANNEL_ID,
        "Mavqit namoz bildirishnomalari",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Azon yoki eslatma chalingandan keyin qoladigan xabar"
        setSound(null, null)
        enableVibration(false)
        lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
      }
      nm.createNotificationChannel(postedChannel)
    }
  }

  private fun resolveSmallIcon(): Int {
    val customIcon = resources.getIdentifier("notification_icon", "drawable", packageName)
    return if (customIcon != 0) customIcon else applicationInfo.icon
  }

  private fun acquireWakeLock() {
    try {
      val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
      val wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "mavqit:alarm_service_wake")
      wl.acquire(AUTO_STOP_LOOP_MS + 10_000L)
      wakeLock = wl
    } catch (_: Exception) {
      // Ignore
    }
  }

  private fun scheduleAutoStop(delayMs: Long) {
    stopRunnable?.let { autoStopHandler.removeCallbacks(it) }
    val runnable = Runnable {
      releaseResources()
      activeActivityRef?.get()?.let { act ->
        try {
          act.finish()
        } catch (_: Exception) {
          // Ignore
        }
      }
      activeActivityRef = null
      stopForegroundSafe()
      stopSelf()
    }
    stopRunnable = runnable
    autoStopHandler.postDelayed(runnable, delayMs)
  }

  private fun stopForegroundSafe() {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
        stopForeground(STOP_FOREGROUND_REMOVE)
      } else {
        @Suppress("DEPRECATION")
        stopForeground(true)
      }
    } catch (_: Exception) {
      // Ignore
    }
  }

  private fun releaseResources() {
    stopRunnable?.let { autoStopHandler.removeCallbacks(it) }
    stopRunnable = null

    try {
      mediaPlayer?.let { p ->
        if (p.isPlaying) p.stop()
        p.reset()
        p.release()
      }
    } catch (_: Exception) {
      // Ignore
    }
    mediaPlayer = null

    try {
      vibrator?.cancel()
    } catch (_: Exception) {
      // Ignore
    }
    vibrator = null

    try {
      wakeLock?.let { wl ->
        if (wl.isHeld) wl.release()
      }
    } catch (_: Exception) {
      // Ignore
    }
    wakeLock = null
  }

  override fun onDestroy() {
    releaseResources()
    if (activeServiceRef?.get() === this) {
      activeServiceRef = null
    }
    super.onDestroy()
  }
}
