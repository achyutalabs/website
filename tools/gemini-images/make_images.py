#!/usr/bin/env python3
"""Make Achyuta Labs product images with the Gemini API.

Run (Mac Terminal, inside this folder):
    export GEMINI_API_KEY="your-key"
    python3 make_images.py            # makes every image that isn't in out/ yet
    python3 make_images.py snowman    # only jobs whose name contains "snowman"

- Jobs with an "input" photo REFINE your real photo (keeps your design).
- Jobs without one MAKE a new image from the description.
- Results go to out/<name>.png. Delete a file in out/ to make it again.
- Needs only Python 3 (no packages). API images carry no visible star.
"""
import base64, json, os, sys, time, urllib.request, urllib.error

KEY = os.environ.get("GEMINI_API_KEY") or sys.exit("Set GEMINI_API_KEY first:  export GEMINI_API_KEY=...")
MODELS = [os.environ.get("GEMINI_IMAGE_MODEL") or "gemini-3-pro-image",
          "gemini-3.1-flash-image", "gemini-nano-banana-2.1"]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")

STYLE = ("Premium e-commerce product photo of a 3D-printed object in matte PLA, with fine, barely visible "
         "print-layer texture so it looks real and handmade. Plain warm off-white seamless background (#F1ECE4), "
         "soft diffused daylight from the upper left, gentle natural contact shadow. Object centred, whole object "
         "visible, even margin around it. Square 1:1, photorealistic, shallow depth of field, no extra props unless "
         "stated, no text, no watermark, no logo.")
REFINE = ("Edit this photo of my own 3D-printed product into that kind of shot. Keep the object's exact shape, "
          "proportions, colours and details; do not redesign it, add parts or change any text. Smooth away dust, "
          "stray strings and rough edges, but keep the fine print texture. ")
XMAS = " Subtle festive warmth: a soft warm glow, at most one small sprig of pine at the edge."

JOBS = [
    # name, input photo (or None), what it is
    ("flower-figure", None, "Abstract minimalist human figure, about 20 cm, smooth flowing form in matte white, a small opening at the top holding three dried pampas stems. Three-quarter view."),
    ("floating-hand", None, "Tensegrity floating sculpture: an open hand that seems to hover above a base, held only by thin taut black strings. Matte white with black strings, side three-quarter view so the gap is clear."),
    ("honeycomb-shelves", None, "Set of three hexagon wall shelves mounted on a plain warm-white wall, black frames with orange inner edges, holding a tiny succulent, a small candle and a mini photo frame. Straight-on view."),
    ("card-holder", "card-holder-open.jpg", "Orange flip-top card case, lid open, holding a stack of cards inside, standing upright on the surface. Keep its exact shape, hinge, white inner tray and orange colour. Remove the hand completely; no people, no room."),
    ("cable-winder", "cable-winder.jpg", "Three round cable winder pucks with a diamond texture (white, green, black), each with a USB cable end coming out. Keep all three, their colours and texture exactly. Leave out the plant and the wall."),
    ("snail-tape", "snail-tape.jpg", "Snail-shaped tape dispenser: coral shell holding the tape roll, cream body, cream eye stalks."),
    ("toothbrush-holder", "toothbrush-holder.jpg", "The wavy two-tone toothbrush holder in the front of the photo (terracotta top, sand bottom). Show only that one holder, whole, upright, three-quarter view. Leave out the rail and the second holder."),
    ("mini-figurine", "mini-figurine.jpg", "Small painted figurine. Keep the face, hair and outfit exactly as they are."),
    ("xmas-bow-candle", "xmas-bow-candle.jpg", "Red bow-shaped candle holder with a white candle." + XMAS),
    ("xmas-reindeer-candles", "xmas-reindeer-candles.jpg", "White reindeer candle holder with red taper candles." + XMAS),
    ("xmas-nativity-candle", "xmas-nativity-candle.jpg", "White Holy Family tealight holder with a lit tealight." + XMAS),
    ("xmas-madonna-candle", "xmas-madonna-candle.jpg", "Mother Mary tealight holder with a lit tealight." + XMAS),
    ("xmas-reindeer-bauble", "xmas-reindeer-bauble.jpg", "White openwork bauble with a reindeer and trees inside, hanging loop on top." + XMAS),
    ("xmas-santa-sitter", "xmas-santa-sitter.jpg", "Santa figure sitting on the top edge of a laptop screen. Keep a clean, plain laptop edge with a blank screen." + XMAS),
    ("xmas-sweater-ornament", "xmas-sweater-ornament.jpg", "Two red sweater ornaments with names. Keep the names exactly as written." + XMAS),
    ("xmas-spiral-tree", "xmas-spiral-tree.jpg", "White spiral Christmas tree with a star on top." + XMAS),
    ("xmas-snowman", "xmas-snowman.jpg", "Snowman with black hat and red scarf. Show only the snowman, no tree or room." + XMAS),
    ("xmas-wreath", "xmas-wreath.jpg", "Green leaf wreath with a red bow, lying flat, slightly tilted toward the camera." + XMAS),
]


