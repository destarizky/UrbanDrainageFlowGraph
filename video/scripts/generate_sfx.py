import subprocess
import wave
from pathlib import Path
import numpy as np

SAMPLE_RATE = 44100


def save_mp3(sig: np.ndarray, out_mp3: Path):
    sig = np.clip(sig, -1.0, 1.0)
    stereo = np.stack([sig, sig], axis=1)
    pcm = (stereo * 32767.0).astype(np.int16)
    wav_path = out_mp3.with_suffix(".wav")
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(wav_path),
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "128k",
            str(out_mp3),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    wav_path.unlink(missing_ok=True)
    print(f"Generated SFX: {out_mp3}")


def make_whoosh(dur: float = 0.48) -> np.ndarray:
    n = int(SAMPLE_RATE * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1, n)
    # Soft band-ish smoothing sweep
    kernel = np.hanning(85)
    kernel /= kernel.sum()
    smooth = np.convolve(noise, kernel, mode="same")
    env = np.sin(np.pi * (t / dur)) ** 1.7
    tone = 0.18 * np.sin(2 * np.pi * (140 + 260 * (t / dur)) * t) * env
    sig = (smooth * 0.9 + tone) * env
    peak = max(np.max(np.abs(sig)), 1e-6)
    return sig / peak * 0.45


def make_pop(dur: float = 0.18) -> np.ndarray:
    n = int(SAMPLE_RATE * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    freq = 520 + 480 * np.exp(-t * 28)
    phase = 2 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    env = np.exp(-t * 22) * (1 - np.exp(-t * 260))
    sig = np.sin(phase) * env
    peak = max(np.max(np.abs(sig)), 1e-6)
    return sig / peak * 0.55


def make_alert(dur: float = 0.42) -> np.ndarray:
    n = int(SAMPLE_RATE * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    # Subtle low-mid warning pulse
    env = np.exp(-t * 6.5) * (1 - np.exp(-t * 120))
    sig = (
        0.7 * np.sin(2 * np.pi * 220 * t)
        + 0.35 * np.sin(2 * np.pi * 330 * t)
        + 0.2 * np.sin(2 * np.pi * 110 * t)
    ) * env
    peak = max(np.max(np.abs(sig)), 1e-6)
    return sig / peak * 0.48


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    sfx_dir = root / "public" / "audio"
    save_mp3(make_whoosh(), sfx_dir / "sfx_whoosh.mp3")
    save_mp3(make_pop(), sfx_dir / "sfx_pop.mp3")
    save_mp3(make_alert(), sfx_dir / "sfx_alert.mp3")
