# Coach recording sources

These credits apply to the synthesized English and Russian coach clips. Only the generated audio is distributed. Models, checkpoints, training recordings and synthesis tools are excluded from the web build and from Git.

## Model and recording review

The [maintained Piper project](https://github.com/OHF-Voice/piper1-gpl) uses GPL-3.0-or-later. It runs solely as a local build tool. See its [licensing guide](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md) and [commercial-use training-chain audit](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md).

The exact [rhasspy/piper-voices model release](https://huggingface.co/rhasspy/piper-voices/blob/8906ee338f2b6ae9049217f711d93875525f4eb6/README.md) declares MIT in the publisher's repository metadata. For the five models retrained by that publisher, we rely on that declaration for the publisher's own weights, together with the separate dataset permissions below. The two Bryce Beattie models also have an explicit [public-domain release from the trainer](https://brycebeattie.com/files/tts/). Piper's engine license grants no model rights. Each MODEL_CARD license entry describes only the direct dataset. We checked the bases separately, including the retraining history. No model is redistributed or sublicensed here.

All models below are medium quality. Each name links to the pinned model directory containing the ONNX weights, configuration and MODEL_CARD. The hashes in [models.json](models.json) fix the exact copies reviewed on 2026-12-14. Earlier releases with identical filenames may have different training chains.

| Model | Used by | Model terms | Direct dataset | Base and its data |
| --- | --- | --- | --- | --- |
| [en_US-kristin](https://huggingface.co/rhasspy/piper-voices/tree/8906ee338f2b6ae9049217f711d93875525f4eb6/en/en_US/kristin/medium) | Luna, Sunny | Public domain, Bryce Beattie | [LibriVox](https://librivox.org/pages/public-domain/), public domain | From scratch |
| [en_US-joe](https://huggingface.co/rhasspy/piper-voices/tree/8906ee338f2b6ae9049217f711d93875525f4eb6/en/en_US/joe/medium) | Pip | MIT, publisher release | [Nabu Casa Joe][nc], CC0 | rdh, CC0 |
| [en_US-ljspeech](https://huggingface.co/rhasspy/piper-voices/tree/8906ee338f2b6ae9049217f711d93875525f4eb6/en/en_US/ljspeech/medium) | Maple | Public domain, Bryce Beattie | [LJ Speech, Keith Ito and Linda Johnson](https://keithito.com/LJ-Speech-Dataset/), public domain | From scratch |
| [en_US-mike](https://huggingface.co/rhasspy/piper-voices/tree/8906ee338f2b6ae9049217f711d93875525f4eb6/en/en_US/mike/medium) | Atlas | MIT, publisher release | [Nabu Casa Mike][nc], CC0 | rdh, CC0 |
| [en_US-kathleen](https://huggingface.co/rhasspy/piper-voices/tree/8906ee338f2b6ae9049217f711d93875525f4eb6/en/en_US/kathleen/medium) | Misti | MIT, publisher release | [Nabu Casa Kathleen][nc], CC0 | Hi-Fi TTS 92, CC BY 4.0 |
| [ru_RU-denis](https://huggingface.co/rhasspy/piper-voices/tree/8906ee338f2b6ae9049217f711d93875525f4eb6/ru/ru_RU/denis/medium) | Pip, Maple, Sunny | MIT, publisher release | [Nabu Casa Denis][nc], CC0 | rdh, CC0 |
| [ru_RU-dmitri](https://huggingface.co/rhasspy/piper-voices/tree/8906ee338f2b6ae9049217f711d93875525f4eb6/ru/ru_RU/dmitri/medium) | Misti, Luna, Atlas | MIT, publisher release | [Nabu Casa Dmitri][nc], CC0 | Hi-Fi TTS 92, CC BY 4.0 |

[nc]: https://github.com/OHF-Voice/voice-datasets

### Credits for source material and modifications

- [Nabu Casa / OHF Voice Datasets][nc], [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- [nl_BE-rdh-medium](https://huggingface.co/rhasspy/piper-voices/tree/8906ee338f2b6ae9049217f711d93875525f4eb6/nl/nl_BE/rdh/medium), trained from scratch on [rdh Flemish recordings](https://github.com/r-dh/dutch-vl-tts), CC0 1.0.
- [en_US-hifi_tts_92-medium](https://huggingface.co/rhasspy/piper-voices/tree/8906ee338f2b6ae9049217f711d93875525f4eb6/en/en_US/hifi_tts_92/medium), trained from scratch on [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/), NVIDIA Corporation, reader 92 Cori Samuel, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). E. Bakhturina, V. Lavrukhin, B. Ginsburg and Y. Zhang, [Interspeech 2021](https://arxiv.org/abs/2104.01497).
- MistiChess generated new dialogue through the fine-tuned voices, adjusted timing, pitch and pronunciation, trimmed silence, normalized loudness and encoded the results. Settings → About credits the sources. No endorsement is implied.

## Exclusions

- ru_RU-ruslan-medium and en_US-ryan-medium have CC BY-NC-SA 4.0 data.
- ru_RU-irina-medium and en_US-amy-medium lack clear direct recording permissions.
- en_US-lessac-medium uses the restricted Blizzard 2013 corpus. We excluded its descendants, including en_US-libritts_r-medium and old Russian checkpoints with that ancestry.
- en_US-arctic-medium has eleven additional speakers without a documented license.
- No XTTS or other non-commercial engine or voice is used.

Before changing models, check the trainer's terms, the direct corpus, every base corpus and any conditions on generated audio. Reject an uncertain chain. Update the checksums, this file and both About translations together.
