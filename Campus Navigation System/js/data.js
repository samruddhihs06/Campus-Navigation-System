// Campus Navigation System - campus data
// Source: "Campus Navigation System – Data Collection Sheet" (Places, Nodes, Edges tabs).
// Edit this file (or re-export from the sheet) when campus data changes.

const CAMPUS = {
  name: "Malnad College of Engineering, Hassan",
  center: [13.0235, 76.1030],
  zoom: 17,
};

// Each place: id, name, category, lat, lng, entrance node, floor, visitor access,
// inside  (true = inside the campus compound),
// gate    (gate to enter by when coming from outside: N001 Front Gate, N002 Back Gate;
//          most people use the Front Gate, so only places near the back use N002),
// announce (speak it when passing on a route), keywords (used by search).
const PLACES = [
  { id: "P01", name: "Front Gate", category: "Gate", lat: 13.024119047085689, lng: 76.10146941677702, node: "N001", floor: "", access: "Public", inside: true, gate: "N001", announce: true, keywords: "front gate, main gate, entrance" },
  { id: "P02", name: "Back Gate", category: "Gate", lat: 13.021844365181805, lng: 76.10459591105628, node: "N002", floor: "", access: "Public", inside: true, gate: "N002", announce: true, keywords: "back gate, rear gate" },
  { id: "P03", name: "Administrative Office (Admissions)", category: "Administration", lat: 13.023563086045298, lng: 76.10246255987381, node: "N003", floor: "Ground Floor", access: "Public", inside: true, gate: "N001", announce: true, keywords: "office, office room, admission, admin, fees" },
  { id: "P04", name: "Principal's Chamber", category: "Administration", lat: 13.023563086045298, lng: 76.10246255987381, node: "N004", floor: "1st floor", access: "Public", inside: true, gate: "N001", announce: true, keywords: "principal, principal office, chamber" },
  { id: "P05", name: "CSE Department", category: "Academic Department", lat: 13.023245580116201, lng: 76.10267847763365, node: "N005", floor: "2nd floor", access: "Students & Staff", inside: true, gate: "N001", announce: true, keywords: "CSE, computer science, CS" },
  { id: "P06", name: "ISE Department", category: "Academic Department", lat: 13.021997207649713, lng: 76.10447329023964, node: "N006", floor: "Ground Floor", access: "Students & Staff", inside: true, gate: "N002", announce: true, keywords: "ISE, information science, IS" },
  { id: "P07", name: "EEE Department", category: "Academic Department", lat: 13.022821911601996, lng: 76.10297466846067, node: "N007", floor: "1st floor", access: "Students & Staff", inside: true, gate: "N001", announce: true, keywords: "EEE, electrical, electrical and electronics" },
  { id: "P08", name: "ECE Department", category: "Academic Department", lat: 13.022221849396892, lng: 76.10414832823844, node: "N008", floor: "2nd floor", access: "Students & Staff", inside: true, gate: "N002", announce: true, keywords: "ECE, electronics, communication, EC" },
  { id: "P09", name: "Civil Engineering Department", category: "Academic Department", lat: 13.023531053553425, lng: 76.10356718173084, node: "N009", floor: "1st floor", access: "Students & Staff", inside: true, gate: "N001", announce: true, keywords: "civil, CV" },
  { id: "P10", name: "Mechanical Engineering Department", category: "Academic Department", lat: 13.02406547627582, lng: 76.10252425068302, node: "N010", floor: "1st floor", access: "Students & Staff", inside: true, gate: "N001", announce: true, keywords: "mechanical, mech, ME" },
  { id: "P11", name: "AI & ML Department", category: "Academic Department", lat: 13.024181764121874, lng: 76.10312137749877, node: "N011", floor: "2nd floor", access: "Students & Staff", inside: true, gate: "N001", announce: true, keywords: "AI, ML, AIML, artificial intelligence, machine learning" },
  { id: "P12", name: "Robotics Department", category: "Academic Department", lat: 13.023522581193712, lng: 76.1031854151412, node: "N012", floor: "Ground Floor", access: "Students & Staff", inside: true, gate: "N001", announce: true, keywords: "robotics" },
  { id: "P13", name: "Library", category: "Facility", lat: 13.025406702940987, lng: 76.102445125514, node: "N013", floor: "1st floor", access: "Students & Staff", inside: true, gate: "N001", announce: true, keywords: "library, books, reading room" },
  { id: "P14", name: "Canteen", category: "Facility", lat: 13.022719342553417, lng: 76.10177639158282, node: "N014", floor: "1st floor", access: "Public", inside: true, gate: "N001", announce: true, keywords: "canteen, food, cafeteria, snacks" },
  { id: "P15", name: "Auditorium", category: "Facility", lat: 13.024237294808962, lng: 76.1035056039527, node: "N015", floor: "1st floor", access: "Public", inside: true, gate: "N001", announce: true, keywords: "auditorium, hall, seminar, events" },
  { id: "P16", name: "Amphitheatre", category: "Facility", lat: 13.024996740257118, lng: 76.10239883795315, node: "N016", floor: "1st floor", access: "Public", inside: true, gate: "N001", announce: true, keywords: "amphitheatre, open air theatre, stage" },
  { id: "P17", name: "Mechanical Workshops", category: "Facility", lat: 13.021704429334564, lng: 76.10470622774004, node: "N017", floor: "Ground Floor", access: "Students & Staff", inside: true, gate: "N002", announce: true, keywords: "workshop, mechanical workshop" },
  { id: "P19", name: "Sports Office", category: "Sports", lat: 13.022705153055531, lng: 76.10201459306938, node: "N019", floor: "Ground Floor", access: "Students & Staff", inside: true, gate: "N001", announce: true, keywords: "sports office, physical director, PED" },
  { id: "P20", name: "Basketball Court", category: "Sports", lat: 13.023077027427828, lng: 76.1011589787207, node: "N020", floor: "Ground Floor", access: "Students & Staff", inside: true, gate: "N001", announce: true, keywords: "basketball, court" },
  { id: "P21", name: "Volleyball Court", category: "Sports", lat: 13.023710868693543, lng: 76.10453597574708, node: "N021", floor: "Ground Floor", access: "Students & Staff", inside: true, gate: "N002", announce: true, keywords: "volleyball, court" },
  { id: "P23", name: "Boys Hostel", category: "Hostel", lat: 13.025409969435517, lng: 76.10320754342646, node: "N023", floor: "1st floor", access: "Restricted", inside: true, gate: "N001", announce: true, keywords: "boys hostel, hostel" },
  { id: "P24", name: "Girls Hostel", category: "Hostel", lat: 13.018276494048834, lng: 76.10820785161506, node: "N024", floor: "2nd floor", access: "Restricted", inside: false, gate: "N024", announce: true, keywords: "girls hostel, ladies hostel" },
  { id: "P25", name: "Boys Parking", category: "Parking", lat: 13.023200134999978, lng: 76.10173464469737, node: "N025", floor: "Ground Floor", access: "Public", inside: true, gate: "N001", announce: true, keywords: "boys parking, bike parking, parking" },
  { id: "P26", name: "Girls Parking", category: "Parking", lat: 13.023928609338796, lng: 76.10219568012499, node: "N026", floor: "Ground Floor", access: "Public", inside: true, gate: "N001", announce: true, keywords: "girls parking, parking" },
  { id: "P27", name: "College Temple", category: "Other", lat: 13.021842277456145, lng: 76.10530938952368, node: "N027", floor: "Ground Floor", access: "Public", inside: false, gate: "N027", announce: true, keywords: "temple" },
];

