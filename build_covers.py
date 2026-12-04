#!/usr/bin/env python3
"""Generate 12 novel card covers (1000x1200, 5:6) for Huma Qureshi Novels.
Design: thematic scenic silhouette background, gold arch frame, HQ logo badge,
Urdu title (Jameel Noori Nastaleeq) + Roman title + author line.
All artwork drawn with PIL (copyright-safe, no photos)."""
import math, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1000, 1200
OUT = os.path.expanduser("~/workspace/hqn-cloudflare/public/covers")
os.makedirs(OUT, exist_ok=True)
URDU_FONT = os.path.expanduser("~/workspace/fonts/JameelNooriNastaleeq.ttf")
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
SERIF_B = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
LOGO = os.path.expanduser("~/workspace/huma-qureshi-novels/yt-channel-logo-800x800.jpg")

CREAM = (248, 242, 228)
GOLD = (201, 162, 39)
GOLD_L = (232, 201, 110)
EMERALD_D = (10, 46, 36)

NOVELS = [
    # slug, roman, urdu, theme, (top, mid, bottom) gradient, accent
    ("haraa-junoon-long-episodic-novel", "Hara Junoon", "ہارا جنون", "moon_haveli",
     ((8, 32, 44), (14, 64, 62), (6, 24, 30)), (190, 220, 205)),
    ("dhoop-chaoon-sa-harjai-complete-urdu-novel-pdf", "Dhoop Chaoon Sa Harjai", "دھوپ چھاؤں سا ہرجائی", "sun_shade",
     ((250, 214, 140), (240, 170, 90), (120, 70, 40)), (255, 240, 200)),
    ("do-pal-ko-thera-ishq-ka-karwan-e-book-special-novel", "Do Pal Ko Thera Ishq Ka Karwan", "دو پل کو ٹھہرا عشق کا کارواں", "caravan",
     ((58, 30, 64), (150, 70, 60), (60, 34, 30)), (255, 205, 150)),
    ("mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading", "Mohabbat Bazi E Aakhir", "محبت بازی آخر", "roses",
     ((46, 10, 24), (110, 22, 44), (30, 8, 18)), (255, 180, 190)),
    ("wabasta-tere-name-say", "Wabasta Tere Name Say", "وابستہ تیرے نام سے", "rings",
     ((30, 16, 54), (74, 40, 96), (22, 12, 40)), (220, 195, 255)),
    ("rebellious-love-episodic-novel", "Rebellious Love", "باغی محبت", "storm",
     ((18, 14, 30), (52, 30, 66), (14, 10, 24)), (255, 200, 220)),
    ("ghayal-episodc-novel", "Ghayal", "گھائل", "wilted_rose",
     ((64, 34, 40), (122, 66, 70), (40, 22, 28)), (255, 205, 190)),
    ("mera-name-mohabbat-short-story", "Mera Name Mohabbat", "میرا نام محبت", "book_heart",
     ((10, 46, 36), (20, 90, 66), (8, 32, 26)), (200, 240, 210)),
    ("meray-pass-tum-ho-short-story", "Meray Pass Tum Ho", "میرے پاس تم ہو", "two_chairs",
     ((44, 30, 52), (120, 74, 84), (30, 20, 34)), (255, 220, 180)),
    ("mehkti-hayat-short-story", "Mehkti Hayat", "مہکتی حیات", "jasmine",
     ((30, 60, 44), (86, 130, 84), (20, 44, 32)), (240, 250, 220)),
    ("mera-harjai-second-marriage-based", "Mera Harjai", "میرا ہرجائی", "rain_window",
     ((22, 32, 52), (52, 74, 104), (16, 24, 40)), (190, 215, 240)),
    ("bheegi-si-hawa-ho-tum-qurban-online-reading", "Bheegi Si Hawa Ho Tum", "بھیگی سی ہوا ہو تم", "monsoon",
     ((12, 52, 56), (26, 110, 104), (10, 38, 42)), (190, 240, 225)),
]

