// Campus Navigation System - Walkway Editor.
// Draw the real roads on the satellite map. The result is downloaded as
// js/walkways.js, which the main app uses instead of the draft straight lines.

const SAVE_KEY = "campusNavWalkwaysDraft";
const ENTRANCES = Object.fromEntries(Object.values(NODES).filter((n) => n.place).map((n) => [n.id, n]));
const DRAFT_IDS = new Set(DRAFT_EDGES.map(([id]) => id));

// ---------- State ----------
// junctions: { id: {id, lat, lng} }   edges: [{ id, from, to, draft }]
let state = loadInitialState();
let selected = null;   // node id the current line continues from
let mode = "draw";     // "draw" or "delete"
const undoStack = [];

function loadInitialState() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved && saved.edges) {
      setTimeout(() => showMsg("Restored your unsaved work from last time."), 0);
      return saved;
    }
  } catch (e) {
    /* nothing saved */
  }
  return stateFromFiles();
}

function stateFromFiles() {
  if (HAS_WALKWAYS) {
    return {
      junctions: Object.fromEntries(WALKWAYS.nodes.map((n) => [n.id, { id: n.id, lat: n.lat, lng: n.lng }])),
      edges: WALKWAYS.edges.map(([id, from, to]) => ({ id, from, to, draft: false })),
    };
  }
  return {
    junctions: {},
    edges: DRAFT_EDGES.map(([id, from, to]) => ({ id, from, to, draft: true })),
  };
}

const node = (id) => ENTRANCES[id] || state.junctions[id];
const placeName = (id) => {
  const n = ENTRANCES[id];
  return n ? PLACES.find((p) => p.id === n.place).name : `point ${id}`;
};

function nextId(prefix, ids, minimum) {
  const nums = ids.map((id) => parseInt(id.slice(1), 10)).filter((n) => !isNaN(n));
  const next = Math.max(minimum - 1, ...nums) + 1;
  return prefix + String(next).padStart(3, "0");
}
const newNodeId = () => nextId("N", [...Object.keys(ENTRANCES), ...Object.keys(state.junctions)], 28);
const newEdgeId = () => nextId("E", [...state.edges.map((e) => e.id), ...DRAFT_IDS], 1);

function change(fn) {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 200) undoStack.shift();
  fn();
  save();
  render();
}

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    /* storage full or blocked: work continues, only the auto-save is lost */
  }
}

function edgeExists(a, b) {
  return state.edges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
}

function addEdge(a, b) {
  if (a === b || edgeExists(a, b)) return;
  state.edges.push({ id: newEdgeId(), from: a, to: b, draft: false });
}

// ---------- Map ----------
const map = L.map("map", { zoomControl: false }).setView(CAMPUS.center, 18);
L.control.zoom({ position: "topright" }).addTo(map);
L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: 21, maxNativeZoom: 19, attribution: "Imagery &copy; Esri",
}).addTo(map);

const edgeLayer = L.layerGroup().addTo(map);
const nodeLayer = L.layerGroup().addTo(map);
const preview = L.polyline([], { color: "#1a73e8", weight: 2, dashArray: "4 6", interactive: false }).addTo(map);

