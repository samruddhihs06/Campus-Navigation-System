// Campus Navigation System - Step 2: map, place markers, search and filters.
// Uses PLACES, NODES, EDGES, CAMPUS and CATEGORY_COLORS from data.js.

// ---------- 1. Map setup ----------
const map = L.map("map", { zoomControl: false }).setView(CAMPUS.center, CAMPUS.zoom);
L.control.zoom({ position: "topright" }).addTo(map);

const satellite = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  { maxZoom: 20, maxNativeZoom: 19, attribution: "Imagery &copy; Esri" }
);
const street = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 20,
  maxNativeZoom: 19,
  attribution: "&copy; OpenStreetMap contributors",
});
satellite.addTo(map);
L.control.layers({ Satellite: satellite, Street: street }, null, { position: "topright" }).addTo(map);

// ---------- 2. Place markers ----------
const markers = {}; // place id -> Leaflet marker

PLACES.forEach((place) => {
  const marker = L.circleMarker([place.lat, place.lng], {
    radius: 8,
    color: "#ffffff",
    weight: 2,
    fillColor: CATEGORY_COLORS[place.category] || "#888780",
    fillOpacity: 1,
  })
    .bindTooltip(place.name, { direction: "top", offset: [0, -8], className: "place-label" })
    .on("click", () => selectPlace(place.id));

  marker.addTo(map);
  markers[place.id] = marker;
});

// Campus boundary, drawn around every place inside the compound
const CAMPUS_BOUNDARY = expandPolygon(convexHull(PLACES.filter((p) => p.inside)), BOUNDARY_MARGIN_M);
function isOnCampus(pos) {
  return pointInPolygon(pos, CAMPUS_BOUNDARY);
}

// ---------- 3. Walkways layer (nodes + edges) ----------
const pathsLayer = L.layerGroup();
EDGES.forEach((edge) => {
  const a = NODES[edge.from];
  const b = NODES[edge.to];
  if (!a || !b) return; // skip edges whose nodes are missing
  L.polyline([[a.lat, a.lng], [b.lat, b.lng]], {
    color: "#f5c542",
    weight: 3,
    opacity: 0.8,
    dashArray: "6 6",
  }).addTo(pathsLayer);
});

// Campus boundary (shown together with the walkways)
L.polygon(CAMPUS_BOUNDARY.map((p) => [p.lat, p.lng]), {
  color: "#ffffff", weight: 2, dashArray: "4 6", fill: false,
}).addTo(pathsLayer);

document.getElementById("showPaths").addEventListener("change", (e) => {
  if (e.target.checked) pathsLayer.addTo(map);
  else map.removeLayer(pathsLayer);
});

// ---------- 4. Search and category filter ----------
const searchInput = document.getElementById("search");
const resultsList = document.getElementById("results");
const resultCount = document.getElementById("resultCount");
const chipsBox = document.getElementById("chips");

let activeCategory = "All";
let selectedId = null;

// Category chips
["All", ...Object.keys(CATEGORY_COLORS)].forEach((cat) => {
  const chip = document.createElement("button");
  chip.className = "chip" + (cat === "All" ? " active" : "");
  chip.textContent = cat;
  chip.addEventListener("click", () => {
    activeCategory = cat;
    document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
    renderResults();
  });
  chipsBox.appendChild(chip);
});

