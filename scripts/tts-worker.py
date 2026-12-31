import asyncio
import json
import sys
import edge_tts

DEFAULT_VOICES = {
    "fr-FR": ["fr-FR-VivienneMultilingualNeural", "fr-FR-DeniseNeural", "fr-FR-HenriNeural"],
    "en-GB": ["en-GB-SoniaNeural", "en-GB-RyanNeural"],
    "es-ES": ["es-ES-ElviraNeural", "es-ES-AlvaroNeural"],
}


async def synthesize_one(text: str, lang: str, out_path: str, rate: str = "+2%") -> str:
    voices = DEFAULT_VOICES.get(lang, DEFAULT_VOICES["fr-FR"])
    last_err = None
    for voice in voices:
        try:
            comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
            await comm.save(out_path)
            return voice
        except Exception as exc:
            last_err = str(exc)
    raise RuntimeError(last_err or "TTS synthesis failed")


async def main() -> None:
    while True:
        raw_line = await asyncio.to_thread(sys.stdin.readline)
        if not raw_line:
            break
        line = raw_line.strip()
        if not line:
            continue
        req_id = None
        try:
            payload = json.loads(line)
            req_id = payload.get("id")
            text = str(payload.get("text", "")).strip()
            lang = str(payload.get("lang", "fr-FR"))
            out_path = str(payload.get("out", ""))
            rate = str(payload.get("rate", "+2%"))
            if not text or not out_path:
                raise ValueError("Missing text or out path")
            voice_used = await synthesize_one(text, lang, out_path, rate)
            sys.stdout.write(json.dumps({"id": req_id, "ok": True, "voice": voice_used}) + "\n")
            sys.stdout.flush()
        except Exception as exc:
            sys.stdout.write(json.dumps({"id": req_id, "ok": False, "error": str(exc)}) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
