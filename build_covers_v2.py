#!/usr/bin/env python3
"""Build 12 distinct blended-photo novel covers for Huma Qureshi Novels."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

W, H = 1000, 1200
BASE = "/home/hatch/workspace/hqn-cloudflare"
LOGO_PATH = "/home/hatch/workspace/huma-qureshi-novels/yt-channel-logo-800x800.jpg"
URDU_FONT = "/home/hatch/workspace/fonts/JameelNooriNastaleeq.ttf"
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
GOLD = (201, 162, 39)
CREAM = (255, 248, 230)
GOLD_LT = (240, 205, 110)


def load(slug, i):
    return Image.open(f"{BASE}/cover-pics/{slug}/{i}.jpg").convert("RGB")


def cover_crop(img, w, h, fx=0.5, fy=0.35):
    """Resize+crop to w x h keeping focus point (fx, fy fractions) in frame."""
    scale = max(w / img.width, h / img.height)
    nw, nh = int(img.width * scale + 0.5), int(img.height * scale + 0.5)
    im = img.resize((nw, nh), Image.LANCZOS)
    x = int(fx * nw - w / 2)
    y = int(fy * nh - h / 2)
    x = max(0, min(x, nw - w))
    y = max(0, min(y, nh - h))
    return im.crop((x, y, x + w, y + h))


def grade(img, kind):
    im = img.copy()
    if kind == "warm":
        im = ImageEnhance.Color(im).enhance(1.12)
        im = ImageEnhance.Brightness(im).enhance(1.04)
        r, g, b = im.split()
        im = Image.merge("RGB", (r.point(lambda v: min(255, int(v * 1.06))), g, b.point(lambda v: int(v * 0.92))))
    elif kind == "bright":
        im = ImageEnhance.Brightness(im).enhance(1.1)
        im = ImageEnhance.Color(im).enhance(1.15)
        im = ImageEnhance.Contrast(im).enhance(1.05)
    elif kind == "cool":
        r, g, b = im.split()
        im = Image.merge("RGB", (r.point(lambda v: int(v * 0.9)), g.point(lambda v: int(v * 0.98)), b.point(lambda v: min(255, int(v * 1.12)))))
        im = ImageEnhance.Color(im).enhance(0.95)
    elif kind == "teal":
        r, g, b = im.split()
        im = Image.merge("RGB", (r.point(lambda v: int(v * 0.88)), g.point(lambda v: min(255, int(v * 1.05))), b.point(lambda v: min(255, int(v * 1.1)))))
        im = ImageEnhance.Contrast(im).enhance(1.06)
    elif kind == "sepia":
        g_ = im.convert("L")
        im = Image.merge("RGB", (g_.point(lambda v: min(255, int(v * 1.07))), g_.point(lambda v: int(v * 0.92)), g_.point(lambda v: int(v * 0.72))))
        im = ImageEnhance.Contrast(im).enhance(1.05)
    elif kind == "pastel":
        im = ImageEnhance.Color(im).enhance(0.88)
        im = ImageEnhance.Brightness(im).enhance(1.09)
        im = ImageEnhance.Contrast(im).enhance(0.94)
    elif kind == "night":
        im = ImageEnhance.Color(im).enhance(1.18)
        im = ImageEnhance.Contrast(im).enhance(1.12)
        r, g, b = im.split()
        im = Image.merge("RGB", (r.point(lambda v: int(v * 0.96)), g, b.point(lambda v: min(255, int(v * 1.1)))))
    elif kind == "deep":
        im = ImageEnhance.Color(im).enhance(1.14)
        im = ImageEnhance.Contrast(im).enhance(1.1)
        im = ImageEnhance.Brightness(im).enhance(0.99)
    return im


def fade_mask(w, h, left=0, right=0, top=0, bottom=0, blur=8):
    m = np.ones((h, w), dtype=np.float32)
    if left:
        for x in range(min(left, w)):
            m[:, x] *= x / left
    if right:
        for x in range(min(right, w)):
            m[:, w - 1 - x] *= x / right
    if top:
        for y in range(min(top, h)):
            m[y, :] *= y / top
    if bottom:
        for y in range(min(bottom, h)):
            m[h - 1 - y, :] *= y / bottom
    return Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(blur))


def paste_fade(canvas, img, xy, mask):
    canvas.paste(img, xy, mask)


def logo_badge(canvas, cx, cy, size=150):
    d = ImageDraw.Draw(canvas, "RGBA")
    logo = Image.open(LOGO_PATH).convert("RGB").resize((size, size), Image.LANCZOS)
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).ellipse([0, 0, size, size], fill=255)
    x, y = cx - size // 2, cy - size // 2
    d.ellipse([x - 6, y - 6, x + size + 6, y + size + 6], fill=GOLD + (255,))
    canvas.paste(logo, (x, y), m)


def frame(canvas, color=GOLD, inset=18, width=3, inner=True):
    d = ImageDraw.Draw(canvas, "RGBA")
    d.rectangle([inset, inset, W - inset - 1, H - inset - 1], outline=color + (255,), width=width)
    if inner:
        d.rectangle([inset + 12, inset + 12, W - inset - 13, H - inset - 13], outline=color + (150,), width=1)


def fit_font(text, path, max_w, start):
    size = start
    while size > 20:
        f = ImageFont.truetype(path, size)
        if f.getlength(text) <= max_w:
            return f
        size -= 4
    return ImageFont.truetype(path, 20)


def title_block(canvas, urdu, roman, mode, panel):
    """mode: bottom | top | centre. panel: RGB tuple."""
    d = ImageDraw.Draw(canvas, "RGBA")
    uf = fit_font(urdu, URDU_FONT, 880, 118)
    rf = fit_font(roman, SERIF, 880, 54)
    af = ImageFont.truetype(SANS, 34)
    if mode == "bottom":
        top = 830
        for i in range(top, H):
            a = int(248 * (i - top) / (H - top))
            d.line([(0, i), (W, i)], fill=panel + (a,))
        uy, ry, ay = 925, 1048, 1120
        ly = 1004
    elif mode == "top":
        bot = 300
        for i in range(bot, -1, -1):
            a = int(248 * (bot - i) / bot)
            d.line([(0, i), (W, i)], fill=panel + (a,))
        uy, ry, ay = 105, 205, 262
        ly = 168
    else:  # centre band
        y0, y1 = 760, 1010
        for i in range(y0 - 60, y0):
            a = int(235 * (i - (y0 - 60)) / 60)
            d.line([(0, i), (W, i)], fill=panel + (a,))
        d.rectangle([0, y0, W, y1], fill=panel + (235,))
        for i in range(y1, y1 + 60):
            a = int(235 * (1 - (i - y1) / 60))
            d.line([(0, i), (W, i)], fill=panel + (a,))
        uy, ry, ay = 845, 935, 985
        ly = 898
    d.text((W // 2, uy), urdu, font=uf, fill=CREAM + (255,), anchor="mm")
    d.line([(W // 2 - 180, ly), (W // 2 + 180, ly)], fill=GOLD + (255,), width=2)
    d.ellipse([W // 2 - 6, ly - 6, W // 2 + 6, ly + 6], fill=GOLD + (255,))
    d.text((W // 2, ry), roman, font=rf, fill=GOLD_LT + (255,), anchor="mm")
    d.text((W // 2, ay), "H U M A   Q U R E S H I", font=af, fill=(255, 255, 255, 255), anchor="mm")


def save(canvas, slug):
    out = f"{BASE}/public/covers/{slug}.jpg"
    canvas.save(out, quality=90)
    print("saved", slug)


EMERALD = (6, 38, 28)
MAROON = (58, 10, 18)
NAVY = (8, 22, 48)
PLUM = (42, 12, 44)
ROSE = (74, 18, 30)
BROWN = (44, 28, 14)
BLACK = (10, 10, 14)
TEAL = (4, 40, 44)

# ---------- 2. Dhoop Chaoon: vertical split blend, top band, maroon, bright ----------
def dhoop():
    slug = "dhoop-chaoon-sa-harjai-complete-urdu-novel-pdf"
    left = grade(cover_crop(load(slug, 0), 700, H, 0.4, 0.5), "bright")
    right = grade(cover_crop(load(slug, 1), 420, H, 0.66, 0.4), "bright")
    c = Image.new("RGB", (W, H))
    c.paste(left, (0, 0))
    paste_fade(c, right, (W - 420, 0), fade_mask(420, H, left=120))
    title_block(c, "دھوپ چھاؤں سا ہرجائی", "DHOOP CHAOON SA HARJAI", "bottom", MAROON)
    logo_badge(c, W - 105, 105, 130)
    frame(c)
    save(c, slug)

# ---------- 3. Do Pal: main top 68% + bottom strip blend, navy bottom panel ----------
def dopal():
    slug = "do-pal-ko-thera-ishq-ka-karwan-e-book-special-novel"
    main = grade(cover_crop(load(slug, 1), W, H, 0.55, 0.4), "deep")
    c = main.copy()
    inset = grade(cover_crop(load(slug, 0), 380, 460, 0.42, 0.32), "deep")
    d = ImageDraw.Draw(c, "RGBA")
    d.rectangle([50 - 6, 430 - 6, 50 + 386, 430 + 466], fill=GOLD + (255,))
    c.paste(inset, (50, 430))
    title_block(c, "دو پل کو ٹھہرا عشق کا کارواں", "DO PAL KO THERA ISHQ KA KARWAN", "bottom", NAVY)
    logo_badge(c, W // 2, 120, 150)
    frame(c)
    save(c, slug)

# ---------- 4. Mohabbat Bazi: diagonal split, plum bottom panel ----------
def mohabbat():
    slug = "mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading"
    base = grade(cover_crop(load(slug, 1), W, H, 0.55, 0.3), "warm")
    c = base.copy()
    inset = grade(cover_crop(load(slug, 0), 480, 560, 0.3, 0.32), "warm")
    paste_fade(c, inset, (0, 430), fade_mask(480, 560, right=150, top=130, bottom=130))
    rose = grade(cover_crop(load(slug, 2), 400, 400, 0.6, 0.28), "warm")
    paste_fade(c, rose, (W - 400, 470), fade_mask(400, 400, left=130, top=110, bottom=110))
    title_block(c, "محبت بازی آخر", "MOHABBAT BAZI E AAKHIR", "bottom", PLUM)
    logo_badge(c, W - 105, 105, 130)
    frame(c)
    save(c, slug)

# ---------- 5. Wabasta: blurred bg + two framed portraits, centre band, maroon ----------
def wabasta():
    slug = "wabasta-tere-name-say"
    bg = cover_crop(load(slug, 0), W, H, 0.45, 0.3).filter(ImageFilter.GaussianBlur(18))
    bg = ImageEnhance.Brightness(grade(bg, "cool")).enhance(0.55)
    c = bg.copy()
    d = ImageDraw.Draw(c, "RGBA")
    p1 = grade(cover_crop(load(slug, 1), 400, 560, 0.55, 0.22), "warm")
    p2 = grade(cover_crop(load(slug, 2), 400, 560, 0.68, 0.24), "warm")
    for img, x in ((p1, 70), (p2, W - 470)):
        d.rectangle([x - 8, 180 - 8, x + 408, 180 + 568], fill=GOLD + (255,))
        c.paste(img, (x, 180))
    title_block(c, "وابستہ تیرے نام سے", "WABASTA TERE NAME SAY", "centre", MAROON)
    logo_badge(c, W // 2, 105, 140)
    frame(c)
    save(c, slug)

# ---------- 6. Rebellious Love: large left + inset top-right + bottom-left blend, black ----------
def rebellious():
    slug = "rebellious-love-episodic-novel"
    base = grade(cover_crop(load(slug, 0), W, H, 0.34, 0.34), "night")
    c = base.copy()
    inset = grade(cover_crop(load(slug, 2), 470, 560, 0.5, 0.38), "night")
    paste_fade(c, inset, (W - 470, 0), fade_mask(470, 560, left=150, bottom=150))
    low = grade(cover_crop(load(slug, 1), 340, 340, 0.5, 0.28), "night")
    paste_fade(c, low, (0, 700), fade_mask(340, 340, right=120, top=110, bottom=110))
    title_block(c, "باغی محبت", "REBELLIOUS LOVE", "bottom", BLACK)
    logo_badge(c, 105, 105, 130)
    frame(c)
    save(c, slug)

# ---------- 7. Ghayal: heroine large + hero inset right-top, top band emerald, cool ----------
def ghayal():
    slug = "ghayal-episodc-novel"
    base = grade(cover_crop(load(slug, 1), W, H, 0.42, 0.3), "cool")
    c = ImageEnhance.Brightness(base.filter(ImageFilter.GaussianBlur(16))).enhance(0.6)
    paste_fade(c, base, (0, 150), fade_mask(W, H, top=120))
    hero = grade(cover_crop(load(slug, 0), 480, 520, 0.2, 0.42), "cool")
    paste_fade(c, hero, (W - 480, 480), fade_mask(480, 520, left=160, top=130, bottom=130))
    title_block(c, "گھائل", "GHAYAL", "top", EMERALD)
    logo_badge(c, W - 105, H - 105, 130)
    frame(c)
    save(c, slug)

# ---------- 8. Mera Name Mohabbat: beach main + dark blend corner, centre band navy, pastel ----------
def meraname():
    slug = "mera-name-mohabbat-short-story"
    main = grade(cover_crop(load(slug, 2), W, H, 0.55, 0.28), "pastel")
    c = main.copy()
    dark = grade(cover_crop(load(slug, 1), 470, 620, 0.5, 0.26), "pastel")
    paste_fade(c, dark, (0, 150), fade_mask(470, 620, right=200, top=140, bottom=140))
    title_block(c, "میرا نام محبت", "MERA NAME MOHABBAT", "centre", NAVY)
    logo_badge(c, W // 2, 110, 145)
    frame(c)
    save(c, slug)

# ---------- 9. Meray Pass Tum Ho: right main + left strip, sepia, brown bottom panel ----------
def meraypass():
    slug = "meray-pass-tum-ho-short-story"
    main = grade(cover_crop(load(slug, 2), 640, H, 0.75, 0.35), "sepia")
    left = grade(cover_crop(load(slug, 0), 520, H, 0.5, 0.35), "sepia")
    c = Image.new("RGB", (W, H), BROWN)
    c.paste(left, (0, 0))
    paste_fade(c, main, (W - 640, 0), fade_mask(640, H, left=190))
    title_block(c, "میرے پاس تم ہو", "MERAY PASS TUM HO", "bottom", BROWN)
    logo_badge(c, 105, 105, 130)
    frame(c)
    save(c, slug)

# ---------- 10. Mehkti Hayat: arch mask over blurred bg + circle inset, rose panel ----------
def mehkti():
    slug = "mehkti-hayat-short-story"
    bg = cover_crop(load(slug, 1), W, H, 0.5, 0.35).filter(ImageFilter.GaussianBlur(14))
    bg = ImageEnhance.Brightness(grade(bg, "pastel")).enhance(0.7)
    c = bg.copy()
    main = grade(cover_crop(load(slug, 0), 760, 880, 0.35, 0.3), "pastel")
    arch = Image.new("L", (760, 880), 0)
    ad = ImageDraw.Draw(arch)
    ad.rectangle([0, 380, 760, 880], fill=255)
    ad.ellipse([0, 0, 760, 760], fill=255)
    d = ImageDraw.Draw(c, "RGBA")
    d.ellipse([120 - 8, 150 - 8, 120 + 760 + 8, 150 + 760 + 8], outline=GOLD + (255,), width=5)
    c.paste(main, (120, 150), arch)
    circ = grade(cover_crop(load(slug, 2), 300, 380, 0.55, 0.42), "pastel")
    cm = Image.new("L", (300, 380), 0)
    ImageDraw.Draw(cm).ellipse([0, 0, 300, 380], fill=255)
    d.ellipse([W - 330 - 6, 540 - 6, W - 30 + 6, 540 + 380 + 6], fill=GOLD + (255,))
    c.paste(circ, (W - 330, 540), cm)
    title_block(c, "مہکتی حیات", "MEHKTI HAYAT", "bottom", ROSE)
    logo_badge(c, W // 2, 100, 140)
    frame(c)
    save(c, slug)

# ---------- 11. Mera Harjai: hero large right + heroine inset left-bottom, top band maroon, night ----------
def harjai():
    slug = "mera-harjai-second-marriage-based"
    base = grade(cover_crop(load(slug, 1), W, H, 0.55, 0.3), "night")
    c = ImageEnhance.Brightness(base.filter(ImageFilter.GaussianBlur(16))).enhance(0.6)
    paste_fade(c, base, (0, 150), fade_mask(W, H, top=120))
    heroine = grade(cover_crop(load(slug, 0), 520, 600, 0.25, 0.28), "night")
    paste_fade(c, heroine, (0, 520), fade_mask(520, 600, right=160, top=140, bottom=140))
    title_block(c, "میرا ہرجائی", "MERA HARJAI", "top", MAROON)
    logo_badge(c, 105, H - 105, 130)
    frame(c)
    save(c, slug)

# ---------- 12. Bheegi Si Hawa: top main + bottom strip + framed inset, centre band teal ----------
def bheegi():
    slug = "bheegi-si-hawa-ho-tum-qurban-online-reading"
    main = grade(cover_crop(load(slug, 1), W, 780, 0.55, 0.28), "teal")
    strip = grade(cover_crop(load(slug, 2), W, 420, 0.6, 0.3), "teal")
    c = Image.new("RGB", (W, H), TEAL)
    c.paste(main, (0, 0))
    paste_fade(c, strip, (0, 900), fade_mask(W, 420, top=80))
    inset = grade(cover_crop(load(slug, 0), 330, 400, 0.4, 0.3), "teal")
    d = ImageDraw.Draw(c, "RGBA")
    d.rectangle([56 - 6, 120 - 6, 56 + 336, 120 + 406], fill=GOLD + (255,))
    c.paste(inset, (56, 120))
    title_block(c, "بھیگی سی ہوا ہو تم", "BHEEGI SI HAWA HO TUM", "centre", TEAL)
    logo_badge(c, W // 2, 105, 140)
    frame(c)
    save(c, slug)


if __name__ == "__main__":
    import shutil
    shutil.copy(f"{BASE}/cover-pics/hara-junoon-blend-sample.jpg",
                f"{BASE}/public/covers/haraa-junoon-long-episodic-novel.jpg")
    print("saved haraa-junoon (approved sample)")
    dhoop(); dopal(); mohabbat(); wabasta(); rebellious(); ghayal()
    meraname(); meraypass(); mehkti(); harjai(); bheegi()
    # contact sheet 3x4
    slugs = ["haraa-junoon-long-episodic-novel","dhoop-chaoon-sa-harjai-complete-urdu-novel-pdf",
             "do-pal-ko-thera-ishq-ka-karwan-e-book-special-novel","mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading",
             "wabasta-tere-name-say","rebellious-love-episodic-novel","ghayal-episodc-novel",
             "mera-name-mohabbat-short-story","meray-pass-tum-ho-short-story","mehkti-hayat-short-story",
             "mera-harjai-second-marriage-based","bheegi-si-hawa-ho-tum-qurban-online-reading"]
    tw, th = 330, 396
    sheet = Image.new("RGB", (tw * 3 + 40, th * 4 + 50), (15, 15, 15))
    for i, s in enumerate(slugs):
        im = Image.open(f"{BASE}/public/covers/{s}.jpg").resize((tw, th), Image.LANCZOS)
        sheet.paste(im, (10 + (i % 3) * (tw + 10), 10 + (i // 3) * (th + 10)))
    sheet.save(f"{BASE}/cover-pics/contact-sheet.jpg", quality=88)
    print("contact sheet done")