// Walkway points. Entrance nodes share their place's coordinates.
// Junction / turn nodes (N028 onwards) come from js/walkways.js (made with editor.html).
const NODES = Object.fromEntries(
  PLACES.map((p) => [p.node, { id: p.node, lat: p.lat, lng: p.lng, type: "Entrance", place: p.id }])
);

// Draft connections: straight lines between entrances (from the data sheet).
// Used only until real walkways are drawn in editor.html and saved to js/walkways.js.
// E033 (Workshops - Temple) removed: the Temple is outside the wall, reached via the Back Gate.
const DRAFT_EDGES = [
  ["E001", "N001", "N025"], ["E002", "N001", "N026"], ["E003", "N002", "N006"],
  ["E004", "N002", "N008"], ["E005", "N002", "N017"], ["E006", "N002", "N027"],
  ["E007", "N003", "N004"], ["E008", "N003", "N005"], ["E009", "N003", "N010"],
  ["E010", "N003", "N025"], ["E011", "N003", "N026"], ["E012", "N004", "N005"],
  ["E013", "N005", "N007"], ["E014", "N005", "N012"], ["E015", "N006", "N008"],
  ["E016", "N006", "N017"], ["E017", "N007", "N008"], ["E018", "N007", "N012"],
  ["E019", "N009", "N012"], ["E020", "N009", "N015"], ["E021", "N009", "N021"],
  ["E022", "N010", "N011"], ["E023", "N010", "N016"], ["E024", "N010", "N026"],
  ["E025", "N011", "N015"], ["E026", "N013", "N016"], ["E027", "N013", "N023"],
  ["E028", "N014", "N019"], ["E029", "N014", "N020"], ["E030", "N014", "N025"],
  ["E031", "N015", "N021"], ["E032", "N016", "N023"],
  ["E034", "N019", "N025"], ["E035", "N020", "N025"], ["E036", "N024", "N027"],
];

// Real walkways drawn in the editor (js/walkways.js) replace the draft ones.
const HAS_WALKWAYS = typeof WALKWAYS !== "undefined" && WALKWAYS.edges.length > 0;
if (HAS_WALKWAYS) {
  WALKWAYS.nodes.forEach((n) => (NODES[n.id] = { id: n.id, lat: n.lat, lng: n.lng, type: n.type || "Junction" }));
}
const EDGES = (HAS_WALKWAYS ? WALKWAYS.edges : DRAFT_EDGES)
  .map(([id, from, to]) => ({ id, from, to, twoWay: true }));

// Places at the same spot (e.g. the Office and the Principal's Chamber in one
// building) are joined automatically: their dots overlap, so only one can be clicked.
const SAME_SPOT_LINKS = [];
PLACES.forEach((a, i) => PLACES.slice(i + 1).forEach((b) => {
  if (Math.abs(a.lat - b.lat) < 1e-5 && Math.abs(a.lng - b.lng) < 1e-5) SAME_SPOT_LINKS.push([a.node, b.node]);
}));
SAME_SPOT_LINKS.forEach(([from, to], i) => EDGES.push({ id: `S${String(i + 1).padStart(3, "0")}`, from, to, twoWay: true }));

// Marker colour for each category.
const CATEGORY_COLORS = {
  "Gate": "#5F5E5A",
  "Administration": "#534AB7",
  "Academic Department": "#185FA5",
  "Facility": "#0F6E56",
  "Sports": "#3B6D11",
  "Hostel": "#BA7517",
  "Parking": "#854F0B",
  "Other": "#993556",
};
