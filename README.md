# Irfan Asghar — Engineering Portfolio

A responsive Vite portfolio with a restrained charcoal and teal design, interactive portrait, narrated introduction, draggable 3D coverflow, project details, and portfolio assistant.

## Local development

```bash
npm ci
npm run dev
```

## Build and verify

```bash
npm run lint
npm run build
npm run preview
```

Publish `dist` to the existing `gh-pages` branch. The public site uses that branch, not `main`. Relative paths support the GitHub Pages `/Portfolio/` URL.

## Content and customization

- `index.html`: profile, work, expertise, experience, contact and assistant markup.
- `src/coverflow/app.js`: projects, coverflow, voice captions and curated assistant answers.
- `src/coverflow/style.css`: responsive layout, perspective and reduced-motion support.
- `public/avatar.png`, `public/intro.mp3`, `public/data-insight-lab.jpg`: bundled portrait, synthetic voice and verified project frontend screenshot.
- The previous React source is retained for reference. The new Vite entry uses the approved HTML/CSS/JS preview.
- `src/assets/profile.png`: original portrait.
- Employer projects are high-level descriptions; ongoing AI work is labeled.
- The old PDF is retained in `public` but is not promoted in the redesign. Replace it with an updated CV before adding a download link.
- Contact uses email and LinkedIn links; copy email requires clipboard support. No message delivery service is needed.

## Validation

Production build and the new JavaScript entry-point lint pass. Preview desktop controls were tested. The avatar is a perspective-tilted rendered portrait, not a rigged character; the intro uses synthetic audio; assistant answers are curated rather than LLM-generated.
