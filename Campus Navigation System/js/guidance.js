// Campus Navigation System - Step 5: guidance engine.
// Turns a route (list of GPS points) into directions:
//   - turns:      "Turn left", "Turn slightly right", ...
//   - landmarks:  "The Canteen is on your right"
//   - arrival:    "You have arrived at CSE Department, 2nd floor"
// and works out where the user is along the route while they walk.

const LANDMARK_RANGE_M = 40;  // announce places within this distance of the route
const ON_ROUTE_M = 4;         // closer than this = the route passes right by it
const MIN_SEGMENT_M = 3;      // ignore tiny wiggles in the route
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

// Convert lat/lng to flat x/y metres around an origin (accurate enough for a campus).
function toXY(origin, p) {
  const metresPerDegLat = 110540;
  const metresPerDegLng = 111320 * Math.cos((origin.lat * Math.PI) / 180);
  return { x: (p.lng - origin.lng) * metresPerDegLng, y: (p.lat - origin.lat) * metresPerDegLat };
}

// Compass bearing from a to b in degrees (0 = north, 90 = east).
function bearing(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// Change of direction from bearing1 to bearing2, in -180..180 (positive = right).
function turnAngle(b1, b2) {
  let d = b2 - b1;
  while (d > 180) d -= 360;
  while (d <= -180) d += 360;
  return d;
}

// Remove points that are almost on top of each other.
function simplify(points) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (haversine(out[out.length - 1], points[i]) >= MIN_SEGMENT_M) out.push(points[i]);
  }
  if (out.length === 1 && points.length > 1) out.push(points[points.length - 1]);
  return out;
}

// Distance walked from the start to each point.
function cumulative(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + haversine(points[i - 1], points[i]));
  return cum;
}

// Project a point onto the route.
// Returns: along  = metres from the route start to the closest point on the route
//          offset = how far the point is from the route (metres)
//          side   = "left" or "right" of the walking direction (cross product test)
function projectOntoRoute(points, p, cum = cumulative(points)) {
  const origin = points[0];
  const P = toXY(origin, p);
  let best = { along: 0, offset: Infinity, side: "right" };

  for (let i = 0; i < points.length - 1; i++) {
    const A = toXY(origin, points[i]);
    const B = toXY(origin, points[i + 1]);
    const ABx = B.x - A.x, ABy = B.y - A.y;
    const APx = P.x - A.x, APy = P.y - A.y;
    const len2 = ABx * ABx + ABy * ABy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (APx * ABx + APy * ABy) / len2));
    const cx = A.x + t * ABx, cy = A.y + t * ABy;
    const offset = Math.hypot(P.x - cx, P.y - cy);

    if (offset < best.offset) {
      const segLen = cum[i + 1] - cum[i];
      const cross = ABx * APy - ABy * APx; // > 0: point is to the left
      best = { along: cum[i] + t * segLen, offset, side: cross > 0 ? "left" : "right" };
    }
  }
  return best;
}

function joinNames(names) {
  return names.length <= 1 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
}