// Does a place match the search text? Checks the name and the keywords.
function matches(place, query) {
  if (!query) return true;
  const text = (place.name + " " + place.keywords).toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

function renderResults() {
  const query = searchInput.value.trim();
  const found = PLACES.filter(
    (p) => (activeCategory === "All" || p.category === activeCategory) && matches(p, query)
  ).sort((a, b) => a.name.localeCompare(b.name));

  // Show only matching markers on the map
  PLACES.forEach((p) => {
    const visible = found.includes(p);
    if (visible && !map.hasLayer(markers[p.id])) markers[p.id].addTo(map);
    if (!visible && map.hasLayer(markers[p.id])) map.removeLayer(markers[p.id]);
  });

  resultCount.textContent = `${found.length} place${found.length === 1 ? "" : "s"}`;
  resultsList.innerHTML = "";

  if (found.length === 0) {
    resultsList.innerHTML = `<li class="empty">No place found. Try another word.</li>`;
    return;
  }

  found.forEach((place) => {
    const li = document.createElement("li");
    if (place.id === selectedId) li.classList.add("selected");
    li.innerHTML = `
      <span class="dot" style="background:${CATEGORY_COLORS[place.category]}"></span>
      <div>
        <div class="name">${place.name}</div>
        <div class="sub">${place.category}${place.floor ? " · " + place.floor : ""}</div>
      </div>`;
    li.addEventListener("click", () => selectPlace(place.id));
    resultsList.appendChild(li);
  });
}

searchInput.addEventListener("input", renderResults);

// Pressing Enter opens the first result
searchInput.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const first = resultsList.querySelector("li:not(.empty)");
  if (first) first.click();
});

// ---------- 5. Place details ----------
const details = document.getElementById("details");

function selectPlace(id) {
  const place = PLACES.find((p) => p.id === id);
  if (!place) return;
  selectedId = id;
  clearRoute();

  // Highlight the selected marker
  Object.entries(markers).forEach(([pid, m]) => m.setRadius(pid === id ? 12 : 8));
  markers[id].bringToFront();
  map.flyTo([place.lat, place.lng], Math.max(map.getZoom(), 18), { duration: 0.6 });

  const badge = document.getElementById("detailCategory");
  badge.textContent = place.category;
  badge.style.background = CATEGORY_COLORS[place.category];
  document.getElementById("detailName").textContent = place.name;
  document.getElementById("detailFloor").textContent = place.floor || "Not specified";
  document.getElementById("detailAccess").textContent = place.access;
  details.hidden = false;

  renderResults();
}

document.getElementById("closeDetails").addEventListener("click", () => {
  details.hidden = true;
  selectedId = null;
  clearRoute();
  Object.values(markers).forEach((m) => m.setRadius(8));
  renderResults();
});

// ---------- 6. Live location (Step 4) ----------
// Uses the browser's Geolocation API. Works on http://localhost / 127.0.0.1 and
// on any https:// site (browsers block GPS on plain http).
const MAX_DISTANCE_FROM_CAMPUS_M = 5000; // farther than this: too far to guide on foot

const OFF_ROUTE_M = 25;                 // farther than this from the route = wrong way

let userPos = null;      // { lat, lng, accuracy }
let usingTestMode = false;
const userLayer = L.layerGroup().addTo(map);
const locStatus = document.getElementById("locStatus");
const testModeBox = document.getElementById("testMode");

function setLocStatus(text, isError = false) {
  locStatus.textContent = text;
  locStatus.classList.toggle("error", isError);
}

// Draw the blue "You are here" dot with its accuracy circle
function setUserPosition(lat, lng, accuracy) {
  userPos = { lat, lng, accuracy };
  userLayer.clearLayers();
  if (accuracy > 5) {
    L.circle([lat, lng], { radius: accuracy, color: "#1a73e8", weight: 1, fillOpacity: 0.12 }).addTo(userLayer);
  }
  L.circleMarker([lat, lng], { radius: 8, color: "#fff", weight: 3, fillColor: "#1a73e8", fillOpacity: 1 })
    .bindTooltip("You are here")
    .addTo(userLayer);

  // Live guidance while walking
  if (routeInfo.hidden || startSelect.value !== "current") return;

  if (!activeGuide) {
    showRoute({ keepView: true }); // a route was waiting for the location
    return;
  }

  // Walking to the gate from outside: the roads outside are not mapped, so just
  // count down the distance to the gate, and switch to campus routing once inside.
  if (activeGuide.outsideLeg > 0) {
    if (isOnCampus(userPos)) {
      showRoute({ keepView: true, rerouted: true, entered: true });
    } else {
      const toGate = haversine(userPos, activeGuide.gate);
      updateGuidance(Math.max(0, activeGuide.outsideLeg - toGate));
    }
    return;
  }

  const pr = projectOntoRoute(activeGuide.points, userPos, activeGuide.cum);
  const offRouteLimit = Math.max(OFF_ROUTE_M, accuracy || 0);
  if (pr.offset > offRouteLimit) {
    // Walked away from the route: recalculate from here
    showBanner("Recalculating route…");
    showRoute({ keepView: true, rerouted: true });
  } else {
    updateGuidance(pr.along);
  }
}

