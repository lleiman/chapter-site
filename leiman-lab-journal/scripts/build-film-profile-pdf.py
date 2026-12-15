from pathlib import Path
from xml.sax.saxutils import escape
import json

from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.graphics import renderPDF
from reportlab.graphics.shapes import Drawing
from reportlab.graphics.barcode.qr import QrCodeWidget


ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / "public/assets/leo-leiman"
OUT = ROOT / "public/files/leo-leiman-portfolio.pdf"
OUT.parent.mkdir(parents=True, exist_ok=True)

FONT = Path('/usr/share/fonts/truetype/liberation')
for name, file in [
    ('Sans', 'LiberationSans-Regular.ttf'),
    ('SansBold', 'LiberationSans-Bold.ttf'),
    ('Serif', 'LiberationSerif-Regular.ttf'),
    ('SerifItalic', 'LiberationSerif-Italic.ttf'),
    ('Mono', 'LiberationMono-Regular.ttf'),
]:
    pdfmetrics.registerFont(TTFont(name, str(FONT / file)))

W, H = A4
M = 42
CW = W - 2 * M
PAPER = colors.HexColor('#F2F0E9')
INK = colors.HexColor('#181817')
RED = colors.HexColor('#B32434')
QUIET = colors.HexColor('#6C655D')
LINE = colors.HexColor('#CAC6BD')
PANEL = colors.HexColor('#E8E5DE')

URLS = {
    'contact': 'https://t.me/leimanleo',
    'instagram': 'https://www.instagram.com/leoleiman/',
    'studio': 'https://adept.vision/',
    'reel': 'https://adept.vision/uploads/showreel-hq.mp4',
    'upec': 'https://www.youtube.com/watch?v=Y9wjN5D4rjc',
    'upec_credits': 'https://hub.skillout.pro/videos/fd8b1849-46d4-46c9-a749-064848c49104',
    'badman': 'https://leimanlab.com/audio/sonic-ritual/badman-what-will-you-become.mp3',
    'method': 'https://leimanlab.com/en/articles/suno-sonic-ritual?utm_source=external&utm_medium=referral&utm_campaign=leo-leiman-profile&utm_content=portfolio-pdf',
    'lab': 'https://leimanlab.com/?utm_source=external&utm_medium=referral&utm_campaign=leo-leiman-profile&utm_content=portfolio-pdf',
}

c = canvas.Canvas(str(OUT), pagesize=A4, pageCompression=1)
c.setTitle('Leo Leiman | Director · Producer · Actor')
c.setAuthor('Leo Leiman')
c.setSubject('Selected work and documentary development | December 2026')
c.setCreator('Leo Leiman / portfolio')


def rect(x, top, width, height, fill, stroke=None):
    c.setFillColor(fill)
    if stroke:
        c.setStrokeColor(stroke)
    c.rect(x, H - top - height, width, height, stroke=bool(stroke), fill=1)


def line(top, x=M, width=CW, color=LINE, thickness=0.6):
    c.setStrokeColor(color)
    c.setLineWidth(thickness)
    c.line(x, H - top, x + width, H - top)


def text(s, x, top, size=12, font='Sans', color=INK, spacing=None):
    c.saveState()
    c.setFillColor(color)
    t = c.beginText(x, H - top - size)
    t.setFont(font, size)
    t.setCharSpace(0 if spacing is None else spacing)
    t.textOut(s)
    c.drawText(t)
    c.restoreState()


def para(s, x, top, width, size=12, leading=17, font='Sans', color=INK):
    style = ParagraphStyle('body', fontName=font, fontSize=size, leading=leading,
                           textColor=color, spaceAfter=0, allowWidows=0,
                           allowOrphans=0, splitLongWords=False)
    p = Paragraph(s, style)
    _, height = p.wrap(width, H)
    p.drawOn(c, x, H - top - height)
    return top + height


def link(label, url, x, top, size=10, color=RED, font='SansBold'):
    text(label, x, top, size=size, font=font, color=color)
    width = pdfmetrics.stringWidth(label, font, size)
    c.linkURL(url, (x, H - top - size - 3, x + width, H - top + 3), relative=0, thickness=0)
    return width


def photo(path, x, top, width, height, url=None):
    c.drawImage(str(path), x, H - top - height, width=width, height=height,
                preserveAspectRatio=True, anchor='c', mask='auto')
    if url:
        c.linkURL(url, (x, H-top-height, x+width, H-top), relative=0, thickness=0)


def base(n, label):
    rect(0, 0, W, H, PAPER)
    text('LEO LEIMAN', M, 27, 9, 'SansBold', spacing=.65)
    label_text = f'{n:02d} / {label.upper()}'
    label_width = pdfmetrics.stringWidth(label_text, 'Mono', 8)
    text(label_text, W - M - label_width, 28, 8, 'Mono', QUIET)
    line(52)
    line(H - 48)
    link('t.me/leimanleo', URLS['contact'], M, H - 35, 8, QUIET, 'Sans')
    text('DIRECTOR · PRODUCER · ACTOR', M + 165, H - 35, 7.4, 'Mono', QUIET)
    text(f'{n} / 3', W - M - 25, H - 35, 8, 'Mono', QUIET)


# 01 / Profile. The photograph was already public on ADEPT's team page.
base(1, 'Profile')
text('LEO', M - 4, 76, 84, 'SansBold', spacing=-3)
text('LEIMAN', M - 5, 155, 84, 'SansBold', spacing=-4)
text('DIRECTOR · PRODUCER · ACTOR', M, 258, 13, 'SansBold', spacing=.45)
line(294, color=INK)

