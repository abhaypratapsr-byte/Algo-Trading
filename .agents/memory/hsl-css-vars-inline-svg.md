---
name: HSL CSS custom properties in inline SVG/chart props
description: Raw var(--color-token) in stroke/fill/stopColor attributes silently fails to render when the token is stored as a bare HSL triplet.
---

Design system tokens (e.g. shadcn-style themes) commonly define color variables as bare HSL triplets: `--primary: 39 100% 50%;` (no `hsl()` wrapper), so they can be composed as `hsl(var(--primary) / <alpha>)` in Tailwind.

**Why:** passing `stroke="var(--primary)"`, `fill="var(--primary)"`, or `stopColor="var(--primary)"` directly to SVG/chart libraries (e.g. Recharts) resolves to the literal string `"39 100% 50%"`, which is not a valid CSS color — the shape renders invisible/transparent with no console error. This is easy to miss visually since gridlines/axes still show.

**How to apply:** whenever using a raw `var(--token)` in a stroke/fill/stopColor prop, always wrap it: `stroke="hsl(var(--primary))"`. Verify by screenshotting chart/graphic components after building — don't assume "no console errors" means colors rendered correctly.
