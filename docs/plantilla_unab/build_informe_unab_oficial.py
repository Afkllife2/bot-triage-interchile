import io
import os
import re
import docx
from PIL import Image
from lxml import etree
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEMPLATE_DOCX = os.path.join(os.path.dirname(__file__), "Plantilla_Informe_Portafolio_de_Proyectos_2026.docx")
MD_PATH = os.path.join(ROOT, "docs", "INFORME_FINAL_PROYECTO_TITULO_2026.md")
OUT_DOCX = os.path.join(ROOT, "docs", "Informe_Final_Proyecto_Titulo_InterChile_2026.docx")
DOCS_DIR = os.path.join(ROOT, "docs")

NAVY_HEX = "1F3863"
BLUE_HEX = "2F5496"
LIGHT_ROW = "F8FAFC"
BORDER_HEX = "CBD5E1"
DARK_RGB = RGBColor(0x1E, 0x29, 0x3B)
MUTED_RGB = RGBColor(0x64, 0x74, 0x8B)
NAVY_RGB = RGBColor(0x1F, 0x38, 0x63)
BLUE_RGB = RGBColor(0x2F, 0x54, 0x96)
CODE_RGB = RGBColor(0x1E, 0x40, 0xAF)

# Usable width on Letter (8.5") with UNAB left/right margins (1.18125" = 3.0 cm each): 6.1375"
USABLE_W = 6.08


def _extract_braced(s, start_idx):
    if start_idx >= len(s) or s[start_idx] != "{":
        return None, start_idx
    depth = 0
    for idx in range(start_idx, len(s)):
        if s[idx] == "{":
            depth += 1
        elif s[idx] == "}":
            depth -= 1
            if depth == 0:
                return s[start_idx + 1 : idx], idx + 1
    return None, start_idx


def _replace_frac_and_text(s):
    for _ in range(6):
        prev = s
        for cmd, is_frac in [(r"\frac", True), (r"\text", False)]:
            while True:
                pos = s.find(cmd + "{")
                if pos == -1:
                    break
                arg1, nxt = _extract_braced(s, pos + len(cmd))
                if arg1 is None:
                    break
                if not is_frac:
                    s = s[:pos] + arg1 + s[nxt:]
                else:
                    arg2, nxt2 = _extract_braced(s, nxt)
                    if arg2 is None:
                        break
                    s = s[:pos] + f"({arg1}) / ({arg2})" + s[nxt2:]
        if s == prev:
            break
    return s


def clean_math_and_md(s):
    if not s:
        return ""
    s = s.replace("<br>", "\n").replace("<br/>", "\n")
    s = s.replace(r"\$", "__DOLLAR__")
    s = s.replace(r"\{", "__LBRACE__").replace(r"\}", "__RBRACE__")
    s = _replace_frac_and_text(s)
    s = s.replace("__LBRACE__", "{").replace("__RBRACE__", "}")
    repls = [
        (r"\ge", "≥"), (r"\le", "≤"), (r"\neq", "≠"), (r"\times", "×"),
        (r"\in", "∈"), (r"\rightarrow", "→"), (r"\to", "→"),
        (r"\leftrightarrow", "↔"), (r"\lor", "∨"), (r"\land", "∧"),
        (r"\bar{L}", "L̄"), (r"\%", "%"), (r"\#", "#"), (r"\_", "_"),
    ]
    for a, b in repls:
        s = s.replace(a, b)
    s = re.sub(r"\\sum_\{([^{}]+)\}\^\{([^{}]+)\}", r"Σ(\1..\2)", s)
    s = re.sub(r"([A-Za-zÀ-ÿ%\u0304])_\{([^{}]+)\}", r"\1_\2", s)
    s = re.sub(r"\$\$([^$]+)\$\$", r"\1", s)
    s = re.sub(r"\$(?!\d)([^$\n]{1,260}?)\$", r"\1", s)
    s = re.sub(r"\s{2,}", " ", s)
    s = s.replace("__DOLLAR__", "$")
    return s


def strip_md_markers(text):
    t = clean_math_and_md(text)
    t = re.sub(r"`([^`]+)`", r"\1", t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"\1", t)
    t = re.sub(r"\*([^*]+)\*", r"\1", t)
    return t


_INLINE_RE = re.compile(r"(`[^`]+`|\*\*(?:(?!\*\*).)+?\*\*|\*(?:[^*]|`[^`]+`)+?\*)")


def _emit_inline(p, text, size=10.5, color=DARK_RGB, base_bold=False, base_italic=False, font_name=None):
    tokens = _INLINE_RE.split(text)
    for tok in tokens:
        if not tok:
            continue
        if tok.startswith("`") and tok.endswith("`") and len(tok) >= 2:
            r = p.add_run(tok[1:-1])
            r.font.name = "Consolas"
            r.font.size = Pt(max(size - 0.8, 8.0))
            r.font.color.rgb = CODE_RGB
            r.bold = base_bold
            r.italic = base_italic
        elif tok.startswith("**") and tok.endswith("**") and len(tok) > 4:
            _emit_inline(p, tok[2:-2], size=size, color=color, base_bold=True, base_italic=base_italic, font_name=font_name)
        elif tok.startswith("*") and tok.endswith("*") and len(tok) > 2:
            _emit_inline(p, tok[1:-1], size=size, color=color, base_bold=base_bold, base_italic=True, font_name=font_name)
        else:
            r = p.add_run(tok)
            r.bold = base_bold
            r.italic = base_italic
            if font_name:
                r.font.name = font_name
            r.font.size = Pt(size)
            r.font.color.rgb = color


def add_inline_runs(p, text, size=10.5, color=DARK_RGB, base_bold=False, base_italic=False, font_name=None):
    _emit_inline(p, clean_math_and_md(text), size=size, color=color, base_bold=base_bold, base_italic=base_italic, font_name=font_name)


def add_field(p, instr, size_pt=9.0, color=MUTED_RGB, bold=False, italic=False, default_val="1"):
    run_begin = p.add_run()
    run_begin._r.append(parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls("w")))

    run_instr = p.add_run()
    run_instr._r.append(parse_xml(r'<w:instrText %s xml:space="preserve"> %s </w:instrText>' % (nsdecls("w"), instr)))

    run_sep = p.add_run()
    run_sep._r.append(parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls("w")))

    run_val = p.add_run(str(default_val))
    run_val.font.size = Pt(size_pt)
    run_val.font.color.rgb = color
    run_val.bold = bold
    run_val.italic = italic

    run_end = p.add_run()
    run_end._r.append(parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls("w")))


def enable_update_fields(doc):
    settings = doc.settings.element
    for old in settings.xpath("./*[local-name()='updateFields']"):
        settings.remove(old)
    upd = OxmlElement("w:updateFields")
    upd.set(qn("w:val"), "true")
    settings.append(upd)


def set_cell_bg(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.xpath("./*[local-name()='shd']"):
        tcPr.remove(old)
    tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>'))


def set_cell_borders(cell, color=BORDER_HEX, sz="4"):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.xpath("./*[local-name()='tcBorders']"):
        tcPr.remove(old)
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)


def set_cell_margins(cell, top=55, bottom=55, left=70, right=70):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.xpath("./*[local-name()='tcMar']"):
        tcPr.remove(old)
    tcMar = OxmlElement("w:tcMar")
    for m, v in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        n = OxmlElement(f"w:{m}")
        n.set(qn("w:w"), str(v))
        n.set(qn("w:type"), "dxa")
        tcMar.append(n)
    tcPr.append(tcMar)