def lerp(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def gradient(top, mid, bot):
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        c = lerp(top, mid, t * 2) if t < 0.5 else lerp(mid, bot, (t - 0.5) * 2)
        d.line([(0, y), (W, y)], fill=c)
    return img

def glow(img, cx, cy, r, color, alpha=110):
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (alpha,))
    ov = ov.filter(ImageFilter.GaussianBlur(r * 0.55))
    img.paste(Image.alpha_composite(img.convert("RGBA"), ov).convert("RGB"), (0, 0))

def stars(d, n=90, seed=7, ymax=520):
    rnd = random.Random(seed)
    for _ in range(n):
        x, y = rnd.uniform(30, W - 30), rnd.uniform(30, ymax)
        r = rnd.uniform(1, 2.6)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 250, 230))

def moon(d, cx, cy, r, color=(245, 240, 215)):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    d.ellipse([cx - r * 0.35, cy - r * 0.8, cx + r * 0.9, cy + r * 0.55], fill=None)

def crescent(d, cx, cy, r, bg, color=(245, 238, 205)):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    d.ellipse([cx - r * 0.25, cy - r * 0.95, cx + r * 1.05, cy + r * 0.6], fill=bg)

def haveli(d, base_y, color):
    # silhouette: main block, domes, minarets, arched windows lit
    d.rectangle([150, base_y - 230, 850, base_y], fill=color)
    d.rectangle([110, base_y - 300, 210, base_y], fill=color)
    d.rectangle([790, base_y - 300, 890, base_y], fill=color)
    for cx in (160, 840):
        d.pieslice([cx - 55, base_y - 370, cx + 55, base_y - 290], 180, 360, fill=color)
        d.line([(cx, base_y - 370), (cx, base_y - 400)], fill=color, width=6)
    d.pieslice([380, base_y - 330, 620, base_y - 190], 180, 360, fill=color)
    d.line([(500, base_y - 330), (500, base_y - 372)], fill=color, width=7)
    d.ellipse([492, base_y - 384, 508, base_y - 368], fill=GOLD_L)
    lit = (255, 214, 130)
    for x in range(210, 800, 84):
        d.rounded_rectangle([x, base_y - 180, x + 34, base_y - 110], 16, fill=lit)
    d.rounded_rectangle([462, base_y - 150, 538, base_y], 34, fill=(20, 16, 10))

def ground(d, y, color):
    d.rectangle([0, y, W, H], fill=color)

def tree(d, cx, base_y, hgt, color, leaf):
    d.rectangle([cx - 14, base_y - hgt, cx + 14, base_y], fill=color)
    rnd = random.Random(3)
    for _ in range(26):
        x = cx + rnd.uniform(-170, 170); y = base_y - hgt + rnd.uniform(-90, 60)
        r = rnd.uniform(38, 84)
        d.ellipse([x - r, y - r * 0.8, x + r, y + r * 0.8], fill=leaf)

def dunes(d, color1, color2):
    d.polygon([(0, 560), (260, 470), (560, 540), (1000, 460), (1000, 720), (0, 720)], fill=color1)
    d.polygon([(0, 640), (340, 560), (700, 630), (1000, 570), (1000, 760), (0, 760)], fill=color2)

def camel(d, cx, cy, s, color):
    # simple camel silhouette from polygons/ellipses
    d.ellipse([cx - 60*s, cy - 26*s, cx + 60*s, cy + 22*s], fill=color)          # body
    d.ellipse([cx - 34*s, cy - 46*s, cx + 2*s, cy - 16*s], fill=color)           # hump
    d.polygon([(cx + 44*s, cy - 18*s), (cx + 78*s, cy - 62*s), (cx + 92*s, cy - 58*s), (cx + 62*s, cy - 6*s)], fill=color)  # neck
    d.ellipse([cx + 76*s, cy - 72*s, cx + 104*s, cy - 54*s], fill=color)         # head
    for lx, ph in ((-42, 0), (-22, 8), (26, 8), (46, 0)):
        d.line([(cx + lx*s, cy + 16*s), (cx + (lx + ph)*s, cy + 62*s)], fill=color, width=max(3, int(7*s)))

