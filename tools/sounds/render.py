"""Rend les échantillons des sons de l'app depuis FluidR3_GM (licence MIT) : instruments à hauteur (une note toutes les
3 demi-tons) et kits de batterie autres que le kit standard (assets/drums/).

  sudo apt-get install fluidsynth fluid-soundfont-gm ffmpeg
  python3 tools/sounds/render.py            [son…]  # écrit assets/sounds/<son>/<note>.mp3
"""
import os
import struct
import subprocess
import sys
import tempfile

SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "sounds")
# son : (programme GM, première note, dernière note, durée tenue, durée totale, gain en dB)
INSTRUMENTS = {
    "piano": (0, 21, 108, 2.6, 3.2, 9),
    "piano-electric": (4, 21, 108, 2.6, 3.2, 13),
    "piano-harpsichord": (6, 21, 108, 2.0, 2.6, 7),
    "guitar": (24, 40, 88, 2.4, 3.0, 5),
    "guitar-steel": (25, 40, 88, 2.4, 3.0, 8),
    "guitar-electric": (27, 40, 88, 2.4, 3.0, 7),
    "violin": (40, 55, 103, 3.4, 3.8, 6),
    "violin-pizzicato": (45, 55, 103, 0.6, 1.2, 9),
    "violin-strings": (48, 55, 103, 3.4, 3.8, 10),
}
# accompagnement seulement (src/backing/), même format. Rendu du seul côté gauche : le synthé, les nappes et les cuivres de
# FluidR3_GM ont deux couches en opposition de phase, qui s'annulent quand on additionne gauche et droite.
BACKING = {
    "backing-bass": (33, 28, 63, 2.0, 2.5, 9),
    "backing-strings": (48, 28, 98, 3.0, 3.4, 7),
    "backing-organ": (16, 36, 96, 2.4, 2.8, 10),
    "backing-brass": (61, 36, 86, 2.4, 2.8, 6),
    "backing-reed": (71, 48, 93, 2.4, 2.8, 1),
    "backing-flute": (73, 60, 100, 2.4, 2.8, 2),
    "backing-lead": (81, 40, 100, 2.4, 2.8, 7),
}
STEP = 3
BACKING_STEP = 5
MIN_BYTES = 2000
# kit : (programme du canal 10, gain en dB) ; mêmes notes que le kit standard.
KITS = {"drums-power": (16, -5), "drums-brush": (40, 0)}
KIT_NOTES = (36, 37, 38, 42, 43, 44, 46, 47, 48, 49, 51)


def vlq(n: int) -> bytes:
    out = [n & 0x7F]
    n >>= 7
    while n:
        out.insert(0, (n & 0x7F) | 0x80)
        n >>= 7
    return bytes(out)


def midi(program: int, pitch: int, hold: float, channel: int = 0) -> bytes:
    ticks = int(hold * 960)  # 120 noires/min, 480 tics par noire : 960 tics par seconde
    track = (bytes([0, 0xC0 | channel, program, 0, 0x90 | channel, pitch, 100])
             + vlq(ticks) + bytes([0x80 | channel, pitch, 0]) + vlq(960) + b"\xFF\x2F\x00")
    return (b"MThd" + struct.pack(">IHHH", 6, 0, 1, 480) + b"MTrk" + struct.pack(">I", len(track)) + track)


def render(data: bytes, total: float, gain: float, out: str, left: bool = False) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        mid, wav = os.path.join(tmp, "n.mid"), os.path.join(tmp, "n.wav")
        with open(mid, "wb") as f:
            f.write(data)
        subprocess.run(["fluidsynth", "-ni", "-g", "0.9", "-R", "0", "-C", "0", "-F", wav, "-r", "44100", SF2, mid],
                       check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af",
                        ("pan=mono|c0=c0," if left else "") + f"silenceremove=start_periods=1:start_threshold=-60dB,atrim=0:{total},"
                        f"afade=t=out:st={total - 0.25}:d=0.25,volume={gain}dB",
                        "-ac", "1", "-ar", "32000", "-b:a", "64k", out], check=True)


def transpose(src: str, semitones: int, out: str) -> None:
    rate = 32000 * 2 ** (semitones / 12)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", f"asetrate={rate:.0f},aresample=32000",
                    "-ac", "1", "-ar", "32000", "-b:a", "64k", out], check=True)


def main():
    banks = [(n, b, STEP) for n, b in INSTRUMENTS.items()] + [(n, b, BACKING_STEP) for n, b in BACKING.items()]
    for name, (program, lo, hi, hold, total, gain), step in banks:
        if sys.argv[1:] and name not in sys.argv[1:]:
            continue
        folder = os.path.join(OUT, name)
        os.makedirs(folder, exist_ok=True)
        last = None
        for pitch in range(lo, hi + 1, step):
            out = os.path.join(folder, f"{pitch}.mp3")
            render(midi(program, pitch, hold), total, gain, out, name in BACKING)
            # FluidR3_GM n'a pas d'échantillon pour certaines notes aiguës : ffmpeg écrit alors un MP3 sans aucune
            # trame, que le décodeur d'iOS refuse ; la note est reprise de la dernière note rendue, transposée.
            if os.path.getsize(out) < MIN_BYTES:
                transpose(os.path.join(folder, f"{last}.mp3"), pitch - last, out)
            else:
                last = pitch
        print(name, len(range(lo, hi + 1, step)), "notes")
    for name, (program, gain) in KITS.items():
        if sys.argv[1:] and name not in sys.argv[1:]:
            continue
        folder = os.path.join(OUT, name)
        os.makedirs(folder, exist_ok=True)
        for pitch in KIT_NOTES:
            render(midi(program, pitch, 0.1, channel=9), 1.0, gain, os.path.join(folder, f"{pitch}.mp3"))
        print(name, len(KIT_NOTES), "notes")


if __name__ == "__main__":
    main()
