package com.example.bloodifyrn

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.widget.RemoteViews
import java.net.URL
import java.util.concurrent.Executors

class BloodifyWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId, appWidgetManager.getAppWidgetOptions(appWidgetId))
        }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions)
        updateWidget(context, appWidgetManager, appWidgetId, newOptions)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val action = when (intent.action) {
            ACTION_TOGGLE -> "toggle"
            ACTION_NEXT -> "next"
            ACTION_PREV -> "prev"
            else -> null
        }
        if (action != null) {
            val handled = BloodifyWidgetModule.emitAction(action)
            if (!handled) {
                val launch = Intent(Intent.ACTION_VIEW, Uri.parse("bloodifyrn://widget/$action")).apply {
                    setClass(context, MainActivity::class.java)
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                }
                context.startActivity(launch)
            }
        }
    }

    companion object {
        const val PREFS = "bloodify_widget_prefs"
        const val ACTION_TOGGLE = "com.example.bloodifyrn.WIDGET_TOGGLE"
        const val ACTION_NEXT = "com.example.bloodifyrn.WIDGET_NEXT"
        const val ACTION_PREV = "com.example.bloodifyrn.WIDGET_PREV"

        private val executor = Executors.newSingleThreadExecutor()
        @Volatile private var cachedUrl: String = ""
        @Volatile private var cachedBitmap: Bitmap? = null
        @Volatile private var cachedBgBitmap: Bitmap? = null

        fun saveAndRefresh(
            context: Context,
            title: String,
            artist: String,
            album: String,
            cover: String,
            playing: Boolean
        ) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString("title", title)
                .putString("artist", artist)
                .putString("album", album)
                .putString("cover", cover)
                .putBoolean("playing", playing)
                .apply()
            refreshAll(context)
        }

        fun refreshAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, BloodifyWidgetProvider::class.java))
            if (ids.isEmpty()) return
            for (id in ids) {
                updateWidget(context, manager, id, manager.getAppWidgetOptions(id))
            }
        }

        private fun updateWidget(context: Context, manager: AppWidgetManager, widgetId: Int, options: Bundle?) {
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val title = prefs.getString("title", "Gostava Tanto De Você") ?: "Gostava Tanto De Você"
            val artist = prefs.getString("artist", "Tim Maia") ?: "Tim Maia"
            val album = prefs.getString("album", "") ?: ""
            val cover = prefs.getString("cover", "") ?: ""
            val playing = prefs.getBoolean("playing", false)

            val art = if (cover == cachedUrl) cachedBitmap else null
            val bg = if (cover == cachedUrl) cachedBgBitmap else null
            val views = buildResponsiveViews(context, title, artist, album, playing, art, bg, options)
            manager.updateAppWidget(widgetId, views)

            if (cover.isNotEmpty() && cover != cachedUrl) {
                executor.execute {
                    try {
                        val stream = URL(cover).openStream()
                        val raw = BitmapFactory.decodeStream(stream)
                        stream.close()
                        if (raw != null) {
                            val scaled = Bitmap.createScaledBitmap(raw, 280, 280, true)
                            val accent = sampleDominantDark(scaled)
                            val rounded = roundBitmap(scaled, 36f)
                            val bgGrad = buildTintedCardBg(accent)
                            if (scaled != raw) raw.recycle()
                            if (rounded != scaled) scaled.recycle()
                            cachedUrl = cover
                            cachedBitmap = rounded
                            cachedBgBitmap = bgGrad
                            val updated = buildResponsiveViews(
                                context, title, artist, album, playing, rounded, bgGrad,
                                manager.getAppWidgetOptions(widgetId)
                            )
                            manager.updateAppWidget(widgetId, updated)
                        }
                    } catch (_: Throwable) {
                    }
                }
            }
        }

        private fun buildResponsiveViews(
            context: Context,
            title: String,
            artist: String,
            album: String,
            playing: Boolean,
            bitmap: Bitmap?,
            bgBitmap: Bitmap?,
            options: Bundle?
        ): RemoteViews {
            val subtitle = if (album.isNotBlank()) "$artist · $album" else artist

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val compact = buildLayout(context, R.layout.bloodify_widget_small, title, artist, playing, bitmap, bgBitmap, hasPrev = false, hasNext = false)
                val strip = buildLayout(context, R.layout.bloodify_widget_strip, title, artist, playing, bitmap, bgBitmap, hasPrev = true, hasNext = true)
                val tall = buildLayout(context, R.layout.bloodify_widget_tall, title, artist, playing, bitmap, bgBitmap, hasPrev = true, hasNext = true)
                val medium = buildLayout(context, R.layout.bloodify_widget, title, subtitle, playing, bitmap, bgBitmap, hasPrev = true, hasNext = true)
                val large = buildLayout(context, R.layout.bloodify_widget_large, title, subtitle, playing, bitmap, bgBitmap, hasPrev = true, hasNext = true)

                // Tailored 5-bucket SizeF map covering every Samsung One UI grid cell proportion:
                // 2x1 (188x94), 4x1 (401x94), 2x3 & 2x4 (188x335..455), 4x2 (401x215), 4x3 & 4x4 (401x335+)
                val viewMapping = mapOf(
                    SizeF(140f, 60f) to compact,
                    SizeF(280f, 60f) to strip,
                    SizeF(140f, 200f) to tall,
                    SizeF(280f, 150f) to medium,
                    SizeF(280f, 280f) to large
                )
                return RemoteViews(viewMapping)
            }

            val minW = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 320) ?: 320
            val minH = options?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 160) ?: 160
            return when {
                minW < 260 && minH < 170 -> buildLayout(context, R.layout.bloodify_widget_small, title, artist, playing, bitmap, bgBitmap, hasPrev = false, hasNext = false)
                minW < 260 -> buildLayout(context, R.layout.bloodify_widget_tall, title, artist, playing, bitmap, bgBitmap, hasPrev = true, hasNext = true)
                minH < 140 -> buildLayout(context, R.layout.bloodify_widget_strip, title, artist, playing, bitmap, bgBitmap, hasPrev = true, hasNext = true)
                minH >= 270 -> buildLayout(context, R.layout.bloodify_widget_large, title, subtitle, playing, bitmap, bgBitmap, hasPrev = true, hasNext = true)
                else -> buildLayout(context, R.layout.bloodify_widget, title, subtitle, playing, bitmap, bgBitmap, hasPrev = true, hasNext = true)
            }
        }

        private fun buildLayout(
            context: Context,
            layoutId: Int,
            title: String,
            subtitle: String,
            playing: Boolean,
            bitmap: Bitmap?,
            bgBitmap: Bitmap?,
            hasPrev: Boolean,
            hasNext: Boolean
        ): RemoteViews {
            val views = RemoteViews(context.packageName, layoutId)
            views.setTextViewText(R.id.widget_title, title)
            views.setTextViewText(R.id.widget_artist, subtitle)
            views.setImageViewResource(R.id.widget_play, if (playing) R.drawable.ic_widget_pause else R.drawable.ic_widget_play)

            if (bgBitmap != null) {
                views.setImageViewBitmap(R.id.widget_bg_img, bgBitmap)
            }
            if (bitmap != null) {
                views.setImageViewBitmap(R.id.widget_cover, bitmap)
            } else {
                views.setImageViewResource(R.id.widget_cover, R.mipmap.ic_launcher)
            }

            val openIntent = Intent(Intent.ACTION_VIEW, Uri.parse("bloodifyrn://player")).apply {
                setClass(context, MainActivity::class.java)
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
            }
            val openPending = PendingIntent.getActivity(
                context,
                100,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, openPending)
            views.setOnClickPendingIntent(R.id.widget_cover, openPending)

            views.setOnClickPendingIntent(R.id.widget_play, actionIntent(context, ACTION_TOGGLE, 102))
            if (hasPrev) {
                views.setOnClickPendingIntent(R.id.widget_prev, actionIntent(context, ACTION_PREV, 101))
            }
            if (hasNext) {
                views.setOnClickPendingIntent(R.id.widget_next, actionIntent(context, ACTION_NEXT, 103))
            }

            return views
        }

        private fun actionIntent(context: Context, action: String, code: Int): PendingIntent {
            val intent = Intent(context, BloodifyWidgetProvider::class.java).apply {
                this.action = action
            }
            return PendingIntent.getBroadcast(
                context,
                code,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private fun sampleDominantDark(src: Bitmap): Int {
            var rSum = 0L; var gSum = 0L; var bSum = 0L; var count = 0L
            val step = 16
            var y = 16
            while (y < src.height - 16) {
                var x = 16
                while (x < src.width - 16) {
                    val px = src.getPixel(x, y)
                    rSum += Color.red(px)
                    gSum += Color.green(px)
                    bSum += Color.blue(px)
                    count++
                    x += step
                }
                y += step
            }
            if (count == 0L) return Color.rgb(34, 16, 22)
            val r = ((rSum / count) * 0.42 + 18).toInt().coerceIn(22, 96)
            val g = ((gSum / count) * 0.36 + 10).toInt().coerceIn(14, 72)
            val b = ((bSum / count) * 0.40 + 14).toInt().coerceIn(18, 86)
            return Color.rgb(r, g, b)
        }

        private fun buildTintedCardBg(topAccent: Int): Bitmap {
            // Pure full-bleed rectangular gradient; native Android clipToOutline (24dp) clips exact corners without distortion!
            val w = 256
            val h = 256
            val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(out)
            val paint = Paint(Paint.ANTI_ALIAS_FLAG)
            paint.shader = LinearGradient(
                0f, 0f, w.toFloat(), h.toFloat(),
                Color.argb(245, Color.red(topAccent), Color.green(topAccent), Color.blue(topAccent)),
                Color.argb(252, 11, 7, 9),
                Shader.TileMode.CLAMP
            )
            canvas.drawRect(0f, 0f, w.toFloat(), h.toFloat(), paint)
            return out
        }

        private fun roundBitmap(source: Bitmap, radius: Float): Bitmap {
            val out = Bitmap.createBitmap(source.width, source.height, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(out)
            val paint = Paint(Paint.ANTI_ALIAS_FLAG)
            paint.shader = BitmapShader(source, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
            val rect = RectF(0f, 0f, source.width.toFloat(), source.height.toFloat())
            canvas.drawRoundRect(rect, radius, radius, paint)
            return out
        }
    }
}