def rose(d, cx, cy, r, petal, inner):
    for k in range(8):
        a = k * math.pi / 4
        x, y = cx + math.cos(a) * r * 0.55, cy + math.sin(a) * r * 0.55
        d.ellipse([x - r*0.5, y - r*0.5, x + r*0.5, y + r*0.5], fill=petal)
    d.ellipse([cx - r*0.55, cy - r*0.55, cx + r*0.55, cy + r*0.55], fill=inner)
    d.arc([cx - r*0.3, cy - r*0.3, cx + r*0.3, cy + r*0.3], 20, 320, fill=petal, width=5)

def heart(d, cx, cy, s, color):
    d.polygon([(cx, cy + 70*s), (cx - 78*s, cy - 6*s), (cx + 78*s, cy - 6*s)], fill=color)
    d.ellipse([cx - 80*s, cy - 62*s, cx - 2*s, cy + 12*s], fill=color)
    d.ellipse([cx + 2*s, cy - 62*s, cx + 80*s, cy + 12*s], fill=color)

def scene(img, theme, grad, accent):
    d = ImageDraw.Draw(img, "RGBA")
    dark = (10, 12, 16)
    if theme == "moon_haveli":
        stars(d, seed=11); glow(img, 720, 210, 150, (200, 230, 210), 70); d = ImageDraw.Draw(img, "RGBA")
        moon(d, 720, 210, 78); haveli(d, 700, (8, 20, 24)); ground(d, 700, (6, 16, 20))
    elif theme == "sun_shade":
        glow(img, 300, 230, 190, (255, 225, 150), 120); d = ImageDraw.Draw(img, "RGBA")
        d.ellipse([205, 135, 395, 325], fill=(255, 226, 140))
        d.polygon([(520, 0), (1000, 0), (1000, 720), (640, 720)], fill=(60, 40, 30, 90))
        tree(d, 640, 700, 330, (70, 44, 26), (52, 96, 44)); ground(d, 700, (90, 58, 34))
    elif theme == "caravan":
        glow(img, 500, 300, 200, (255, 180, 110), 90); d = ImageDraw.Draw(img, "RGBA")
        d.ellipse([420, 210, 580, 370], fill=(255, 196, 120))
        dunes(d, (120, 66, 44), (84, 44, 34))
        camel(d, 330, 600, 1.0, (30, 18, 16)); camel(d, 520, 625, 0.8, (30, 18, 16)); camel(d, 680, 645, 0.62, (30, 18, 16))
        ground(d, 730, (64, 34, 28))
    elif theme == "roses":
        glow(img, 500, 330, 220, (220, 90, 120), 70); d = ImageDraw.Draw(img, "RGBA")
        heart(d, 500, 320, 1.5, (150, 26, 54))
        rose(d, 300, 470, 95, (190, 40, 70), (130, 20, 46)); rose(d, 700, 470, 95, (190, 40, 70), (130, 20, 46))
        rose(d, 500, 540, 80, (210, 60, 90), (150, 28, 56))
        ground(d, 720, (24, 6, 14))
    elif theme == "rings":
        stars(d, seed=5)
        d.ellipse([300, 190, 560, 450], outline=GOLD_L, width=16)
        d.ellipse([450, 190, 710, 450], outline=(230, 220, 245), width=16)
        glow(img, 505, 320, 120, (200, 170, 255), 60); d = ImageDraw.Draw(img, "RGBA")
        d.polygon([(500, 150), (540, 205), (460, 205)], fill=(235, 245, 255))
        ground(d, 720, (16, 8, 30))
    elif theme == "storm":
        for (x, y, r) in [(260, 180, 150), (480, 140, 180), (720, 190, 150), (500, 230, 200)]:
            d.ellipse([x - r, y - r*0.55, x + r, y + r*0.55], fill=(24, 20, 38))
        d.polygon([(520, 300), (440, 470), (500, 470), (420, 640), (600, 430), (535, 430)], fill=(255, 224, 120))
        heart(d, 500, 560, 0.9, (190, 40, 80))
        ground(d, 730, (12, 9, 20))
    elif theme == "wilted_rose":
        glow(img, 500, 320, 200, (230, 150, 140), 60); d = ImageDraw.Draw(img, "RGBA")
        d.line([(500, 640), (470, 430)], fill=(60, 80, 50), width=10)
        rose(d, 455, 380, 105, (150, 70, 78), (104, 44, 52))
        for (x, y) in [(560, 560), (610, 610), (530, 640)]:
            d.ellipse([x - 26, y - 14, x + 26, y + 14], fill=(150, 70, 78))
        heart(d, 690, 300, 0.8, (120, 50, 60))
        ground(d, 720, (30, 16, 20))
    elif theme == "book_heart":
        glow(img, 500, 330, 210, (150, 230, 180), 60); d = ImageDraw.Draw(img, "RGBA")
        d.polygon([(500, 470), (240, 400), (240, 620), (500, 690)], fill=(246, 240, 222))
        d.polygon([(500, 470), (760, 400), (760, 620), (500, 690)], fill=(238, 230, 208))
        d.line([(500, 470), (500, 690)], fill=(190, 175, 140), width=5)
        heart(d, 500, 330, 1.1, (196, 60, 84))
        ground(d, 730, (6, 26, 20))
    elif theme == "two_chairs":
        glow(img, 500, 260, 210, (255, 200, 140), 80); d = ImageDraw.Draw(img, "RGBA")
        crescent(d, 740, 180, 60, grad[0])
        tree(d, 500, 700, 300, (26, 18, 22), (34, 52, 40))
        for cx in (400, 600):
            d.rectangle([cx - 55, 600, cx + 55, 700], fill=(20, 14, 18))
            d.rectangle([cx - 55, 540, cx + 55, 605], fill=(20, 14, 18))
        ground(d, 700, (22, 14, 24))
    elif theme == "jasmine":
        rnd = random.Random(9)
        for _ in range(22):
            x, y = rnd.uniform(80, 920), rnd.uniform(120, 620)
            r = rnd.uniform(16, 30)
            for k in range(5):
                a = k * 2 * math.pi / 5
                px, py = x + math.cos(a) * r * 0.7, y + math.sin(a) * r * 0.7
                d.ellipse([px - r*0.55, py - r*0.55, px + r*0.55, py + r*0.55], fill=(248, 246, 235))
            d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=GOLD_L)
        ground(d, 720, (14, 34, 24))
    elif theme == "rain_window":
        d.rounded_rectangle([240, 110, 760, 660], 18, outline=(200, 215, 235), width=10)
        d.line([(500, 110), (500, 660)], fill=(200, 215, 235), width=8)
        d.line([(240, 385), (760, 385)], fill=(200, 215, 235), width=8)
        rnd = random.Random(4)
        for _ in range(70):
            x, y = rnd.uniform(255, 745), rnd.uniform(125, 645)
            d.line([(x, y), (x - 6, y + 26)], fill=(170, 200, 230), width=3)
        crescent(d, 640, 230, 44, grad[1], (220, 232, 248))
        ground(d, 720, (10, 16, 28))
    elif theme == "monsoon":
        rnd = random.Random(6)
        for _ in range(46):
            x, y = rnd.uniform(40, 960), rnd.uniform(90, 660)
            d.line([(x, y), (x - 14, y + 40)], fill=(170, 225, 215), width=3)
        for _ in range(16):
            x, y = rnd.uniform(60, 940), rnd.uniform(140, 640)
            d.ellipse([x - 34, y - 12, x + 34, y + 12], fill=(40, 130, 84))
        d.arc([180, 140, 820, 520], 200, 340, fill=(190, 235, 220), width=6)
        ground(d, 720, (8, 30, 34))
    return img