function render() {
  edgeLayer.clearLayers();
  nodeLayer.clearLayers();

  state.edges.forEach((e) => {
    const a = node(e.from), b = node(e.to);
    if (!a || !b) return;
    // Wide invisible line underneath makes edges easy to click
    const hit = L.polyline([[a.lat, a.lng], [b.lat, b.lng]], { weight: 14, opacity: 0, bubblingMouseEvents: false });
    const line = L.polyline([[a.lat, a.lng], [b.lat, b.lng]], e.draft
      ? { color: "#E24B4A", weight: 3, dashArray: "6 6", interactive: false }
      : { color: "#f5c542", weight: 4, interactive: false });
    hit.on("click", (ev) => onEdgeClick(e, ev.latlng));
    hit.bindTooltip(e.draft ? `${e.id} (draft straight line)` : e.id, { sticky: true });
    hit.addTo(edgeLayer);
    line.addTo(edgeLayer);
  });

  Object.values(state.junctions).forEach((n) => {
    L.circleMarker([n.lat, n.lng], {
      radius: n.id === selected ? 8 : 5, color: n.id === selected ? "#1a73e8" : "#BA7517",
      weight: 3, fillColor: "#fff", fillOpacity: 1, bubblingMouseEvents: false,
    }).bindTooltip(n.id).on("click", () => onNodeClick(n.id)).addTo(nodeLayer);
  });

  Object.values(ENTRANCES).forEach((n) => {
    const place = PLACES.find((p) => p.id === n.place);
    L.circleMarker([n.lat, n.lng], {
      radius: n.id === selected ? 11 : 8, color: n.id === selected ? "#1a73e8" : "#fff",
      weight: 3, fillColor: CATEGORY_COLORS[place.category], fillOpacity: 1, bubblingMouseEvents: false,
    }).bindTooltip(place.name).on("click", () => onNodeClick(n.id)).addTo(nodeLayer);
  });

  if (!selected) preview.setLatLngs([]);
  const drafts = state.edges.filter((e) => e.draft).length;
  document.getElementById("stats").textContent =
    `${Object.keys(state.junctions).length} road points · ${state.edges.length - drafts} walkways drawn` +
    (drafts ? ` · ${drafts} draft lines left (red)` : "");
}

// ---------- Clicks ----------
map.on("click", (e) => {
  if (mode !== "draw") return;
  change(() => {
    const id = newNodeId();
    state.junctions[id] = { id, lat: e.latlng.lat, lng: e.latlng.lng };
    if (selected) addEdge(selected, id);
    selected = id;
  });
  showMsg("Keep clicking along the road. Finish on a place dot or press Esc.");
});

map.on("mousemove", (e) => {
  if (mode === "draw" && selected && node(selected)) {
    const s = node(selected);
    preview.setLatLngs([[s.lat, s.lng], e.latlng]);
  }
});

function onNodeClick(id) {
  if (mode === "delete") {
    if (ENTRANCES[id]) {
      showMsg("Place dots cannot be deleted here. Edit places in js/data.js.", true);
      return;
    }
    change(() => {
      delete state.junctions[id];
      state.edges = state.edges.filter((e) => e.from !== id && e.to !== id);
      if (selected === id) selected = null;
    });
    return;
  }

  if (selected === id) {
    finishLine();
    return;
  }

  // Reaching a building's dot ends the line, so clicking dot after dot
  // never draws straight lines across the buildings.
  if (selected && ENTRANCES[id]) {
    change(() => {
      addEdge(selected, id);
      selected = null;
    });
    showMsg(`Road joined to ${placeName(id)}. Line finished. Click a dot or a yellow road to start the next one.`);
    return;
  }

  change(() => {
    if (selected) addEdge(selected, id);
    selected = id;
  });
  showMsg(ENTRANCES[id]
    ? `Starting at ${placeName(id)}. Now click on the ROAD (not on another dot), one click at each bend.`
    : "Joined. Keep clicking along the road, or press Esc to stop.");
}

// Clicking on a walkway in draw mode adds a point on it (to join roads at a junction)
function onEdgeClick(edge, latlng) {
  if (mode === "delete") {
    change(() => (state.edges = state.edges.filter((e) => e !== edge)));
    return;
  }
  const a = node(edge.from), b = node(edge.to);
  const t = projectT(a, b, latlng);
  const point = { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };

  // Clicked right next to an end of the walkway: use that point instead of a duplicate
  if (haversine(point, a) < 4) return onNodeClick(edge.from);
  if (haversine(point, b) < 4) return onNodeClick(edge.to);

  change(() => {
    const id = newNodeId();
    state.junctions[id] = { id, ...point };
    state.edges = state.edges.filter((e) => e !== edge);
    addEdge(edge.from, id);
    addEdge(id, edge.to);
    if (selected) addEdge(selected, id);
    selected = id;
  });
  showMsg("Junction added on that walkway. Continue along the new road, or press Esc.");
}