photo(MEDIA / 'portrait.jpg', M, 322, 290, 290)
text('BALI / INDONESIA', 354, 325, 8.5, 'Mono', RED)
para('I co-founded ADEPT Vision and work in film production, performance and sound.',
     354, 356, 197, 13, 19, 'Serif')
para('I am developing independent documentary projects in Asia.',
     354, 468, 197, 13, 19, 'Serif')
link('ADEPT VISION', URLS['studio'], 354, 570, 9)
link('IMAGE & PERFORMANCE', URLS['instagram'], 354, 591, 9)
text('Portrait: ADEPT Vision team page', M, 619, 7.5, 'Sans', QUIET)

text('CURRENT DIRECTION', M, 657, 8, 'Mono', RED)
para('Films about what it takes<br/>to leave a familiar life.', M, 680, CW, 27, 31, 'Serif')
c.showPage()


# 02 / Selected work. Individual and studio credits are explicitly separate.
base(2, 'Selected work')
text('SELECTED', M - 2, 80, 48, 'SansBold', spacing=-1.9)
text('WORK.', M - 2, 128, 48, 'SansBold', spacing=-1.9)
para('Production experience. Sound and story development.', M, 195, CW, 12, 17, 'Serif', QUIET)
line(229, color=INK)

text('01 / PRODUCTION', M, 251, 8, 'Mono', RED)
photo(MEDIA / 'upec-still.jpg', M, 281, 250, 187.5, URLS['upec'])
text('UPEC', 316, 282, 30, 'SansBold', spacing=-.8)
para('Morning in the Big City', 316, 321, 237, 16, 20, 'Serif')
text('LEO LEIMAN / PRODUCER', 316, 359, 8.2, 'Mono', RED)
para('An AI-produced brand film built around four parallel stories.', 316, 384, 237, 12, 17)
para('Director: Kirill Pavlov<br/>Production: ADEPT<br/>Agency: Ailove', 316, 431, 237, 10, 14, color=QUIET)
link('WATCH FILM', URLS['upec'], M, 485, 10)
link('CREDITS', URLS['upec_credits'], M + 102, 485, 10)
text('Thumbnail: Kirill Pavlov / YouTube', M, 507, 7.5, 'Sans', QUIET)
line(536)

text('02 / SOUND & STORY', M, 557, 8, 'Mono', RED)
text('BADMAN', M, 585, 30, 'SansBold', spacing=-.8)
text('SUNO-ASSISTED MUSIC DIRECTION / DEVELOPMENT', M, 627, 8.2, 'Mono', RED)
para('A 95-second narrated music study moves from chamber restraint to heavy guitar pressure. Created with Suno for a film project in development.',
     M, 650, CW, 12, 17)
link('LISTEN 1:35', URLS['badman'], M, 698, 10)
link('READ THE METHOD', URLS['method'], M + 104, 698, 10)
line(730)
link('ADEPT STUDIO REEL', URLS['reel'], M, 746, 9)
link('IMAGE & PERFORMANCE ARCHIVE', URLS['instagram'], M + 215, 746, 9)
c.showPage()


# 03 / These are research concepts, not attached participants or films in production.
base(3, 'Documentary development')
text('DOCUMENTARY', M - 2, 80, 42, 'SansBold', spacing=-1.6)
text('DEVELOPMENT.', M - 2, 125, 42, 'SansBold', spacing=-1.6)
para('The story begins with a practical change: a new job, a move, a decision about family land. I want to stay with the people who have to live with it.',
     M, 192, CW, 16, 21, 'Serif')
line(279, color=INK)

text('01 / JAPAN', M, 301, 8, 'Mono', RED)
text('PROBATION', M, 325, 27, 'SansBold', spacing=-.55)
para('A former yakuza member tries to build an ordinary working life. The proposed film follows the gap between leaving a group and being accepted elsewhere.',
     M, 369, CW, 12, 17)
line(438)

text('02 / BALI', M, 460, 8, 'Mono', RED)
text('THE PRICE OF THE VIEW', M, 484, 26, 'SansBold', spacing=-.55)
para('A Balinese family decides whether to keep farming, lease its land or sell. The proposed film stays with the negotiations, obligations and consequences of that choice.',
     M, 526, CW, 12, 17)

rect(M, 596, CW, 49, PANEL)
para('Working titles. Both concepts are in early research.<br/>Participants and access are still to be established.',
     M + 13, 607, CW - 26, 10, 14, color=QUIET)

para('Seeking local researchers and producing partners<br/>to establish access and develop these films.', M, 665, CW - 95, 12, 17, 'Serif')
link('CONTACT LEO', URLS['contact'], M, 719, 13)
text('Directing · Production · Acting enquiries', M, 743, 9, 'Sans', QUIET)

q = QrCodeWidget(URLS['contact'])
b = q.getBounds()
size = 70
d = Drawing(size, size, transform=[size / (b[2]-b[0]), 0, 0, size / (b[3]-b[1]), 0, 0])
d.add(q)
renderPDF.draw(d, c, W - M - size, H - 665 - size)
c.linkURL(URLS['contact'], (W-M-size, H-735, W-M, H-665), relative=0, thickness=0)

c.save()
print(json.dumps({'file': str(OUT), 'bytes': OUT.stat().st_size, 'pages': 3}))