def add_noise(img, amount=6, seed=1):
    rnd = random.Random(seed)
    px = img.load()
    for _ in range(9000):
        x, y = rnd.randrange(W), rnd.randrange(H)
        r, g, b = px[x, y]
        v = rnd.randint(-amount, amount)
        px[x, y] = (max(0, min(255, r + v)), max(0, min(255, g + v)), max(0, min(255, b + v)))
    return img

def frame(d):
    d.rectangle([26, 26, W - 26, H - 26], outline=GOLD, width=4)
    d.rectangle([40, 40, W - 40, H - 40], outline=GOLD_L, width=2)
    # arch top ornament
    d.arc([330, 46, 670, 300], 180, 360, fill=GOLD, width=4)
    for cx in (60, W - 60):
        for cy in (60, H - 60):
            d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=GOLD)

def logo_badge(img):
    logo = Image.open(LOGO).convert("RGB").resize((170, 170), Image.LANCZOS)
    mask = Image.new("L", (170, 170), 0)
    ImageDraw.Draw(mask).ellipse([2, 2, 168, 168], fill=255)
    d = ImageDraw.Draw(img)
    cx, cy, r = W // 2, 128, 92
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=CREAM, outline=GOLD, width=5)
    img.paste(logo, (cx - 85, cy - 85), mask)
    return img

