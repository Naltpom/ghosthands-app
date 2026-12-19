package expo.modules.midiinput

import android.content.Context
import android.content.pm.PackageManager
import android.media.midi.MidiDevice
import android.media.midi.MidiDeviceInfo
import android.media.midi.MidiManager
import android.media.midi.MidiOutputPort
import android.media.midi.MidiReceiver
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MidiInputModule : Module() {
  private val devices = mutableMapOf<Int, MidiDevice>()
  private val ports = mutableListOf<MidiOutputPort>()
  private var callback: MidiManager.DeviceCallback? = null
  private val main = Handler(Looper.getMainLooper())

  private val manager: MidiManager?
    get() {
      val context = appContext.reactContext ?: return null
      if (!context.packageManager.hasSystemFeature(PackageManager.FEATURE_MIDI)) return null
      return context.getSystemService(Context.MIDI_SERVICE) as? MidiManager
    }

  // Un message peut porter plusieurs notes (running status) : chaque note enfoncée, vélocité > 0, est envoyée.
  private val receiver = object : MidiReceiver() {
    override fun onSend(msg: ByteArray, offset: Int, count: Int, timestamp: Long) {
      var status = 0
      var i = offset
      val end = offset + count
      while (i < end) {
        val b = msg[i].toInt() and 0xFF
        if (b >= 0x80) { status = b; i++; continue }
        if (status and 0xF0 == 0x90 && i + 1 < end) {
          val velocity = msg[i + 1].toInt() and 0x7F
          if (velocity > 0) sendEvent("onNote", mapOf("note" to b, "velocity" to velocity))
          i += 2
        } else i++
      }
    }
  }

  private fun open(info: MidiDeviceInfo) {
    if (info.outputPortCount == 0 || devices.containsKey(info.id)) return
    manager?.openDevice(info, { device ->
      if (device == null) return@openDevice
      devices[info.id] = device
      for (p in 0 until info.outputPortCount) device.openOutputPort(p)?.let { it.connect(receiver); ports.add(it) }
      sendEvent("onDevices", mapOf("count" to devices.size))
    }, main)
  }

  private fun close() {
    ports.forEach { runCatching { it.disconnect(receiver); it.close() } }
    ports.clear()
    devices.values.forEach { runCatching { it.close() } }
    devices.clear()
    callback?.let { manager?.unregisterDeviceCallback(it) }
    callback = null
  }

  override fun definition() = ModuleDefinition {
    Name("MidiInput")
    Events("onNote", "onDevices")

    Function("start") {
      val m = manager ?: return@Function 0
      close()
      @Suppress("DEPRECATION")
      val known = m.devices
      known.forEach { open(it) }
      val cb = object : MidiManager.DeviceCallback() {
        override fun onDeviceAdded(info: MidiDeviceInfo) = open(info)
        override fun onDeviceRemoved(info: MidiDeviceInfo) {
          devices.remove(info.id)?.let { runCatching { it.close() } }
          sendEvent("onDevices", mapOf("count" to devices.size))
        }
      }
      @Suppress("DEPRECATION")
      m.registerDeviceCallback(cb, main)
      callback = cb
      known.count { it.outputPortCount > 0 }
    }

    Function("stop") { close() }

    OnDestroy { close() }
  }
}