function startGps() {
  if (!("geolocation" in navigator)) {
    setLocStatus("This browser cannot find your location. Choose a starting place instead.", true);
    return;
  }
  setLocStatus("Finding your location…");
  navigator.geolocation.watchPosition(
    (pos) => {
      if (usingTestMode) return; // test mode: ignore real GPS
      const { latitude, longitude, accuracy } = pos.coords;
      setUserPosition(latitude, longitude, accuracy);
      setLocStatus(`Location found (accurate to about ${Math.round(accuracy)} m)`);
    },
    (err) => {
      if (usingTestMode) return;
      const messages = {
        1: "Location permission was denied. Allow it in the browser, or choose a starting place.",
        2: "Your location is not available right now. Try moving to an open area.",
        3: "Finding your location is taking too long. Try again outdoors.",
      };
      setLocStatus(messages[err.code] || "Could not get your location.", true);
    },
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
  );
}

// Test mode: tap the map to pretend you are standing there (for testing at home)
testModeBox.addEventListener("change", () => {
  usingTestMode = testModeBox.checked;
  if (usingTestMode) {
    setLocStatus("Test mode: tap anywhere on the map to set your location.");
  } else {
    userPos = null;
    userLayer.clearLayers();
    startGps();
  }
});

map.on("click", (e) => {
  if (!usingTestMode) return;
  setUserPosition(e.latlng.lat, e.latlng.lng, 0);
  setLocStatus("Test location set. Tap the map again to move.");
});

// "Show my location" button on the map
const LocateControl = L.Control.extend({
  options: { position: "topright" },
  onAdd() {
    const btn = L.DomUtil.create("button", "locate-btn");
    btn.title = "Show my location";
    btn.setAttribute("aria-label", "Show my location");
    btn.innerHTML = "&#9678;";
    L.DomEvent.disableClickPropagation(btn);
    btn.addEventListener("click", () => {
      if (userPos) map.flyTo([userPos.lat, userPos.lng], 18);
      else setLocStatus("Your location is not known yet.", true);
    });
    return btn;
  },
});
new LocateControl().addTo(map);

// ---------- 7. Routing (Steps 3 + 4) ----------
const GRAPH = buildGraph(NODES, EDGES);
const WALKING_SPEED_M_PER_S = 1.3; // average walking speed
const routeLayer = L.layerGroup().addTo(map);
const startSelect = document.getElementById("startSelect");
const routeInfo = document.getElementById("routeInfo");
const directionsList = document.getElementById("directionsList");
const banner = document.getElementById("guidanceBanner");
let activeGuide = null; // guidance for the route on the map (Step 5)

// "Start from" list: current location first, then every place
startSelect.add(new Option("My current location", "current"));
[...PLACES]
  .sort((a, b) => a.name.localeCompare(b.name))
  .forEach((p) => startSelect.add(new Option(p.name, p.id)));
startSelect.value = "current";

