"""Documento simple que se escribe igual en DOCX (python-docx) y en HTML (para el PDF con Chrome).
Así el DOCX editable y el PDF tienen el mismo contenido."""
import html as _html
import os
from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

AZUL = "00609A"
TEXTO = "1B2733"
GRIS = "4A5A6A"
FUENTE = "Arial"


class Doc:
    def __init__(self, titulo, base=11, apaisado=False):
        self.titulo = titulo
        self.base = base
        self.apaisado = apaisado
        self.b = []

    # bloques
    def portada(self, logo, lineas, titulo, subtitulo, datos):
        self.b.append(("portada", logo, lineas, titulo, subtitulo, datos))

    def h1(self, t): self.b.append(("h1", t))
    def h2(self, t): self.b.append(("h2", t))
    def p(self, t, cls=""): self.b.append(("p", t, cls))
    def nota(self, t): self.b.append(("p", t, "nota"))
    def ul(self, items): self.b.append(("ul", items))
    def tabla(self, cab, filas, anchos=None, peq=False): self.b.append(("tabla", cab, filas, anchos, peq))
    def img(self, ruta, ancho_cm, pie=""): self.b.append(("img", ruta, ancho_cm, pie))
    def salto(self): self.b.append(("salto",))

    # ---------- DOCX ----------
    def docx(self, ruta):
        d = Document()
        sec = d.sections[0]
        if self.apaisado:
            sec.orientation = WD_ORIENT.LANDSCAPE
            sec.page_width, sec.page_height = Cm(29.7), Cm(21)
        else:
            sec.page_width, sec.page_height = Cm(21), Cm(29.7)
        for m in ("left_margin", "right_margin"):
            setattr(sec, m, Cm(2))
        sec.top_margin = sec.bottom_margin = Cm(1.8)
        st = d.styles["Normal"]
        st.font.name = FUENTE
        st.font.size = Pt(self.base)
        st.font.color.rgb = RGBColor.from_string(TEXTO)
        st.element.rPr.rFonts.set(qn("w:eastAsia"), FUENTE)
        st.paragraph_format.space_after = Pt(4)
        for name, size in (("Heading 1", self.base + 5), ("Heading 2", self.base + 2)):
            h = d.styles[name]
            h.font.name = FUENTE
            h.font.size = Pt(size)
            h.font.bold = True
            h.font.color.rgb = RGBColor.from_string(AZUL)
            h.element.rPr.rFonts.set(qn("w:asciiTheme"), "")
            h.paragraph_format.space_before = Pt(10)
            h.paragraph_format.space_after = Pt(4)
        ancho_util = (29.7 if self.apaisado else 21) - 4
        for blk in self.b:
            k = blk[0]
            if k == "portada":
                _, logo, lineas, titulo, subtitulo, datos = blk
                pr = d.add_paragraph(); pr.alignment = WD_ALIGN_PARAGRAPH.CENTER
                pr.add_run().add_picture(logo, width=Cm(5))
                for ln in lineas:
                    q = d.add_paragraph(ln); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
                q = d.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
                q.paragraph_format.space_before = Pt(24)
                r = q.add_run(titulo); r.bold = True; r.font.size = Pt(self.base + 11); r.font.color.rgb = RGBColor.from_string(AZUL)
                q = d.add_paragraph(subtitulo); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
                q.runs[0].font.size = Pt(self.base + 3)
                q = d.add_paragraph(); q.paragraph_format.space_before = Pt(30)
                for et, val in datos:
                    q = d.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    r = q.add_run(f"{et}: "); r.bold = True
                    q.add_run(val)
            elif k == "h1":
                d.add_heading(blk[1], level=1)
            elif k == "h2":
                d.add_heading(blk[1], level=2)
            elif k == "p":
                q = d.add_paragraph()
                self._runs(q, blk[1])
                if blk[2] == "nota":
                    for r in q.runs:
                        r.font.size = Pt(max(self.base - 1, 10)); r.font.color.rgb = RGBColor.from_string(GRIS)
            elif k == "ul":
                for it in blk[1]:
                    q = d.add_paragraph(style="List Bullet")
                    self._runs(q, it)
            elif k == "tabla":
                _, cab, filas, anchos, peq = blk
                t = d.add_table(rows=1, cols=len(cab))
                t.style = "Table Grid"
                t.alignment = WD_TABLE_ALIGNMENT.CENTER
                size = Pt(max(self.base - (2 if peq else 1), 8 if peq else 9))
                for i, c in enumerate(cab):
                    cell = t.rows[0].cells[i]
                    cell.text = ""
                    r = cell.paragraphs[0].add_run(str(c)); r.bold = True; r.font.size = size
                    _sombra(cell, "E6F0F7")
                _repetir_cabecera(t.rows[0])
                for fila in filas:
                    cells = t.add_row().cells
                    for i, c in enumerate(fila):
                        cells[i].text = ""
                        self._runs(cells[i].paragraphs[0], str(c), size)
                if anchos:
                    tot = sum(anchos)
                    for row in t.rows:
                        for i, w in enumerate(anchos):
                            row.cells[i].width = Cm(ancho_util * w / tot)
                d.add_paragraph()
            elif k == "img":
                _, ruta_img, ancho_cm, pie = blk
                q = d.add_paragraph(); q.alignment = WD_ALIGN_PARAGRAPH.CENTER
                q.add_run().add_picture(ruta_img, width=Cm(min(ancho_cm, ancho_util)))
                if pie:
                    c = d.add_paragraph(pie); c.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    for r in c.runs:
                        r.italic = True; r.font.size = Pt(max(self.base - 1, 10)); r.font.color.rgb = RGBColor.from_string(GRIS)
            elif k == "salto":
                d.add_page_break()
        d.core_properties.title = self.titulo
        d.core_properties.author = "Grupo ACT010-B"
        d.save(ruta)

    @staticmethod
    def _runs(par, texto, size=None):
        """**negrita** simple."""
        partes = texto.split("**")
        for i, s in enumerate(partes):
            if not s:
                continue
            r = par.add_run(s)
            r.bold = i % 2 == 1
            if size:
                r.font.size = size

    # ---------- HTML ----------
    def html(self, ruta, css_extra=""):
        def inl(t):
            s = _html.escape(str(t))
            partes = s.split("**")
            return "".join(f"<b>{x}</b>" if i % 2 else x for i, x in enumerate(partes))

        out = []
        for blk in self.b:
            k = blk[0]
            if k == "portada":
                _, logo, lineas, titulo, subtitulo, datos = blk
                out.append('<section class="portada">')
                out.append(f'<img src="file://{logo}" class="logo">')
                out += [f"<p>{inl(x)}</p>" for x in lineas]
                out.append(f"<h1 class='t'>{inl(titulo)}</h1><p class='sub'>{inl(subtitulo)}</p><div class='datos'>")
                out += [f"<p><b>{inl(a)}:</b> {inl(b)}</p>" for a, b in datos]
                out.append("</div></section>")
            elif k == "h1":
                out.append(f"<h1>{inl(blk[1])}</h1>")
            elif k == "h2":
                out.append(f"<h2>{inl(blk[1])}</h2>")
            elif k == "p":
                out.append(f"<p class='{blk[2]}'>{inl(blk[1])}</p>")
            elif k == "ul":
                out.append("<ul>" + "".join(f"<li>{inl(x)}</li>" for x in blk[1]) + "</ul>")
            elif k == "tabla":
                _, cab, filas, anchos, peq = blk
                cols = ""
                if anchos:
                    tot = sum(anchos)
                    cols = "<colgroup>" + "".join(f'<col style="width:{100*w/tot:.1f}%">' for w in anchos) + "</colgroup>"
                out.append(f"<table class='{'peq' if peq else ''}'>{cols}<thead><tr>" + "".join(f"<th>{inl(c)}</th>" for c in cab) + "</tr></thead><tbody>")
                out += ["<tr>" + "".join(f"<td>{inl(c)}</td>" for c in f) + "</tr>" for f in filas]
                out.append("</tbody></table>")
            elif k == "img":
                _, ruta_img, ancho_cm, pie = blk
                out.append(f"<figure><img src='file://{ruta_img}' style='width:{ancho_cm}cm;max-width:100%'>" + (f"<figcaption>{inl(pie)}</figcaption>" if pie else "") + "</figure>")
            elif k == "salto":
                out.append("<div class='salto'></div>")
        pag = "A4 landscape" if self.apaisado else "A4"
        css = f"""@page{{size:{pag};margin:18mm 20mm}}body{{font-family:Arial,Helvetica,sans-serif;font-size:{self.base}pt;color:#{TEXTO};line-height:1.35}}
h1{{font-size:{self.base+5}pt;color:#{AZUL};margin:14pt 0 5pt;break-after:avoid}}h2{{font-size:{self.base+2}pt;color:#{AZUL};margin:10pt 0 4pt;break-after:avoid}}
p{{margin:0 0 5pt}}p.nota{{color:#{GRIS};font-size:{max(self.base-1,10)}pt}}ul{{margin:0 0 6pt 16pt;padding:0}}li{{margin-bottom:2pt}}
table{{width:100%;border-collapse:collapse;margin:4pt 0 10pt;font-size:{max(self.base-1,9)}pt}}table.peq{{font-size:{max(self.base-2,8)}pt}}th,td{{border:1px solid #c9d3dd;padding:3pt 5pt;vertical-align:top;text-align:left}}th{{background:#E6F0F7}}thead{{display:table-header-group}}tr{{break-inside:avoid}}
figure{{margin:6pt 0 10pt;text-align:center;break-inside:avoid}}figcaption{{font-style:italic;color:#{GRIS};font-size:{max(self.base-1,10)}pt}}.salto{{break-after:page}}
.portada{{text-align:center;break-after:page;padding-top:30mm}}.portada .logo{{width:5cm}}.portada h1.t{{font-size:{self.base+11}pt;margin-top:24pt}}.portada .sub{{font-size:{self.base+3}pt}}.portada .datos{{margin-top:30pt}}{css_extra}"""
        doc = f"<!doctype html><html lang='es'><head><meta charset='utf-8'><title>{_html.escape(self.titulo)}</title><style>{css}</style></head><body>{''.join(out)}</body></html>"
        open(ruta, "w", encoding="utf-8").write(doc)


def _sombra(cell, color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear"); shd.set(qn("w:color"), "auto"); shd.set(qn("w:fill"), color)
    tcPr.append(shd)


def _repetir_cabecera(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:tblHeader"); el.set(qn("w:val"), "true")
    trPr.append(el)
