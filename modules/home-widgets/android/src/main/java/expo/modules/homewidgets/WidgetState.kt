package expo.modules.homewidgets

import android.content.Context
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

private const val PREFS = "gh_widgets"
private const val STATE = "state"

internal fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

internal fun dayIn(zone: TimeZone): String =
  SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { timeZone = zone }.format(Date())

/** Ce que les widgets affichent un jour donné. `week` : un état par jour, p(layed), f(rozen), t(oday) ou m(issed). */
internal class Day(json: JSONObject) {
  val day: String = json.getString("day")
  val count: String = json.getString("count")
  val unit: String = json.getString("unit")
  val title: String = json.getString("title")
  val status: String = json.getString("status")
  val done: Boolean = json.getBoolean("done")
  val lit: Boolean = json.getBoolean("lit")
  val open: String = json.getString("open")
  val week: String = json.getString("week")
  val letters: List<String> = json.getJSONArray("letters").let { a -> List(a.length()) { a.getString(it) } }
}

/** État préparé par l'app (src/widget/model.ts) : textes déjà traduits et prochains jours déjà calculés, pour que les
 * widgets restent justes sans ouvrir l'app. */
internal class WidgetState(private val json: JSONObject) {
  private val days = json.optJSONArray("days")

  fun text(key: String): String? = json.optJSONObject("texts")?.optString(key)?.ifEmpty { null }

  /** Morceau à reprendre : `title`, `label` du bouton, `open`. */
  fun resume(key: String): String? = json.optJSONObject("resume")?.optString(key)?.ifEmpty { null }

  /** Le jour en cours, ou le dernier calculé quand l'app n'a pas été ouverte depuis longtemps. */
  fun today(): Day? {
    val all = List(days?.length() ?: 0) { Day(days!!.getJSONObject(it)) }
    val today = dayIn(TimeZone.getDefault())
    return all.firstOrNull { it.day >= today } ?: all.lastOrNull()
  }

  companion object {
    fun save(context: Context, json: String) = prefs(context).edit().putString(STATE, json).apply()

    fun load(context: Context): WidgetState =
      WidgetState(runCatching { JSONObject(prefs(context).getString(STATE, null) ?: "{}") }.getOrDefault(JSONObject()))
  }
}
