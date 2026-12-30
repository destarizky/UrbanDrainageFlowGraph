import asyncio
import json
import os
import subprocess
from pathlib import Path
import edge_tts

VOICE = "id-ID-ArdiNeural"
RATE = "-3%"
PADDING_SECONDS = 0.8
FPS = 30

SCENES = [
    {
        "id": "scene1",
        "file": "scene1.mp3",
        "text": "Setiap musim hujan, satu sumbatan kecil di saluran drainase bisa memicu banjir mendadak di tengah kota. Masalahnya, kita sering baru menyadarinya saat air sudah menggenang di jalanan.",
    },
    {
        "id": "scene2",
        "file": "scene2.mp3",
        "text": "Dari kegelisahan itu, lahirlah Urban Drainage Flow Graph. Tujuannya sederhana: membantu kita memahami ke mana air mengalir, dan mendeteksi titik rawan luapan lebih awal sebelum bencana terjadi.",
    },
    {
        "id": "scene3",
        "file": "scene3.mp3",
        "text": "Caranya? Aplikasi ini memadukan data cuaca real-time dari Open-Meteo dengan simulasi jaringan drainase interaktif. Pengguna bisa memilih kota mana saja di Indonesia, menguji skenario sumbatan secara instan, hingga menggambar dan memvalidasi jaringan saluran mereka sendiri langsung di peta.",
    },
    {
        "id": "scene4",
        "file": "scene4.mp3",
        "text": "Di balik layar, mesin simulasi berbasis Go dan Algoritma Kahn memastikan setiap aliran dihitung akurat secara berurutan, lalu divisualisasikan secara real-time di atas peta interaktif React dan Leaflet.",
    },
    {
        "id": "scene5",
        "file": "scene5.mp3",
        "text": "Karena banjir bukan hanya soal seberapa deras hujan turun, tetapi seberapa siap kita memetakan dan mengantisipasinya. Urban Drainage Flow Graph—mengubah data menjadi langkah pencegahan.",
    },
]


def get_duration(file_path: Path) -> float:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(file_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return float(res.stdout.strip())


async def generate_all():
    root = Path(__file__).resolve().parent.parent
    audio_dir = root / "public" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    data_dir = root / "src" / "data"
    data_dir.mkdir(parents=True, exist_ok=True)

    metadata = []
    current_start_frame = 0

    for scene in SCENES:
        out_path = audio_dir / scene["file"]
        print(f"Generating {scene['file']}...")
        communicate = edge_tts.Communicate(scene["text"], VOICE, rate=RATE)
        await communicate.save(str(out_path))

        audio_duration = get_duration(out_path)
        total_scene_duration = audio_duration + PADDING_SECONDS
        duration_frames = int(round(total_scene_duration * FPS))

        entry = {
            "id": scene["id"],
            "audioFile": f"audio/{scene['file']}",
            "text": scene["text"],
            "audioDurationSec": round(audio_duration, 3),
            "paddingSec": PADDING_SECONDS,
            "totalDurationSec": round(duration_frames / FPS, 3),
            "startFrame": current_start_frame,
            "durationFrames": duration_frames,
        }
        metadata.append(entry)
        print(
            f"  -> audio: {audio_duration:.3f}s | +pad: {total_scene_duration:.3f}s | frames: {duration_frames} (start: {current_start_frame})"
        )
        current_start_frame += duration_frames

    total_frames = current_start_frame
    total_duration_sec = round(total_frames / FPS, 3)

    manifest = {
        "fps": FPS,
        "width": 1920,
        "height": 1080,
        "totalFrames": total_frames,
        "totalDurationSec": total_duration_sec,
        "scenes": metadata,
    }

    manifest_path = data_dir / "timeline.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"\nSaved timeline manifest to {manifest_path}")
    print(f"Total video duration: {total_duration_sec:.2f}s ({total_frames} frames @ {FPS}fps)")


if __name__ == "__main__":
    asyncio.run(generate_all())
