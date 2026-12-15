"""Rend les échantillons des instruments à hauteur (une note toutes les 3 demi-tons) depuis FluidR3_GM (licence MIT).

  sudo apt-get install fluidsynth fluid-soundfont-gm ffmpeg
  python3 tools/sounds/render.py            # écrit assets/sounds/<instrument>/<note>.mp3
"""
import os
import struct
import subprocess
import tempfile

SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "sounds")
# instrument : (programme GM, première note, dernière note, durée tenue, durée totale, gain en dB)
INSTRUMENTS = {
    "piano": (0, 21, 108, 2.6, 3.2, 9),
    "guitar": (24, 40, 88, 2.4, 3.0, 5),
    "violin": (40, 55, 103, 3.4, 3.8, 6),
}
STEP = 3


def vlq(n: int) -> bytes:
    out = [n & 0x7F]
    n >>= 7
    while n:
        out.insert(0, (n & 0x7F) | 0x80)
        n >>= 7
    return bytes(out)


def midi(program: int, pitch: int, hold: float) -> bytes:
    ticks = int(hold * 960)  # 120 noires/min, 480 tics par noire : 960 tics par seconde
    track = (b"\x00\xC0" + bytes([program]) + b"\x00\x90" + bytes([pitch, 100])
             + vlq(ticks) + b"\x80" + bytes([pitch, 0]) + vlq(960) + b"\xFF\x2F\x00")
    return (b"MThd" + struct.pack(">IHHH", 6, 0, 1, 480) + b"MTrk" + struct.pack(">I", len(track)) + track)


def main():
    for name, (program, lo, hi, hold, total, gain) in INSTRUMENTS.items():
        folder = os.path.join(OUT, name)
        os.makedirs(folder, exist_ok=True)
        for pitch in range(lo, hi + 1, STEP):
            with tempfile.TemporaryDirectory() as tmp:
                mid, wav = os.path.join(tmp, "n.mid"), os.path.join(tmp, "n.wav")
                with open(mid, "wb") as f:
                    f.write(midi(program, pitch, hold))
                subprocess.run(["fluidsynth", "-ni", "-g", "0.9", "-R", "0", "-C", "0", "-F", wav, "-r", "44100", SF2, mid],
                               check=True, capture_output=True)
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af",
                                f"silenceremove=start_periods=1:start_threshold=-60dB,atrim=0:{total},"
                                f"afade=t=out:st={total - 0.25}:d=0.25,volume={gain}dB",
                                "-ac", "1", "-ar", "32000", "-b:a", "64k", os.path.join(folder, f"{pitch}.mp3")], check=True)
        print(name, len(range(lo, hi + 1, STEP)), "notes")


if __name__ == "__main__":
    main()
