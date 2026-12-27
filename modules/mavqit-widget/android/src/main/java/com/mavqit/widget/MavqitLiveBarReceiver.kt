package com.mavqit.widget

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class MavqitLiveBarReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    when (intent?.action) {
      MavqitLiveBarManager.ACTION_TICK,
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_TIME_CHANGED,
      Intent.ACTION_TIMEZONE_CHANGED,
      Intent.ACTION_DATE_CHANGED -> {
        MavqitLiveBarManager.updateLiveBar(context)
      }
    }
  }
}
