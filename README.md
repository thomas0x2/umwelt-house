# Umwelt homepage

The homepage of Umwelt, a residency in Zürich for people who think in systems.

It is a plain static site with no build step and no dependencies.

## Look at it

Open `index.html` in a browser, or run a small server in this folder:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000.

## Files

- `index.html`: the page and most of its text
- `css/style.css`: background, hover states and the phone and tablet layouts
- `js/main.js`: the three interactive sections and their texts (majors, kinds of solution, example weeks)
- `assets/`: all images

The fonts are Noto Serif Display and IBM Plex Mono, loaded from Google Fonts.

## Still to fill in

Search `index.html` for these placeholders:

- `[ADDRESS]`
- `[NUMBER OF SEATS]`
- `[WEEKDAY]` of the demo night
- `[ROOM PRICE]`

The "Apply by email" link has no address yet. Add it right after `mailto:`.