CHRISTMAS_DIR = os.path.expanduser("~/Desktop/christamas")
KEYWORDS = {"xmas-bow-candle": ["bow"], "xmas-reindeer-candles": ["reindeer-candle", "reindeer_candle", "reindeer candle"],
            "xmas-nativity-candle": ["nativity", "holy", "family"], "xmas-madonna-candle": ["madonna", "mary"],
            "xmas-reindeer-bauble": ["bauble"], "xmas-santa-sitter": ["santa"], "xmas-sweater-ornament": ["sweater"],
            "xmas-spiral-tree": ["spiral", "tree"], "xmas-snowman": ["snowman"], "xmas-wreath": ["wreath"]}


def find_photo(name, photo):
    """Prefer your full-size original in ~/Desktop/christamas, else the copy in input/."""
    best = None
    if name in KEYWORDS and os.path.isdir(CHRISTMAS_DIR):
        for root, _, files in os.walk(CHRISTMAS_DIR):
            for f in files:
                low = f.lower()
                if low.endswith((".jpg", ".jpeg", ".png", ".webp")) and any(k in low for k in KEYWORDS[name]):
                    p = os.path.join(root, f)
                    if best is None or os.path.getsize(p) > os.path.getsize(best):
                        best = p
    return best or os.path.join(HERE, "input", photo)


def call(model, parts):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = {"contents": [{"role": "user", "parts": parts}],
            "generationConfig": {"responseModalities": ["IMAGE"],
                                 "imageConfig": {"aspectRatio": "1:1", "imageSize": "2K"}}}
    req = urllib.request.Request(url, json.dumps(body).encode(),
                                 {"Content-Type": "application/json", "x-goog-api-key": KEY})
    with urllib.request.urlopen(req, timeout=300) as r:
        data = json.load(r)
    for c in data.get("candidates", []):
        for p in c.get("content", {}).get("parts", []):
            blob = p.get("inlineData") or p.get("inline_data")
            if blob:
                return base64.b64decode(blob["data"])
    raise RuntimeError("no image in reply: " + json.dumps(data)[:300])


def main():
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1] if len(sys.argv) > 1 else ""
    models = list(MODELS)
    for name, photo, what in JOBS:
        if only and only not in name:
            continue
        dest = os.path.join(OUT, name + ".png")
        if os.path.exists(dest) and not only:
            print("skip (already made):", name); continue
        parts = []
        if photo:
            src = find_photo(name, photo)
            mime = {"png": "image/png", "webp": "image/webp"}.get(src.rsplit(".", 1)[-1].lower(), "image/jpeg")
            print("using photo:", src)
            with open(src, "rb") as f:
                parts.append({"inlineData": {"mimeType": mime, "data": base64.b64encode(f.read()).decode()}})
            parts.append({"text": STYLE + " " + REFINE + what})
        else:
            parts.append({"text": STYLE + " " + what})
        for attempt in range(3):
            try:
                img = call(models[0], parts)
                open(dest, "wb").write(img); print("made:", name, "->", dest); break
            except urllib.error.HTTPError as e:
                msg = e.read().decode()[:300]
                if e.code == 404 and len(models) > 1:
                    print(f"model {models[0]} not available, trying {models[1]}"); models.pop(0); continue
                if e.code in (429, 500, 503):
                    print("busy, waiting 20 s..."); time.sleep(20); continue
                print("FAILED", name, e.code, msg); break
            except Exception as e:
                print("FAILED", name, e); break
        time.sleep(2)
    print("\nDone. Send the files in out/ back in the chat.")


if __name__ == "__main__":
    main()
