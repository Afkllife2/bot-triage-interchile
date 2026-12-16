import os, docx, re

DOCX_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "Informe_Final_Proyecto_Titulo_InterChile_2026.docx")
)
d = docx.Document(DOCX_PATH)
b = d.element.body

print("Sections:", len(d.sections))
print("Tables:", len(d.tables))
print("Inline shapes (images):", len(d.inline_shapes))

# Check cover text & header/footer
sdt_texts = [t.text for t in b[0].xpath(".//*[local-name()='t']") if t.text and t.text.strip()]
print("Cover texts sample:", sdt_texts[:6])
hdr = " ".join(p.text for p in d.sections[0].header.paragraphs)
ftr = " ".join(p.text for p in d.sections[0].footer.paragraphs)
print("Header:", hdr)
print("Footer:", ftr)

# Verify Heading Styles (`Ttulo1` / `Ttulo2` / `Ttulo3`) and content immediately following
unab_headings = []
for el in b:
    if el.tag.endswith("}p"):
        st = el.xpath("./*[local-name()='pPr']/*[local-name()='pStyle']/@*[local-name()='val']")
        if st and st[0] in ("Ttulo1", "Ttulo2", "Ttulo3"):
            txt = "".join(el.xpath(".//*[local-name()='t']/text()")).strip()
            unab_headings.append((st[0], txt))
print("UNAB TOC Headings count:", len(unab_headings))

# Verify sequential Tabla and Figura SEQ captions inside rendered DOCX
tabla_nums = []
fig_nums = []
for el in b:
    if el.tag.endswith("}p"):
        instrs = el.xpath(".//*[local-name()='instrText']/text()")
        if any("SEQ Tabla" in ins for ins in instrs):
            val = el.xpath(".//*[local-name()='r' and *[local-name()='fldChar' and @*[local-name()='fldCharType']='separate']]/following-sibling::*[local-name()='r'][1]/*[local-name()='t']/text()")
            if val and val[0].isdigit():
                tabla_nums.append(int(val[0]))
        if any("SEQ Figura" in ins for ins in instrs):
            val = el.xpath(".//*[local-name()='r' and *[local-name()='fldChar' and @*[local-name()='fldCharType']='separate']]/following-sibling::*[local-name()='r'][1]/*[local-name()='t']/text()")
            if val and val[0].isdigit():
                fig_nums.append(int(val[0]))

print("DOCX SEQ Tablas:", tabla_nums, "sequential 1..22?", tabla_nums == list(range(1, 23)))
print("DOCX SEQ Figuras:", fig_nums, "sequential 1..11?", fig_nums == list(range(1, 12)))

# Check presence of key updated rubric facts and absence of forbidden phrases
all_text = "\n".join(
    "".join(el.xpath(".//*[local-name()='t']/text()"))
    for el in b
)
for kw in [
    "Revisión R1",
    "v3.1.0-sprint3-cierre",
    "v3.3.2-final",
    "15/15 casos del banco",
    "Factibilidad Social e Institucional",
    "Cumplido en prueba controlada",
    "D-S1-02",
    "CC-01",
    "ADR-04",
    "569XXXX1272",
]:
    print(f"Check '{kw}': {'FOUND' if kw in all_text else 'MISSING!'}")

for bad in ["erradica", "autonomía total", "autonomía operativa total", "ADR-06", "56964361272", "Los Salesianos 345", "6436 1272"]:
    print(f"Forbidden '{bad}': {'FOUND!' if bad.lower() in all_text.lower() else 'OK (absent)'}")

stray_md = [m for m in re.findall(r"(\*\*[^*]{1,40}\*\*|\$\$[^$]+\$\$)", all_text)]
print("Stray raw markdown/latex tokens:", len(stray_md), stray_md[:5])
