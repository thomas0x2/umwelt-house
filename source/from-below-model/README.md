# Regional Zürich disk

The browser loads the unbundled renderer in `assets/from-below/model/model.js` and three local data files. No build is needed for edits to the timeline, landmarks or camera.

To regenerate the data, run `fetch.py` and then `region.py` from the same empty temporary directory with Python, curl, numpy, scipy, shapely, pillow and mapbox-earcut installed. Allow about 2 GB for downloaded tiles. Copy the contents of `output/` into `assets/from-below/model/`.

The [canton’s AV MOpublic land cover](https://data.stadt-zuerich.ch/dataset/ktzh_av_mopublic__bodenbedeckung__ogd_) supplies the ground and simplified footprints. The disk is centred at LV95 2684150 E, 1250000 N with a radius of 6900 m. Heights are estimates. Green buildings are enlarged illustrations. The [HWS construction project](https://ethz.ch/de/campus/entwickeln/bauprojekte/neubau-hws.html) is planned for Hönggerberg. The proposed club tenancy, villa, research centre and startup locations are scenarios.

Run `minis.py` with numpy and mapbox-earcut to regenerate the landmark file. ETH, UZH, SPH, OpenAI Switzerland’s registered address, Apple, the Sihlpost and Fraumünsterpost use parts of the [city roof model](https://data.stadt-zuerich.ch/dataset/geo_bauten___dachmodell) already included in `assets/zurich.js`. Update draw ranges if that mesh changes. Other sites use simplified cadastral footprints. The [Andreasturm](https://www.gigon-guyer.ch/project-group/andreasturm/) has an 80 m pentagonal massing with an upper overhang. Floor bands and setbacks are schematic. Off-disk labels represent networks, not geographic bearings.

The ETH Robotics Club shares the IPZ entry at the ETH Hangar in Dübendorf. The Circle in Kloten represents Novo Nordisk, Microsoft and Oracle. Tecan in Männedorf and the regional robotics companies are shown outside the disk.
