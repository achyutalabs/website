#!/usr/bin/env python3
"""Recolour each product photo into every colour it is sold in (tools/gemini-images/variants.json).
Results: tools/gemini-images/out/var/<sku>-<colour>.png. Usage: python3 make_variants.py [name-filter]"""
import base64, json, os, sys, time, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
KEY = os.environ.get("GEMINI_API_KEY") or sys.exit("Set GEMINI_API_KEY")
MODELS = ["gemini-3-pro-image", "gemini-3.1-flash-image", "gemini-nano-banana-2.1"]
OUT = os.path.join(HERE, "out", "var"); os.makedirs(OUT, exist_ok=True)
HEX = {"white": "warm white", "black": "matte black", "jamun": "deep jamun purple (#7A1F4E)", "mint": "soft mint green (#A8DCC5)",
       "butter": "pale butter yellow (#F6E7B5)", "sky": "soft sky blue (#9CC3E6)", "red": "festive red (#C8371F)",
       "gold": "metallic gold PLA", "green": "pine green (#3C8D5A)", "orange": "bright orange (#E8833A)"}
PROMPT = ("Recolour the 3D-printed product in this photo to {c}. Change ONLY the colour of the printed plastic parts. "
          "Keep everything else identical: exact shape, size, position, camera angle, lighting, shadows, background, "
          "and any non-printed items (candles, plants, cards, cables, flames). Same framing, square, photorealistic, matte PLA texture, no text, no watermark.")
def call(model, img, text):
    body = {"contents": [{"role": "user", "parts": [{"inlineData": {"mimeType": "image/webp", "data": img}}, {"text": text}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "1:1", "imageSize": "1K"}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                                 json.dumps(body).encode(), {"Content-Type": "application/json", "x-goog-api-key": KEY})
    with urllib.request.urlopen(req, timeout=300) as r: data = json.load(r)
    for c in data.get("candidates", []):
        for p in c.get("content", {}).get("parts", []):
            b = p.get("inlineData") or p.get("inline_data")
            if b: return base64.b64decode(b["data"])
    raise RuntimeError("no image: " + json.dumps(data)[:300])
only = sys.argv[1] if len(sys.argv) > 1 else ""
models = list(MODELS)
for j in json.load(open(os.path.join(HERE, "variants.json"))):
    if only and only not in j["name"]: continue
    dest = os.path.join(OUT, j["name"] + ".png")
    if os.path.exists(dest): continue
    img = base64.b64encode(open(os.path.join(ROOT, j["input"]), "rb").read()).decode()
    c = HEX.get(j["colour"].lower(), j["colour"])
    for attempt in range(4):
        try:
            open(dest, "wb").write(call(models[0], img, PROMPT.format(c=c))); print("made:", j["name"]); break
        except urllib.error.HTTPError as e:
            if e.code == 404 and len(models) > 1: models.pop(0); continue
            if e.code in (429, 500, 503): time.sleep(20); continue
            print("FAILED", j["name"], e.code, e.read().decode()[:200]); break
        except Exception as e: print("FAILED", j["name"], e); break
    time.sleep(1)
