# Caveman Code specification

A typeset design document for Caveman Code, a concise procedural and functional language with deterministic,
context-aware syntax. The page preserves the complete supplied specification as readable Markdown and generated
HTML.

Highlights:

- Responsive table of contents and document typography
- Monochrome semantic highlighting for language keywords, strings, literals, and comments
- Print-friendly layout

The Markdown source is in `specification.md`. Regenerate `index.html` from this directory with:

```sh
pandoc specification.md --standalone --toc --toc-depth=3 \
  --metadata title="Caveman Code Specification" \
  --template=template.html --output=index.html
python3 annotate-code.py index.html
```
