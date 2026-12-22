# Umwelt homepage

The website of Umwelt. The homepage asks people to bring a problem and leads them to the problem board.

It is a plain static site with no build step and no dependencies.

## Look at it

Open `index.html` in a browser, or run a small server in this folder:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000.

## Files

- `index.html`: the homepage and most of its text, with `css/home.css` and `js/home.js`. The sentence typed there is handed to the form of the problem board, and the newest checked problems are listed.
- `house.html`: the earlier homepage, about the residency
- `css/style.css`: background, hover states and the phone and tablet layouts
- `js/main.js`: the tram section with its twelve texts, and the floating logo
- `js/atom.js` draws the animated atom on the vision page using WebGL 2, with a CRT television look. The still picture `assets/atom.webp` is shown if WebGL 2 is missing. The animation pauses off screen and stands still if reduced motion is enabled.
- `js/sphere.js` draws the figure inside the lattice sphere, which turns when dragged; see below.
- `js/figure.js` draws the green floating figure in the hero with WebGL 2, in the same television look as the atom. The figure stands still while contour rings run up it. `assets/figure-surface.webp` holds the contours and the outline, `assets/figure-shade.webp` the light and shadow. The still picture `assets/figure-still.webp` is shown without WebGL 2. It pauses off screen and stands still if reduced motion is enabled.
- `js/zurich.js` renders the central Zürich model using WebGL 2. It rotates once every two minutes while visible and starts paused if reduced motion is enabled. Drag horizontally to rotate, drag vertically to tilt, or focus the model and use the arrow keys. Use + and − to zoom, Home to reset and Space to pause or resume. Automatic rotation resumes three seconds after manual adjustments unless paused.
- `assets/` contains the images, the ink texture for dividers and the compressed city model.

## Figure 1

Drag the person and sphere to rotate and tilt the scene. With keyboard focus on the model, use the arrow keys to rotate and Home to restore the opening view. The original illustration stays visible while the geometry loads and on browsers without WebGL 2 or gzip decompression.

`js/sphere.js` draws the green contours on the body surface and builds the white lattice from the dual of a subdivided icosahedron. The posed figure in `assets/sphere-data.js` is adapted from the [MakeHuman base mesh and default skeleton](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) under [CC0](https://www.makehumancommunity.org/about/license.html). The asset stores a gzip-compressed array of 16-bit integers with five counts followed by body positions and contour coordinates, triangle indices, shell points, edges and spike anchors.

## Zürich model

The green callout highlights one of ten landmarks every 6.5 seconds. Select the name to advance manually. Pausing rotation also pauses the tour. Each anchor in `js/zurich.js` gives a roof's east and north offsets from the model centre and its height above lake level, all in metres. The overlay skips points outside the current view. It redraws the selected building in green with scan lines and a soft glow. Each `parts` entry stores a starting index and index count in the building mesh. Update these ranges if the mesh is regenerated.

The view spans 2.36 km across the old town and lakefront, centred at 2683320 E, 1247090 N (LV95). The site loads the model only when the location section approaches the viewport. A static render in `assets/zurich.webp` stays visible until the model loads or if WebGL 2 or gzip decompression is unavailable. Heights are exaggerated 1.95 times for clarity. The terrain is interpolated from building bases and water levels.

The building mesh comes from [Stadt Zürich, Bauten – Dachmodell](https://data.stadt-zuerich.ch/dataset/geo_bauten___dachmodell) (LoD2 CityGML). The road, park and water surfaces come from [Kanton Zürich, AV MOpublic Bodenbedeckung](https://data.stadt-zuerich.ch/dataset/ktzh_av_mopublic__bodenbedeckung__ogd_). Both data sets are CC0.

`assets/zurich.js` holds a base64-encoded gzip stream for local file compatibility. Its little-endian header gives the vertex and index counts (uint32). The next sections use signed 16-bit deltas for each coordinate axis in quarter metres, triangle indices, and each row of the 257 × 257 elevation grid. The final 2048 × 2048 bytes encode land cover and shading.

## Problem board

`board.html` is the page where anyone sends in a problem, verified people vote by name, and wizard teams choose one and publish their progress every week. It uses `css/board.css` and `js/board.js`. Keep its address, `/board`: it is printed on stickers.

The data is in a Supabase project. `database/schema.sql` describes the tables and who may do what; every rule is checked there, not in the page. The key in `js/board.js` is meant to be public. `database/test.sh` tries the rules in a throwaway PostgreSQL. If you change the schema, apply the same change to the Supabase project.

Who may vote is in `database/voters.sql`. People sign in and show proof that they exist. The function in `database/verify-voter/` has Claude read it, which asks for more or leaves a note, and a wizard decides on the board. The decision deletes the proof; only the name and email address stay. `database/nightly.sql` deletes whatever is older than 30 days. The function runs in Supabase and needs the secret `ANTHROPIC_API_KEY` there; without it, the form is closed.

## Call for twelve people

`join.html` asks for twelve volunteers for one month and has the application form. It uses `css/board.css`, `css/join.css` and `js/join.js`. Applications go into the table `applications` of the same Supabase project, described in `database/applications.sql`. They are personal: the page can only add one, and they are read in the Supabase dashboard.

## Fundraising page

`give.html` collects CHF 2,700 for the first twelve. It is marked `noindex`. The homepage has a section about it that uses the same `css/give.css` and `js/give.js`, so raise their `?v=` numbers in both pages. The page can't see TWINT payments: the amount raised is the number in `raised.txt`, in whole francs. Change it there and the page follows within about ten minutes. The goal is in `js/give.js` and in the text of `give.html`. It uses `css/board.css`, `css/give.css` and `js/give.js`.

The fonts are Noto Serif Display and IBM Plex Mono, loaded from Google Fonts.

## Still to fill in

The "Apply by email" link in `house.html` has no address yet. Add it right after `mailto:`.

When you change a file in `css/` or `js/`, raise the `?v=` number behind it in every page that uses it. Otherwise browsers can combine the new page with an old saved copy of that file.
