# 教學用的示範圖面（自己畫的，不含任何真實案場資料）：平台骨架 平面圖＋立面圖，各一張 PNG，另合成一份 2 頁 PDF
from PIL import Image, ImageDraw, ImageFont, JpegImagePlugin, PdfImagePlugin
W, H = 2970, 2100; K = 1.8  # px/mm
F = lambda s: ImageFont.truetype('C:/Windows/Fonts/msjh.ttc', s)
BK = (20, 20, 20); GR = (120, 120, 120); RD = (190, 40, 30)
def sheet(title, sub):
    im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
    d.rectangle([40, 40, W - 40, H - 40], outline=BK, width=4)
    d.rectangle([W - 900, H - 220, W - 40, H - 40], outline=BK, width=3)
    d.text((W - 870, H - 205), title, font=F(64), fill=BK); d.text((W - 870, H - 115), sub, font=F(34), fill=GR)
    return im, d
def dim(d, a, b, off, txt, vert=False):
    # 尺寸線：a、b 兩點（px），往外偏 off
    if not vert:
        y = a[1] + off; d.line([a[0], a[1], a[0], y + (12 if off > 0 else -12)], fill=GR, width=2); d.line([b[0], b[1], b[0], y + (12 if off > 0 else -12)], fill=GR, width=2)
        d.line([a[0], y, b[0], y], fill=BK, width=3)
        for x in (a[0], b[0]): d.line([x - 12, y + 12, x + 12, y - 12], fill=BK, width=4)
        w = d.textlength(txt, font=F(44)); d.text(((a[0] + b[0]) / 2 - w / 2, y - 58 if off < 0 else y + 8), txt, font=F(44), fill=BK)
    else:
        x = a[0] + off; d.line([a[0], a[1], x + (12 if off > 0 else -12), a[1]], fill=GR, width=2); d.line([b[0], b[1], x + (12 if off > 0 else -12), b[1]], fill=GR, width=2)
        d.line([x, a[1], x, b[1]], fill=BK, width=3)
        for y in (a[1], b[1]): d.line([x - 12, y + 12, x + 12, y - 12], fill=BK, width=4)
        d.text((x + 16 if off > 0 else x - 16 - d.textlength(txt, font=F(44)), (a[1] + b[1]) / 2 - 28), txt, font=F(44), fill=BK)
# ── 平面圖 ──
im, d = sheet('平台骨架　平面圖', '單位 mm　教學示範用圖')
ox, oy = 380, 420; L, D, T = 1200, 600, 33
R = lambda x, y, w, h, **k: d.rectangle([ox + x * K, oy + y * K, ox + (x + w) * K, oy + (y + h) * K], **k)
R(0, 0, L, T, outline=BK, width=4); R(0, D - T, L, T, outline=BK, width=4)
xs = [0, 389, 778, 1167]
for x in xs: R(x, T, T, D - 2 * T, outline=BK, width=4)
d.text((ox + 430 * K, oy - 70), '主料 1200（2 支）', font=F(44), fill=RD)
d.text((ox + 440 * K, oy + 270 * K), '橫撐 534（4 支）', font=F(44), fill=RD)
d.line([ox + 430 * K, oy + 290 * K, ox + (389 + T) * K + 6, oy + 290 * K], fill=RD, width=3)
dim(d, (ox, oy + D * K), (ox + L * K, oy + D * K), 170, '1200')
for a, b in zip(xs[:-1], xs[1:]): dim(d, (ox + a * K, oy + D * K), (ox + b * K, oy + D * K), 70, '389')
dim(d, (ox + L * K, oy), (ox + L * K, oy + D * K), 130, '600', vert=True)
d.text((ox, oy + D * K + 300), '說明：角材 33×27。橫撐中心距 389，兩端各一支。', font=F(40), fill=BK)
im.save('平面圖.png'); p1 = im
# ── 立面圖 ──
im, d = sheet('平台骨架　立面圖', '單位 mm　教學示範用圖')
ox, oy = 380, 900; KV = 12  # 高度方向放大，才看得清楚
d.line([ox - 200, oy, ox + L * K + 200, oy], fill=BK, width=6)  # 地面
for i in range(-200, int(L * K) + 200, 40): d.line([ox + i, oy, ox + i - 24, oy + 24], fill=GR, width=2)
d.rectangle([ox, oy - 27 * KV, ox + L * K, oy], outline=BK, width=4)  # 骨架
for x in xs: d.rectangle([ox + x * K, oy - 27 * KV, ox + (x + T) * K, oy], outline=BK, width=3); d.line([ox + x * K, oy - 27 * KV, ox + (x + T) * K, oy], fill=BK, width=2); d.line([ox + x * K, oy, ox + (x + T) * K, oy - 27 * KV], fill=BK, width=2)
d.rectangle([ox, oy - 33 * KV, ox + L * K, oy - 27 * KV], outline=BK, width=4)  # 面板
for i in range(0, int(L * K), 36): d.line([ox + i, oy - 27 * KV, ox + i + 36, oy - 33 * KV], fill=GR, width=1)
d.text((ox + 60, oy - 33 * KV - 80), '面板：6mm 矽酸鈣板，釘在每支橫撐上，釘距 150', font=F(44), fill=RD)
dim(d, (ox, oy), (ox + L * K, oy), 150, '1200')
dim(d, (ox + L * K, oy - 27 * KV), (ox + L * K, oy), 110, '27', vert=True)
dim(d, (ox + L * K, oy - 33 * KV), (ox + L * K, oy - 27 * KV), 110, '6', vert=True)
dim(d, (ox, oy - 33 * KV), (ox, oy), -110, '完成面 33', vert=True)
d.text((ox, oy + 330), '說明：高度方向放大繪製，尺寸以標註為準。先組骨架，再封面板。', font=F(40), fill=BK)
im.save('立面圖.png')
p1.save('平台骨架圖面.pdf', save_all=True, append_images=[im], resolution=150)
print('ok', p1.size)
