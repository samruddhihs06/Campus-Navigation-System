# Campus Navigation System

A web app that helps new students, faculty and visitors find their way around
Malnad College of Engineering, Hassan.

## Project structure

```
campus-navigation/
├── index.html      The app (side panel + map)
├── editor.html     Walkway Editor: draw the real roads on the satellite map
├── css/style.css   Styling (works on laptop and phone)
├── js/walkways.js  Real roads drawn in the editor (junction points + walkways)
├── js/data.js      Campus data: places, entrance nodes, draft edges
├── js/editor.js    Walkway Editor logic
├── js/routing.js   Haversine, graph, A* shortest path, campus boundary (convex hull)
├── js/guidance.js  Turn detection, landmarks on left/right, live next instruction
├── js/voice.js     Spoken English directions (Web Speech API)
└── js/app.js       Map, markers, search, filters, place details, route drawing
```

## How to run

1. Install **VS Code** and the **Live Server** extension.
2. Open the `campus-navigation` folder in VS Code.
3. Right-click `index.html` → **Open with Live Server**.

You can also double-click `index.html` to open it in a browser. An internet
connection is needed for the map tiles and the Leaflet library.

## Progress

- [x] Step 1: Data collection (places, nodes, edges)
- [x] Step 2: Campus map, place markers, search, category filters
- [x] Step 3: Shortest-path routing (A* algorithm)
- [x] Step 4: Live GPS location, nearest-node start, re-routing while walking, test mode
- [x] Step 5: Guidance engine (turns, landmarks on left/right, live banner)
- [x] Step 6: English voice guidance (Web Speech API), mute button, read-aloud
- [x] Entry gate rule: from outside, enter by the Front Gate (Back Gate only for ISE, ECE, Workshops, Volleyball court). Temple and Girls Hostel are outside the wall.
- [x] Walkway Editor (editor.html) for drawing real roads
- [ ] Step 7: Testing on campus and deployment

## Updating campus data

Edit `js/data.js`. Each place needs an `id`, `name`, `category`, `lat`, `lng`
and the `node` of its entrance. Add new walkway connections to `EDGES`.

## Live location

- The start point defaults to **My current location** (browser Geolocation API).
- GPS only works on `http://127.0.0.1` / `localhost` or an `https://` site.
- Away from campus? Tick **Test mode** and tap the map to pretend you are there.

## Drawing the real walkways

1. Open `editor.html` (e.g. `127.0.0.1:5500/.../campus-navigation/editor.html`).
2. Press **Remove the draft straight lines**.
3. Click a place dot, click along the road at every bend, finish on another place dot. `Esc` ends a line.
   Clicking on an existing walkway adds a junction there, so roads can be joined.
4. Press **Check** until every place is connected, then **Download walkways.js**.
5. Replace `js/walkways.js` with the downloaded file and reload the app.

Work is auto-saved in the browser, so closing the editor does not lose it.
