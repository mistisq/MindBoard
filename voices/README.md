# Offline coach clips

The repository includes the full English and Russian clip library. Normal development, tests and Cloudflare Pages builds only need Node 24 and the usual locked npm dependencies. Run `npm ci`, then `npm run dev` or `npm run build`. No Python, API account, keys, paid service or browser speech engine is needed for any of the six coaches.

Select a coach below the message, use **Coach voice** to mute or unmute, and press **Test voice**. Automatic uses that coach's recordings. A different coach's timbre can be saved separately for each coach and language. Speed, volume and enablement are local. Speech starts enabled for new users. A saved mute takes priority. The header speaker also silences the pieces. Unsupported languages and empty installs hide these controls.

## Regenerate recordings

Use the following commands from the repository root only when changing the recordings. Review [LICENSES.md](LICENSES.md) first. The official [OHF-Voice Piper](https://github.com/OHF-Voice/piper1-gpl) package is [piper-tts](https://pypi.org/project/piper-tts/1.9.1/). The tested toolchain was Node 24.22.3, CPython 3.12.14, Piper 1.9.1, ONNX Runtime CPU 1.32.0, NumPy 2.5.5 and FFmpeg 7.1.5 with libopus and libmp3lame. Python dependencies are pinned in requirements.txt. OS package managers may supply newer FFmpeg builds. Use the tested version for closest reproduction. Neural noise, platform math and encoder metadata can change bytes across clean runs. Keep the checked-in manifest with its clips to reuse exact results.

### Windows x64, PowerShell

Install Node 24 first. If needed, install Python and FFmpeg, then reopen PowerShell so PATH is refreshed.

```powershell
winget install --id Python.Python.3.12 --exact
winget install --id Gyan.FFmpeg --exact
```

```powershell
py -3.12 -m venv voices\.cache\venv
$env:Path = "$PWD\voices\.cache\venv\Scripts;$env:Path"
python -m pip install -r voices/requirements.txt
ffmpeg -version
npm.cmd run voices:setup
npm.cmd run voices:sample
npm.cmd run voices:generate
python voices/test_generate.py
```

### macOS 14 or later, Apple silicon

Use Homebrew and Node 24. The pinned ONNX Runtime macOS wheel requires Apple silicon. For Intel Macs, use the Linux x64 instructions in a Linux VM.

```sh
brew install python@3.12 ffmpeg
python3.12 -m venv voices/.cache/venv
source voices/.cache/venv/bin/activate
python -m pip install -r voices/requirements.txt
ffmpeg -version
npm run voices:setup
npm run voices:sample
npm run voices:generate
python voices/test_generate.py
```

### Linux, Ubuntu 24.04 x64 or arm64

Install Node 24 first.

```sh
sudo apt-get update
sudo apt-get install -y python3.12 python3.12-venv ffmpeg
python3.12 -m venv voices/.cache/venv
. voices/.cache/venv/bin/activate
python -m pip install -r voices/requirements.txt
ffmpeg -version
npm run voices:setup
npm run voices:sample
npm run voices:generate
python voices/test_generate.py
```

### What the commands do

1. **Setup** verifies SHA-256 for seven models and seven JSON configs in `voices/.cache/models/`. Missing files download from a pinned Hugging Face revision, about 443 MB total. If blocked, the script prints all 14 manual URLs. Download each under its original file name into the same folder on a connected computer, transfer it and rerun setup. Never substitute older same-named weights.
2. **Sample** creates three examples per coach and language in `voices/.cache/samples/{en,ru}/Coach/` for Great, Blunder and Hint. Listen in both languages before publishing changes.
3. **Generate** writes the complete collection to `voices/audio/`. Both synthesis commands run offline after setup. The manifest hashes the normalized line, generation code, pinned requirements, style, ONNX model and configuration. Each output is also hashed. Unchanged pairs are reused. Commit changed .ogg and .mp3 files with manifest.json. Remove obsolete files when deleting lines. The packer ignores files absent from the current catalog.
4. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run cf:check`. For an offline check run `npm start` and in another terminal run `node scripts/offline-test.mjs`. Use localhost or HTTPS and let installation finish once online.

## Editing the library

- [lines.json](lines.json) contains the bilingual captions and synthesis inputs. Keep four to six variants per event. Append new variants to preserve stable indices. The player avoids immediate repeats. Dynamic analysis and user questions stay out of the generator.
- [styles.json](styles.json) assigns the voice and cadence. Increasing length_scale slows speech. noise_scale controls variation. sentence_silence sets the pause in seconds. Pitch is a separate FFmpeg resampling ratio with tempo compensation. Silence is trimmed at the edges, with internal pauses preserved. The common loudness target is −18 LUFS and peak target −2 dBTP. Mono output uses 24 kbps Opus in Ogg plus 40 kbps MP3.
- [ru.json](ru.json) maps complete Russian words and castling notation to spoken forms. Use lowercase keys and a combining acute accent after the stressed vowel. Preserve ё. Numbers below 100 use cardinal words with limited feminine agreement. Longer sequences are read digit by digit. Spell out other inflections, move notation and ambiguous numbers in the catalog.
- [generate.py](generate.py) defines the local Engine protocol. An adapter takes a model path and renders a line to mono 16-bit WAV. Supply the adapter class to generate after reviewing its licenses.

## Offline delivery

The Node preparation step verifies the committed recordings and writes twelve content-addressed binary packs and an index under ignored `public/voice-packs/`. Each pack contains a newline-terminated UTF-8 JSON table of captions and byte offsets followed by encoded clips. No audio is embedded in the application JavaScript.

The service worker installs these optional static packs with integrity checks and the existing content-versioned cache. This adds about 13.17 MB on installation. Production playback reads only Cache Storage. The selected pack loads on demand and Web Audio decodes just one clip, with MP3 fallback. Vite development reads the same static files from the local dev server. A missing audio folder gives an empty index and a working text-only build. If running standalone Playwright after checkout, run `node scripts/stockfish.mjs` and `node scripts/voicePacks.mjs` first. The npm scripts already do both.