def add_p_bottom_border(p, color_hex=BLUE_HEX, sz="4"):
    pPr = p._p.get_or_add_pPr()
    for old in pPr.xpath("./*[local-name()='pBdr']"):
        pPr.remove(old)
    pPr.append(
        parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="{sz}" w:space="4" w:color="{color_hex}"/></w:pBdr>')
    )


def image_stream_for_docx(full_path):
    name = os.path.basename(full_path)
    crops = {
        "real_dashboard_tickets.jpg": (124, 0, 888, 454),
        "real_dashboard_tickets_anon.png": (124, 0, 888, 454),
        "real_dashboard_tickets_pendientes.png": (124, 0, 888, 454),
        "real_dashboard_tickets_pendientes_anon.png": (124, 0, 888, 454),
        "real_dashboard_agenda.png": (124, 0, 888, 456),
        "real_dashboard_qa_iso.jpg": (124, 0, 888, 454),
        "real_dashboard_qa_iso_anon.png": (124, 0, 888, 454),
        "real_whatsapp_folio6.jpg": (0, 0, 1005, 186),
    }
    if name in crops:
        with Image.open(full_path) as im:
            im = im.convert("RGB").crop(crops[name])
            buf = io.BytesIO()
            im.save(buf, format="PNG")
            buf.seek(0)
            return buf, im.size
    with Image.open(full_path) as im:
        sz = im.size
        if im.format not in ("PNG",):
            buf = io.BytesIO()
            im.convert("RGB").save(buf, format="PNG")
            buf.seek(0)
            return buf, sz
        return full_path, sz


def compute_col_widths(rows_data, total_width=USABLE_W):
    num_cols = len(rows_data[0])
    max_lens = []
    for c in range(num_cols):
        lens = [len(clean_math_and_md(r[c])) if c < len(r) else 0 for r in rows_data]
        hdr_len = len(clean_math_and_md(rows_data[0][c]))
        eff = max(min(max(lens), 64), hdr_len, 4)
        max_lens.append(eff)
    min_w = 0.48 if num_cols >= 7 else 0.62
    weights = [max(l ** 0.72, 2.4) for l in max_lens]
    wsum = sum(weights)
    raw = [max(min_w, total_width * (w / wsum)) for w in weights]
    scale = total_width / sum(raw)
    return [x * scale for x in raw]


def append_elements_from_md(doc, lines):
    """Build paragraphs/tables before sectPr, returning exact slice of newly added XML elements."""
    body = doc.element.body
    sect_pr = doc.sections[0]._sectPr
    start_pos = list(body).index(sect_pr)

    def make_seq_caption(seq_name, seq_num, title_text, space_before=4, space_after=4):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if seq_name == "Figura" else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(space_before)
        p.paragraph_format.space_after = Pt(space_after)
        if seq_name == "Tabla":
            p.paragraph_format.keep_with_next = True
        r0 = p.add_run(f"{seq_name} ")
        r0.bold = True
        r0.italic = True
        r0.font.size = Pt(9.5)
        r0.font.color.rgb = NAVY_RGB
        add_field(p, f"SEQ {seq_name} \\* ARABIC", size_pt=9.5, color=NAVY_RGB, bold=True, italic=True, default_val=str(seq_num))
        r1 = p.add_run(": ")
        r1.bold = True
        r1.italic = True
        r1.font.size = Pt(9.5)
        r1.font.color.rgb = MUTED_RGB if seq_name == "Figura" else NAVY_RGB
        add_inline_runs(p, title_text, size=9.5, color=MUTED_RGB if seq_name == "Figura" else NAVY_RGB, base_italic=True)

    def render_table(tbl_lines):
        rows_data = []
        for ln in tbl_lines:
            cells = [c.strip() for c in ln.strip().strip("|").split("|")]
            if all(re.match(r"^:?-+:?$", c.replace(" ", "")) for c in cells if c):
                continue
            rows_data.append(cells)
        if not rows_data:
            return
        num_cols = max(len(r) for r in rows_data)
        for r in rows_data:
            while len(r) < num_cols:
                r.append("")
        col_widths = compute_col_widths(rows_data, total_width=USABLE_W)
        tbl = doc.add_table(rows=len(rows_data), cols=num_cols)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        tbl.autofit = False
        font_sz = 7.8 if num_cols >= 8 else (8.3 if num_cols >= 6 else 8.8)
        for r_idx, row_cells in enumerate(rows_data):
            row = tbl.rows[r_idx]
            trPr = row._tr.get_or_add_trPr()
            trPr.append(OxmlElement("w:cantSplit"))
            if r_idx == 0:
                trPr.append(OxmlElement("w:tblHeader"))
            for c_idx in range(num_cols):
                cell = row.cells[c_idx]
                cell.width = Inches(col_widths[c_idx])
                cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
                set_cell_borders(cell)
                set_cell_margins(cell, top=50, bottom=50, left=65, right=65)
                p = cell.paragraphs[0]
                p.paragraph_format.space_before = Pt(1)
                p.paragraph_format.space_after = Pt(1)
                p.paragraph_format.line_spacing = 1.06
                if r_idx == 0:
                    set_cell_bg(cell, NAVY_HEX)
                    add_inline_runs(p, row_cells[c_idx], size=font_sz, color=RGBColor(0xFF, 0xFF, 0xFF), base_bold=True)
                else:
                    if r_idx % 2 == 0:
                        set_cell_bg(cell, LIGHT_ROW)
                    add_inline_runs(p, row_cells[c_idx], size=font_sz, color=DARK_RGB)
        sp = doc.add_paragraph()
        sp.paragraph_format.space_before = Pt(0)
        sp.paragraph_format.space_after = Pt(5)

    i = 0
    n = len(lines)
    while i < n:
        s = lines[i].strip()
        if not s or s == "---":
            i += 1
            continue

        if s.startswith("|"):
            tbl_lines = []
            while i < n and lines[i].strip().startswith("|"):
                tbl_lines.append(lines[i])
                i += 1
            render_table(tbl_lines)
            continue

        m_tbl_cap = re.match(r"^\*Tabla\s+(\d+):\s*(.+?)\*$", s)
        if m_tbl_cap:
            make_seq_caption("Tabla", m_tbl_cap.group(1), m_tbl_cap.group(2), space_before=5, space_after=3)
            i += 1
            continue

        # Internal bold subheadings (do NOT assign outline levels 1-3 so UNAB official TOC stays 100% pure)
        if s.startswith("#### ") or s.startswith("### "):
            txt = strip_md_markers(s.lstrip("#").strip())
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(7)
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.keep_with_next = True
            r = p.add_run(txt)
            r.bold = True
            r.font.size = Pt(10.8)
            r.font.color.rgb = BLUE_RGB
            i += 1
            continue

        m_img = re.match(r"^!\[(.*?)\]\((.*?)\)$", s)
        if m_img:
            alt, rel = m_img.group(1), m_img.group(2)
            full_img = os.path.normpath(os.path.join(DOCS_DIR, rel))
            if os.path.exists(full_img):
                stream_or_path, (iw, ih) = image_stream_for_docx(full_img)
                p_img = doc.add_paragraph()
                p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p_img.paragraph_format.space_before = Pt(5)
                p_img.paragraph_format.space_after = Pt(2)
                p_img.paragraph_format.keep_with_next = True
                target_w = 4.15 if ih > iw else 5.95
                p_img.add_run().add_picture(stream_or_path, width=Inches(target_w))

                cap_text = alt
                if i + 2 < n and not lines[i + 1].strip() and lines[i + 2].strip().startswith("*") and lines[i + 2].strip().endswith("*"):
                    cap_text = lines[i + 2].strip().strip("*")
                    i += 2
                elif i + 1 < n and lines[i + 1].strip().startswith("*") and lines[i + 1].strip().endswith("*"):
                    cap_text = lines[i + 1].strip().strip("*")
                    i += 1

                m_fig = re.match(r"^Figura\s+(\d+)\.\s*(.+)$", cap_text)
                if m_fig:
                    make_seq_caption("Figura", m_fig.group(1), m_fig.group(2), space_before=1, space_after=6)
                else:
                    p_cap = doc.add_paragraph()
                    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    p_cap.paragraph_format.space_after = Pt(6)
                    add_inline_runs(p_cap, cap_text, size=9.0, color=MUTED_RGB, base_italic=True)
            i += 1
            continue

        # Bullets rendered cleanly via hanging indent (template lacks 'List Bullet' style)
        if re.match(r"^[-*]\s+", s):
            body_txt = re.sub(r"^[-*]\s+", "", s)
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.25)
            p.paragraph_format.first_line_indent = Inches(-0.14)
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.line_spacing = 1.12
            rb = p.add_run("• ")
            rb.bold = True
            rb.font.size = Pt(10.0)
            rb.font.color.rgb = BLUE_RGB
            add_inline_runs(p, body_txt, size=10.0)
            i += 1
            continue

        # Indented sub-bullets (`  1. ...` or `  - ...`)
        if re.match(r"^\s{2,}(?:\d+\.|[-*])\s+", lines[i]):
            m_sub = re.match(r"^\s{2,}(\d+\.|[-*])\s+(.*)$", lines[i].rstrip())
            if m_sub:
                p = doc.add_paragraph()
                p.paragraph_format.left_indent = Inches(0.45)
                p.paragraph_format.first_line_indent = Inches(-0.18)
                p.paragraph_format.space_after = Pt(2.5)
                p.paragraph_format.line_spacing = 1.12
                mk = "• " if m_sub.group(1) in ("-", "*") else m_sub.group(1) + " "
                r_mk = p.add_run(mk)
                r_mk.bold = True
                r_mk.font.size = Pt(9.8)
                r_mk.font.color.rgb = NAVY_RGB
                add_inline_runs(p, m_sub.group(2), size=9.8)
                i += 1
                continue

        m_num = re.match(r"^(\d+\.)\s+(.*)$", s)
        if m_num:
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.25)
            p.paragraph_format.first_line_indent = Inches(-0.20)
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.line_spacing = 1.12
            r_num = p.add_run(m_num.group(1) + " ")
            r_num.bold = True
            r_num.font.size = Pt(10.0)
            r_num.font.color.rgb = NAVY_RGB
            add_inline_runs(p, m_num.group(2), size=10.0)
            i += 1
            continue

        # Italic note lines (`*...*` standalone notes like Tabla 16 caption? handled above, else normal)
        p = doc.add_paragraph()
        if any(s.startswith(auth) for auth in (
            "ASHRAE.", "Atlassian.", "Biblioteca", "DataReportal.", "Express.js.",
            "Google AI.", "Hohmann,", "Huang,", "International", "Jest.", "Ji,",
            "Kruchten,", "Meta ", "Object Management", "Oldroyd,", "PostgreSQL", "Subsecretaría", "U.S. Department"
        )):
            p.paragraph_format.left_indent = Inches(0.35)
            p.paragraph_format.first_line_indent = Inches(-0.35)
            p.paragraph_format.space_after = Pt(5)
            add_inline_runs(p, s, size=10.0)
        else:
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.space_after = Pt(4.5)
            p.paragraph_format.line_spacing = 1.12
            add_inline_runs(p, s, size=10.2)
        i += 1

    end_pos = list(body).index(sect_pr)
    return list(body[start_pos:end_pos])


