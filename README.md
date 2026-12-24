# Umwelt homepage

The website of Umwelt. The project is called Umwelt; "Umwelt House" means only the part where people live together. The addresses keep `umwelt-house`, because printed QR codes point there. The homepage asks people to bring a question and leads them to the board. The code and the database still call a question a problem.

It is a plain static site with no build step and no dependencies.

## Look at it

Open `index.html` in a browser, or run a small server in this folder:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000.

## Files

- `index.html`: the homepage and most of its text, with `css/home.css` and `js/home.js`. The sentence typed there is handed to the form of the question board, and the newest checked questions are listed.
- `2034.html`: the "coming soon" page of the video game Umwelt 2034, with the newsletter form. It uses `css/home.css` too, so raise its `?v=` number in both. The drawing is `assets/umwelt-2034.webp`, the preview `assets/preview-2034.jpg`; both come from the game's cover.
- `house.html`: the earlier homepage, about living together in Umwelt House (no page links to it)
- `css/style.css`: background, hover states and the phone and tablet layouts
- `js/main.js`: the train section with its twelve texts, and the floating logo
- `js/atom.js` draws the animated atom on the vision page using WebGL 2, with a CRT television look. The still picture `assets/atom.webp` is shown if WebGL 2 is missing. The animation pauses off screen and stands still if reduced motion is enabled.
- `js/sphere.js` draws the figure inside the lattice sphere, which turns when dragged; see below.
- `js/figure.js` draws the green floating figure in the hero with WebGL 2, in the same television look as the atom. The figure stands still while contour rings run up it. `assets/figure-surface.webp` holds the contours and the outline, `assets/figure-shade.webp` the light and shadow. The still picture `assets/figure-still.webp` is shown without WebGL 2. It pauses off screen and stands still if reduced motion is enabled.
- `js/zurich.js` renders the central Zürich model using WebGL 2. It rotates once every two minutes while visible and starts paused if reduced motion is enabled. Drag horizontally to rotate, drag vertically to tilt, or focus the model and use the arrow keys. Use + and − to zoom, Home to reset and Space to pause or resume. Automatic rotation resumes three seconds after manual adjustments unless paused.
- `assets/` contains the images, the ink texture for dividers and the compressed city model.

Every page has `og:` tags in its head for the preview in chats and on social media. They repeat the page's title and description, so change both together. The picture is `assets/preview-dark.jpg`, except on `2034.html`. Apps keep old previews, so give a changed picture a new file name.

## Figure 1

Drag the person and sphere to rotate and tilt the scene. With keyboard focus on the model, use the arrow keys to rotate and Home to restore the opening view. The original illustration stays visible while the geometry loads and on browsers without WebGL 2 or gzip decompression.

`js/sphere.js` draws the green contours on the body surface and builds the white lattice from the dual of a subdivided icosahedron. The posed figure in `assets/sphere-data.js` is adapted from the [MakeHuman base mesh and default skeleton](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) under [CC0](https://www.makehumancommunity.org/about/license.html). The asset stores a gzip-compressed array of 16-bit integers with five counts followed by body positions and contour coordinates, triangle indices, shell points, edges and spike anchors.

## Zürich model

The green callout highlights one of twelve landmarks every 6.5 seconds. Select the name to advance manually. Pausing rotation also pauses the tour. Each anchor in `js/zurich.js` gives a roof's east and north offsets from the model centre and its height above lake level, all in metres. The overlay skips points outside the current view. It redraws the selected building in green with scan lines and a soft glow. Each `parts` entry stores a starting index and index count in the building mesh. Update these ranges if the mesh is regenerated.

The view spans 2.36 km across the old town and lakefront, centred at 2683320 E, 1247090 N (LV95). The site loads the model only when the location section approaches the viewport. A static render in `assets/zurich.webp` stays visible until the model loads or if WebGL 2 or gzip decompression is unavailable. Heights are exaggerated 1.95 times for clarity. The terrain is interpolated from building bases and water levels.

The building mesh comes from [Stadt Zürich, Bauten – Dachmodell](https://data.stadt-zuerich.ch/dataset/geo_bauten___dachmodell) (LoD2 CityGML). The road, park and water surfaces come from [Kanton Zürich, AV MOpublic Bodenbedeckung](https://data.stadt-zuerich.ch/dataset/ktzh_av_mopublic__bodenbedeckung__ogd_). Both data sets are CC0.

`assets/zurich.js` holds a base64-encoded gzip stream for local file compatibility. Its little-endian header gives the vertex and index counts (uint32). The next sections use signed 16-bit deltas for each coordinate axis in quarter metres, triangle indices, and each row of the 257 × 257 elevation grid. The final 2048 × 2048 bytes encode land cover and shading.

## Question board

`board.html` is the page where anyone sends in a question, verified people vote by name, and teams of integrators choose one and publish their progress every week. It uses `css/board.css` and `js/board.js`. Keep its address, `/board`: it is printed on stickers.

The data is in a Supabase project. `database/schema.sql` describes the tables and who may do what; every rule is checked there, not in the page. The key in `js/board.js` is meant to be public. `database/test.sh` tries the rules in a throwaway PostgreSQL. If you change the schema, apply the same change to the Supabase project.

The code and the database also call an answer a solution.

Anyone can write down how they would ask an open question better (`asked`), with or without an answer; `database/solutions.sql` holds those. Like questions, they are public once an integrator has checked them. A team does the same when it takes a question.

People can sign up with their name, email address and city (`database/members.sql`), so that what they post counts as theirs. Reviewers see on the board who posted what, and mark candidates. Nobody else sees cities, email addresses or candidates.

The people who work on questions are called integrators; the code and the database still say `wizard`.

Who may vote is in `database/voters.sql`. People sign in and show proof that they exist. The function in `database/verify-voter/` has Claude read it, which asks for more or leaves a note, and a reviewer decides on the board. Reviewers are the few integrators who may open proofs (`people.reviewer`, set in the Supabase dashboard). They also pick wizards from the verified people, so nobody works in a team unverified. The decision deletes the proof; only the name and email address stay. `database/nightly.sql` deletes whatever is older than 30 days. The function runs in Supabase and needs the secret `ANTHROPIC_API_KEY` there; without it, the form is closed.

## Call for twelve people

`join.html` asks for twelve volunteers for one month and has the application form. It uses `css/board.css`, `css/join.css` and `js/join.js`. Applications go into the table `applications` of the same Supabase project, described in `database/applications.sql`. They are personal: the page can only add one, and they are read in the Supabase dashboard.

The newsletter form (`#letter` at the end of the homepage, sent by `js/letter.js`) adds an address to the table `newsletter` (`database/newsletter.sql`). Nothing is sent yet: the addresses are unconfirmed, and confirming and unsubscribing still need a mail service.

## Shop page

`give.html` is the shop page for apparel, jewellery and the video game Umwelt 2034, whose profit pays for the first month. Orders are paid through Stripe Payment Links, so the site itself stores nothing. The page is marked `noindex`; the homepage has a section that links to it. Both use `css/give.css`, so raise its `?v=` number in both. A comment in `give.html` lists what has to be on the page before the shop opens.

The fonts are Noto Serif Display and IBM Plex Mono, loaded from Google Fonts.

## Still to fill in

The "Apply by email" link in `house.html` has no address yet. Add it right after `mailto:`.

When you change a file in `css/` or `js/`, raise the `?v=` number behind it in every page that uses it. Otherwise browsers can combine the new page with an old saved copy of that file.
