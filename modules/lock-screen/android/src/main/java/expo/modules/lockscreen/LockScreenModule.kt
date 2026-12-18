package expo.modules.lockscreen

import android.app.AppOpsManager
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import android.view.WindowManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Lets the Adhan screen show over the lock screen, and checks the permissions a full-screen alarm needs. */
class LockScreenModule : Module() {
  private val isXiaomi get() = Build.MANUFACTURER.equals("Xiaomi", ignoreCase = true)

  override fun definition() = ModuleDefinition {
    Name("LockScreen")

    // Only while the Adhan screen is open, so the rest of the app never shows over the lock screen.
    Function("showOverLockScreen") { on: Boolean ->
      val activity = appContext.currentActivity ?: return@Function null
      activity.runOnUiThread {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
          activity.setShowWhenLocked(on)
          activity.setTurnScreenOn(on)
        } else {
          @Suppress("DEPRECATION")
          val flags = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
          if (on) activity.window.addFlags(flags) else activity.window.clearFlags(flags)
        }
      }
      null
    }

    // Android 14+ lets the user turn full-screen alarms off for apps that aren't clocks or dialers.
    Function("canUseFullScreen") {
      val context = appContext.reactContext ?: return@Function true
      if (Build.VERSION.SDK_INT < 34) return@Function true
      (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).canUseFullScreenIntent()
    }

    Function("openFullScreenSettings") {
      val context = appContext.reactContext ?: return@Function null
      val intent = if (Build.VERSION.SDK_INT >= 34) {
        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${context.packageName}"))
      } else {
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
      }
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      null
    }

    Function("isXiaomi") { isXiaomi }

    // Xiaomi's own switches: 10020 "Show on Lock screen", 10021 "Display pop-up windows while running
    // in the background". Without both, MIUI/HyperOS silently drops the full-screen alarm.
    // Returns null when this isn't a Xiaomi phone or the system won't say.
    Function("xiaomiAllowed") { op: Int ->
      val context = appContext.reactContext ?: return@Function null
      if (!isXiaomi) return@Function null
      try {
        val ops = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val check = AppOpsManager::class.java.getMethod(
          "checkOpNoThrow", Int::class.javaPrimitiveType, Int::class.javaPrimitiveType, String::class.java
        )
        (check.invoke(ops, op, Process.myUid(), context.packageName) as Int) == AppOpsManager.MODE_ALLOWED
      } catch (e: Exception) {
        null
      }
    }

    // Xiaomi's "Other permissions" page for this app, or the app's info page if that page isn't there.
    Function("openXiaomiPermissions") {
      val context = appContext.reactContext ?: return@Function null
      val editors = listOf(
        "com.miui.permcenter.permissions.PermissionsEditorActivity",
        "com.miui.permcenter.permissions.AppPermissionsEditorActivity",
      )
      for (editor in editors) {
        val intent = Intent("miui.intent.action.APP_PERM_EDITOR")
          .setComponent(ComponentName("com.miui.securitycenter", editor))
          .putExtra("extra_pkgname", context.packageName)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
          context.startActivity(intent)
          return@Function null
        } catch (e: Exception) {
          // try the next one
        }
      }
      context.startActivity(
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
      null
    }
  }
}
