# VEXA · TWO SIDES

A single-page site for the TWO SIDES single and its 45-second film. It is plain static files, with no build step.

## Run it locally

Any static server works, for example:

    npx serve .

Opening `index.html` straight from disk also works, except for full-screen video in some browsers.

## Publish on Render

1. Put this folder in its own GitHub repository (the folder is the repository root). It is about 40 MB, mostly the two film files.
2. In Render, choose **New > Blueprint** and pick the repository. Render reads `render.yaml` and creates a static site called `vexa-two-sides`.
   - If you prefer to do it by hand, choose **New > Static Site** instead. Leave the build command empty and set the publish directory to `.`.
3. After the first deploy, open `index.html` and change `og:image` to the full URL, for example `https://vexa-two-sides.onrender.com/assets/og.jpg`. Link previews need an absolute URL.

## Files

- `index.html`, `styles.css`, `script.js`, `lyrics.js`: the page. The lyric timings in `lyrics.js` follow `assets/two-sides.m4a`.
- `assets/`: the media.
  - `film-1080.mp4` / `film-720.mp4`: the film. The smaller one is used under 900 px wide or with Data Saver on.
  - `hero*.mp4`: the looping hero, with no sound.
  - `board-*.webp`, `sq-*.webp`, `pawn-*.webp`: the chess opening. The pawn sprites and square patches were cut from the board photograph, and their positions are percentages of that image in `styles.css`.
