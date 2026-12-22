package expo.modules.homewidgets

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

private const val API = "https://music.chapote.fr"
private const val SONG = "song"
private const val COVER_PX = 480
private const val MAX_BYTES = 8 * 1024 * 1024
private const val TIMEOUT_MS = 4000

/** Morceau du jour : lu sur l'API par le widget lui-même, gardé sur le téléphone pour s'afficher sans réseau. */
internal class SongOfTheDay(json: JSONObject) {
  val title: String = json.getString("title")
  val subtitle: String = json.optString("subtitle")
  val play: String = json.getString("play")
  private val image: String? = if (json.isNull("image")) null else json.optString("image")

  fun cover(context: Context): Bitmap? =
    if (image == null) null else coverFile(context).takeIf { it.exists() }?.let { BitmapFactory.decodeFile(it.path) }

  companion object {
    private fun coverFile(context: Context) = File(context.filesDir, "gh_widget_cover.jpg")

    fun load(context: Context): SongOfTheDay? =
      runCatching { SongOfTheDay(JSONObject(prefs(context).getString(SONG, null)!!)) }.getOrNull()

    /** Sans réseau ou sans morceau, celui d'avant reste affiché. */
    fun refresh(context: Context) {
      runCatching {
        val song = JSONObject(String(get("/api/music/app/widget/song"))).getJSONObject("song")
        val next = SongOfTheDay(song)
        val file = coverFile(context)
        if (next.image != load(context)?.image || !file.exists()) {
          val cover = next.image?.let { runCatching { small(get(it)) }.getOrNull() }
          if (cover == null) file.delete() else file.outputStream().use { cover.compress(Bitmap.CompressFormat.JPEG, 88, it) }
        }
        prefs(context).edit().putString(SONG, song.toString()).apply()
      }
    }

    private fun get(path: String): ByteArray {
      val connection = URL(API + path).openConnection() as HttpURLConnection
      try {
        connection.connectTimeout = TIMEOUT_MS
        connection.readTimeout = TIMEOUT_MS
        check(connection.responseCode == 200 && connection.contentLength <= MAX_BYTES)
        return connection.inputStream.use { it.readBytes() }
      } finally {
        connection.disconnect()
      }
    }

    /** Un widget refuse une image trop lourde. */
    private fun small(bytes: ByteArray): Bitmap? {
      val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeByteArray(bytes, 0, bytes.size, size)
      val sample = Integer.highestOneBit(maxOf(1, minOf(size.outWidth, size.outHeight) / COVER_PX))
      return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample })
    }
  }
}