def slice_md(all_lines, start_prefix, end_prefixes=None, drop_first_heading=True):
    s_idx = None
    for idx, ln in enumerate(all_lines):
        if ln.strip().startswith(start_prefix):
            s_idx = idx
            break
    if s_idx is None:
        raise ValueError(f"Heading prefix not found in MD: {start_prefix!r}")
    e_idx = len(all_lines)
    if end_prefixes:
        if isinstance(end_prefixes, str):
            end_prefixes = [end_prefixes]
        for idx in range(s_idx + 1, len(all_lines)):
            st = all_lines[idx].strip()
            if any(st.startswith(ep) for ep in end_prefixes):
                e_idx = idx
                break
    chunk = all_lines[s_idx + (1 if drop_first_heading else 0) : e_idx]
    return chunk


def update_cover(doc):
    sdt = doc.element.body[0]
    ps = sdt.xpath(".//*[local-name()='p']")

    # Cover title (p[9]): keep UNAB accent blue, center it and drop template indent so full title fits Page 1
    p_title = ps[9]
    pPr = p_title.xpath("./*[local-name()='pPr']")[0]
    for ind in pPr.xpath("./*[local-name()='ind']"):
        pPr.remove(ind)
    jc = pPr.xpath("./*[local-name()='jc']")
    if not jc:
        jc_el = OxmlElement("w:jc")
        jc_el.set(qn("w:val"), "center")
        pPr.append(jc_el)
    else:
        jc[0].set(qn("w:val"), "center")
    for sz in pPr.xpath(".//*[local-name()='sz'] | .//*[local-name()='szCs']"):
        sz.set(qn("w:val"), "30")  # 15 pt UNAB blue so multi-line title fits comfortably on Page 1
    r_title = p_title.xpath("./*[local-name()='r']")[0]
    for sz in r_title.xpath(".//*[local-name()='sz'] | .//*[local-name()='szCs']"):
        sz.set(qn("w:val"), "30")
    r_title.xpath("./*[local-name()='t']")[0].text = (
        "Sistema Autónomo Conversacional de Pre-Diagnóstico Técnico, Triage Comercial, "
        "Cotización Referencial en PDF y Agenda Inteligente vía WhatsApp para InterChile Clima SpA"
    )

    # p[11]: subtle subtitle line on cover
    p_sub = ps[11]
    r_sub = etree.SubElement(p_sub, f"{{{p_sub.nsmap['w']}}}r")
    rPr_sub = etree.SubElement(r_sub, f"{{{p_sub.nsmap['w']}}}rPr")
    rf = etree.SubElement(rPr_sub, f"{{{p_sub.nsmap['w']}}}rFonts")
    rf.set(qn("w:ascii"), "Arial")
    rf.set(qn("w:hAnsi"), "Arial")
    it = etree.SubElement(rPr_sub, f"{{{p_sub.nsmap['w']}}}i")
    szs = etree.SubElement(rPr_sub, f"{{{p_sub.nsmap['w']}}}sz")
    szs.set(qn("w:val"), "20")
    col = etree.SubElement(rPr_sub, f"{{{p_sub.nsmap['w']}}}color")
    col.set(qn("w:val"), "64748B")
    ts = etree.SubElement(r_sub, f"{{{p_sub.nsmap['w']}}}t")
    ts.text = "Informe Final de Proyecto de Título · Versión v3.3.2-final (Revisión R1 · Cortes Nov–Dic 2026) · Contraparte: Benjamín Yáñez Lasalvia (InterChile Clima SpA)"

    # p[13]: Autor
    ps[13].xpath(".//*[local-name()='t']")[0].text = "Carlos Gabriel González Salgado"
    # p[14]: Profesores
    ps[14].xpath(".//*[local-name()='t']")[0].text = "Profesores Guía:"
    ps[15].xpath(".//*[local-name()='t']")[0].text = "Sarita González Catalán (Metodológica) · Matías Vargas Marín (Técnico)"

    # Trim extra blank spacer paragraphs so full UNAB cover fits safely inside Page 1
    for drop_idx in (10, 2, 1):
        par = ps[drop_idx].getparent()
        if par is not None:
            par.remove(ps[drop_idx])


