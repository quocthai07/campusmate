"""Build two editable SVG reference boards using only the Python standard library.

Run from any directory. Values come from mobile/src/theme/tokens.json.
The SVGs are static design references: they contain no interactive behavior.
"""

from html import escape
from pathlib import Path
import json
import xml.etree.ElementTree as ET


BASE = Path(__file__).resolve().parent.parent
TOKEN_SOURCE = BASE.parents[1] / 'mobile' / 'src' / 'theme' / 'tokens.json'
TOKENS = json.loads(TOKEN_SOURCE.read_text(encoding='utf-8'))
C = TOKENS['colors']['light']
D = TOKENS['colors']['dark']
TYPE = TOKENS['typography']
FONT = f"{TYPE['fontFamily']}, {TYPE['previewFallback']}, sans-serif"
R = TOKENS['radius']
SIZE = TOKENS['size']


class Board:
    def __init__(self, name, width, height, title, description):
        self.name, self.width, self.height = name, width, height
        self.sequence = 0
        self.parts = [
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="{name}-title {name}-desc">',
            f'<title id="{name}-title">{escape(title)}</title>',
            f'<desc id="{name}-desc">{escape(description)}</desc>',
        ]
        self.rect(0, 0, width, height, C['background'], 0)

    def group(self, label):
        self.sequence += 1
        self.parts.append(f'<g id="{self.name}-{self.sequence:03d}-{label}">')

    def end(self):
        self.parts.append('</g>')

    def rect(self, x, y, width, height, fill, radius=12, stroke=None, opacity=None):
        assert x >= 0 and y >= 0 and x + width <= self.width and y + height <= self.height
        extra = f' stroke="{stroke}" stroke-width="1"' if stroke else ''
        extra += f' opacity="{opacity}"' if opacity is not None else ''
        self.parts.append(f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="{radius}" fill="{fill}"{extra}/>')

    def text(self, x, y, label, size=14, color=None, weight=400, anchor='start'):
        assert size >= 12, f'Text below 12px: {label}'
        self.parts.append(f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" fill="{color or C["text"]}">{escape(str(label))}</text>')

    def lines(self, x, y, labels, size=14, color=None, weight=400, line_height=None):
        for index, label in enumerate(labels):
            self.text(x, y + index * (line_height or size + 8), label, size, color, weight)

    def path(self, d, stroke=None, fill='none', stroke_width=1.8):
        self.parts.append(f'<path d="{d}" fill="{fill}" stroke="{stroke or C["text"]}" stroke-width="{stroke_width}" stroke-linecap="round" stroke-linejoin="round"/>')

    def icon(self, name, x, y, color=None, size=24):
        icons = {
            'home': ['M3 10 12 3l9 7', 'M5 9v12h5v-7h4v7h5V9'],
            'calendar': ['M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z', 'M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 18h2'],
            'tasks': ['M9 6h12M9 12h12M9 18h12', 'm3 6 1 1 2-3m-3 8 1 1 2-3m-3 8 1 1 2-3'],
            'book': ['M12 5v16', 'M3 4c4-1 6 0 9 1 3-1 5-2 9-1v15c-4-1-6 0-9 2-3-2-5-3-9-2Z'],
            'timer': ['M9 2h6M12 2v3M18 5l2-2M12 9v5l3 2', 'M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z'],
            'plus': ['M12 5v14M5 12h14'],
            'check': ['m5 12 4 4L19 6'],
            'alert': ['M12 3 2 21h20L12 3Z', 'M12 9v5M12 18v.1'],
            'cloud-off': ['m3 3 18 18', 'M8 6a6 6 0 0 1 10 4h1a4 4 0 0 1 2 7M6 10a4 4 0 0 0 0 8h10'],
            'file': ['M14 2H5v20h14V7l-5-5Z', 'M14 2v6h5M8 13h8M8 17h6'],
            'bell-off': ['m3 3 18 18', 'M9 4a5 5 0 0 1 8 4v4l3 5h-2M6 6a5 5 0 0 0-1 3v4l-2 4h11M10 21h4'],
            'gift': ['M3 8h18v4H3zM5 12v10h14V12M12 8v14', 'M12 8C4 8 4 1 8 2c3 0 4 6 4 6Zm0 0c8 0 8-7 4-6-3 0-4 6-4 6Z'],
            'refresh': ['M20 7v5h-5', 'M4 17v-5h5', 'M5 8a8 8 0 0 1 13-3l2 2M4 17l2 2a8 8 0 0 0 13-3'],
            'spinner': ['M20 12a8 8 0 1 1-8-8'],
        }
        self.group(f'icon-{name}')
        self.parts.append(f'<g transform="translate({x} {y}) scale({size / 24})">')
        for d in icons[name]:
            self.path(d, color)
        self.parts.append('</g>')
        self.end()

    def card(self, x, y, width, height, title, caption, number, dark=False):
        colors = D if dark else C
        self.group(f'card-{number}')
        self.rect(x, y, width, height, colors['surface'], R['card'], colors['border'])
        self.text(x + 24, y + 36, title, TYPE['title']['fontSize'], colors['text'], 600)
        self.text(x + 24, y + 60, caption, TYPE['caption']['fontSize'], colors['textSecondary'])
        self.text(x + width - 24, y + 36, number, 12, colors['textMuted'], 600, 'end')
        self.path(f'M{x + 24} {y + 80}h{width - 48}', colors['border'], stroke_width=1)

    def button(self, x, y, width, label, variant='primary', icon=None):
        styles = {
            'primary': (C['primary'], C['onPrimary'], None),
            'pressed': (C['primaryPressed'], C['onPrimary'], None),
            'disabled': (C['disabledSurface'], C['onDisabled'], None),
            'secondary': (C['surface'], C['primary'], C['controlBorder']),
        }
        background, foreground, border = styles[variant]
        self.group(f'button-{variant}')
        self.rect(x, y, width, SIZE['button'], background, R['button'], border)
        if icon:
            self.icon(icon, x + 20, y + 14, foreground)
        self.text(x + width / 2 + (10 if icon else 0), y + 32, label, 14, foreground, 600, 'middle')
        self.end()

    def badge(self, x, y, label, width, mode='neutral'):
        modes = {
            'neutral': (C['surfaceSecondary'], C['textSecondary']),
            'doing': (C['infoSurface'], C['info']),
            'success': (C['successSurface'], C['success']),
            'error': (C['errorSurface'], C['error']),
            'accent': (C['accentSurface'], C['onAccent']),
        }
        background, foreground = modes[mode]
        self.group(f'badge-{mode}')
        self.rect(x, y, width, 32, background, 16)
        self.text(x + width / 2, y + 21, label, 14, foreground, 600, 'middle')
        self.end()

    def progress(self, x, y, width, fraction, color=None):
        self.rect(x, y, width, 8, C['surfaceSecondary'], 4)
        if fraction > 0:
            self.rect(x, y, width * min(fraction, 1), 8, color or C['primary'], 4)

    def header(self, title, subtitle, tag):
        self.group('header')
        self.text(48, 50, 'CAMPUSMATE / BLUE STUDY', 14, C['primary'], 700)
        self.text(48, 98, title, TYPE['display']['fontSize'], weight=700)
        self.text(48, 132, subtitle, 16, C['textSecondary'])
        self.rect(1056, 44, 336, 40, C['primarySubtle'], 20)
        self.text(1224, 69, tag, 12, C['primary'], 600, 'middle')
        self.end()

    def footer(self, label):
        self.text(48, self.height - 32, label, 12, C['textSecondary'])
        self.text(self.width - 48, self.height - 32, 'SVG tĩnh · lớp vector có tên', 12, C['textSecondary'], anchor='end')

    def save(self, filename):
        self.parts.append('</svg>')
        content = '\n'.join(self.parts) + '\n'
        tree = ET.fromstring(content)
        ids = [element.attrib['id'] for element in tree.iter() if 'id' in element.attrib]
        assert len(ids) == len(set(ids)), 'Duplicate SVG id'
        assert not any(f'<{tag}' in content for tag in ('foreignObject', 'filter', 'use', 'script'))
        destination = BASE / filename
        destination.write_text(content, encoding='utf-8')
        print(f'{filename}: {self.width} x {self.height}; {len(ids)} unique layer IDs')


def palette(board, x, y, dark=False):
    colors = D if dark else C
    board.card(x, y, 432, 352, 'Bảng màu tối' if dark else 'Bảng màu sáng',
               'Vai trò màu · dùng token theo giao diện', '02' if dark else '01', dark)
    names = [
        ('primary', 'Chủ đạo'), ('accent', 'Nhấn'),
        ('background', 'Nền trang'), ('surface', 'Bề mặt'),
        ('text', 'Chữ chính'), ('textSecondary', 'Chữ phụ'),
        ('error', 'Lỗi'), ('border', 'Đường viền'),
    ]
    for index, (key, name) in enumerate(names):
        px = x + 24 + (index % 2) * 196
        py = y + 100 + (index // 2) * 60
        board.rect(px, py, 44, 40, colors[key], 10, colors['border'])
        board.text(px + 56, py + 14, name, 12, colors['text'], 600)
        board.text(px + 56, py + 34, colors[key].upper(), 12, colors['textSecondary'])
    board.end()


def component_library():
    b = Board('components', 1440, 1408, 'CampusMate — Thư viện thành phần',
              'Bảng tham chiếu vector cho Android 412 × 892 dp. Thành phần dùng token Blue Study, trạng thái có nhãn rõ ràng, vùng chạm tối thiểu 48 dp.')
    b.header('Thư viện thành phần', 'Một nhịp thị giác nhất quán cho việc học mỗi ngày.', 'ANDROID · 412 × 892 DP')
    palette(b, 48, 176)
    palette(b, 504, 176, True)
    x, y = 960, 176
    b.card(x, y, 432, 352, 'Kiểu chữ', 'Inter · dự phòng Segoe UI · hỗ trợ tiếng Việt', '03')
    samples = [
        (118, 'Học tập có nhịp.', 'display'),
        (162, 'Tiêu đề màn hình', 'heading'),
        (204, 'Tiêu đề khối nội dung', 'title'),
        (246, 'Nội dung chính · 16/24', 'body'),
        (286, 'Thêm công việc · 14/20', 'label'),
        (322, 'Chú thích · 12/16', 'caption'),
    ]
    for offset, label, token in samples:
        spec = TYPE[token]
        b.text(x + 24, y + offset, label, spec['fontSize'], weight=spec['fontWeight'])
    b.end()

    x, y = 48, 552
    b.card(x, y, 432, 456, 'Nút hành động', 'Cao 52 dp · vùng chạm giữ nguyên giữa trạng thái', '04')
    buttons = [
        ('Mặc định', 'Thêm công việc', 'primary', 'plus'),
        ('Đang nhấn', 'Thêm công việc', 'pressed', 'plus'),
        ('Vô hiệu · thiếu dữ liệu bắt buộc', 'Lưu thay đổi', 'disabled', None),
        ('Đang xử lý · ngăn gửi trùng', 'Đang lưu…', 'primary', 'spinner'),
    ]
    for index, (state, label, variant, icon) in enumerate(buttons):
        by = y + 104 + index * 84
        b.text(x + 24, by - 12, state, 12, C['textSecondary'], 500)
        b.button(x + 24, by, 384, label, variant, icon)
    b.end()

    x = 504
    b.card(x, y, 432, 456, 'Trường nhập liệu', 'Nhãn luôn hiện · trợ giúp và lỗi đặt cạnh trường', '05')
    b.text(x + 24, y + 112, 'Tên công việc *', 14, weight=600)
    b.rect(x + 24, y + 128, 384, SIZE['input'], C['surface'], R['input'], C['controlBorder'])
    b.text(x + 40, y + 160, 'Ôn chương 3', 16)
    b.text(x + 24, y + 204, 'Bắt buộc.', 14, C['textSecondary'])
    b.text(x + 24, y + 260, 'Tên môn học *', 14, weight=600)
    b.rect(x + 24, y + 276, 384, SIZE['input'], C['surface'], R['input'], C['error'])
    b.text(x + 40, y + 308, 'Nhập tên môn học', 16, C['textMuted'])
    b.icon('alert', x + 24, y + 344, C['error'], 20)
    b.text(x + 52, y + 360, 'Vui lòng nhập tên môn học.', 14, C['error'])
    b.text(x + 24, y + 408, 'Lỗi có nội dung cụ thể, không chỉ đổi màu.', 12, C['textSecondary'])
    b.end()

    x = 960
    b.card(x, y, 432, 456, 'Trạng thái và tiến độ', 'Quá hạn là dấu hiệu riêng, không thay trạng thái', '06')
    b.badge(x + 24, y + 100, 'Chưa làm', 104)
    b.badge(x + 136, y + 100, 'Đang làm', 112, 'doing')
    b.badge(x + 256, y + 100, 'Hoàn thành', 128, 'success')
    b.badge(x + 24, y + 148, 'Quá hạn', 104, 'error')
    b.text(x + 144, y + 169, 'Có thể đi cùng Đang làm', 12, C['textSecondary'])
    b.text(x + 24, y + 226, 'Ứng dụng di động', 16, weight=600)
    b.text(x + 24, y + 254, '2/5 bài tập đã xong', 14, C['textSecondary'])
    b.text(x + 408, y + 254, '40%', 14, C['primary'], 600, 'end')
    b.progress(x + 24, y + 270, 384, .4)
    b.text(x + 24, y + 328, 'Công nghệ phần mềm', 16, weight=600)
    b.text(x + 24, y + 356, 'Chưa có bài tập', 14, C['textSecondary'])
    b.text(x + 24, y + 392, 'Chưa có dữ liệu để tính tiến độ.', 12, C['textSecondary'])
    b.end()

    x, y = 48, 1032
    b.card(x, y, 888, 296, 'Điều hướng dưới', '5 đích chính · trạng thái chọn có nền, biểu tượng và nhãn', '07')
    for sample, selected in enumerate([0, 2]):
        nav_x = x + 24 + sample * 428
        b.text(nav_x, y + 108, f'412 dp · {TOKENS["navigation"][selected]} đang chọn', 12, C['textSecondary'])
        b.rect(nav_x, y + 120, 412, 80, C['background'], 16, C['border'])
        for index, (label, icon) in enumerate(zip(TOKENS['navigation'], ['home', 'calendar', 'tasks', 'book', 'timer'])):
            center = nav_x + 41.2 + index * 82.4
            active = index == selected
            if active:
                b.rect(center - 32, y + 128, 64, 32, C['primarySubtle'], 16)
            b.icon(icon, center - 12, y + 132, C['primary'] if active else C['textSecondary'])
            b.text(center, y + 184, label, 12, C['primary'] if active else C['textSecondary'], 600 if active else 400, 'middle')
    b.text(x + 24, y + 232, 'Hai trạng thái chọn · các đích còn lại giữ trạng thái chưa chọn', 14, C['textSecondary'])
    b.text(x + 24, y + 264, 'Biểu tượng 24 dp · vùng chạm tối thiểu 48 × 48 dp · thanh tab 80 dp', 12, C['textSecondary'])
    b.end()

    x = 960
    b.card(x, y, 432, 296, 'Nhịp khoảng cách', 'Lưới 4/8 dp · chọn khoảng cách theo cấp nội dung', '08')
    for index, spacing in enumerate([4, 8, 16, 24, 32, 48]):
        sy = y + 104 + index * 28
        b.text(x + 24, sy + 13, f'{spacing} dp', 12, C['textSecondary'])
        b.rect(x + 88, sy, spacing * 4, 16, C['primarySubtle'], 4)
        b.rect(x + 88, sy, min(spacing * 4, 4), 16, C['primary'], 2)
    b.end()
    b.footer('Nguồn duy nhất: tokens.json · màu có vai trò · chữ nhỏ nhất 12 px')
    b.save('component-library.svg')


def state_card(b, column, row, title, caption, number):
    x, y = 48 + column * 456, 176 + row * 376
    b.card(x, y, 432, 352, title, caption, number)
    return x, y


def centered_icon(b, x, y, icon, semantic='primary'):
    background = C['primarySubtle'] if semantic == 'primary' else C['errorSurface']
    foreground = C['primary'] if semantic == 'primary' else C['error']
    b.rect(x + 180, y + 104, 72, 64, background, 20)
    b.icon(icon, x + 204, y + 124, foreground)


def ui_states():
    b = Board('states', 1440, 1776, 'CampusMate — Trạng thái giao diện',
              'Các trạng thái tải, có dữ liệu, trống, lỗi, mất mạng, lưu thất bại, tải tệp, quyền thông báo, xác nhận hoàn thành và phần thưởng. Bản minh họa tĩnh, không giả lập tương tác.')
    b.header('Mỗi trạng thái đều có hướng đi', 'Nội dung rõ ràng, dữ liệu được giữ lại, hành động đúng ngữ cảnh.', 'THAM CHIẾU TRẠNG THÁI · ANDROID')

    x, y = state_card(b, 0, 0, 'Đang tải dữ liệu', 'Khung giữ chỗ giữ ổn định bố cục', '01')
    b.rect(x + 24, y + 104, 176, 20, C['surfaceSecondary'], 6)
    for offset in [148, 224]:
        b.rect(x + 24, y + offset, 384, 60, C['background'], 12, C['border'])
        b.rect(x + 40, y + offset + 14, 232, 12, C['disabledSurface'], 4)
        b.rect(x + 40, y + offset + 36, 160, 10, C['disabledSurface'], 4)
    b.text(x + 24, y + 324, 'Đang tải công việc…', 14, C['textSecondary'])
    b.end()

    x, y = state_card(b, 1, 0, 'Có dữ liệu', 'Nội dung thật thay khung giữ chỗ', '02')
    b.text(x + 24, y + 116, '2 việc cần làm hôm nay', 16, weight=600)
    b.rect(x + 24, y + 136, 384, 116, C['background'], 16, C['border'])
    b.text(x + 40, y + 166, 'Nộp báo cáo di động', 16, weight=600)
    b.text(x + 40, y + 192, 'Hạn hôm nay · 17:00', 14, C['textSecondary'])
    b.progress(x + 40, y + 220, 272, .6)
    b.text(x + 392, y + 228, '60%', 14, C['primary'], 600, 'end')
    b.badge(x + 24, y + 276, 'Đang làm', 112, 'doing')
    b.text(x + 24, y + 332, 'Đã cập nhật từ máy chủ.', 12, C['textSecondary'])
    b.end()

    x, y = state_card(b, 2, 0, 'Danh sách trống', 'Giải thích ngắn và một hành động tiếp theo', '03')
    centered_icon(b, x, y, 'tasks')
    b.text(x + 216, y + 206, 'Chưa có công việc', 20, weight=600, anchor='middle')
    b.text(x + 216, y + 238, 'Thêm việc đầu tiên để bắt đầu ngày học.', 14, C['textSecondary'], anchor='middle')
    b.button(x + 24, y + 272, 384, 'Thêm công việc', icon='plus')
    b.end()

    x, y = state_card(b, 0, 1, 'Không tải được dữ liệu', 'Lỗi có cách khôi phục rõ ràng', '04')
    centered_icon(b, x, y, 'alert', 'error')
    b.text(x + 216, y + 206, 'Chưa thể tải công việc', 20, weight=600, anchor='middle')
    b.lines(x + 24, y + 238, ['Kiểm tra kết nối của bạn rồi thử lại.', 'Dữ liệu đã lưu không bị thay đổi.'], 14, C['textSecondary'])
    b.button(x + 24, y + 284, 384, 'Thử lại', icon='refresh')
    b.end()

    x, y = state_card(b, 1, 1, 'Mất mạng · chỉ xem', 'Hiện dữ liệu đã tải, khóa thao tác thay đổi', '05')
    b.rect(x + 24, y + 104, 384, 76, C['warningSurface'], 12)
    b.icon('cloud-off', x + 40, y + 120, C['warning'])
    b.text(x + 76, y + 132, 'Bạn đang ngoại tuyến', 14, C['warning'], 600)
    b.text(x + 76, y + 158, 'Dữ liệu cũ · cập nhật lúc 08:42', 12, C['warning'])
    b.rect(x + 24, y + 196, 384, 56, C['background'], 12, C['border'])
    b.text(x + 40, y + 230, 'Ôn chương 3 · Đang làm', 14)
    b.button(x + 24, y + 272, 384, 'Thêm công việc', 'disabled')
    b.end()

    x, y = state_card(b, 2, 1, 'Lưu thất bại', 'Giữ nguyên nội dung đã nhập để thử lại', '06')
    b.text(x + 24, y + 112, 'Tên công việc *', 14, weight=600)
    b.rect(x + 24, y + 128, 384, 52, C['surface'], R['input'], C['controlBorder'])
    b.text(x + 40, y + 160, 'Hoàn thiện báo cáo di động', 16)
    b.rect(x + 24, y + 196, 384, 56, C['errorSurface'], 12)
    b.text(x + 40, y + 219, 'Chưa lưu được. Nội dung vẫn còn.', 14, C['error'], 600)
    b.text(x + 40, y + 241, 'Kiểm tra kết nối rồi thử lại.', 12, C['error'])
    b.button(x + 24, y + 272, 184, 'Tiếp tục sửa', 'secondary')
    b.button(x + 224, y + 272, 184, 'Thử lưu lại')
    b.end()

    x, y = state_card(b, 0, 2, 'Đang tải tệp lên', 'Chỉ nhận tệp nhỏ hơn hoặc bằng 10 MB', '07')
    b.icon('file', x + 24, y + 104, C['primary'])
    b.text(x + 64, y + 122, 'bai-giang-chuong-3.pdf', 16, weight=600)
    b.text(x + 64, y + 150, '3,2 MB · tối đa 10 MB / tệp', 14, C['textSecondary'])
    b.text(x + 24, y + 204, 'Đang tải lên', 14, C['textSecondary'])
    b.text(x + 408, y + 204, '65%', 14, C['primary'], 600, 'end')
    b.progress(x + 24, y + 220, 384, .65)
    b.button(x + 24, y + 272, 384, 'Hủy tải lên', 'secondary')
    b.end()

    x, y = state_card(b, 1, 2, 'Tệp không hợp lệ', 'Kiểm tra dung lượng trước khi tải lên', '08')
    b.rect(x + 24, y + 104, 384, 76, C['errorSurface'], 12)
    b.icon('file', x + 40, y + 120, C['error'])
    b.text(x + 80, y + 132, 'tai-lieu-tong-hop.pdf', 14, weight=600)
    b.text(x + 80, y + 158, '12 MB · vượt giới hạn 10 MB', 12, C['error'])
    b.lines(x + 24, y + 214, ['Chọn tệp nhỏ hơn hoặc bằng 10 MB.', 'Tệp chưa được tải lên.'], 14, C['textSecondary'])
    b.button(x + 24, y + 272, 384, 'Chọn tệp khác')
    b.end()

    x, y = state_card(b, 2, 2, 'Quyền thông báo bị từ chối', 'Không chặn việc lưu công việc', '09')
    centered_icon(b, x, y, 'bell-off')
    b.text(x + 216, y + 206, 'Bạn chưa bật thông báo', 20, weight=600, anchor='middle')
    b.lines(x + 24, y + 238, ['Bạn vẫn lưu công việc được.', 'Bật thông báo để nhận nhắc đúng giờ.'], 14, C['textSecondary'])
    b.button(x + 24, y + 284, 384, 'Mở cài đặt')
    b.end()

    x, y = state_card(b, 0, 3, 'Xác nhận hoàn thành', 'Đạt 100% chưa tự đổi trạng thái', '10')
    b.text(x + 24, y + 116, 'Hoàn thành công việc này?', 20, weight=600)
    b.text(x + 24, y + 148, 'Báo cáo di động', 16, weight=600)
    b.badge(x + 24, y + 168, 'Đang làm', 112, 'doing')
    b.text(x + 408, y + 190, '100%', 16, C['primary'], 600, 'end')
    b.progress(x + 24, y + 216, 384, 1)
    b.text(x + 24, y + 252, 'Chỉ hoàn thành sau khi bạn xác nhận.', 14, C['textSecondary'])
    b.button(x + 24, y + 280, 184, 'Để sau', 'secondary')
    b.button(x + 224, y + 280, 184, 'Hoàn thành')
    b.end()

    x, y = state_card(b, 1, 3, 'Mốc quà đã mở', 'Đủ điểm mới mở hành động xác nhận', '11')
    b.badge(x + 24, y + 100, 'Đã mở', 88, 'accent')
    b.icon('gift', x + 360, y + 104, C['onAccent'])
    b.text(x + 24, y + 168, 'Một ly cà phê', 20, weight=600)
    b.text(x + 24, y + 210, '50 / 50 điểm', 24, C['primary'], 700)
    b.text(x + 24, y + 242, 'Tổng điểm: 50 · không trừ khi tự thưởng', 14, C['textSecondary'])
    b.button(x + 24, y + 280, 384, 'Xác nhận đã tự thưởng')
    b.end()

    x, y = state_card(b, 2, 3, 'Mốc quà đã nhận', 'Ghi nhận một lần, không trừ tổng điểm', '12')
    b.badge(x + 24, y + 100, 'Đã tự thưởng', 144, 'success')
    b.text(x + 24, y + 170, 'Một ly cà phê', 20, weight=600)
    b.text(x + 24, y + 212, 'Tổng điểm vẫn là 50', 24, C['primary'], 700)
    b.text(x + 24, y + 248, 'Còn 50 điểm tới mốc 100.', 14, C['textSecondary'])
    b.button(x + 24, y + 280, 384, 'Đã nhận phần thưởng', 'disabled')
    b.end()
    b.footer('Minh họa trạng thái tĩnh · lỗi giữ dữ liệu nhập · thay đổi chỉ được lưu khi máy chủ xác nhận')
    b.save('ui-states.svg')


if __name__ == '__main__':
    component_library()
    ui_states()