function formatDistance(m) {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`;
}

function formatTime(m) {
  const minutes = Math.max(1, Math.round(m / WALKING_SPEED_M_PER_S / 60));
  return `${minutes} min`;
}

const OUTSIDE_NODES = new Set(PLACES.filter((p) => !p.inside).map((p) => p.node));

// Walkway node (inside the campus) closest to a GPS position
function nearestNode(pos) {
  let best = null;
  let bestDist = Infinity;
  Object.values(NODES).forEach((n) => {
    if (GRAPH[n.id].length === 0) return; // skip nodes with no walkways
    if (OUTSIDE_NODES.has(n.id)) return;  // skip places outside the compound
    const d = haversine(pos, n);
    if (d < bestDist) {
      best = n;
      bestDist = d;
    }
  });
  return { node: best, distance: bestDist };
}

// ---------- 8. Guidance display (Step 5) ----------
function showBanner(text, arrived = false) {
  banner.textContent = text;
  banner.classList.toggle("arrived", arrived);
  banner.hidden = false;
}

function hideBanner() {
  banner.hidden = true;
}

// Full list of directions in the place card
function renderDirections(guide) {
  directionsList.innerHTML = "";
  let previous = 0;
  guide.steps.forEach((step) => {
    const li = document.createElement("li");
    li.className = `dir-${step.type}`;
    const gap = step.along - previous;
    const label = step.type === "start" ? "Start" : `After ${formatDistance(gap)}`;
    li.innerHTML = `<span class="dir-dist">${label}</span><span class="dir-text"></span>`;
    li.querySelector(".dir-text").textContent = step.text.replace(" now.", ".");
    directionsList.appendChild(li);
    previous = step.along;
  });
  directionsList.hidden = false;
}

// Live banner + voice: next instruction, from where the user is on the route.
// intro = sentence to say first (only when a route has just been drawn).
const EARLY_WARNING_M = 35; // say "In 30 metres, ..." once when this close

function updateGuidance(along, intro = "") {
  if (!activeGuide) return;
  const next = nextInstruction(activeGuide, along);
  if (!next) return;
  const remaining = activeGuide.total - along;
  const arrived = next.step.type === "arrive" && next.distance <= 10;
  showBanner(arrived ? next.text : `${next.text}  (${formatDistance(remaining)} to go)`, arrived);

  // Highlight the current step in the list
  const index = activeGuide.steps.indexOf(next.step);
  [...directionsList.children].forEach((li, i) => li.classList.toggle("current", i === index));

  // Voice (Step 6): each instruction is spoken at most twice -
  // once as an early warning ("In 30 metres, turn left") and once "now".
  const spoken = activeGuide.spoken[index] || (activeGuide.spoken[index] = { early: false, now: false });
  const isNow = next.text === next.step.text; // "Turn left now." / "You have arrived..."

  if (!isNow && next.step.noEarlyWarning) spoken.early = true;

  if (isNow && !spoken.now) {
    spoken.now = spoken.early = true;
    Voice.speak(intro ? `${intro} ${next.text}` : next.text);
  } else if (!isNow && !spoken.early && (intro || next.distance <= EARLY_WARNING_M)) {
    spoken.early = true;
    Voice.speak(intro ? `${intro} ${next.text}` : next.text, { interrupt: !!intro });
  } else if (intro) {
    Voice.speak(intro);
  }
}

// "2 min" is read aloud as "2 minimum", so say minutes in full
function speakableTime(m) {
  const minutes = Math.max(1, Math.round(m / WALKING_SPEED_M_PER_S / 60));
  return `about ${minutes} minute${minutes === 1 ? "" : "s"}`;
}

// ---------- 9. Showing a route ----------
function clearRoute() {
  routeLayer.clearLayers();
  routeInfo.hidden = true;
  activeGuide = null;
  directionsList.innerHTML = "";
  hideBanner();
  Voice.stop();
}

function showRouteMessage(distanceText, timeText, message) {
  routeInfo.hidden = false;
  document.getElementById("routeDistance").textContent = distanceText;
  document.getElementById("routeTime").textContent = timeText;
  document.getElementById("routeVia").textContent = message;
}

// Directions when starting outside the campus: walk to the gate (roads outside are
// not mapped), then the normal campus directions from the gate.
function buildOutsideInstructions(insidePoints, to, gatePlace, outsideLeg) {
  const gateName = gatePlace.name;
  const walk = {
    along: 0,
    type: "start",
    text: `Walk to the ${gateName}, about ${speakableDistance(outsideLeg)} away.`,
    phrase: `walk to the ${gateName}`,
  };

  // Destination is the gate itself (or a place outside, like the Girls Hostel)
  if (insidePoints.length < 2 || gatePlace.id === to.id) {
    const floor = to.floor ? `, ${to.floor}` : "";
    return {
      points: insidePoints, cum: [0], total: outsideLeg, outsideLeg, gate: insidePoints[0],
      steps: [
        { ...walk, text: `Walk to the ${to.name}, about ${speakableDistance(outsideLeg)} away.` },
        { along: outsideLeg, type: "arrive", text: `You have arrived at ${to.name}${floor}.`, phrase: `you arrive at ${to.name}`, noEarlyWarning: true },
      ],
    };
  }

  const inside = buildInstructions(insidePoints, to, PLACES, gatePlace);
  const head = inside.steps[0]; // "Head east."
  inside.steps.forEach((s) => (s.along += outsideLeg));
  inside.steps[0] = {
    along: outsideLeg,
    type: "turn",
    text: `Enter through the ${gateName} and ${head.phrase}.`,
    phrase: `enter through the ${gateName}`,
    noEarlyWarning: true, // "Walk to the Front Gate, about 700 metres away" already says it
  };
  inside.steps.unshift(walk);
  inside.total += outsideLeg;
  inside.outsideLeg = outsideLeg;
  inside.gate = insidePoints[0];
  return inside;
}

function showRoute({ keepView = false, rerouted = false, entered = false } = {}) {
  const to = PLACES.find((p) => p.id === selectedId);
  if (!to) return;
  routeLayer.clearLayers();
  activeGuide = null;
  directionsList.innerHTML = "";
  directionsList.hidden = true;
  hideBanner();

  // Work out where the route starts
  const live = startSelect.value === "current";
  let startNodeId, fromLabel, startPlace = null;
  let prefix = [];   // extra point before the first node (user's position)
  let extraDist = 0; // distance from the user to that first node
  let outsideLeg = 0; // metres to walk outside the campus to reach the gate
  let gatePlace = null;

  if (live) {
    if (!userPos) {
      showRouteMessage("–", "–", "Waiting for your location… Allow location access, or choose a starting place.");
      return;
    }
    prefix = [[userPos.lat, userPos.lng]];

    if (isOnCampus(userPos)) {
      // Inside the campus: start from the nearest walkway point
      const near = nearestNode(userPos);
      startNodeId = near.node.id;
      fromLabel = "your location";
      extraDist = near.distance;
    } else {
      // Outside: enter by the destination's gate (Front Gate for most places)
      const gateId = to.gate || "N001";
      gatePlace = PLACES.find((p) => p.node === gateId);
      outsideLeg = haversine(userPos, NODES[gateId]);
      if (outsideLeg > MAX_DISTANCE_FROM_CAMPUS_M) {
        showRouteMessage("–", "–",
          `You are about ${formatDistance(outsideLeg)} from campus. Choose a starting place, or turn on test mode.`);
        return;
      }
      startNodeId = gateId;
      fromLabel = "your location (outside the campus)";
      extraDist = outsideLeg;
    }
  } else {
    startPlace = PLACES.find((p) => p.id === startSelect.value);
    if (startPlace.id === to.id) {
      showRouteMessage("0 m", "0 min", "You are already at this place.");
      return;
    }
    startNodeId = startPlace.node;
    fromLabel = startPlace.name;
  }

  const result = aStar(GRAPH, NODES, startNodeId, to.node);
  if (!result) {
    showRouteMessage("–", "–", "No walkway connects these places yet. Draw one in the Walkway Editor (editor.html).");
    return;
  }

  const total = extraDist + result.distance;
  const latlngs = [...prefix, ...result.path.map((id) => [NODES[id].lat, NODES[id].lng])];

  // Arrived (or the same building)?
  if (total < 15) {
    const floor = to.floor ? ", " + to.floor : "";
    const message = live
      ? `You have arrived at ${to.name}${floor}.`
      : `${to.name} is in the same building as ${fromLabel}${floor}.`;
    showRouteMessage(formatDistance(total), "0 min", message);
    if (live) {
      showBanner(message, true);
      Voice.speak(message);
    }
    return;
  }

  // Route line: white outline underneath, blue on top.
  // Outside the campus the roads are not mapped, so that part is a dashed guide line.
  const insideLine = outsideLeg > 0 ? latlngs.slice(1) : latlngs;
  if (outsideLeg > 0) {
    L.polyline(latlngs.slice(0, 2), { color: "#1a73e8", weight: 4, opacity: 0.9, dashArray: "8 8" })
      .bindTooltip(`Road to the ${gatePlace.name} (not mapped)`)
      .addTo(routeLayer);
  }
  if (insideLine.length > 1) {
    L.polyline(insideLine, { color: "#ffffff", weight: 9, opacity: 0.9 }).addTo(routeLayer);
    L.polyline(insideLine, { color: "#1a73e8", weight: 5, opacity: 1 }).addTo(routeLayer);
  }

  // Start marker only for a chosen place (the blue dot already shows the user)
  if (!live) {
    L.circleMarker(latlngs[0], { radius: 9, color: "#fff", weight: 3, fillColor: "#3B6D11", fillOpacity: 1 })
      .bindTooltip(`Start: ${fromLabel}`)
      .addTo(routeLayer);
  }
  L.circleMarker(latlngs[latlngs.length - 1], { radius: 10, color: "#fff", weight: 3, fillColor: "#E24B4A", fillOpacity: 1 })
    .bindTooltip(`Destination: ${to.name}`)
    .addTo(routeLayer);

  // Directions (Step 5)
  const points = latlngs.map(([lat, lng]) => ({ lat, lng }));
  activeGuide = outsideLeg > 0
    ? buildOutsideInstructions(points.slice(1), to, gatePlace, outsideLeg)
    : buildInstructions(points, to, PLACES, startPlace);
  activeGuide.spoken = {}; // which instructions have been read aloud (Step 6)
  activeGuide.summary = `Route to ${to.name}. ${speakableDistance(total)}, ${speakableTime(total)}.`;
  showRouteMessage(formatDistance(total), formatTime(total), `From ${fromLabel}:`);
  renderDirections(activeGuide);
  if (live) {
    const head = activeGuide.steps[0].text; // "Head east." / "Walk to the Front Gate..."
    let intro = `${activeGuide.summary} ${head}`;
    if (entered) intro = `You are now inside the campus. ${head}`;
    else if (rerouted) intro = `Recalculating. ${head}`;
    updateGuidance(0, intro);
  }

  if (!keepView) map.fitBounds(L.latLngBounds(latlngs), { padding: [60, 60], maxZoom: 19 });
}

document.getElementById("navigateBtn").addEventListener("click", () => showRoute());
document.getElementById("clearRoute").addEventListener("click", clearRoute);

// Read the whole list of directions aloud (handy when starting from a chosen place)
document.getElementById("readDirections").addEventListener("click", () => {
  if (!activeGuide) return;
  if (Voice.isMuted()) {
    setLocStatus("Voice is muted. Tap the speaker button on the map to turn it on.", true);
    return;
  }
  const steps = activeGuide.steps.map((s) => s.text.replace(" now.", "."));
  Voice.speak(`${activeGuide.summary} ${steps.join(" ")}`);
});

// ---------- 10. Voice on/off button (Step 6) ----------
const VoiceControl = L.Control.extend({
  options: { position: "topright" },
  onAdd() {
    const btn = L.DomUtil.create("button", "locate-btn voice-btn");
    L.DomEvent.disableClickPropagation(btn);
    const refresh = () => {
      const muted = Voice.isMuted();
      btn.innerHTML = muted ? "&#128263;" : "&#128266;"; // speaker off / on
      btn.title = muted ? "Voice is off. Tap to turn it on" : "Voice is on. Tap to mute";
      btn.setAttribute("aria-label", btn.title);
    };
    btn.addEventListener("click", () => {
      Voice.setMuted(!Voice.isMuted());
      refresh();
      if (!Voice.isMuted()) Voice.speak("Voice guidance on.");
    });
    refresh();
    return btn;
  },
});
if (Voice.supported) new VoiceControl().addTo(map);
startSelect.addEventListener("change", () => {
  if (!routeInfo.hidden) showRoute(); // update the route if one is showing
});

renderResults();
startGps();
