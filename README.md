# WSA CMS prototype: article fields

A semi-working prototype of the proposed Edinforma article edit screen. Nothing is saved.

- **Headline:** capped at 80 characters, amber past 60 (Google's cut-off).
- **Standfirst:** renamed from "Intro paragraph", one sentence, capped at 140. Feeds the card and, when the meta description is blank, Google.
- **Content (TinyMCE):** style menu offers Intro (`<p class="intro">`), Crosshead (`<h2>`), Paragraph, Quotation and Citation.
- **Checks:** flags bold-only paragraphs, long headings, H3–H6 and a missing Intro, each with a one-click fix.
- **HTML output:** shows the markup the site would receive.

Use "Load current markup (before)" to see today's markup flagged, then fix it.

Run locally: `npm install && npm run dev`. Vercel picks up the Vite build automatically.
