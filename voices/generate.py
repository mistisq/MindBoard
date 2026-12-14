"""Local-only synthesis. Only the setup subcommand can download files."""
import hashlib
import io
import json
import re
import shutil
import subprocess
import sys
import urllib.request
import wave
from pathlib import Path
from typing import Protocol

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache"
MODELS = CACHE / "models"
REVISION = "8906ee338f2b6ae9049217f711d93875525f4eb6"
BASE = f"https://huggingface.co/rhasspy/piper-voices/resolve/{REVISION}/"
SAMPLES = {"Great", "Blunder", "Hint"}


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def setup(download):
    MODELS.mkdir(parents=True, exist_ok=True)
    models = read(ROOT / "models.json")
    for remote, expected in models.items():
        path = MODELS / Path(remote).name
        if path.is_file() and digest(path) == expected:
            continue
        if not download:
            sys.exit(f"Missing or invalid {path.name}. Run npm run voices:setup.")
        partial = path.with_name(path.name + ".part")
        try:
            print("Downloading", path.name, flush=True)
            with urllib.request.urlopen(BASE + remote, timeout=90) as src, partial.open("wb") as dest:
                shutil.copyfileobj(src, dest)
            if digest(partial) != expected:
                raise ValueError("SHA-256 mismatch")
            partial.replace(path)
        except (OSError, ValueError) as error:
            partial.unlink(missing_ok=True)
            print(f"{error}\nSave these files in {MODELS}, then retry:")
            sys.exit("\n".join(BASE + name for name in models))
    print("Verified all Piper models and configurations.")


ONES = "ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать".split()
TENS = "0 1 двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто".split()


def number(match):
    n = int(match[0])
    if n >= 100:
        return " ".join(ONES[int(char)] for char in match[0])
    if n in (1, 2) and re.match(r"\s+(угроз|фигур|клет|пеш|ладь|цел)", match.string[match.end():]):
        return "одна" if n == 1 else "две"
    if n < 20:
        return ONES[n]
    return TENS[n // 10] + (" " + ONES[n % 10] if n % 10 else "")


def normalize(text, lang, dictionary):
    if lang != "ru":
        return text.strip()
    pattern = r"(?<!\w)(" + "|".join(map(re.escape, sorted(dictionary, key=len, reverse=True))) + r")(?!\w)"
    text = re.sub(pattern, lambda m: dictionary[m[0].lower()], text.lower())
    return re.sub(r"\d+", number, text).strip()


class Engine(Protocol):
    def render(self, text: str, style: dict) -> bytes:
        """Return mono 16-bit WAV data."""


class Piper:
    def __init__(self, model):
        import onnxruntime as ort
        from piper_tts import PiperVoice, PiperConfig
        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        self.voice = PiperVoice(
            config=PiperConfig.from_dict(read(Path(str(model) + ".json"))),
            session=ort.InferenceSession(str(model), options, providers=["CPUExecutionProvider"]),
        )

    def render(self, text, style):
        from piper_tts import SynthesisConfig
        config = SynthesisConfig(length_scale=style["length_scale"],
                                 noise_scale=style["noise_scale"],
                                 noise_w_scale=0.333,
                                 sentence_silence=style["sentence_silence"])
        stream = io.BytesIO()
        with wave.open(stream, "wb") as wav:
            self.voice.synthesize_wav(text, wav, syn_config=config)
        return stream.getvalue()


def encode(wav, pitch, dest):
    import numpy as np
    with wave.open(io.BytesIO(wav)) as source:
        rate = source.getframerate()
        data = np.frombuffer(source.readframes(source.getnframes()), dtype="<i2")
    active = np.flatnonzero(np.abs(data.astype(np.int32)) > 160)
    if not active.size:
        raise ValueError(f"Silent clip: {dest}")
    # Keep breathing room at the edges and preserve intentional inner pauses.
    pcm = data[max(0, active[0]-rate//20):active[-1]+rate//10].tobytes()
    filters = (f"asetrate={round(rate*pitch)},aresample=24000,atempo={1/pitch},"
               "loudnorm=I=-18:TP=-2:LRA=7,aresample=24000,asplit=2[a][b]")
    subprocess.run([
        "ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(rate),
        "-ac", "1", "-i", "-", "-filter_complex", filters,
        "-map", "[a]", "-c:a", "libopus", "-b:a", "24k", "-application", "voip", str(dest.with_suffix(".ogg")),
        "-map", "[b]", "-c:a", "libmp3lame", "-b:a", "40k", str(dest.with_suffix(".mp3")),
    ], input=pcm, check=True)


def generate(samples, engine_type: type[Engine] = Piper):
    if not shutil.which("ffmpeg"):
        sys.exit("Install FFmpeg with libopus and libmp3lame. See voices/README.md.")
    target = CACHE / "samples" if samples else ROOT / "audio"
    manifest = target / "manifest.json"
    previous = read(manifest) if manifest.exists() else {}
    updated = {}
    lines = read(ROOT / "lines.json")
    dictionary = read(ROOT / "ru.json")
    recipe = [digest(Path(__file__)), digest(ROOT / "requirements.txt"), engine_type.__name__]
    changed = 0
    for lang in ("en", "ru"):
        for coach, style in read(ROOT / "styles.json").items():
            folder = target / lang / coach
            folder.mkdir(parents=True, exist_ok=True)
            model = next(MODELS.glob(f"{lang}_*-{style[lang]}-medium.onnx"))
            settings = {k:v for k,v in style.items() if k not in ("en", "ru")}
            version = [recipe, digest(model), digest(Path(str(model)+".json")), settings]
            engine = None
            for event, translations in lines.items():
                if samples and event not in SAMPLES:
                    continue
                for index, line in enumerate(translations[lang][:1 if samples else None]):
                    text = normalize(line, lang, dictionary)
                    dest = folder / f"{event}-{index}"
                    key = dest.relative_to(target).as_posix()
                    fingerprint = hashlib.sha256(json.dumps([version,text],sort_keys=True).encode()).hexdigest()
                    files = [dest.with_suffix(ext) for ext in (".ogg",".mp3")]
                    old = previous.get(key, {})
                    if old.get("input") != fingerprint or not all(f.is_file() and digest(f) == old.get(f.suffix) for f in files):
                        if engine is None:
                            engine = engine_type(model)
                        encode(engine.render(text, settings), style["pitch"], dest)
                        changed += 1
                    updated[key] = {"input": fingerprint, **{f.suffix:digest(f) for f in files}}
            print(lang, coach, "complete", flush=True)
    manifest.write_text(json.dumps(updated,indent=2,sort_keys=True)+"\n",encoding="utf8")
    print(f"{changed} generated, {len(updated)-changed} reused in {target}")


if __name__ == "__main__":
    action = sys.argv[1]
    setup(action == "setup")
    if action in ("sample", "generate"):
        generate(action == "sample")