// Build the full list of instructions for a route.
//   points:      [{lat, lng}, ...] from start to destination
//   destination: place object
//   places:      all places (for landmarks)
//   startPlace:  place object when starting from a chosen place, else null
function buildInstructions(rawPoints, destination, places, startPlace) {
  const points = simplify(rawPoints);
  const cum = cumulative(points);
  const total = cum[cum.length - 1];
  const steps = [];

  // 1. Start
  const heading = COMPASS[Math.round(bearing(points[0], points[1]) / 45) % 8];
  steps.push({
    along: 0,
    type: "start",
    text: `Head ${heading}.`,
    phrase: `head ${heading}`,
  });

  // 2. Turns at each corner of the route
  for (let i = 1; i < points.length - 1; i++) {
    const angle = turnAngle(bearing(points[i - 1], points[i]), bearing(points[i], points[i + 1]));
    const abs = Math.abs(angle);
    if (abs < 25) continue; // basically straight on
    const dir = angle > 0 ? "right" : "left";
    let action;
    if (abs < 60) action = `turn slightly ${dir}`;
    else if (abs < 150) action = `turn ${dir}`;
    else action = "turn around";
    steps.push({
      along: cum[i],
      type: "turn",
      text: action.charAt(0).toUpperCase() + action.slice(1) + " now.",
      phrase: action,
    });
  }

  // 3. Landmarks: places close to the route, with the side they are on
  const found = [];
  places.forEach((place) => {
    if (!place.announce || place.id === destination.id) return;
    if (startPlace && place.id === startPlace.id) return;
    if (haversine(place, destination) < 5) return; // same building as the destination
    if (startPlace && haversine(place, startPlace) < 5) return; // same building as the start

    const pr = projectOntoRoute(points, place, cum);
    if (pr.offset > LANDMARK_RANGE_M) return;
    if (pr.along < 5 || pr.along > total - 5) return; // right at the start or the end
    found.push({ name: place.name, along: pr.along, side: pr.offset < ON_ROUTE_M ? "on" : pr.side });
  });

  // Group places at the same spot and on the same side (e.g. Office + Principal)
  found.sort((a, b) => a.along - b.along);
  const groups = [];
  found.forEach((f) => {
    const g = groups.find((x) => x.side === f.side && Math.abs(x.along - f.along) < 5);
    if (g) g.names.push(f.name);
    else groups.push({ along: f.along, side: f.side, names: [f.name] });
  });

  groups.forEach((g) => {
    const names = joinNames(g.names.map((n) => "the " + n));
    const plural = g.names.length > 1;

    // A turn at the same spot? Say both together: "Turn left at the Canteen."
    const turnHere = steps.find((s) => s.type === "turn" && Math.abs(s.along - g.along) < 6);
    if (turnHere && g.side === "on") {
      turnHere.phrase += ` at ${names}`;
      turnHere.text = capitalise(turnHere.phrase) + " now.";
      return;
    }

    if (g.side === "on") {
      steps.push({ along: g.along, type: "landmark", text: `You are passing ${names}.`, phrase: `you pass ${names}` });
    } else {
      const verb = plural ? "are" : "is";
      steps.push({
        along: g.along,
        type: "landmark",
        text: `${capitalise(names)} ${verb} on your ${g.side}.`,
        phrase: `${names} ${verb} on your ${g.side}`,
      });
    }
  });

  // 4. Arrival
  const floor = destination.floor ? `, ${destination.floor}` : "";
  steps.push({
    along: total,
    type: "arrive",
    text: `You have arrived at ${destination.name}${floor}.`,
    phrase: `you arrive at ${destination.name}`,
  });

  steps.sort((a, b) => a.along - b.along || (a.type === "turn" ? -1 : 1));
  return { points, cum, total, steps };
}

function capitalise(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Round a distance the way people say it: 7 m, 15 m, 40 m, 150 m
function speakableDistance(m) {
  if (m < 10) return `${Math.max(1, Math.round(m))} metres`;
  if (m < 100) return `${Math.round(m / 5) * 5} metres`;
  if (m < 1000) return `${Math.round(m / 10) * 10} metres`;
  return `${(m / 1000).toFixed(1)} kilometres`;
}

// What to tell the user at a given position along the route.
// Returns { step, distance, text } for the next instruction.
function nextInstruction(guide, along) {
  const NOW_M = 8; // within this distance, say it "now"
  const step = guide.steps.find((s) => s.type !== "start" && s.along > along - 2);
  if (!step) return null;
  const distance = Math.max(0, step.along - along);

  if (step.type === "arrive" && distance <= 10) {
    return { step, distance, text: step.text };
  }
  const text = distance <= NOW_M ? step.text : `In ${speakableDistance(distance)}, ${step.phrase}.`;
  return { step, distance, text };
}
