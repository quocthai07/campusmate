"""Generate editable SVG references; run with Python 3 + Pillow.

No app code or dependency files are changed. Tokens are read from the mobile source.
"""
from pathlib import Path
from html import escape
import json
import math
import re
import unicodedata
from PIL import ImageFont

ROOT = Path(__file__).resolve().parents[1]
TOKEN_SOURCE = ROOT.parents[1] / 'mobile' / 'src' / 'theme' / 'tokens.json'
TOKENS = json.loads(TOKEN_SOURCE.read_text(encoding='utf-8'))
W, H = 412, 892
MANIFEST = {}
WARNINGS = []


def font(size, weight):
    name = 'segoeuib.ttf' if weight >= 600 else 'segoeui.ttf'
    return ImageFont.truetype('C:/Windows/Fonts/' + name, size=size)


class Canvas:
    def __init__(self, name, mode='light', width=W, height=H):
        self.name, self.c = name, TOKENS['colors'][mode]
        self.slug = re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', name.lower().replace('đ', 'd')).encode('ascii', 'ignore').decode()).strip('-')
        self.width, self.height = width, height
        self.parts, self.labels = [], []
        self.n = 0

    def group(self, name, transform=None):
        self.n += 1
        tr = f' transform="{transform}"' if transform else ''
        self.parts.append(f'<g id="{self.slug}-{self.n}" data-name="{escape(name, quote=True)}"{tr}>')

    def end(self):
        self.parts.append('</g>')

    def rect(self, x, y, w, h, fill, radius=0, stroke=None, sw=1):
        st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
        self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}"{st}/>')

    def line(self, x1, y1, x2, y2, color, sw=1):
        self.parts.append(f'<path d="M{x1} {y1}H{x2}" fill="none" stroke="{color}" stroke-width="{sw}"/>' if y1 == y2 else f'<path d="M{x1} {y1}L{x2} {y2}" fill="none" stroke="{color}" stroke-width="{sw}"/>')

    def circle(self, x, y, r, fill='none', stroke=None, sw=1):
        st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
        self.parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"{st}/>')

    def text(self, x, y, value, size=16, weight=400, color=None, anchor='start', max_width=None):
        color = color or self.c['text']
        width = font(size, weight).getlength(value)
        if max_width and width > max_width + 1:
            WARNINGS.append({'screen': self.name, 'text': value, 'measured': round(width, 1), 'available': max_width})
        left = x - width / 2 if anchor == 'middle' else x - width if anchor == 'end' else x
        if left < -1 or left + width > self.width + 1:
            WARNINGS.append({'screen': self.name, 'text': value, 'outside_canvas': [round(left, 1), round(left + width, 1)]})
        self.parts.append(f'<text x="{x}" y="{y}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="{anchor}">{escape(value)}</text>')
        self.labels.append({'text': value, 'x': x, 'baseline': y, 'fontSize': size, 'fontWeight': weight, 'fill': color})

    def icon(self, name, x, y, color=None, size=24, sw=1.8):
        color = color or self.c['text']
        paths = {
            'home': '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
            'calendar': '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18M7 15h3m4 0h3m-10 3h3"/>',
            'tasks': '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m6.5 8 1.5 1.5 2.5-3M13 8h4m-10 7 1.5 1.5 2.5-3M13 15h4"/>',
            'book': '<path d="M12 5C8 2 4 3 2 4v15c4-1.5 7-1 10 1 3-2 6-2.5 10-1V4c-4-1.5-7-1-10 1Zm0 0v15"/>',
            'focus': '<path d="M9 2h6m-3 0v3m6 1 2-2"/><circle cx="12" cy="14" r="8"/><path d="M12 9v5l3 2"/>',
            'plus': '<path d="M12 5v14M5 12h14"/>',
            'back': '<path d="m14 5-7 7 7 7M7 12h13"/>',
            'chevron': '<path d="m9 5 7 7-7 7"/>',
            'down': '<path d="m6 9 6 6 6-6"/>',
            'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
            'pin': '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
            'filter': '<path d="M4 6h16M7 12h10m-7 6h4"/>',
            'check': '<path d="m5 12 4 4L19 6"/>',
            'play': '<path d="m8 5 11 7-11 7Z"/>',
            'gift': '<rect x="3" y="9" width="18" height="4" rx="1"/><path d="M5 13v8h14v-8M12 9v12"/><path d="M12 9c-8 0-9-7-5-7 3 0 5 7 5 7Zm0 0s2-7 5-7c4 0 3 7-5 7Z"/>',
            'leaf': '<path d="M20 3C8 1 2 7 5 14c3 8 15 5 15-11ZM5 20l10-10m-4 4v-4m0 4h4"/>',
            'file': '<path d="M14 2H5a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9Zm0 0v7h7M7 14h10M7 18h7"/>',
            'upload': '<path d="M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>',
            'more': '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
            'mail': '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
            'lock': '<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v3"/>',
            'eye': '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
            'settings': '<path d="m9 3-1 3-3 1-2 3 2 2-1 3 2 3 3-1 3 2 3-2 3 1 2-3-1-3 2-2-2-3-3-1-1-3Z"/><circle cx="12" cy="11" r="3"/>',
            'info': '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/>',
            'flag': '<path d="M5 22V3c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
        }
        self.group('icon-' + name, f'translate({x} {y}) scale({size / 24})')
        self.parts.append(f'<g fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{paths[name]}</g>')
        self.end()

    def button(self, x, y, w, label, icon=None, kind='primary', h=52):
        self.group('button-' + label)
        c = self.c
        fill, fg = (c['primary'], c['onPrimary']) if kind == 'primary' else (c['surface'], c['text'])
        self.rect(x, y, w, h, fill, 16, c['controlBorder'] if kind != 'primary' else None)
        labelw = font(14, 600).getlength(label)
        left = x + (w - labelw - (30 if icon else 0)) / 2
        if icon:
            self.icon(icon, left, y + (h - 20) / 2, fg, 20)
        self.text(left + (30 if icon else 0), y + h / 2 + 5, label, 14, 600, fg)
        self.end()

    def icon_button(self, x, y, name, subtle=False):
        self.group('icon-button-' + name)
        self.rect(x, y, 48, 48, self.c['surface'] if subtle else 'none', 16, self.c['border'] if subtle else None)
        self.icon(name, x + 12, y + 12)
        self.end()

    def badge(self, x, y, label, tone='info'):
        c = self.c
        width = math.ceil(font(12, 600).getlength(label)) + 20
        self.rect(x, y, width, 26, c[tone + 'Surface'], 8)
        self.text(x + 10, y + 18, label, 12, 600, c[tone])
        return width

    def base(self, tabs=None):
        c = self.c
        self.rect(0, 0, W, H, c['background'])
        self.group('android-status-bar')
        self.text(20, 23, '09:41', 12, 600)
        self.parts.append(f'<g fill="{c["text"]}"><path d="M339 21h3v-4h-3Zm5 0h3v-7h-3Zm5 0h3V11h-3Z"/><path d="M359 14q7-7 14 0l-2 2q-5-5-10 0Zm4 4q3-3 6 0l-3 3Z"/></g>')
        self.rect(380, 12, 10, 12, 'none', 2, c['text'])
        self.rect(383, 10, 4, 2, c['text'], 1)
        self.rect(382, 15, 6, 7, c['text'], 1)
        self.end()
        if tabs is not None:
            self.nav(tabs)
        self.rect(0, 868, W, 24, c['surface'])
        self.rect(153, 880, 106, 4, c['text'], 2)

    def nav(self, selected):
        c = self.c
        self.group('bottom-navigation')
        self.rect(0, 788, W, 80, c['surface'])
        self.line(0, 788, W, 788, c['border'])
        names = [('home', 'Hôm nay'), ('calendar', 'Lịch'), ('tasks', 'Công việc'), ('book', 'Môn học'), ('focus', 'Tập trung')]
        for i, (icon, label) in enumerate(names):
            self.group('tab-' + str(i))
            x = W / 5 * (i + .5)
            active = i == selected
            if active:
                self.rect(round(x - 26, 1), 797, 52, 32, c['primarySubtle'], 16)
            self.icon(icon, round(x - 12, 1), 802, c['primary'] if active else c['textSecondary'])
            self.text(round(x, 1), 851, label, 12, 600 if active else 400, c['primary'] if active else c['textSecondary'], 'middle', 78)
            self.end()
        self.end()

    def title(self, title, subtitle, add=False):
        self.text(20, 67, 'CAMPUSMATE', 12, 700, self.c['primary'])
        self.text(20, 111, title, 32, 700)
        self.text(20, 145, subtitle, 14, 400, self.c['textSecondary'], max_width=372)
        if add:
            self.icon_button(344, 79, 'plus', True)

    def card(self, x, y, w, h, fill=None):
        self.rect(x, y, w, h, fill or self.c['surface'], 20, self.c['border'])

    def svg(self):
        return f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.width}" height="{self.height}" viewBox="0 0 {self.width} {self.height}"><title>{escape(self.name)}</title><desc>CampusMate — mẫu SVG tĩnh, nội dung minh họa, đơn vị thiết kế dp; không phải ảnh chụp ứng dụng.</desc>' + ''.join(self.parts) + '</svg>'

    def save(self, filename):
        (ROOT / 'screens' / filename).write_text(self.svg(), encoding='utf-8')
        MANIFEST[filename] = self.labels
        return self