// Position (0..1) of the closest point on segment a-b
function projectT(a, b, p) {
  const k = Math.cos((a.lat * Math.PI) / 180);
  const ax = a.lng * k, ay = a.lat, bx = b.lng * k, by = b.lat, px = p.lng * k, py = p.lat;
  const len2 = (bx - ax) ** 2 + (by - ay) ** 2;
  if (len2 === 0) return 0;
  return Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / len2));
}

function finishLine() {
  selected = null;
  render();
  showMsg("Line finished. Click a place dot or any point to start the next road.");
}

// ---------- Buttons and keys ----------
function setMode(m) {
  mode = m;
  selected = null;
  document.getElementById("modeDraw").classList.toggle("active", m === "draw");
  document.getElementById("modeDelete").classList.toggle("active", m === "delete");
  document.getElementById("map").classList.toggle("delete-mode", m === "delete");
  showMsg(m === "delete" ? "Delete mode: click a road point or a walkway to remove it." : "Draw mode.");
  render();
}
document.getElementById("modeDraw").addEventListener("click", () => setMode("draw"));
document.getElementById("modeDelete").addEventListener("click", () => setMode("delete"));
document.getElementById("finishLine").addEventListener("click", finishLine);

function undo() {
  if (!undoStack.length) return showMsg("Nothing to undo.");
  state = JSON.parse(undoStack.pop());
  if (selected && !node(selected)) selected = null;
  save();
  render();
}
document.getElementById("undo").addEventListener("click", undo);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") finishLine();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undo();
  }
});

document.getElementById("clearDraft").addEventListener("click", () => {
  const n = state.edges.filter((e) => e.draft).length;
  if (!n) return showMsg("There are no draft lines left.");
  change(() => (state.edges = state.edges.filter((e) => !e.draft)));
  showMsg(`Removed ${n} draft straight lines. Undo brings them back.`);
});

// Which places can be reached from the Front Gate?
document.getElementById("check").addEventListener("click", () => {
  const adj = {};
  [...state.edges, ...SAME_SPOT_LINKS.map(([from, to]) => ({ from, to }))].forEach((e) => {
    (adj[e.from] = adj[e.from] || []).push(e.to);
    (adj[e.to] = adj[e.to] || []).push(e.from);
  });
  const seen = new Set(["N001"]);
  const queue = ["N001"];
  while (queue.length) {
    (adj[queue.shift()] || []).forEach((n) => {
      if (!seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
    });
  }
  const missing = PLACES.filter((p) => !seen.has(p.node)).map((p) => p.name);
  showMsg(missing.length
    ? `Not connected to the Front Gate yet: ${missing.join(", ")}.`
    : "All places are connected to the Front Gate. Ready to download!", missing.length > 0);
});

document.getElementById("download").addEventListener("click", () => {
  if (!state.edges.length) return showMsg("Draw some walkways first.", true);
  const used = new Set(state.edges.flatMap((e) => [e.from, e.to]));
  const nodes = Object.values(state.junctions)
    .filter((n) => used.has(n.id))
    .map((n) => `    { id: "${n.id}", lat: ${n.lat.toFixed(7)}, lng: ${n.lng.toFixed(7)}, type: "Junction" },`);
  const edges = state.edges.map((e) => `    ["${e.id}", "${e.from}", "${e.to}"],`);
  const file = `// Campus Navigation System - real walkways.
// Made with editor.html on ${new Date().toLocaleString()}.
// Replace js/walkways.js with this file.
const WALKWAYS = {
  nodes: [
${nodes.join("\n")}
  ],
  edges: [
${edges.join("\n")}
  ],
};
`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([file], { type: "text/javascript" }));
  link.download = "walkways.js";
  link.click();
  URL.revokeObjectURL(link.href);
  showMsg("Downloaded walkways.js. Put it in the js folder (replace the old one) and reload the app.");
});

document.getElementById("resetAll").addEventListener("click", () => {
  if (!window.confirm("Throw away the drawing on this page and start again from js/walkways.js?")) return;
  change(() => {
    state = stateFromFiles();
    selected = null;
  });
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {
    /* ignore */
  }
  showMsg("Started again from the saved file.");
});

function showMsg(text, warn = false) {
  const el = document.getElementById("msg");
  el.textContent = text;
  el.classList.toggle("warn", warn);
}

render();
