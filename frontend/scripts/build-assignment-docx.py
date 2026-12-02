"""Builds the assignment screenshot document (DOCX) from assignment-content.json.

Usage: python scripts/build-assignment-docx.py
"""

import json
import os
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.shared import Inches, Pt, RGBColor

HERE = Path(__file__).resolve().parent
FRONTEND = HERE.parent
WORKSPACE = FRONTEND.parent.parent
CONTENT = HERE / 'assignment-content.json'
SCREENSHOTS = FRONTEND / 'docs' / 'screenshots'
OUTPUT = WORKSPACE / 'AktiboLMS-Assignment-Screenshots.docx'

NAVY = RGBColor(0x0B, 0x1F, 0x3F)
TEXT_WIDTH_IN = 6.5
MAX_IMAGE_HEIGHT_IN = 7.5


def image_size(path: Path):
    """Returns (width_px, height_px) without requiring Pillow."""
    import struct

    with open(path, 'rb') as handle:
        header = handle.read(33)
    return struct.unpack('>II', header[16:24])


def add_run(paragraph, text, *, bold=False, italic=False, size=11, color=None):
    run = paragraph.add_run(text)
    run.bold = bold
    run.italic = italic
    run.font.size = Pt(size)
    if color is not None:
        run.font.color.rgb = color
    return run


def build():
    data = json.loads(CONTENT.read_text(encoding='utf-8'))
    document = Document()

    section = document.sections[0]
    section.top_margin = Inches(0.9)
    section.bottom_margin = Inches(0.9)
    section.left_margin = Inches(1.0)
    section.right_margin = Inches(1.0)

    normal = document.styles['Normal']
    normal.font.name = 'Calibri'
    normal.font.size = Pt(11)

    title = document.add_paragraph()
    title.paragraph_format.space_after = Pt(2)
    add_run(title, data['title'], bold=True, size=18, color=NAVY)

    meta = document.add_paragraph()
    meta.paragraph_format.space_after = Pt(2)
    add_run(meta, data['meta'], size=9, color=RGBColor(0x55, 0x5F, 0x70))

    note = document.add_paragraph()
    note.paragraph_format.space_after = Pt(10)
    add_run(note, data['note'], italic=True, size=9, color=RGBColor(0x55, 0x5F, 0x70))

    for section_index, section_data in enumerate(data['sections']):
        if section_index > 0:
            document.add_paragraph().add_run().add_break(WD_BREAK.PAGE)

        heading = document.add_paragraph()
        heading.paragraph_format.space_before = Pt(0)
        heading.paragraph_format.space_after = Pt(4)
        add_run(heading, section_data['label'], bold=True, size=16, color=NAVY)

        requirement = document.add_paragraph()
        requirement.paragraph_format.space_after = Pt(14)
        add_run(requirement, section_data['title'], italic=True, size=11)

        for index, shot in enumerate(section_data['screenshots'], start=1):
            label = document.add_paragraph()
            label.paragraph_format.space_before = Pt(6)
            label.paragraph_format.space_after = Pt(4)
            label.paragraph_format.keep_with_next = True
            add_run(label, f'Screenshot {index} — {shot["title"]}', bold=True, size=12, color=NAVY)

            path = SCREENSHOTS / shot['file']
            if not path.exists():
                raise SystemExit(f'missing screenshot: {path}')

            width_px, height_px = image_size(path)
            width_in = TEXT_WIDTH_IN
            height_in = width_in * height_px / width_px
            if height_in > MAX_IMAGE_HEIGHT_IN:
                height_in = MAX_IMAGE_HEIGHT_IN
                width_in = height_in * width_px / height_px

            picture = document.add_paragraph()
            picture.alignment = WD_ALIGN_PARAGRAPH.CENTER
            picture.paragraph_format.space_after = Pt(6)
            picture.paragraph_format.keep_with_next = True
            picture.add_run().add_picture(str(path), width=Inches(width_in))

            caption = document.add_paragraph()
            caption.paragraph_format.space_after = Pt(12)
            add_run(caption, shot['caption'], italic=True, size=10, color=RGBColor(0x33, 0x3B, 0x47))

    document.save(OUTPUT)
    print(f'wrote {OUTPUT}')


if __name__ == '__main__':
    build()