def fit_urdu(text, max_w=840):
    for size in range(120, 44, -4):
        f = ImageFont.truetype(URDU_FONT, size, layout_engine=ImageFont.Layout.RAQM)
        tmp = ImageDraw.Draw(Image.new("RGB", (10, 10)))
        bb = tmp.textbbox((0, 0), text, font=f, direction="rtl", language="ur")
        if bb[2] - bb[0] <= max_w:
            return f, bb
    f = ImageFont.truetype(URDU_FONT, 44, layout_engine=ImageFont.Layout.RAQM)
    return f, ImageDraw.Draw(Image.new("RGB", (10, 10))).textbbox((0, 0), text, font=f, direction="rtl", language="ur")

def draw_centered(d, text, font, y, fill, rtl=False, spacing=0):
    if spacing:
        widths = [d.textlength(ch, font=font) for ch in text]
        total = sum(widths) + spacing * (len(text) - 1)
        x = (W - total) / 2
        for ch, wch in zip(text, widths):
            d.text((x, y), ch, font=font, fill=fill)
            x += wch + spacing
        return
    if rtl:
        bb = d.textbbox((0, 0), text, font=font, direction="rtl", language="ur")
        d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], y - bb[1]), text, font=font, fill=fill, direction="rtl", language="ur")
    else:
        bb = d.textbbox((0, 0), text, font=font)
        d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], y - bb[1]), text, font=font, fill=fill)

def title_block(img, urdu, roman):
    d = ImageDraw.Draw(img, "RGBA")
    # panel
    d.rounded_rectangle([70, 760, W - 70, 1110], 26, fill=EMERALD_D + (232,), outline=GOLD, width=3)
    f, bb = fit_urdu(urdu)
    th = bb[3] - bb[1]
    draw_centered(d, urdu, f, 792, CREAM, rtl=True)
    # gold divider
    dy = 792 + th + 26
    d.line([(300, dy), (700, dy)], fill=GOLD, width=3)
    d.ellipse([492, dy - 7, 508, dy + 9], fill=GOLD)
    # roman title (fit)
    size = 40
    while size > 22:
        rf = ImageFont.truetype(SERIF_B, size)
        if d.textlength(roman.upper(), font=rf) <= 800: break
        size -= 2
    draw_centered(d, roman.upper(), rf, dy + 22, GOLD_L)
    # author
    af = ImageFont.truetype(SERIF, 30)
    draw_centered(d, "HUMA QURESHI", af, 1046, CREAM, spacing=6)
    return img

for i, (slug, roman, urdu, theme, grad, accent) in enumerate(NOVELS):
    img = gradient(*grad)
    img = scene(img, theme, grad, accent)
    img = add_noise(img, 5, seed=i + 1)
    img = img.filter(ImageFilter.GaussianBlur(0.6))
    d = ImageDraw.Draw(img, "RGBA")
    frame(d)
    img = logo_badge(img)
    img = title_block(img, urdu, roman)
    path = os.path.join(OUT, f"{slug}.jpg")
    img.save(path, "JPEG", quality=88)
    print("wrote", path, os.path.getsize(path))
print("done")
