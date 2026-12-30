# Folio

**Open index.html for the interactive Folio intro and short tutorial**, or open START-HERE.html for the compact launcher. Every HTML file is editable source, and all styles, images, and fonts load from this folder. External documentation links require an internet connection.

| Open | Purpose |
|---|---|
| index.html | Interactive Folio intro, tutorial, and live document-pattern showcase |
| patterns.html | Reusable Decision Memo, Results Report, Engineering Article & Code Diff examples |
| START-HERE.html | Compact one-page kit launcher |
| starter.html | Two-page template for your own work |
| components.html | Component reference with copyable examples |
| art.html | Nine-page art direction guide, interactive framing and color samples |
| example.html | A three-page finished example about a mountain print |
| signal-console.html | Complete 18-page Signal Console document |
| Signal-Console.pdf | Original reference PDF |
| masters/Signal-Console.md | Signal Console manuscript with Mermaid diagrams |
| masters/*.png | Four original image files, including the two new illustrations |
| image-briefs.md | Adaptable prompts and a final-size review checklist |
| media/ and figures/ | Editorial illustrations (WebP and JPEG) and seven SVG figures |

## Quick start

Open **index.html** for the interactive overview and three-step tutorial, or open **starter.html**, edit it in your text editor and refresh the browser. There is no package install, compilation or server. Open **components.html** for live examples and copyable markup. **signal-console.html** contains the complete Signal Console publication. The reader uses native custom elements and ordinary light DOM. Use the stylesheet and the deferred script together in an HTML document.

## Make a new publication

Copy starter.html alongside the original. Replace the title, book name, footer, cover and article text. Duplicate a folio-page for each new sheet. Use one book per document. The script reads the authored elements when the page loads. Reload after structural edits. Give a page an id for a stable link, or use the default #page-3 format.

Keep folio.css, folio.js, fonts/ and any image files your publication references. Custom images can be PNG, WebP, JPEG or SVG. The cover fills a 16:9 frame. Article images preserve their proportions. SVG files under figures/ are independent illustrations with embedded art and labels, not page images. Sequence diagrams in signal-console.html are examples of editable actor and step markup. Put each code sample inside pre and code, without indenting the sample itself. Encode literal angle brackets and ampersands in code.

A page has a fixed budget. Lora text and code shrink within limits, and unusually large blocks may scroll. Inspect the footer for fit warnings and check the print preview before printing. Split long content, tables and code yourself at a natural boundary. No automatic page splitting. Reading mode gives the text a fluid single column. Tables and code can scroll horizontally there.

## Controls

Use the contents panel, page field or left and right keys to navigate. Home and End go to the first and last pages. Plus and minus zoom. Zero fits the sheet. Use Fit width from the zoom menu or toggle Reading mode. Click an illustration to inspect it and press Escape to close. The PDF button downloads the supplied reference when a book specifies a pdf URL. Print uses the current HTML. Enable background graphics and disable browser headers and footers for a faithful PDF export.

## Styles and distribution

The Signal palette is the default. Set theme="plum" or theme="forest" on folio-book. CSS variables are listed at the top of folio.css. Override them in a later stylesheet. Use pixels for --gap. Artwork is independent of the color theme. Keep the OFL notices with redistributed fonts. The source example includes the original Signal Console PDF, locally served fonts and artwork. To repackage for hosting, zip the contents of this directory, excluding the ZIP itself, and place Folio-Kit.zip alongside components.html. The ZIP links are hidden on local files. This folder already contains the full kit.

## Image components

Use this swatch markup anywhere in a page or stack. Select a color to copy its six-digit hex value. If clipboard access is unavailable, select the visible text manually.

```html
<folio-swatches>
  <folio-swatch color="#10283F">Ink</folio-swatch>
  <folio-swatch color="#046B61">Teal</folio-swatch>
  <folio-swatch color="#67438E">Violet</folio-swatch>
</folio-swatches>
```

Place a crop comparison in one column of a full-height two-column page. The frame can start at portrait, square or wide. Switching the frame changes the presentation only.

```html
<folio-proof frame="portrait">
  <img src="media/proof.webp" alt="A loupe magnifies a printed ridge.">
  <figcaption>Compare how much paper remains visible.</figcaption>
</folio-proof>
```

Use a regular folio-figure when you want an uncropped illustration. To include the guide in your toolbar, set art="art.html" on the book. See art.html for a live example of folio-code with the prompt attribute.

