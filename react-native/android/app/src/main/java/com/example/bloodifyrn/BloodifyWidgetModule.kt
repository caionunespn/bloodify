package com.example.bloodifyrn

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.os.Build
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.lang.ref.WeakReference

class BloodifyWidgetModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    init {
        activeContext = WeakReference(reactContext)
    }

    override fun getName(): String = "BloodifyWidget"

    @ReactMethod
    fun update(title: String, artist: String, album: String, cover: String, playing: Boolean) {
        BloodifyWidgetProvider.saveAndRefresh(reactContext.applicationContext, title, artist, album, cover, playing)
    }

    @ReactMethod
    fun requestPin() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val appWidgetManager = AppWidgetManager.getInstance(reactContext)
            if (appWidgetManager.isRequestPinAppWidgetSupported) {
                val provider = ComponentName(reactContext, BloodifyWidgetProvider::class.java)
                appWidgetManager.requestPinAppWidget(provider, null, null)
            }
        }
    }

    companion object {
        @Volatile private var activeContext: WeakReference<ReactApplicationContext>? = null

        fun emitAction(action: String): Boolean {
            val ctx = activeContext?.get() ?: return false
            if (!ctx.hasActiveReactInstance()) return false
            return try {
                ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit("BloodifyWidgetAction", action)
                true
            } catch (_: Throwable) {
                false
            }
        }
    }
}
