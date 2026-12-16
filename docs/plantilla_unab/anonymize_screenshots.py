import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "defensa_evidencias"))

def load_font(size):
    for p in [
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
    ]:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

# 1. PDF screenshot (already pixel-perfect)
pdf_path = os.path.join(BASE, "real_ficha_ticket_6_p1.png")
im_pdf = Image.open(pdf_path).convert("RGB")
arr_pdf = np.array(im_pdf)
draw_pdf = ImageDraw.Draw(im_pdf)
bg_pdf = tuple(int(v) for v in np.median(arr_pdf[505:509, 214:332], axis=(0, 1)))
draw_pdf.rectangle([214, 510, 332, 528], fill=bg_pdf)
f_pdf = load_font(19)
draw_pdf.text((216, 507), "569XXXX1272", fill=(55, 65, 81), font=f_pdf)
im_pdf.save(os.path.join(BASE, "real_ficha_ticket_6_p1_anon.png"), format="PNG")

def mask_dashboard(src_name, dst_name, min_pill_y, mask_addr=False):
    src = os.path.join(BASE, src_name)
    im = Image.open(src).convert("RGB")
    arr = np.array(im)
    draw = ImageDraw.Draw(im)

    slice_x = arr[:, 220:315]
    mask = (slice_x[:, :, 1].astype(int) - slice_x[:, :, 0].astype(int) > 8) & (slice_x[:, :, 1] > 218)
    rows = [int(r) for r in np.where(mask.sum(axis=1) > 30)[0] if r >= min_pill_y]
    groups = []
    for r in rows:
        if not groups or r > groups[-1][-1] + 3:
            groups.append([r])
        else:
            groups[-1].append(r)

    pill_groups = [g for g in groups if g[-1] - g[0] >= 6]
    f_pill = load_font(7)
    for g in pill_groups:
        y0, y1 = int(g[0]), int(g[-1])
        bg_pill = tuple(int(v) for v in arr[(y0 + y1) // 2, 237])
        draw.rectangle([240, y0 + 2, 289, y1 - 2], fill=bg_pill)
        draw.text((241, y0 + 1), "+56 9 XXXX-XXXX", fill=(16, 85, 58), font=f_pill)

    if mask_addr and pill_groups:
        # Row 1 (#10 Edificio Apoquindo) address line "Villa Alemana · Los Salesianos 345" sits 7..13px above pill_groups[0]
        gy0 = int(pill_groups[0][0])
        addr_y0, addr_y1 = gy0 - 11, gy0 - 3
        # Keep "Villa Alemana" (x=225..261), replace "· Los Salesianos 345" cleanly on white bg
        draw.rectangle([262, addr_y0 - 2, 326, addr_y1 + 2], fill=(255, 255, 255))
        f_addr = load_font(7)
        draw.text((263, addr_y0 - 1), "· [Dir. anonimizada]", fill=(100, 116, 139), font=f_addr)

    out = os.path.join(BASE, dst_name)
    im.save(out, format="PNG")
    print("Saved:", out, "pills:", len(pill_groups), "first_y:", pill_groups[0][0] if pill_groups else None)

mask_dashboard("real_dashboard_tickets_pendientes.png", "real_dashboard_tickets_pendientes_anon.png", min_pill_y=220, mask_addr=False)
mask_dashboard("real_dashboard_tickets.jpg", "real_dashboard_tickets_anon.png", min_pill_y=220, mask_addr=True)
mask_dashboard("real_dashboard_qa_iso.jpg", "real_dashboard_qa_iso_anon.png", min_pill_y=320, mask_addr=True)
