"""Build both one-page CVs from the Markdown in cv/. No network or system fonts."""
from html import escape
from io import BytesIO
from pathlib import Path
import re

from pypdf import PdfReader
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = A4
LEFT = 38
COLUMN = WIDTH - 2 * LEFT
NAVY, INK, TEAL = "#132E46", "#192F43", "#006C65"
LINK = re.compile(r"\[([^\]]+)\]\(((?:https://|mailto:)[^\s)]+)\)")

for variant in ("Regular", "Bold", "Italic"):
    pdfmetrics.registerFont(TTFont(variant, str(ROOT / "tools/fonts" / f"Carlito-{variant}.ttf")))
pdfmetrics.registerFontFamily("Regular", normal="Regular", bold="Bold", italic="Italic")


def inline(text):
    safe = escape(text, quote=False)
    safe = re.sub(r"(?<=\d) (?=\d{3}\b)", "\u00a0", safe)
    return re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", safe)


class FitError(ValueError):
    """A smaller font may allow the header to fit."""


def render(lines, size):
    name, headline, location, contacts, summary, *content = lines
    name = name.removeprefix("# ")
    headline = headline.removeprefix("**").removesuffix("**")
    output = BytesIO()
    doc = Canvas(output, pagesize=A4, invariant=True)
    doc.setAuthor(name)
    doc.setTitle(f"{name} — {headline}")
    y = HEIGHT - 33

    def block(markup, pt, gap=0, color=INK, indent=0, font="Regular", one_line=False):
        nonlocal y
        style = ParagraphStyle("cv", fontName=font, fontSize=pt, leading=pt * 1.19,
                               textColor=color, splitLongWords=True)
        para = Paragraph(markup, style)
        _, height = para.wrap(COLUMN - indent, HEIGHT)
        if one_line and height > style.leading + 0.1:
            raise FitError(f"Header does not fit: {markup[:24]}")
        y -= height + gap
        para.drawOn(doc, LEFT + indent, y)

    block(escape(name), 23, font="Bold", color=NAVY)
    block(escape(headline), min(13, size + 1.75), font="Bold", color=TEAL, one_line=True)
    block(escape(location), size - 0.15, gap=5)
    links = LINK.findall(contacts)
    if len(links) != 4 or LINK.sub("", contacts).replace("|", "").strip():
        raise ValueError("Expected four Markdown contact links")
    link_text = " &nbsp; | &nbsp; ".join(
        f'<a href="{escape(url)}"><u>{escape(label)}</u></a>' for label, url in links
    )
    block(link_text, size - 0.1, gap=1, color="#005D61", one_line=True)
    block(inline(summary), size + 0.25, gap=8)

    for line in content:
        if line.startswith("## "):
            block(escape(line[3:].upper()), size - 0.15, gap=8, font="Bold", color=TEAL)
            doc.setStrokeColor("#8EB5B1")
            doc.setLineWidth(0.55)
            doc.line(LEFT, y - 1, WIDTH - LEFT, y - 1)
            y -= 4
        elif line.startswith("### "):
            role, dates = line[4:].rsplit(" | ", 1)
            available = COLUMN - pdfmetrics.stringWidth(dates, "Bold", size - 0.4) - 8
            if pdfmetrics.stringWidth(role, "Bold", size + 1.2) > available:
                raise FitError(f"Job title overlaps dates: {role}")
            y -= size + 5
            doc.setFillColor(NAVY)
            doc.setFont("Bold", size + 1.2)
            doc.drawString(LEFT, y, role)
            doc.setFont("Bold", size - 0.4)
            doc.drawRightString(WIDTH - LEFT, y, dates)
            y -= 2.5
        elif line.startswith("- "):
            doc.setFont("Regular", size)
            doc.setFillColor(TEAL)
            doc.drawString(LEFT, y - size - 3, "•")
            block(inline(line[2:]), size, gap=3, indent=12)
        elif line.startswith("*") and not line.startswith("**") and line.endswith("*"):
            block(escape(line[1:-1]), size - 0.2, font="Italic", color="#364F61")
        else:
            block(inline(line), size - 0.25, gap=1.4)
    if y < 30:
        return None
    doc.showPage()
    doc.save()
    return output.getvalue()


def build(path):
    source = path.read_text(encoding="utf-8")
    if re.search(r"(?:tel:|\+\d[\d ()-]{8,}\d)", source, re.I):
        raise ValueError("Check for a private phone number")
    lines = [s.strip().removesuffix("\\") for s in source.splitlines() if s.strip()]
    if not lines[0].startswith("# ") or not lines[1].startswith("**"):
        raise ValueError("Check the CV heading")
    for tenths in range(121, 103, -1):
        try:
            pdf = render(lines, tenths / 10)
        except FitError:
            continue
        if pdf:
            break
    else:
        raise ValueError(f"{path.name} needs editing to fit one A4 page")
    reader = PdfReader(BytesIO(pdf))
    if len(reader.pages) != 1:
        raise ValueError("Expected one page")
    page = reader.pages[0]
    urls = [a.get_object()["/A"]["/URI"] for a in page["/Annots"]]
    if urls != [url for _, url in LINK.findall(lines[3])]:
        raise ValueError("PDF links differ from Markdown")
    # Check that every word and number, including Cyrillic, survived typesetting.
    def words(text):
        return re.sub(r"[\s•*|]", "", text)

    expected = "\n".join(re.sub(r"^(?:#{1,3}|-) ", "", line) for line in lines)
    expected = LINK.sub(r"\1", expected)
    if words(page.extract_text()).casefold() != words(expected).casefold():
        raise ValueError(f"PDF text differs from {path.name}")
    print(f"{path.name}: 1 page, {tenths / 10} pt, four links, all text verified")
    return pdf


if __name__ == "__main__":
    sources = [ROOT / "cv" / f"Bekbolat_Umenov_CV_{lang}.md" for lang in ("EN", "RU")]
    results = {p.with_suffix(".pdf"): build(p) for p in sources}
    for target, data in results.items():
        target.write_bytes(data)
