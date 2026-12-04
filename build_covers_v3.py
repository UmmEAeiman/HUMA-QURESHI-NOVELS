#!/usr/bin/env python3
"""Build 4 PDF novel covers + 16 wide hero banners for Huma Qureshi Novels."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
from build_covers_v2 import (
    W, H, BASE, GOLD, CREAM, GOLD_LT, URDU_FONT, SERIF, SANS,
    load, cover_crop, grade, fade_mask, paste_fade, logo_badge, frame,
    fit_font, title_block, save, EMERALD, MAROON, NAVY, PLUM, ROSE, BROWN, BLACK, TEAL,
)

MIDNIGHT = (10, 16, 38)
DEEPGREEN = (7, 46, 34)

# ---------- 13. Keh Do Mujhay Jo Piya: festive triptych, deep green panel ----------
def kehdo():
    slug = "keh-do-mujhay-jo-piya-free-pdf"
    c = Image.new("RGB", (W, H), DEEPGREEN)
    left = grade(cover_crop(load(slug, 0), 340, H, 0.42, 0.3), "bright")
    centre = grade(cover_crop(load(slug, 2), 480, H, 0.42, 0.3), "bright")
    right = grade(cover_crop(load(slug, 1), 340, H, 0.5, 0.3), "bright")
    c.paste(left, (0, 0))
    paste_fade(c, centre, (260, 0), fade_mask(480, H, left=80))
    paste_fade(c, right, (W - 340, 0), fade_mask(340, H, left=80))
    d = ImageDraw.Draw(c, "RGBA")
    for x in (300, 700):
        d.line([(x, 0), (x, H)], fill=GOLD + (140,), width=2)
    title_block(c, "کہہ دو مجھے جو پیا", "KEH DO MUJHAY JO PIYA", "bottom", DEEPGREEN)
    logo_badge(c, W // 2, 105, 140)
    frame(c)
    save(c, slug)

# ---------- 14. Yeh Lamha Kahan Tha Mera: candlelight duet, midnight centre band ----------
def lamha():
    slug = "yeh-lamha-kahan-tha-mera"
    main = grade(cover_crop(load(slug, 1), 640, H, 0.52, 0.32), "cool")
    left = grade(cover_crop(load(slug, 0), 520, H, 0.4, 0.32), "cool")
    c = Image.new("RGB", (W, H), MIDNIGHT)
    c.paste(left, (0, 0))
    paste_fade(c, main, (W - 640, 0), fade_mask(640, H, left=200))
    inset = grade(cover_crop(load(slug, 2), 300, 340, 0.55, 0.3), "cool")
    d = ImageDraw.Draw(c, "RGBA")
    d.rectangle([W - 330 - 6, 370 - 6, W - 30 + 6, 370 + 346], fill=GOLD + (255,))
    c.paste(inset, (W - 330, 370))
    title_block(c, "یہ لمحہ کہاں تھا میرا", "YEH LAMHA KAHAN THA MERA", "centre", MIDNIGHT)
    logo_badge(c, 105, 105, 130)
    frame(c)
    save(c, slug)

# ---------- 15. Piyaam e Mohabbat: film-strip right column, deep rose panel ----------
def piyam():
    slug = "piyam-e-muhabbat"
    c = Image.new("RGB", (W, H), ROSE)
    main = grade(cover_crop(load(slug, 0), 620, H, 0.5, 0.3), "warm")
    c.paste(main, (0, 0))
    # right column: two gold-framed landscape frames (film strip)
    f1 = grade(cover_crop(load(slug, 1), 340, 300, 0.42, 0.4), "warm")
    raw2 = load(slug, 2)
    raw2 = raw2.crop((0, 0, int(raw2.width * 0.93), int(raw2.height * 0.97)))  # drop IG arrow
    f2 = grade(cover_crop(raw2, 340, 300, 0.5, 0.35), "warm")
    d = ImageDraw.Draw(c, "RGBA")
    d.line([(620, 0), (620, H)], fill=GOLD + (255,), width=3)
    for img, y in ((f1, 70), (f2, 410)):
        d.rectangle([640 - 6, y - 6, 640 + 346, y + 306], fill=GOLD + (255,))
        c.paste(img, (640, y))
    title_block(c, "پیامِ محبت", "PIYAAM E MOHABBAT", "bottom", ROSE)
    logo_badge(c, 105, 105, 130)
    frame(c)
    save(c, slug)

# ---------- 16. Qurban: diagonal profile split, maroon panel ----------
def qurban():
    slug = "qurban-complete-pdf-novel-by-huma-qureshi"
    # 0.jpg has a white border frame; crop inside it first
    raw = load(slug, 0)
    inner = raw.crop((int(raw.width * 0.045), int(raw.height * 0.03),
                      int(raw.width * 0.955), int(raw.height * 0.97)))
    top = grade(cover_crop(load(slug, 1), W, H, 0.5, 0.3), "deep")
    c = top.copy()
    # diagonal mask: bottom-left triangle for the embrace photo
    emb = grade(cover_crop(inner, W, H, 0.5, 0.32), "deep")
    m = np.zeros((H, W), dtype=np.float32)
    for y in range(H):
        edge = int(W * (y / H) * 1.15) - 60  # diagonal boundary sweeping right as y grows
        for x in range(W):
            m[y, x] = 1.0 if x < edge - 70 else (0.0 if x > edge + 70 else 0.5 - (x - edge) / 140)
    mimg = Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(10))
    c.paste(emb, (0, 0), mimg)
    inset = grade(cover_crop(load(slug, 2), 320, 380, 0.62, 0.3), "deep")
    d = ImageDraw.Draw(c, "RGBA")
    d.rectangle([56 - 6, 120 - 6, 56 + 326, 120 + 386], fill=GOLD + (255,))
    c.paste(inset, (56, 120))
    title_block(c, "قربان", "QURBAN", "bottom", MAROON)
    logo_badge(c, W // 2, 105, 140)
    frame(c)
    save(c, slug)


# ================= HERO BANNERS 1920x1080 =================
HW, HH = 1920, 1080

def hero(slug, photos, grade_kind, order=(0, 1, 2)):
    """photos: list of (path_or_slug_index, fx, fy). Blends 3 photos across width."""
    c = Image.new("RGB", (HW, HH), (10, 20, 16))
    xs = [0, 580, 1160]
    for i, (src, fx, fy) in enumerate(photos):
        if isinstance(src, str):
            img = Image.open(src).convert("RGB")
        else:
            img = load(slug, src)
        seg = grade(cover_crop(img, 760, HH, fx, fy), grade_kind)
        if i == 0:
            c.paste(seg, (xs[i], 0))
        else:
            paste_fade(c, seg, (xs[i], 0), fade_mask(760, HH, left=190))
    # bottom gradient for slider text readability
    d = ImageDraw.Draw(c, "RGBA")
    for i in range(HH - 430, HH):
        a = int(150 * (i - (HH - 430)) / 430)
        d.line([(0, i), (HW, i)], fill=(4, 14, 10, a))
    c = c.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    out = f"{BASE}/public/heroes/{slug}.jpg"
    c.save(out, quality=88)
    print("hero", slug)

HJ = f"{BASE}/cover-pics/hara-junoon"
HEROES = [
    ("haraa-junoon-long-episodic-novel",
     [(f"{HJ}/dab0143478c5e7ee6a1a314e9bd8c44e.jpg", 0.35, 0.3),
      (f"{HJ}/7a024be52e13ce3cd97819536bd6480f.jpg", 0.5, 0.3),
      (f"{HJ}/78ccd9a4825011eca1ed82957c53d7ea.jpg", 0.55, 0.32)], "warm"),
    ("dhoop-chaoon-sa-harjai-complete-urdu-novel-pdf",
     [(0, 0.4, 0.35), (1, 0.66, 0.35), (2, 0.5, 0.3)], "bright"),
    ("do-pal-ko-thera-ishq-ka-karwan-e-book-special-novel",
     [(0, 0.42, 0.3), (1, 0.55, 0.35), (2, 0.5, 0.3)], "deep"),
    ("mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading",
     [(0, 0.3, 0.3), (1, 0.55, 0.28), (2, 0.6, 0.26)], "warm"),
    ("wabasta-tere-name-say",
     [(1, 0.55, 0.2), (0, 0.45, 0.28), (2, 0.68, 0.22)], "cool"),
    ("rebellious-love-episodic-novel",
     [(1, 0.5, 0.26), (0, 0.34, 0.3), (2, 0.5, 0.35)], "night"),
    ("ghayal-episodc-novel",
     [(0, 0.2, 0.4), (1, 0.42, 0.28), (2, 0.5, 0.3)], "cool"),
    ("mera-name-mohabbat-short-story",
     [(1, 0.5, 0.24), (2, 0.55, 0.26), (0, 0.5, 0.3)], "pastel"),
    ("meray-pass-tum-ho-short-story",
     [(0, 0.5, 0.32), (2, 0.75, 0.32), (1, 0.8, 0.35)], "sepia"),
    ("mehkti-hayat-short-story",
     [(0, 0.35, 0.28), (2, 0.5, 0.32), (1, 0.5, 0.32)], "pastel"),
    ("mera-harjai-second-marriage-based",
     [(0, 0.25, 0.26), (1, 0.55, 0.28), (2, 0.5, 0.3)], "night"),
    ("bheegi-si-hawa-ho-tum-qurban-online-reading",
     [(0, 0.4, 0.28), (1, 0.55, 0.26), (2, 0.6, 0.28)], "teal"),
    ("keh-do-mujhay-jo-piya-free-pdf",
     [(0, 0.45, 0.28), (2, 0.42, 0.28), (1, 0.5, 0.28)], "bright"),
    ("yeh-lamha-kahan-tha-mera",
     [(0, 0.4, 0.3), (1, 0.52, 0.3), (2, 0.55, 0.28)], "cool"),
    ("piyam-e-muhabbat",
     [(2, 0.62, 0.35), (0, 0.45, 0.28), (1, 0.3, 0.4)], "warm"),
    ("qurban-complete-pdf-novel-by-huma-qureshi",
     [(0, 0.5, 0.3), (1, 0.5, 0.28), (2, 0.62, 0.28)], "deep"),
]

if __name__ == "__main__":
    import os
    os.makedirs(f"{BASE}/public/heroes", exist_ok=True)
    kehdo(); lamha(); piyam(); qurban()
    for slug, photos, g in HEROES:
        hero(slug, photos, g)
    # contact sheet for the 4 new covers
    slugs = ["keh-do-mujhay-jo-piya-free-pdf", "yeh-lamha-kahan-tha-mera",
             "piyam-e-muhabbat", "qurban-complete-pdf-novel-by-huma-qureshi"]
    tw, th = 330, 396
    sheet = Image.new("RGB", (tw * 2 + 30, th * 2 + 30), (15, 15, 15))
    for i, s in enumerate(slugs):
        im = Image.open(f"{BASE}/public/covers/{s}.jpg").resize((tw, th), Image.LANCZOS)
        sheet.paste(im, (10 + (i % 2) * (tw + 10), 10 + (i // 2) * (th + 10)))
    sheet.save(f"{BASE}/cover-pics/contact-sheet-pdf.jpg", quality=88)
    print("contact sheet done")
    # hero contact sheets (2 sheets of 8)
    for si in range(2):
        part = HEROES[si * 8:(si + 1) * 8]
        hs = Image.new("RGB", (960 + 30, 540 * 4 + 50), (15, 15, 15))
        for i, (s, _, _) in enumerate(part):
            im = Image.open(f"{BASE}/public/heroes/{s}.jpg").resize((480, 270), Image.LANCZOS)
            hs.paste(im, (10 + (i % 2) * 490, 10 + (i // 2) * 280))
        hs.save(f"{BASE}/cover-pics/heroes-sheet-{si + 1}.jpg", quality=85)
    print("hero sheets done")
