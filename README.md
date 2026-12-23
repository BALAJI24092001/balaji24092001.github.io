# Portfolio

A static site built with Vite, React and [Astryx](https://github.com/meta/astryx). Every page is written out as plain HTML, then React adds the interactive parts.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Live preview at http://localhost:5173 |
| `npm run build` | Writes the finished site to `dist/` |
| `npm run preview` | Serves `dist/` at http://localhost:4173 |
| `npm run check` | Type check and tests |
| `npm run theme` | Rebuilds the theme CSS after editing `src/theme/*.theme.ts` |

## Change the content

- **Jobs, projects, education, skills, links:** `data/profile.yaml`
- **Résumé:** replace `public/Resume.pdf`
- **Posts and notes:** add a `.md` file to `blog/` or `notes/`. The front matter is optional:

  ```yaml
  ---
  title: "My post"
  date: "2026-01-31"
  description: "One line for the list, search results and the RSS feed."
  draft: true   # leave out, or set to false, to publish
  ---
  ```

  Math goes between `$…$` or `$$…$$`.

## Where the graphics live

`src/graphics/`, in page order:

- `hero.ts` (name, invaders, histogram), `Intervals.tsx`, `Stadium.tsx` with `seats.ts` (GATE), `Confounder.tsx`, `Outcomes.tsx` (patient flow), `CodeScan.tsx`, `XRay.tsx`
- `SkillBlocks.tsx`, `Caps.tsx` (education), `Beam.tsx` (the light from the contact dish)
- `stats.ts` (the maths, tested in `site/check.test.ts`), `Figure.tsx` (wrapper for [Hairline](https://github.com/lucasmarkes/hairline) figures)
- `Pop.tsx` (bouncing headings), `PixelEdge.tsx` (colour changes), `Steps.tsx` (the up and down boxes and the mouse wheel)

Every section on the home page is a `Screen` with up to two `Part`s (`src/pages/Screen.tsx`). A screen fills the window exactly. On phones each part fills it.

## Publish

Push to `main`. `.github/workflows/deploy.yml` tests the site, builds it and puts it on https://balaji24092001.github.io/.

## Publish under a sub-folder

For an address like `https://name.github.io/portfolio/`, set two variables before building:

```sh
BASE_PATH=portfolio SITE_URL=https://name.github.io npm run build
```
