package expo.modules.homewidgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import kotlin.concurrent.thread

internal val WIDGETS: Map<String, Class<out GhostWidget>> =
  mapOf("streak" to StreakWidget::class.java, "song" to SongWidget::class.java, "week" to WeekWidget::class.java)

internal fun redrawAll(context: Context) = WIDGETS.values.forEach { it.getDeclaredConstructor().newInstance().redraw(context) }

abstract class GhostWidget : AppWidgetProvider() {
  internal abstract fun draw(context: Context, state: WidgetState): RemoteViews

  internal fun redraw(context: Context) {
    AppWidgetManager.getInstance(context)
      .updateAppWidget(ComponentName(context, javaClass), draw(context, WidgetState.load(context)))
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = redraw(context)
}

class StreakWidget : GhostWidget() {
  override fun draw(context: Context, state: WidgetState) = RemoteViews(context.packageName, R.layout.gh_streak).apply {
    val day = state.today()
    setViewVisibility(R.id.gh_count, if (day == null) View.GONE else View.VISIBLE)
    setTextViewText(R.id.gh_unit, day?.unit ?: "Ghost Hands")
    setTextViewText(R.id.gh_count, day?.count)
    status(context, state, day)
    opens(context, android.R.id.background, day?.open ?: "/")
  }
}

class WeekWidget : GhostWidget() {
  override fun draw(context: Context, state: WidgetState) = RemoteViews(context.packageName, R.layout.gh_week).apply {
    val day = state.today()
    setTextViewText(R.id.gh_count, day?.title ?: context.getString(R.string.gh_week))
    status(context, state, day)
    setViewVisibility(R.id.gh_status, if (day == null) View.GONE else View.VISIBLE)
    removeAllViews(R.id.gh_days)
    day?.week?.forEachIndexed { i, kind ->
      addView(R.id.gh_days, RemoteViews(context.packageName, R.layout.gh_day).apply {
        setImageViewResource(R.id.gh_dot, when (kind) {
          'p' -> R.drawable.gh_day_played
          'f' -> R.drawable.gh_day_frozen
          't' -> R.drawable.gh_day_today
          else -> R.drawable.gh_day_missed
        })
        setTextViewText(R.id.gh_letter, day.letters.getOrNull(i))
      })
    }
    setTextViewText(R.id.gh_title, state.resume("title") ?: state.text("start") ?: context.getString(R.string.gh_start))
    setTextViewText(R.id.gh_button, state.resume("label") ?: state.text("play") ?: context.getString(R.string.gh_play))
    opens(context, android.R.id.background, if (day == null) "/" else "/progress")
    opens(context, R.id.gh_button, state.resume("open") ?: "/library")
  }
}

class SongWidget : GhostWidget() {
  override fun draw(context: Context, state: WidgetState) = RemoteViews(context.packageName, R.layout.gh_song).apply {
    val song = SongOfTheDay.load(context)
    val cover = song?.cover(context)
    setTextViewText(R.id.gh_kicker, state.text("song") ?: context.getString(R.string.gh_song))
    setTextViewText(R.id.gh_title, song?.title ?: "Ghost Hands")
    setTextViewText(R.id.gh_subtitle, song?.subtitle)
    setTextViewText(R.id.gh_button, state.text("play") ?: context.getString(R.string.gh_play))
    if (cover != null) setImageViewBitmap(R.id.gh_cover, cover) else setImageViewResource(R.id.gh_cover, R.drawable.gh_notes)
    opens(context, android.R.id.background, song?.play ?: "/library")
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    super.onUpdate(context, manager, ids)
    val pending = goAsync()
    thread {
      try {
        SongOfTheDay.refresh(context)
        redraw(context)
      } finally {
        pending.finish()
      }
    }
  }
}

private fun RemoteViews.status(context: Context, state: WidgetState, day: Day?) {
  setTextViewText(R.id.gh_status, day?.status ?: state.text("start") ?: context.getString(R.string.gh_start))
  setTextColor(R.id.gh_status, context.getColor(if (day?.done == true) R.color.gh_done else R.color.gh_streak))
  setInt(R.id.gh_flame, "setColorFilter", context.getColor(if (day == null || day.lit) R.color.gh_streak else R.color.gh_mute))
}

/** Ouvre l'app sur un écran, par le même lien que ceux du site. */
private fun RemoteViews.opens(context: Context, view: Int, path: String) {
  val intent = Intent(Intent.ACTION_VIEW, Uri.parse("ghosthands://$path")).setPackage(context.packageName)
  val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  setOnClickPendingIntent(view, PendingIntent.getActivity(context, 0, intent, flags))
}
