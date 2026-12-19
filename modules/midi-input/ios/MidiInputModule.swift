import CoreMIDI
import ExpoModulesCore

public class MidiInputModule: Module {
  private var client = MIDIClientRef()
  private var port = MIDIPortRef()

  private func sources() -> Int { MIDIGetNumberOfSources() }

  private func connectAll() {
    for i in 0..<MIDIGetNumberOfSources() {
      MIDIPortConnectSource(port, MIDIGetSource(i), nil)
    }
  }

  private func close() {
    if port != 0 { MIDIPortDispose(port); port = 0 }
    if client != 0 { MIDIClientDispose(client); client = 0 }
  }

  // Paquets MIDI 1.0 en UMP : type 2 (voix de canal 32 bits), note enfoncée = statut 0x9n avec vélocité > 0.
  private func handle(_ list: UnsafePointer<MIDIEventList>) {
    for packet in list.unsafeSequence() {
      let words = MIDIEventPacket.WordCollection(packet)
      for word in words where word >> 28 == 0x2 {
        let status = (word >> 16) & 0xF0
        let note = Int((word >> 8) & 0x7F)
        let velocity = Int(word & 0x7F)
        if status == 0x90 && velocity > 0 {
          sendEvent("onNote", ["note": note, "velocity": velocity])
        }
      }
    }
  }

  public func definition() -> ModuleDefinition {
    Name("MidiInput")
    Events("onNote", "onDevices")

    Function("start") { () -> Int in
      self.close()
      MIDIClientCreateWithBlock("GhostHands" as CFString, &self.client) { [weak self] notification in
        guard let self = self, notification.pointee.messageID == .msgSetupChanged else { return }
        self.connectAll()
        self.sendEvent("onDevices", ["count": self.sources()])
      }
      MIDIInputPortCreateWithProtocol(self.client, "GhostHandsIn" as CFString, ._1_0, &self.port) { [weak self] list, _ in
        self?.handle(list)
      }
      self.connectAll()
      return self.sources()
    }

    Function("stop") { self.close() }

    OnDestroy { self.close() }
  }
}