def configure_headers_and_footers(doc):
    sec = doc.sections[0]
    sec.different_first_page_header_footer = True

    hp = sec.header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hr = hp.add_run("Universidad Andrés Bello · Ingeniería en Computación e Informática  |  Bot Triage InterChile Clima SpA (v3.3.2-final · R1)")
    hr.font.size = Pt(8.5)
    hr.font.color.rgb = MUTED_RGB
    add_p_bottom_border(hp, "E2E8F0", "4")

    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    fr0 = fp.add_run("Carlos Gabriel González Salgado · Diciembre de 2026     |     Página ")
    fr0.font.size = Pt(8.5)
    fr0.font.color.rgb = MUTED_RGB
    add_field(fp, "PAGE", size_pt=8.5, color=MUTED_RGB, bold=True, default_val="2")
    fr1 = fp.add_run(" de ")
    fr1.font.size = Pt(8.5)
    fr1.font.color.rgb = MUTED_RGB
    add_field(fp, "NUMPAGES", size_pt=8.5, color=MUTED_RGB, bold=True, default_val="45")


def build():
    with open(MD_PATH, encoding="utf-8") as f:
        md = f.read().splitlines()

    doc = docx.Document(TEMPLATE_DOCX)
    enable_update_fields(doc)
    update_cover(doc)
    configure_headers_and_footers(doc)

    # Clean template artifacts: blank Ttulo2 [89, 93], extra blank pb paragraphs [173, 174], trailing empty [179, 180]
    body = doc.element.body
    body_snapshot = list(body)
    # Remove duplicate blank Ttulo2 at indices 89, 93 and extra pb at 173, 174 and empty filler 128, 130, 144, 157, 170, 179, 180
    remove_idxs = {89, 93, 128, 130, 144, 157, 170, 173, 174, 179, 180}
    for idx in sorted(remove_idxs, reverse=True):
        el = body_snapshot[idx]
        if el.getparent() is body:
            body.remove(el)

    # Add clean page breaks right before Conclusiones, Bibliografía and Anexos (matching UNAB format)
    # Identify every heading element in body (after TOC block [0..86]) cleanly with context path!
    headings = []
    cur_h1 = ""
    cur_h2 = ""
    for el in list(body):
        if el.tag.endswith("}p"):
            st = el.xpath("./*[local-name()='pPr']/*[local-name()='pStyle']/@*[local-name()='val']")
            style_id = st[0] if st else ""
            txt = "".join(el.xpath(".//*[local-name()='t']/text()")).strip()
            if style_id == "Ttulo1" and txt != "Tabla de Contenido":
                cur_h1 = txt
                cur_h2 = ""
                headings.append(("H1", cur_h1, "", txt, el))
            elif style_id == "Ttulo2" and txt:
                cur_h2 = txt
                headings.append(("H2", cur_h1, cur_h2, txt, el))
            elif style_id == "Ttulo3" and txt:
                headings.append(("H3", cur_h1, cur_h2, txt, el))

    # Build exact content mapping (md_slices + structured UNAB Sprint summaries grounded 100% in MD)
    intro_lines = slice_md(md, "## 1. Introducción", "## 3. Fundamentación")
    contexto_lines = slice_md(md, "### 3.1. Contexto", "### 3.2. Cuantificación")
    sit_actual_lines = slice_md(md, "### 3.2. Cuantificación", "## 4. Análisis Causal")
    causas_lines = slice_md(md, "### 4.1. Árbol", "## 5. Alcance")
    obj_gral_lines = slice_md(md, "### 5.1. Objetivo General", "### 5.2. Objetivos Específicos")
    obj_esp_lines = slice_md(md, "### 5.2. Objetivos Específicos", "### 5.3. Control de Cambios")
    metricas_lines = slice_md(md, "### 5.3. Control de Cambios", "### 5.4. Propuesta")
    alt_sol_lines = slice_md(md, "### 5.5. Alternativas", "### 5.6. Alcances")
    alcances_lines = slice_md(md, "### 5.6. Alcances", "## 6. Estudio de Factibilidades")
    fact_tec_lines = slice_md(md, "### 6.1. Factibilidad Técnica", "### 6.2. Factibilidad Económica")
    fact_eco_lines = slice_md(md, "### 6.2. Factibilidad Económica", "### 6.3. Factibilidad Operacional")
    fact_op_leg_lines = slice_md(md, "### 6.3. Factibilidad Operacional", "## 7. Metodología", drop_first_heading=False)
    met_gest_lines = slice_md(md, "### 7.1. Adaptación de Scrum", "### 7.2. Ingeniería") + slice_md(md, "### 7.3. Product Backlog", "## 8. Propuesta", drop_first_heading=False)
    met_des_lines = slice_md(md, "### 7.2. Ingeniería", "### 7.3. Product Backlog")
    prop_sol_lines = slice_md(md, "### 5.4. Propuesta", "### 5.5. Alternativas") + slice_md(md, "## 8. Propuesta", "Técnicamente, el sistema actúa")
    diag_ctx_lines = slice_md(md, "Técnicamente, el sistema actúa", "## 9. Arquitectura", drop_first_heading=False)
    arq_alto_lines = slice_md(md, "## 9. Arquitectura", "- **ADR-01")
    arq_usar_lines = slice_md(md, "- **ADR-01", "## 10. Diseño", drop_first_heading=False) + [
        "### Marco Arquitectónico 4+1 & OMG UML 2.5.1"
    ] + slice_md(md, "## 10. Diseño", "### 10.1. Vista Lógica")
    v_logica_lines = slice_md(md, "### 10.1. Vista Lógica", "### 10.2. Vista de Procesos")
    v_fisica_lines = [
        "En correspondencia con la **Vista de Procesos / Comportamiento Dinámico** del modelo 4+1, la operación física de extremo a extremo y los ciclos transaccionales de estado de `casos_triage` y `reuniones` se especifican formalmente en las **Figuras 6 y 7**."
    ] + slice_md(md, "### 10.2. Vista de Procesos", "### 10.3. Vista Física")
    v_despliegue_lines = slice_md(md, "### 10.3. Vista Física", "### 10.4. Vista de Escenarios") + slice_md(md, "### 10.5. Vista de Desarrollo", "## 11. Planes", drop_first_heading=False)
    v_escenarios_lines = slice_md(md, "### 10.4. Vista de Escenarios", "### 10.5. Vista de Desarrollo")
    g_plan_lines = slice_md(md, "### 11.1. Plan de Planificación", "### 11.2. Plan de Pruebas")
    g_pruebas_lines = slice_md(md, "### 11.2. Plan de Pruebas", "### 11.3. Plan de Gestión")
    g_conf_lines = slice_md(md, "### 11.3. Plan de Gestión", "### 11.4. Plan de Monitoreo")
    g_mon_lines = slice_md(md, "### 11.4. Plan de Monitoreo", "### 11.5. Plan de Gestión de Riesgos")
    g_riesgos_lines = slice_md(md, "### 11.5. Plan de Gestión de Riesgos", "## 12. Métodos")
    mm_plan_lines = slice_md(md, "### 12.1. Cronograma", "### 12.2. Síntesis")
    mm_sw_lines = [
        "- **Stack Tecnológico y Hardware Seleccionado:** Node.js `>= 18` + Express `^4.22.2` (E/S asíncrona), `@langchain/google-genai` con `gemini-2.5-flash` + `Zod ^4.6.7`, `pg ^8.11.5` hacia PostgreSQL 15 en Supabase (`AWS us-east-2` con Pooler SSL puerto `6543` y `RLS`), ensamblador binario nativo `%PDF-1.4` (en instancia PaaS `512 MB` RAM evitando Chromium), WhatsApp Business Cloud API `v21.0`, Render Web Service SSL, Jest `^29.7.0` + Supertest `^7.0.0`, GitHub (`Git Flow`) y Jira Cloud (`Proyecto AAI`)."
    ]
    mm_jira_lines = [
        "- **Tablero Scrum en Jira Cloud (`Proyecto AAI`):** Descomposición de `97 SP` totales en `3` Sprints, criterios de aceptación en formato BDD (*Dado/Cuando/Entonces*), subtareas en Sprint 3 (`48,0 h` estimadas vs **`17h 15m` en *worklogs* de programación**; trabajo documental/estabilización explicado con transparencia en Sección `13.3`), enlace a ramas `feat/AAI-*` y capturas adjuntas (`Anexo A-1`).",
        "- **Repositorio y Trazabilidad en GitHub (`Afkllife2/bot-triage-interchile`):** Ramas `main` (producción Render), `develop` (integración), ramas por historia `feat/AAI-*`, revisión cruzada (**PR `#5` de `Benjafyl` para cursor `KRON2-152`**) y tags separados por corte (`v1.0.0-sprint1`, `backup/pre-ramas-6cd4a78`, `v3.1.0-sprint3-cierre`, `v3.2.0-defensa` .. `v3.3.2-final` — **`Anexo A-2` y `Anexo A-10`**)."
    ]
    mm_dev_lines = [
        "- **Ambiente de Desarrollo Local (Windows + Node.js):** Instalación vía `npm ci`, variables sensibles aisladas en `.env` excluido por `.gitignore` (`docs/TOKEN_RENOVACION.md`), `7` migraciones SQL reproducibles (`supabase/migrations/20260824` a `20261212` con **RLS** habilitado) y evolución desde túneles locales `ngrok`/`cloudflared` (Sprint 1) hasta despliegue en Render SSL.",
        "- **Aislamiento de QA Automatizado:** Ejecución determinista mediante `npx jest --coverage --verbose=false --runInBand --silent` (simulando bordes externos de Meta/Gemini/PG para pruebas reproducibles) y suite sintética de carga HTTP `docs/calidad/load-test-hito3.js`."
    ]
    mitigacion_lines = [
        "- **Mitigación comparada del riesgo cognitivo (Alucinación IA — `RT-01`):** Frente a alternativas descartadas (*solo Prompt Engineering*, no auditable; o *bloqueo rígido* ante marcas no catalogadas, que frustra emergencias), se implementó el patrón **Arnés Determinista + Cotizador Puro** (`src/arneses.js` `97,59%` + `src/cotizador.js` `91,21%`), logrando que **`15/15` casos del banco definido fueran sanitizados a `[dato por confirmar]`** sin mutar objetos base y retornando `null` en proyectos sin tarifa fija (**Opción A**); queda pendiente validar catálogo productivo real de Kronos y nuevos casos.",
        "- **Mitigación de contingencia externa (`R-15` — Atraso ERP Kronos 2.0):** Contrato REST desacoplado (`KRON2-152` Bearer + paginación cursor `updated_at+id` con microsegundos y timeout `5 s` en `src/kronos.js`) sumado a **operación comercial autónoma sin depender del ERP** mediante bandeja de tickets, estados `409`, `%PDF-1.4` y calendario comercial en `public/dashboard.html` (`DT-01` abierta para integración remota).",
        "- **Mitigación de límite de memoria (`R-17` — `512 MB` RAM en Render):** Descarte de Puppeteer/Chromium (`> 300 MB` RAM) reemplazado por ensamblador nativo binario `%PDF-1.4` en memoria (`src/pdfGenerator.js`: `< 5 ms`, `< 60 KB`, `p95 = 122,67 ms` bajo carga simulada `N=50`).",
        "- **Mitigación de latencia y sesión (`R-14`, `R-08`, `DT-02`):** Selección empírica de `gemini-2.5-flash` con timeout `12 s` (`~2,67 s` promedio vivo en piloto `< 4,0 s`), persistencia conversacional y dedupe `wamid` en PostgreSQL con `RLS` (`DT-02` cerrada) y protocolo de verificación previa `/healthz` ante suspensión gratuita (`R-08`)."
    ]

    # Sprint slices (preserving ALL rich content from 13.1, 13.2, 13.3, 14, 15, 16)
    s1_plan = slice_md(md, "## 13.1. Iteración 1", "- **Descomposición, Cambio")
    s1_sp = slice_md(md, "- **Descomposición, Cambio", "### 2) Diseño, Seguimiento", drop_first_heading=False)
    s1_diseno = slice_md(md, "### 2) Diseño, Seguimiento", "### 3) Pruebas Desagregadas")
    s1_pruebas = slice_md(md, "### 3) Pruebas Desagregadas", "### 4) Review y Liberación (`Sprint 1`")
    s1_review = slice_md(md, "### 4) Review y Liberación (`Sprint 1`", "### 5) Retrospectiva, Matriz")
    s1_cierre = slice_md(md, "### 5) Retrospectiva, Matriz", "## 13.2. Iteración 2")
    s1_lines = {
        "Duración y Meta sprint": s1_plan,
        "Funcionalidades que realizar": [
            "Flujo base end-to-end de admisión (*intake*) en ambiente local/túnel, verificación criptográfica `HMAC-SHA256`, clasificación inicial con IA, prevención de duplicados de clientes y respuesta automática *Outbound* al usuario por WhatsApp (`HU-NEW`)."
        ],
        "Historias de usuario a realizar": [
            "- **`AAI-5` (`INT-HU-01`, `8 SP`):** Clasificación automática de motivo principal HVAC (`CA-01..02` BDD en `docs/RUBRICA_SPRINT_1_EVIDENCIA.md`).",
            "- **`AAI-23` (`INT-HU-03`, `5 SP`):** Priorización automática (`Alta`/`Normal`) ante emergencias en clínicas u oficinas (`CA-01`).",
            "- **`AAI-8` + `AAI-33` (`INT-HU-04 / HU-NEW`, `+8 SP` agregados):** Persistencia relacional en Supabase (`clientes`/`casos_triage`) + Mensajería *Outbound* WhatsApp (`CA-01..02`).",
            "- **`AAI-58` (`INT-HT-ADM`, `3 SP`):** Vistas 4+1 iniciales, matriz de riesgos v1 y matriz de trazabilidad (`CA-01`)."
        ],
        "Punto de historia comprometidos": s1_sp,
        "Definición sprint backlog": [
            "- Descomposición de cada HU en subtareas de Webhook Meta (`GET` challenge + `POST HMAC`), prompts de clasificación JSON, migración SQL inicial y envío saliente Graph API con criterios positivos y negativos (*Dado / Cuando / Entonces*)."
        ],
        "Diseño Detallado": s1_diseno,
        "Riesgos Gatillados": [
            "- **`R-11` (`D-S1-01` — Inestabilidad túnel `ngrok`):** Cortaba el webhook hacia Meta el `30-08`; mitigado conmutando a `cloudflared` y escalado a PaaS cloud para el Sprint 2.",
            "- **`D-S1-02` (`R-07` — Expiración token `24 h`, typo ID y `400 Bad Request`):** Detectado el `04-09-2026` (`OAuthException 190`, `GraphMethodException 100`); corregido en vivo con re-ejecución E2E exitosa `< 5 s` y escalado a *System User Token* permanente (`AAI-57`).",
            "- **Cambio de alcance autorizado:** Incorporación de **`AAI-33 / HU-NEW`** (`+8 SP`) tras detectar riesgo de caja negra."
        ],
        "Ejecución de Pruebas": s1_pruebas,
        "Evidencia de Monitoreo y Control sprint": [
            "- **Documentos de Seguimiento S1:** `docs/ACTA_REVIEW_SPRINT_1.md`, `docs/BITACORA_DESARROLLO.md`, `docs/MATRIZ_TRAZABILIDAD.md` y `docs/RUBRICA_SPRINT_1_EVIDENCIA.md`.",
            "- **Retrospectiva S1 (`docs/RETROSPECTIVA_SPRINT_1.md`):** Causas de proceso detectadas (planificar antes del levantamiento con InterChile y tiempo perdido en tokens `24 h`/túneles) -> `3` acciones medibles (`levantamiento con Benjamín`, `AAI-57 token permanente`, `especificaciones Kronos`) verificadas en Sprint 2."
        ],
        "Evidencia Liberación MPV": s1_review,
        "Problemas Abiertos": s1_cierre,
    }

    s2_plan = slice_md(md, "### 1) Planificación y Capacidad (`Sprint 2`)", "### 2) Diseño, Control")
    s2_cambio = slice_md(md, "- **Control Formal de Cambio", "- **Arquitectura Modular", drop_first_heading=False)
    s2_diseno = slice_md(md, "- **Arquitectura Modular", "### 3) Pruebas con Casos", drop_first_heading=False)
    s2_pruebas = slice_md(md, "### 3) Pruebas con Casos", "### 4) Review y Liberación (`Sprint 2`")
    s2_review = slice_md(md, "### 4) Review y Liberación (`Sprint 2`", "### 5) Retrospectiva y Trazabilidad")
    s2_retro = slice_md(md, "### 5) Retrospectiva y Trazabilidad", "## 13.3. Iteración 3")
    s2_lines = {
        "Duración y Meta sprint": s2_plan,
        "Funcionalidades que realizar": [
            "Diálogo libre y guiado multi-turno (`10` turnos / `60 min`), derivación silenciosa a ejecutivo, arnés anti-alucinación inmutable contra catálogo local de respaldo Kronos, menús interactivos Meta con `Arriendo` (`7` líneas), Dashboard Web administrativo y servicio Render SSL."
        ],
        "Historias de usuario a realizar": [
            "- **`AAI-6` (`INT-HU-02`, `8 SP`):** Diagnóstico multi-turno LangChain + Zod con historial (`CA-1..4`).",
            "- **`AAI-26` (`INT-HU-06`, `5 SP`):** Derivación empática a Benjamín Yáñez y silencio IA post-handoff (`CA-1..4`).",
            "- **`AAI-34` (`INT-HU-14`, `5 SP`):** Dashboard Web administrativo en tiempo real (`CA-1..4`).",
            "- **`AAI-55` (`INT-HU-18/21`, `8 SP`):** Catálogo local Kronos y Arnés determinista anti-alucinación (`CA-1..4`).",
            "- **`AAI-70` (`INT-HU-20`, `5 SP`):** Botones y Listas interactivas Meta (`7` líneas tras incorporar *Arriendo*, `CA-1..3`).",
            "- **`AAI-72` (`INT-TSK-02`, `8 SP`):** Render SSL, *System User Token* (`AAI-57`) y canal `+56 9 7235 2751` (`CA-1..4`)."
        ],
        "Punto de historia comprometidos": s2_cambio,
        "Definición sprint backlog": [
            "- Descomposición de las `6` HUs con `3–4` criterios BDD verificables cada una (escenarios positivos, ambigüedad en síntomas, marcas falsas inventadas, error/timeout de red) y **5 diagramas de flujo Mermaid/PNG dedicados** (`docs/diagramas_png/Diagrama_Flujo_HU*.png`)."
        ],
        "Diseño Detallado": s2_diseno,
        "Riesgos Gatillados": [
            "- **`R-14` (Latencia LLM `8–50 s`):** Cambio empírico a `gemini-2.5-flash` con timeout estricto de `12 s`, reduciendo latencia a `~2–4 s`.",
            "- **`R-09` (Tope de 3 *Reply Buttons* en Meta):** Conmutación automática en `src/whatsapp.js` hacia *List Messages* para soportar `7` líneas incl. *Arriendo*.",
            "- **`R-07` / `R-11` (Tokens 24h y túnel local):** Cerrados el `19-10-2026` mediante *System User Token* permanente (`docs/TOKEN_RENOVACION.md`) y hosting Render SSL.",
            "- **`R-15` (Alerta de atraso externo de ERP Kronos 2.0):** Formalizado junto a docencia en Review del `22-10-2026` para habilitar autonomía operativa en Sprint 3 (`riesgo residual DT-01`)."
        ],
        "Ejecución de Pruebas": s2_pruebas,
        "Evidencia de Monitoreo y Control sprint": s2_retro,
        "Evidencia Liberación MPV": s2_review,
        "Problemas Abiertos": [
            "- **Cierre S2 (`39/39 SP` · `63 SP` acumulados):** Transferidos al **Sprint 3** el cotizador CLP/IVA + PDF, gestión de estados/visitas (`R-15`), métricas SLA, calendario Benjamín anti-topones `409`, pruebas de concurrencia/estrés y persistencia distribuida de sesión (`DT-02`, resuelta luego en consolidación `v3.2.0` con `RLS`). Persiste riesgo externo `DT-01` (servidor remoto Kronos 2.0)."
        ],
    }

    s3_plan = slice_md(md, "### 1) Planificación y Metas", "### 2) Diseño, Separación")
    s3_diseno = slice_md(md, "- **Alcance Efectivamente Entregado", "- **Explicación Transparente", drop_first_heading=False)
    s3_horas = slice_md(md, "- **Explicación Transparente", "### 3) Pruebas por Versión", drop_first_heading=False)
    s3_pruebas = slice_md(md, "### 3) Pruebas por Versión", "### 4) Control de Aceptación")
    s3_acept = slice_md(md, "### 4) Control de Aceptación", "### 5) Retrospectiva Final")
    s3_retro_c = slice_md(md, "- **Cumplimiento de Compromisos S2:", "## 14. Estado Final", drop_first_heading=False)
    s3_retro_c = [l for l in s3_retro_c if not l.strip().startswith("---") and not l.strip().startswith("# CAPÍTULO")]
    estado_mvp_lines = slice_md(md, "## 14. Estado Final del Producto Mínimo Viable", "## 15. Validación Integral")
    val_15_lines = slice_md(md, "## 15. Validación Integral", "### 15.2. Inventario de Deuda")
    deuda_lines = slice_md(md, "### 15.2. Inventario de Deuda", "## 16. Cumplimiento Cuantitativo")
    c10_cumpl_lines = slice_md(md, "## 16. Cumplimiento Cuantitativo", "## 17. Conclusiones")
    trabajos_fut_lines = slice_md(md, "### 17.2. Trabajos Futuros Priorizados", "## 18. Bibliografía")
    conclusiones_lines = (
        ["### Evaluación Cuantitativa por Objetivo Específico SMART (`C10`)"]
        + c10_cumpl_lines
        + ["### Conclusiones Asociadas a Objetivos, Causas, Límites y Aprendizaje (`C13`)"]
        + slice_md(md, "### 17.1. Conclusiones Asociadas", "### 17.2. Trabajos Futuros Priorizados")
    )
    biblio_lines = slice_md(md, "## 18. Bibliografía", "## 19. Anexos")
    anexos_lines = slice_md(md, "## 19. Anexos", None)

    s3_lines = {
        "Duración y Meta sprint": s3_plan,
        "Funcionalidades que realizar": [
            "Cotizador determinista (`src/cotizador.js` ampliado en estabilización a `34` códigos `D01–E02` con IVA `19%` y regla **Opción A `null`**) + `%PDF-1.4`; estados y visitas `KRON2-152` con `+ Nuevo Ticket` y sucursal por folio; **Agenda Benjamín** (`09–12/14–18 L–V`, estados `ingresada->confirmada->completada`, `1–5h`, DnD `FOR UPDATE 409`, `DELETE` auditado); y panel separado **Auditoría QA (`ISO 25010`)** (`ADR-04`). *(Post-entrega `13-12` `a475bfa`: L–D y asignación técnica en tickets operativos)*."
        ],
        "Historias de usuario a realizar": [
            "- **`AAI-25` (`INT-HU-05`, `8 SP`):** Borrador de cotización CLP + Opción A y descarga nativa `%PDF-1.4` (`CA-1..4`).",
            "- **`AAI-90` (`INT-HU-19`, `8 SP`):** Estados `409`, visitas técnicas, alta manual y cursor `KRON2-152` (`R-15`) (`CA-1..4`).",
            "- **`AAI-94` (`INT-HU-22`, `5 SP`):** Métricas SLA `< 4 s` y separación de `4` KPIs Comerciales vs. **Auditoría QA (`ISO 25010`)** (`Listo` aislada QA).",
            "- **`AAI-102` (`INT-HU-23`, `8 SP`):** Agenda Benjamín L–V, bloqueo `FOR UPDATE 409`, multi-hora `1–5h`, DnD y `DELETE` auditado (`CA-1..4`).",
            "- **`AAI-98` (`INT-TSK-03`, `5 SP`):** Estrés `N=20`, carga sintética `N=50` e informe técnico separado `docs/INFORME_DE_PRUEBAS_SPRINT_3.md`."
        ],
        "Punto de historia comprometidos": [
            "- **Balance de Puntos y Separación de Contenedor:** **`34 SP`** en Sprint 3 (`29 SP` comerciales visibles en contenedor S3 + `5 SP` `AAI-94` QA en `Listo` tras Review), consolidando **`97 / 97 SP`** del PMV (`24` S1 + `39` S2 + `34` S3). *(Los Story Points expresan complejidad estimada, separada del worklog horario explicado en Seguimiento)*."
        ],
        "Definición sprint backlog": [
            "- Desglose en **`16` subtareas técnicas (`AAI-86` a `AAI-105`, `48,0 h` estimadas)** vinculadas 1:1 a criterios BDD bajo ramas `feat/AAI-*`, worklog código **`17h 15m`** y captura adjunta por subtarea (`CM-01`, `Anexo A-1`)."
        ],
        "Diseño Detallado": [
            "- **Diagramas Formales del Incremento:** Vista integrativa E2E (`Figura 6`), máquina de estados dual `casos_triage` / `reuniones` (`Figura 7`), esquema relacional de 5 tablas con **RLS** (`Figura 5`) y topología física (`Figura 8`)."
        ] + s3_diseno,
        "Riesgos Gatillados": [
            "- **`R-15` (Indisponibilidad externa ERP Kronos 2.0):** Materializado; mitigado con adaptador `src/kronos.js` y **operación comercial autónoma** en Dashboard/Agenda (queda deuda `DT-01` para activar servidor productivo).",
            "- **`R-08` (Pausa automática Supabase Free por 7 días sin tráfico — incidente real `08 dic`):** Restaurado en `2 min` y formalizado protocolo `/healthz` previo.",
            "- **Feedback Review (`AAI-94`):** Aislamiento de **4 KPIs Comerciales** respecto a panel **`Auditoría QA (ISO 25010)`** (`ADR-04`).",
            "- **Defectos cerrados en pruebas y estabilización (`D-01` a `D-05`):** Enum vacío Gemini (`c7167be`), `/reset` sin cerrar `en_proceso` (`92eb4ff`), sugerencia `04:00 AM` (`1212829`), `npm audit fix` a `0` crít/`0` altas (`539a45a`), sucursal por folio (`8dcb4d3`) + E.164 (`f7b7469`) + sync `caso_id` & `DELETE /api/reuniones/:id` (`4f4d79e`)."
        ],
        "Ejecución de Pruebas": s3_pruebas,
        "Evidencia de Monitoreo y Control sprint": s3_horas + s3_retro_c,
        "Evidencia Liberación MPV": (
            [
                "- **Versiones y Cortes Verificables Separados:** `v3.0.0-sprint3` (`2026-11-09`), **`v3.1.0-sprint3-cierre`** (`2026-11-23`, `84/84`) + `1212829` (`24-11`, `87/87`), `v3.2.0-defensa` (`2026-12-08`, `98/98`), **`v3.3.2-final`** (`2026-12-12`, `109/109`, `Anexo A-10`) y ajuste post-defensa `a475bfa` (`2026-12-13`, `114/114`)."
            ]
            + s3_acept
            + ["### Estado Final del Producto Mínimo Viable (`C11`)"]
            + estado_mvp_lines
            + ["### Validación Integral y Protocolo E2E Real + UAT Contraparte (`C12`)"]
            + val_15_lines
        ),
        "Problemas Abiertos": deuda_lines,
    }

    # Exact content resolver for every heading (by hierarchy tuple)
    for lvl, h1, h2, txt, h_el in headings:
        key_lines = None
        if lvl == "H1" and txt == "Introducción":
            key_lines = intro_lines
        elif lvl == "H1" and txt == "Fundamentación Problema":
            key_lines = [
                "A continuación se caracterizan el contexto operacional real de InterChile Clima SpA y la cuantificación de su línea base *AS-IS* (`C1`)."
            ]
        elif lvl == "H2" and h1 == "Fundamentación Problema" and txt == "Contexto":
            key_lines = contexto_lines
        elif lvl == "H2" and h1 == "Fundamentación Problema" and txt == "Situación Actual":
            key_lines = sit_actual_lines
        elif lvl == "H1" and txt == "Técnica Identificación Problemática":
            key_lines = [
                "Se aplicó análisis causal estructurado mediante **Árbol de Problemas** y técnica de los **5 Porqués** (`C2`), separando explícitamente las causas organizacionales del proceso manual respecto de los riesgos tecnológicos inherentes a Modelos de Lenguaje (LLMs)."
            ]
        elif lvl == "H2" and h1 == "Técnica Identificación Problemática" and txt == "Descripción de causas de la problemática":
            key_lines = causas_lines
        elif lvl == "H1" and txt == "Alcance del Proyecto":
            key_lines = [
                "Se definen el objetivo general, los objetivos específicos SMART vinculados a causas y plazos (`C3`), la formalización matemática de métricas (`C4`), las alternativas evaluadas y el alcance actualizado al cierre (`C5`)."
            ]
        elif lvl == "H2" and h1 == "Alcance del Proyecto" and txt == "Objetivo General":
            key_lines = obj_gral_lines
        elif lvl == "H2" and h1 == "Alcance del Proyecto" and txt == "Objetivos Específicos":
            key_lines = obj_esp_lines
        elif lvl == "H2" and h1 == "Alcance del Proyecto" and txt == "Métricas Objetivos":
            key_lines = metricas_lines
        elif lvl == "H2" and h1 == "Alcance del Proyecto" and txt == "Alternativas de Solución":
            key_lines = alt_sol_lines
        elif lvl == "H2" and h1 == "Alcance del Proyecto" and txt == "Alcances y Limitaciones Proyecto":
            key_lines = alcances_lines
        elif lvl == "H1" and txt == "Factibilidades":
            key_lines = [
                "El estudio de factibilidad (`C6`) evalúa integralmente los **cuatro pilares de viabilidad**: Técnica, Económica, Operacional/Legal y **Social e Institucional** (efectos en clientes y personal, privacidad y accesibilidad), concluyendo viabilidad condicionada."
            ]
        elif lvl == "H2" and h1 == "Factibilidades" and txt == "Técnicas":
            key_lines = fact_tec_lines
        elif lvl == "H2" and h1 == "Factibilidades" and txt == "Económicas":
            key_lines = fact_eco_lines
        elif lvl == "H2" and h1 == "Factibilidades" and txt == "Sociales":
            key_lines = fact_op_leg_lines
        elif lvl == "H1" and txt.startswith("Metodología de desarrollo"):
            key_lines = [
                "Esta sección describe la adaptación de Scrum unipersonal junto a la empresa contraparte real y el marco de ingeniería utilizado (`C7`)."
            ]
        elif lvl == "H2" and h1.startswith("Metodología") and txt == "Metodología de Gestión":
            key_lines = met_gest_lines
        elif lvl == "H2" and h1.startswith("Metodología") and txt.startswith("Metodología de Desarrollo"):
            key_lines = met_des_lines
        elif lvl == "H1" and txt == "Propuesta de Solución":
            key_lines = prop_sol_lines
        elif lvl == "H2" and h1 == "Propuesta de Solución" and txt == "Diagrama de Contexto":
            key_lines = diag_ctx_lines
        elif lvl == "H1" and txt == "Arquitectura Alto Nivel":
            key_lines = arq_alto_lines
        elif lvl == "H2" and h1 == "Arquitectura Alto Nivel" and txt == "Arquitectura a utilizar":
            key_lines = arq_usar_lines
        elif lvl == "H1" and txt == "Diseño Alto Nivel":
            key_lines = [
                "Las vistas complementarias del diseño formal (**Kruchten 4+1** & **OMG UML 2.5.1**) mantienen trazabilidad 1:1 con los módulos en `src/` y el esquema relacional en Supabase."
            ]
        elif lvl == "H2" and h1 == "Diseño Alto Nivel" and txt == "Vista Lógica":
            key_lines = v_logica_lines
        elif lvl == "H2" and h1 == "Diseño Alto Nivel" and txt == "Vista Física":
            key_lines = v_fisica_lines
        elif lvl == "H2" and h1 == "Diseño Alto Nivel" and txt == "Vista de despliegue":
            key_lines = v_despliegue_lines
        elif lvl == "H2" and h1 == "Diseño Alto Nivel" and txt == "Vista Escenarios":
            key_lines = v_escenarios_lines
        elif lvl == "H1" and txt.startswith("Gestión del proyecto"):
            key_lines = [
                "Se desarrollan explícitamente los **cinco planes de gestión (`C9`)**: Planificación, Pruebas (`ISO/IEC 25010`), Configuración, Monitoreo/Control y Riesgos (con tratamiento detallado de `R-15`)."
            ]
        elif lvl == "H2" and h1.startswith("Gestión") and txt == "Planificación Proyecto":
            key_lines = g_plan_lines
        elif lvl == "H2" and h1.startswith("Gestión") and txt == "Plan de pruebas":
            key_lines = g_pruebas_lines
        elif lvl == "H2" and h1.startswith("Gestión") and txt == "Plan de gestión de la configuración":
            key_lines = g_conf_lines
        elif lvl == "H2" and h1.startswith("Gestión") and txt == "Plan de Monitoreo y Control":
            key_lines = g_mon_lines
        elif lvl == "H2" and h1.startswith("Gestión") and txt == "Plan de gestión de Riesgos":
            key_lines = g_riesgos_lines
        elif lvl == "H1" and txt == "Métodos y Materiales":
            key_lines = [
                "Síntesis de la planificación temporal ejecutada, selección de herramientas de software/hardware, ambiente Jira/GitHub y configuración del entorno de desarrollo."
            ]
        elif lvl == "H2" and h1 == "Métodos y Materiales" and txt == "Planificación Proyecto":
            key_lines = mm_plan_lines
        elif lvl == "H2" and h1 == "Métodos y Materiales" and txt == "Selección de herramientas de SW y HW":
            key_lines = mm_sw_lines
        elif lvl == "H2" and h1 == "Métodos y Materiales" and txt.startswith("Creación de ambiente de gestión"):
            key_lines = mm_jira_lines
        elif lvl == "H2" and h1 == "Métodos y Materiales" and txt.startswith("Creación ambiente de desarrollo"):
            key_lines = mm_dev_lines
        elif lvl == "H1" and txt == "Mitigación Riesgo Técnico":
            key_lines = mitigacion_lines
        elif lvl == "H1" and txt == "Ejecución Proyecto":
            key_lines = [
                "La ejecución incremental del proyecto se organizó en **tres iteraciones de 2 semanas activas (Sprints 1, 2 y 3, corte `24-11-2026`)**, seguidas de una ventana de estabilización comercial pre-defensa (`25 nov – 12 dic`, **`v3.3.2-final`**) y ajuste post-defensa (`13 dic`), manteniendo resultados estrictamente separados por versión y alcance real de prueba."
            ]
        elif lvl == "H1" and txt == "Iteración 1":
            key_lines = ["**Resumen Ejecutivo (`08–09 Sep`):** `24 SP` completados (`16` iniciales + `8` `HU-NEW`) · Foco: Admisión WhatsApp local/túnel `cloudflared`, `HMAC-SHA256`, Supabase y Outbound (`v1.0.0-sprint1`)."]
        elif h1 == "Iteración 1" and txt in s1_lines:
            key_lines = s1_lines[txt]
        elif lvl == "H1" and txt == "Iteración 2":
            key_lines = ["**Resumen Ejecutivo (`18–22 Oct`):** `39 SP` completados (`34` iniciales + `5` *Arriendo* `CC-02`) · Foco: Diálogo Multi-Turno, Arnés local Kronos `HU-21`, `7` líneas Meta, Dashboard y Render (`6cd4a78 / af54cbe`)."]
        elif h1 == "Iteración 2" and txt in s2_lines:
            key_lines = s2_lines[txt]
        elif lvl == "H1" and txt == "Iteración 3":
            key_lines = ["**Resumen Ejecutivo (`24 Nov` -> `12 Dic`):** `34 SP` (`97/97 SP` acum.) · Cortes separados: **`v3.1.0-sprint3-cierre`** (`23-11`, `84/84`) / `1212829` (`24-11`, `87/87`) vs. estabilización **`v3.3.2-final`** (`12-12`, `109/109`, `34` códigos `D01–E02`, `1–5h`, DnD)."]
        elif h1 == "Iteración 3" and txt in s3_lines:
            key_lines = s3_lines[txt]
        elif lvl == "H1" and txt == "Trabajos Futuros":
            key_lines = trabajos_fut_lines
        elif lvl == "H1" and txt == "Conclusiones":
            key_lines = conclusiones_lines
        elif lvl == "H1" and txt == "Bibliografía":
            key_lines = biblio_lines
        elif lvl == "H1" and txt == "Anexos":
            key_lines = anexos_lines

        if key_lines:
            # Ensure clean page break before Bibliografía & Anexos
            if lvl == "H1" and txt in ("Bibliografía", "Anexos"):
                pb_p = OxmlElement("w:p")
                r_pb = OxmlElement("w:r")
                br_pb = OxmlElement("w:br")
                br_pb.set(qn("w:type"), "page")
                r_pb.append(br_pb)
                pb_p.append(r_pb)
                h_el.addprevious(pb_p)

            new_els = append_elements_from_md(doc, key_lines)
            cursor = h_el
            for el in new_els:
                cursor.addnext(el)
                cursor = el
        else:
            print(f"WARNING unmapped heading: lvl={lvl} h1={h1!r} h2={h2!r} txt={txt!r}")

    doc.save(OUT_DOCX)
    print(f"SAVED OFFICIAL UNAB DOCX -> {OUT_DOCX} (size={os.path.getsize(OUT_DOCX)} bytes)")


if __name__ == "__main__":
    build()