def task(c, y, title, subject, progress, due, overdue=False, second=False):
    c.group('task-card')
    c.card(20, y, 372, 112)
    c.badge(36, y + 14, 'Quá hạn' if overdue else ('Chưa làm' if progress == 0 else 'Đang làm'), 'error' if overdue else 'info')
    c.text(376, y + 32, subject, 12, 500, c.c['textSecondary'], 'end', 218)
    c.text(36, y + 61, title, 16, 600, max_width=340)
    c.text(36, y + 87, ('Đang làm · ' if overdue else '') + f'{progress}%', 12, 500, c.c['textSecondary'])
    c.text(376, y + 87, due, 12, 500, c.c['textSecondary'], 'end')
    c.rect(36, y + 98, 340, 6, c.c['surfaceSecondary'], 3)
    if progress:
        c.rect(36, y + 98, 340 * progress / 100, 6, c.c['primary'], 3)
    c.end()


def home(mode='light'):
    c = Canvas('Hôm nay — ' + mode, mode)
    c.base(0)
    c.rect(20, 48, 32, 32, c.c['primary'], 10)
    c.icon('book', 26, 54, c.c['onPrimary'], 20)
    c.text(62, 71, 'CampusMate', 20, 700)
    c.icon_button(344, 40, 'settings', True)
    c.text(20, 130, 'Chào Long!', 32, 700)
    c.text(20, 156, 'Thứ Năm, 10 tháng 12', 14, 400, c.c['textSecondary'])
    c.button(256, 108, 136, 'Thêm việc', 'plus', h=48)
    hero = c.c['primary'] if mode == 'light' else c.c['primarySubtle']
    hero_text = c.c['onPrimary'] if mode == 'light' else c.c['text']
    hero_secondary = c.c['primarySubtle'] if mode == 'light' else c.c['textSecondary']
    c.group('current-class-card')
    c.rect(20, 180, 372, 152, hero, 20)
    c.text(40, 210, 'ĐANG DIỄN RA', 12, 600, hero_secondary)
    c.text(40, 244, 'Ứng dụng di động', 24, 600, hero_text, max_width=320)
    c.icon('clock', 40, 262, hero_secondary, 18)
    c.text(66, 277, '09:00–11:30', 14, 500, hero_text)
    c.icon('pin', 205, 262, hero_secondary, 18)
    c.text(231, 277, 'D301', 14, 500, hero_text)
    c.text(40, 309, 'GV. Nguyễn Minh Anh', 12, 400, hero_secondary)
    c.icon('chevron', 350, 291, hero_text, 20)
    c.end()
    c.text(20, 371, 'Việc cần ưu tiên', 20, 600)
    c.text(392, 369, 'Xem tất cả', 14, 600, c.c['primary'], 'end')
    task(c, 388, 'Nộp báo cáo SQL', 'Cơ sở dữ liệu', 50, '09/12 · 23:59', True)
    task(c, 512, 'Hoàn thiện giao diện CampusMate', 'Ứng dụng di động', 60, 'Hạn 12/12 · 23:59')
    c.text(20, 664, 'Buổi tiếp theo', 20, 600)
    c.group('next-class-card')
    c.card(20, 684, 372, 80)
    database = TOKENS['subjects']['database']
    c.rect(36, 700, 48, 48, database['surface'] if mode == 'light' else c.c['surfaceSecondary'], 14)
    c.icon('calendar', 48, 712, database['color'] if mode == 'light' else c.c['textSecondary'])
    c.text(100, 716, 'Cơ sở dữ liệu', 16, 600)
    c.text(100, 742, '13:30–15:30 · Phòng C204', 14, 400, c.c['textSecondary'], max_width=264)
    c.end()
    return c


