#!/usr/bin/env python3
"""
Paginate the canonical resume markdown into HORIZONTAL (landscape) pages — the
source for the page-turn (flip) HTML resumes.

This is the horizontal counterpart of the vertical flow:

    docx-to-markdown.py   : .docx            -> Minh_Resume_source.md    (master)
    (hand-curated)          Minh_Resume_source.md is then edited by hand
    render_*_pdf          : Minh_Resume_source.md  -> vertical PDF

    markdown-to-pages.py  : Minh_Resume_source.md  -> Minh_Resume_for_web.md (horizontal)
    render_*_flip         : Minh_Resume_for_web.md -> page-turn flip HTML

Both markdowns carry the SAME curated content; they differ only in their page
markers. The master file uses `---` between sections; this file groups those
sections into landscape pages separated by `<!-- page -->` so each page fits a
3:2 horizontal sheet in the page-turn deck. Reading the already-curated master
markdown (rather than re-parsing the .docx) keeps the flip deck and the PDF in
lock-step and preserves the rich Projects formatting.

Stdlib only.

Usage from repository root:
    py tools/resume-generator/markdown-to-pages.py
    py tools/resume-generator/markdown-to-pages.py --md <in.md> --out <out.md>

Defaults:
    --md   doc/resume/Minh_Resume_source.md
    --out  doc/resume/Minh_Resume_for_web.md
"""

import argparse
import re
import sys
from pathlib import Path

PAGE_MARK = "<!-- page -->"
ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_MD = ROOT / "doc" / "resume" / "Minh_Resume_source.md"
DEFAULT_OUT = ROOT / "doc" / "resume" / "Minh_Resume_for_web.md"


def _strip_rule(text: str) -> str:
    """Trim whitespace and a trailing `---` section separator."""
    t = text.strip()
    t = re.sub(r"\n?-{3,}\s*$", "", t).strip()
    return t


def _split_entries(text: str, pattern: str):
    """Split a section body into entries that each begin with `pattern`."""
    chunks = re.split(rf"(?={pattern})", text, flags=re.MULTILINE)
    return [c.strip() for c in chunks if c.strip()]


def parse_sections(md_text: str):
    """Split the markdown into (header, [(heading, body), ...]).

    `header` is everything before the first `## ` heading (name + contact).
    """
    parts = re.split(r"^## ", md_text, flags=re.MULTILINE)
    header_lines = [l for l in parts[0].split("\n") if l.strip() != "---"]
    header = "\n".join(header_lines).strip()
    sections = []
    for chunk in parts[1:]:
        heading, _, body = chunk.partition("\n")
        sections.append((heading.strip().rstrip(":"), _strip_rule(body)))
    return header, sections


def build_pages(md_text: str):
    """Group the curated sections into a list of landscape pages.

    Each page is a list of markdown blocks (joined with blank lines on output).
    """
    header, sections = parse_sections(md_text)
    body = {h: b for h, b in sections}
    order = [h for h, _ in sections]
    used = set()
    pages = []

    def take(predicate):
        hits = [h for h in order if h not in used and predicate(h.lower())]
        used.update(hits)
        return hits

    # ── Page 1: masthead + objective ────────────────────────────────
    objective = take(lambda h: "objective" in h)
    page1 = [header]
    for h in objective:
        page1.append(f"## {h}\n\n{body[h]}")
    pages.append(page1)

    # ── Page 2: education + certifications ───────────────────────────
    edu = take(lambda h: "education" in h or "certification" in h)
    if edu:
        pages.append([f"## {h}\n\n{body[h]}" for h in edu])

    # ── Projects: one project (bold title) per page ──────────────────
    for h in take(lambda h: "project" in h):
        projects = _split_entries(body[h], r"^\*\*[^*\n]+\*\*\s*$")
        for i, project in enumerate(projects):
            eyebrow = f"## {h}" if i == 0 else f"## {h} (cont.)"
            pages.append([f"{eyebrow}\n\n{project}"])

    # ── Background + software tools ──────────────────────────────────
    bg = take(lambda h: "background" in h or "tool" in h)
    if bg:
        pages.append([f"## {h}\n\n{body[h]}" for h in bg])

    # ── Experience: one company (### ...) per page ───────────────────
    for h in take(lambda h: "experience" in h):
        companies = _split_entries(body[h], r"^### ")
        for i, company in enumerate(companies):
            eyebrow = f"## {h}" if i == 0 else f"## {h} (cont.)"
            pages.append([f"{eyebrow}\n\n{company}"])

    # ── Closing: hobbies ─────────────────────────────────────────────
    for h in take(lambda h: "hobb" in h):
        pages.append([f"## {h}\n\n{body[h]}"])

    # ── Anything left over, one page each (keeps the tool general) ────
    for h in order:
        if h not in used:
            pages.append([f"## {h}\n\n{body[h]}"])

    return pages


def render_paged_markdown(md_text: str) -> str:
    out = []
    for page in build_pages(md_text):
        out.append(PAGE_MARK)
        out.append("")
        out.append("\n\n".join(b for b in page if b.strip()))
        out.append("")
    return "\n".join(out).strip() + "\n"


def main():
    parser = argparse.ArgumentParser(
        description="Paginate the resume markdown into horizontal (landscape) pages"
    )
    parser.add_argument("--md", type=Path, default=DEFAULT_MD)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()

    if not args.md.exists():
        print(f"Error: {args.md} not found", file=sys.stderr)
        sys.exit(1)

    paged = render_paged_markdown(args.md.read_text(encoding="utf-8"))
    args.out.write_text(paged, encoding="utf-8", newline="\n")
    print(f"Written: {args.out}  ({paged.count(PAGE_MARK)} pages)")


if __name__ == "__main__":
    main()
