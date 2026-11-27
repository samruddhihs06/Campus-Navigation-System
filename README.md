Campus Navigation System

A web app that guides new students, faculty and visitors around Malnad College of Engineering, Hassan: search for a place, and it walks you there with turn-by-turn directions and spoken English guidance.

Live demo: mce-campus-navigation-system.netlify.app

Open it on your phone, allow location access, choose a place and press Navigate here.

Features
1. Search and browse 25 campus places: departments, administrative office, principal's chamber, library, canteen, auditorium, amphitheatre, workshops, sports courts, hostels, parking areas, gates and the college temple. Search works by name or keyword (for example "food", "principal", "CSE").
2. Category filters: Gate, Administration, Academic Department, Facility, Sports, Hostel, Parking, Other.
3. Live location: the route starts from where you are standing, using the phone's GPS.
4. Shortest walking route along the real campus roads, drawn on a satellite map, with distance and walking time.
5. Turn-by-turn guidance: "Turn left now", "In 15 metres, the Canteen is on your right", "You have arrived at CSE Department, 2nd floor".
6. Voice guidance in English, with a mute button and a "Read directions aloud" option.
7. Recalculates automatically if you walk away from the route.
8. Gate rule for visitors: from outside the campus, the route enters through the Front Gate. Only places at the back of the campus (ISE, ECE, Mechanical Workshops, Volleyball court) use the Back Gate.
9. Test mode: tap the map to pretend you are on campus, useful for demos away from the college.
10. Walkway Editor (editor.html): draw the real roads and paths on the satellite map and export them for the app.

How it works
1. Campus data: every place has its entrance coordinates, floor, visitor access and search keywords. The roads are stored as a graph: nodes (entrances, junctions and bends) and edges (walkable paths between two nodes).
2. Routing: the app finds the walkway node nearest to the user and runs the A* algorithm to get the shortest path to the destination's entrance. It was checked against Dijkstra's algorithm on every pair of places.
3. Guidance engine: it walks along the route and detects
turns, from the change in compass bearing at each corner (under 25° straight on, 25–60° slight turn, 60–150° turn, over 150° turn around), and
landmarks within 40 m of the route, using a cross-product test to tell whether each one is on the left or the right.
4. Live tracking: each GPS update is projected onto the route to find how far the user has walked, which decides the next instruction. More than 25 m off the route triggers a new route.
5. Voice: instructions are spoken with the browser's Web Speech API, once as an early warning and once at the spot.
6. Campus boundary: a convex hull around the campus places decides whether the user is inside the campus or must first walk to a gate.

Algorithms used

Distance between GPS points -	Haversine formula
Shortest path -	A* search (straight-line distance as the heuristic)
Turn detection - Compass bearing and change of direction
Left or right of the path -	2D cross product
Position along the route	Point-to-line-segment projection
Campus boundary -	Convex hull (Andrew's monotone chain)
Inside or outside campus -	Ray-casting point-in-polygon test

Tech stack
- HTML, CSS, JavaScript (no framework, no build step)
- Leaflet for the map, with Esri satellite and OpenStreetMap tiles
- Geolocation API for live location
- Web Speech API for voice guidance
- Netlify for hosting, deployed automatically from this repository

Project structure
Campus Navigation Sysytem/
├── index.html      The app
├── editor.html     Walkway Editor: draw the real roads on the satellite map
├── css/style.css   Styling (laptop and phone)
└── js/
    ├── data.js     Places, entrance nodes, draft edges
    ├── walkways.js Real roads drawn in the editor
    ├── routing.js  Haversine, graph, A*, campus boundary
    ├── guidance.js Turns, landmarks, next instruction
    ├── voice.js    Spoken directions
    ├── app.js      Map, search, filters, place details, live navigation
    └── editor.js   Walkway Editor logic

Run it locally
1. Download or clone this repository.
2. Open the Campus Navigation Sysytem folder in VS Code and install the Live Server extension (by Ritwick Dey).
3. Right-click index.html and choose Open with Live Server.

Location access works on localhost / 127.0.0.1 or any https:// address. An internet connection is needed for the map tiles.

Updating the campus data
- Places: edit the PLACES list in js/data.js.
- Roads: open editor.html, draw or change the walkways, press Download walkways.js, and replace js/walkways.js.

Commit the change to this repository and Netlify publishes the new version automatically.

Author
Samruddhi H S,
Computer Science and Engineering,
Malnad College of Engineering, Hassan