def schedule():
    c = Canvas('Lịch học')
    mobile = TOKENS['subjects']['mobile']
    database = TOKENS['subjects']['database']
    c.base(1)
    c.title('Lịch học', 'Tháng 12, 2026', True)
    c.icon_button(296, 119, 'back')
    c.icon_button(344, 119, 'chevron')
    c.rect(20, 180, 372, 48, c.c['surfaceSecondary'], 16)
    c.rect(24, 184, 180, 40, c.c['surface'], 12)
    c.text(114, 210, 'Ngày', 14, 600, anchor='middle')
    c.text(298, 210, 'Tuần', 14, 500, c.c['textSecondary'], 'middle')
    for i, (day, date) in enumerate(zip(['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], range(7, 14))):
        x = 20 + i * 54
        selected = date == 10
        c.rect(x, 248, 48, 76, c.c['primary'] if selected else c.c['surface'], 16, None if selected else c.c['border'])
        fg = c.c['onPrimary'] if selected else c.c['textSecondary']
        c.text(x + 24, 272, day, 12, 500, fg, 'middle')
        c.text(x + 24, 304, str(date), 16, 600, fg if selected else c.c['text'], 'middle')
    c.text(20, 365, 'Thứ Năm, 10/12', 20, 600)
    c.text(392, 363, '2 buổi học', 12, 500, c.c['textSecondary'], 'end')
    c.line(70, 400, 70, 678, c.c['border'], 2)
    c.circle(70, 411, 5, mobile['color'])
    c.text(20, 416, '09:00', 14, 600)
    c.text(20, 524, '11:30', 12, 400, c.c['textSecondary'])
    c.card(88, 392, 304, 148, mobile['surface'])
    c.text(104, 423, 'Phát triển ứng dụng', 16, 600, max_width=272)
    c.text(104, 448, 'di động', 16, 600)
    c.icon('pin', 104, 464, mobile['color'], 18)
    c.text(130, 479, 'D301 · 3 tín chỉ', 14, 400, c.c['textSecondary'])
    c.badge(104, 498, 'Đang học', 'success')
    c.circle(70, 584, 5, database['color'])
    c.text(20, 589, '13:30', 14, 600)
    c.text(20, 662, '15:30', 12, 400, c.c['textSecondary'])
    c.card(88, 564, 304, 112, database['surface'])
    c.text(104, 599, 'Cơ sở dữ liệu', 16, 600)
    c.icon('pin', 104, 615, database['color'], 18)
    c.text(130, 630, 'C204 · Trực tiếp', 14, 400, c.c['textSecondary'])
    c.text(104, 657, 'GV. Trần Quốc Huy', 12, 400, c.c['textSecondary'])
    c.text(20, 724, 'Lịch học lặp hằng tuần', 14, 600)
    c.text(20, 748, 'Chạm một buổi để xem thông tin chi tiết.', 14, 400, c.c['textSecondary'], max_width=372)
    return c


def tasks():
    c = Canvas('Công việc')
    c.base(2)
    c.title('Công việc', 'Từng việc nhỏ, tiến thêm một chút.', True)
    c.card(20, 176, 308, 48)
    c.icon('calendar', 36, 188, c.c['primary'])
    c.text(72, 207, 'Tất cả ngày', 14, 600)
    c.icon('down', 288, 188, size=20)
    c.icon_button(344, 176, 'filter', True)
    for i, label in enumerate(['Tất cả', 'Chưa làm', 'Đang làm', 'Hoàn thành']):
        x = 20 + i * 95
        c.rect(x, 240, 87, 48, c.c['primary'] if i == 0 else c.c['surface'], 12, None if i == 0 else c.c['border'])
        c.text(x + 43.5, 270, label, 12, 600 if i == 0 else 400, c.c['onPrimary'] if i == 0 else c.c['textSecondary'], 'middle', 79)
    c.text(20, 326, 'Quá hạn', 20, 600)
    c.badge(112, 306, '1 việc', 'error')
    task(c, 344, 'Nộp báo cáo SQL', 'Cơ sở dữ liệu', 50, '09/12 · 23:59', True)
    c.text(20, 495, 'Hôm nay', 20, 600)
    c.text(392, 493, 'Thứ Năm, 10/12', 12, 500, c.c['textSecondary'], 'end')
    task(c, 514, 'Hoàn thiện giao diện CampusMate', 'Ứng dụng di động', 60, 'Hạn 12/12 · 23:59')
    task(c, 638, 'Ôn tập chương 4', 'Cơ sở dữ liệu', 0, 'Hạn hôm nay · 18:00')
    return c


def subject_card(c, y, name, code, lecturer, kind, done, total, lines=None):
    c.card(20, y, 372, 132)
    subject = TOKENS['subjects'][kind]
    c.rect(36, y + 16, 44, 44, subject['surface'], 14)
    c.icon('book', 47, y + 27, subject['color'], 22)
    if lines:
        c.text(94, y + 33, lines[0], 16, 600, max_width=250)
        c.text(94, y + 55, lines[1], 16, 600, max_width=250)
    else:
        c.text(94, y + 36, name, 16, 600, max_width=250)
        c.text(94, y + 58, code, 12, 400, c.c['textSecondary'])
    if total:
        c.text(36, y + 88, f'{done}/{total} bài tập hoàn thành', 12, 500, c.c['textSecondary'])
        c.text(376, y + 88, f'{round(100 * done / total)}%', 12, 600, subject['color'], 'end')
        c.rect(36, y + 104, 340, 6, c.c['surfaceSecondary'], 3)
        c.rect(36, y + 104, 340 * done / total, 6, subject['color'], 3)
    else:
        c.text(36, y + 99, 'Chưa có bài tập', 14, 400, c.c['textSecondary'])


def subjects():
    c = Canvas('Môn học')
    c.base(3)
    c.title('Môn học', '4 môn học đang đồng hành cùng bạn.', True)
    subject_card(c, 178, '', 'IT402', '', 'mobile', 2, 5, ['Phát triển ứng dụng', 'di động'])
    subject_card(c, 322, 'Cơ sở dữ liệu', 'IT305 · 3 tín chỉ', '', 'database', 1, 3)
    subject_card(c, 466, 'Công nghệ phần mềm', 'IT410 · 3 tín chỉ', '', 'software', 0, 0)
    subject_card(c, 610, 'Tiếng Anh chuyên ngành', 'EN302 · 2 tín chỉ', '', 'english', 3, 4)
    return c


def focus():
    c = Canvas('Tập trung')
    c.base(4)
    c.title('Tập trung', 'Một khoảng yên, một bước tiến.')
    c.icon_button(344, 79, 'settings', True)
    c.card(20, 172, 372, 76, c.c['accentSurface'])
    c.text(40, 203, 'ĐIỂM TÍCH LŨY', 12, 600, c.c['onAccent'])
    c.text(40, 232, '50', 32, 700, c.c['onAccent'])
    c.text(88, 230, 'điểm', 14, 500, c.c['onAccent'])
    c.icon('gift', 338, 195, c.c['onAccent'], 28)
    c.circle(206, 405, 118, 'none', c.c['primarySubtle'], 8)
    c.icon('leaf', 193, 322, c.c['primary'], 26)
    c.text(206, 412, '25:00', 64, 600, anchor='middle')
    c.text(206, 449, 'Sẵn sàng cho một phiên mới', 14, 400, c.c['textSecondary'], 'middle')
    c.rect(72, 540, 126, 48, c.c['surface'], 12, c.c['border'])
    c.icon('clock', 84, 554, c.c['primary'], 20)
    c.text(112, 572, '25 phút', 14, 500)
    c.rect(210, 540, 130, 48, c.c['surface'], 12, c.c['border'])
    c.icon('gift', 222, 554, c.c['primary'], 20)
    c.text(250, 572, '+5 điểm', 14, 500)
    c.button(20, 606, 372, 'Bắt đầu tập trung', 'play')
    c.text(206, 684, 'Chỉ nhận điểm khi hoàn tất phiên.', 12, 400, c.c['textSecondary'], 'middle')
    c.card(20, 704, 372, 60)
    c.icon('gift', 36, 722, c.c['primary'])
    c.text(76, 730, 'Một ly cà phê', 14, 600)
    c.text(76, 751, 'Mốc 50 điểm · Đã mở', 12, 500, c.c['primary'])
    c.icon('chevron', 352, 724, c.c['textSecondary'], 20)
    return c


def add_task():
    c = Canvas('Thêm công việc')
    c.base()
    c.icon_button(12, 44, 'back')
    c.text(76, 75, 'Thêm công việc', 20, 600)
    c.text(20, 131, 'Bắt đầu từ một việc nhỏ.', 24, 700, max_width=372)
    c.text(20, 174, 'Tiêu đề *', 14, 600)
    c.rect(20, 188, 372, 72, c.c['surface'], 12, c.c['controlBorder'])
    c.text(36, 217, 'Hoàn thiện giao diện', 16)
    c.text(36, 242, 'CampusMate', 16)
    c.text(20, 293, 'Môn học', 14, 600)
    c.text(392, 293, 'Không bắt buộc', 12, 400, c.c['textSecondary'], 'end')
    c.rect(20, 306, 372, 52, c.c['surface'], 12, c.c['controlBorder'])
    c.circle(42, 332, 4, c.c['primary'])
    c.text(58, 338, 'Ứng dụng di động', 16)
    c.icon('down', 352, 322, size=20)
    c.text(20, 395, 'Ngày dự định', 14, 600)
    c.text(212, 395, 'Hạn chót', 14, 600)
    for x, val in [(20, '10/12/2026'), (212, '12/12/2026')]:
        c.rect(x, 408, 180, 52, c.c['surface'], 12, c.c['controlBorder'])
        c.text(x + 12, 440, val, 14)
        c.icon('calendar', x + 144, 424, c.c['textSecondary'], 20)
    c.text(20, 483, 'Ngày bạn muốn làm', 12, 400, c.c['textSecondary'])
    c.text(212, 483, 'Ngày cần hoàn tất', 12, 400, c.c['textSecondary'])
    c.text(20, 522, 'Giờ hạn chót (tuỳ chọn)', 14, 600)
    c.rect(20, 535, 372, 52, c.c['surface'], 12, c.c['controlBorder'])
    c.text(36, 567, '23:59', 16)
    c.icon('clock', 352, 551, c.c['textSecondary'], 20)
    c.text(20, 623, 'Mức ưu tiên', 14, 600)
    for i, label in enumerate(['Thấp', 'Trung bình', 'Cao']):
        x = 20 + i * 128
        c.rect(x, 638, 116, 48, c.c['warningSurface'] if i == 2 else c.c['surface'], 12, c.c['warning'] if i == 2 else c.c['controlBorder'])
        c.text(x + 58, 668, label, 14, 600 if i == 2 else 400, c.c['warning'] if i == 2 else c.c['textSecondary'], 'middle')
    c.icon('info', 20, 710, c.c['textSecondary'], 18)
    c.text(46, 724, 'Nhắc trước hạn 1 ngày và 2 giờ.', 12, 400, c.c['textSecondary'])
    c.text(20, 750, 'Ngày và giờ theo múi giờ Việt Nam.', 12, 400, c.c['textSecondary'])
    c.rect(0, 776, W, 92, c.c['surface'])
    c.line(0, 776, W, 776, c.c['border'])
    c.button(20, 796, 372, 'Lưu công việc', 'check')
    return c


def subject_detail():
    c = Canvas('Chi tiết môn — Tài liệu')
    c.base()
    c.icon_button(12, 44, 'back')
    c.text(76, 75, 'Chi tiết môn', 20, 600)
    c.icon_button(344, 44, 'more')
    c.rect(20, 108, 372, 168, c.c['primary'], 20)
    c.text(40, 138, 'IT402 · 3 TÍN CHỈ', 12, 600, c.c['primarySubtle'])
    c.text(40, 174, 'Phát triển ứng dụng', 24, 700, c.c['onPrimary'], max_width=332)
    c.text(40, 204, 'di động', 24, 700, c.c['onPrimary'])
    c.text(40, 236, 'GV. Nguyễn Minh Anh', 14, 400, c.c['onPrimary'])
    c.text(372, 258, '2/5 bài tập hoàn thành · 40%', 12, 500, c.c['primarySubtle'], 'end')
    for i, label in enumerate(['Lịch học', 'Bài tập', 'Tài liệu', 'Ghi chú']):
        x = 20 + 95 * i
        c.rect(x, 296, 87, 48, c.c['primarySubtle'] if i == 2 else c.c['surface'], 12, c.c['border'])
        c.text(x + 43.5, 326, label, 12, 600 if i == 2 else 400, c.c['primary'] if i == 2 else c.c['textSecondary'], 'middle')
    c.text(20, 383, 'Tài liệu môn học', 20, 600)
    c.text(20, 410, 'Mỗi tệp tối đa 10 MB.', 14, 400, c.c['textSecondary'])
    c.button(20, 434, 372, 'Tải tài liệu lên', 'upload')
    for y, name, meta, tone in [(510, 'Đặc tả CampusMate.pdf', 'PDF · 1,2 MB · 10/12/2026', 'error'), (622, 'Bài giảng tuần 12.pptx', 'PPTX · 2,8 MB · 08/12/2026', 'warning')]:
        c.card(20, y, 372, 96)
        c.rect(36, y + 20, 44, 56, c.c[tone + 'Surface'], 10)
        c.icon('file', 46, y + 34, c.c[tone])
        c.text(94, y + 37, name, 14, 600, max_width=238)
        c.text(94, y + 64, meta, 12, 400, c.c['textSecondary'], max_width=238)
        c.icon_button(340, y + 23, 'more')
    c.text(20, 761, 'Tệp được lưu trên máy chủ.', 14, 400, c.c['textSecondary'])
    c.text(20, 785, 'Có thể mở và tải lại khi có mạng.', 14, 400, c.c['textSecondary'])
    return c


def login():
    c = Canvas('Đăng nhập')
    c.base()
    c.rect(20, 52, 40, 40, c.c['primary'], 12)
    c.icon('book', 28, 60, c.c['onPrimary'])
    c.text(72, 80, 'CampusMate', 24, 700)
    c.text(20, 153, 'Việc học gọn hơn.', 32, 700, max_width=372)
    c.text(20, 195, 'Mỗi ngày nhẹ hơn.', 32, 700, max_width=372)
    c.text(20, 227, 'Lịch học, bài tập và thời gian tập trung.', 14, 400, c.c['textSecondary'], max_width=372)
    c.rect(20, 252, 372, 124, c.c['primarySubtle'], 20)
    c.group('decorative-study-illustration')
    c.rect(66, 284, 82, 64, c.c['primary'], 12)
    c.icon('book', 90, 302, c.c['onPrimary'], 32)
    c.rect(158, 272, 112, 28, c.c['surface'], 8)
    c.circle(174, 286, 4, c.c['primary'])
    c.line(186, 286, 250, 286, c.c['border'], 3)
    c.rect(158, 310, 140, 42, c.c['surface'], 10)
    c.icon('check', 170, 320, c.c['primary'], 20)
    c.line(202, 330, 280, 330, c.c['border'], 3)
    c.circle(326, 291, 21, c.c['accent'])
    c.icon('leaf', 314, 279, c.c['onAccent'])
    c.end()
    c.text(20, 419, 'Email', 14, 600)
    c.rect(20, 432, 372, 52, c.c['surface'], 12, c.c['controlBorder'])
    c.icon('mail', 36, 446, c.c['textSecondary'])
    c.text(72, 465, 'long@student.edu.vn', 16, 400, c.c['textSecondary'])
    c.text(20, 523, 'Mật khẩu', 14, 600)
    c.rect(20, 536, 372, 52, c.c['surface'], 12, c.c['controlBorder'])
    c.icon('lock', 36, 550, c.c['textSecondary'])
    c.text(72, 570, '••••••••••', 16)
    c.icon_button(340, 538, 'eye')
    c.button(20, 620, 372, 'Đăng nhập')
    c.text(206, 718, 'Chưa có tài khoản?', 14, 400, c.c['textSecondary'], 'middle')
    c.text(206, 750, 'Đăng ký', 14, 600, c.c['primary'], 'middle')
    c.text(206, 827, 'Chỉ một nơi cho việc học của bạn.', 12, 400, c.c['textSecondary'], 'middle')
    return c


def overview(screens):
    b = Canvas('CampusMate — Blue Study', width=2332, height=2240)
    b.rect(0, 0, 2332, 2240, b.c['surfaceSecondary'])
    b.text(64, 92, 'CampusMate', 52, 700)
    b.text(64, 138, 'BLUE STUDY / GIAO DIỆN DI ĐỘNG', 16, 600, b.c['primary'])
    b.text(2268, 91, '01 / DESIGN REFERENCE', 16, 600, b.c['textSecondary'], 'end')
    b.text(2268, 128, '412 × 892 dp · Tiếng Việt · Light + Dark', 16, 400, b.c['textSecondary'], 'end')
    labels = ['01  HÔM NAY', '02  LỊCH HỌC', '03  CÔNG VIỆC', '04  MÔN HỌC', '05  TẬP TRUNG', '06  THÊM CÔNG VIỆC', '07  HÔM NAY / DARK', '08  CHI TIẾT MÔN', '09  ĐĂNG NHẬP']
    for i, c in enumerate(screens):
        col, row = (i, 0) if i < 5 else (i - 5, 1)
        x, y = 64 + col * 448, 220 + row * 1040
        b.text(x, y - 24, labels[i], 14, 600, b.c['textSecondary'])
        b.rect(x - 1, y - 1, W + 2, H + 2, b.c['surface'], 0, b.c['border'])
        b.group('screen-' + str(i + 1), f'translate({x} {y})')
        b.parts.extend(c.parts)
        b.end()
    x, y = 1856, 1260
    b.rect(x, y, 412, 892, b.c['surface'], 0, b.c['border'])
    b.text(x + 28, y + 52, 'Một hệ thống,', 28, 700)
    b.text(x + 28, y + 91, 'nhiều màn hình.', 28, 700)
    b.text(x + 28, y + 133, 'Màu xanh dương để tập trung.', 16, 400, b.c['textSecondary'])
    b.text(x + 28, y + 161, 'Nền xanh nhẹ để nội dung thở.', 16, 400, b.c['textSecondary'])
    for j, (label, token) in enumerate([('Primary', 'primary'), ('Canvas', 'background'), ('Surface', 'surface'), ('Accent', 'accent')]):
        yy = y + 206 + j * 64
        b.rect(x + 28, yy, 44, 44, b.c[token], 12, b.c['border'])
        b.text(x + 88, yy + 18, label, 14, 600)
        b.text(x + 88, yy + 40, b.c[token], 12, 400, b.c['textSecondary'])
    b.line(x + 28, y + 488, x + 384, y + 488, b.c['border'])
    for j, line in enumerate(['Inter · 12 / 14 / 16 / 20 / 24 / 32', 'Nhịp khoảng cách 4 / 8 dp', 'Vùng chạm tối thiểu 48 × 48 dp', 'Button 52 dp · Card radius 20 dp', '5 tab chính · 1 CTA chính / màn', 'Đã lưu sau xác nhận máy chủ']):
        b.text(x + 28, y + 528 + 42 * j, line, 14, 500, b.c['textSecondary'])
    b.text(x + 28, y + 825, 'DỮ LIỆU MINH HỌA', 12, 700, b.c['primary'])
    b.text(x + 28, y + 852, 'Thứ Năm 10/12/2026 · 09:41', 14, 400, b.c['textSecondary'])
    b.text(64, 2200, 'Phạm vi theo QuyTac §9.1 · Không học kỳ, tìm kiếm, việc con hoặc Google Calendar.', 14, 400, b.c['textSecondary'])
    b.text(2268, 2200, 'CampusMate / v' + TOKENS['version'], 14, 500, b.c['textSecondary'], 'end')
    (ROOT / 'campusmate-overview.svg').write_text(b.svg(), encoding='utf-8')


if __name__ == '__main__':
    screens = [home(), schedule(), tasks(), subjects(), focus(), add_task(), home('dark'), subject_detail(), login()]
    names = ['01-hom-nay.svg', '02-lich.svg', '03-cong-viec.svg', '04-mon-hoc.svg', '05-tap-trung.svg', '06-them-cong-viec.svg', '07-hom-nay-dark.svg', '08-chi-tiet-mon.svg', '09-dang-nhap.svg']
    for c, name in zip(screens, names):
        c.save(name)
    overview(screens)
    (ROOT / 'text-manifest.json').write_text(json.dumps(MANIFEST, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'screens': len(screens), 'text_fit_warnings': WARNINGS}, ensure_ascii=False, indent=2))
