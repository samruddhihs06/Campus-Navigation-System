// Campus Navigation System - Step 3: shortest-path routing.
// Builds a graph from NODES and EDGES (data.js) and finds the shortest walking
// route between two nodes with the A* algorithm.

const EARTH_RADIUS_M = 6371000;

// Haversine formula: real distance in metres between two GPS points.
function haversine(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

// Graph as an adjacency list: node id -> [{ to, dist }].
function buildGraph(nodes, edges) {
  const graph = {};
  Object.keys(nodes).forEach((id) => (graph[id] = []));

  edges.forEach((edge) => {
    const a = nodes[edge.from];
    const b = nodes[edge.to];
    if (!a || !b) return; // ignore edges that point to missing nodes
    const dist = haversine(a, b);
    graph[edge.from].push({ to: edge.to, dist });
    if (edge.twoWay) graph[edge.to].push({ to: edge.from, dist });
  });

  return graph;
}

// A* search.
//   g(n) = distance walked from the start to n
//   h(n) = straight-line distance from n to the goal (never more than the real
//          walking distance, so A* always returns the shortest route)
//   f(n) = g(n) + h(n); the node with the smallest f is explored next.
// Returns { path: [node ids], distance: metres } or null if there is no route.
function aStar(graph, nodes, startId, goalId) {
  if (!graph[startId] || !graph[goalId]) return null;
  if (startId === goalId) return { path: [startId], distance: 0 };

  const goal = nodes[goalId];
  const openSet = new Set([startId]);
  const cameFrom = {};
  const g = { [startId]: 0 };
  const f = { [startId]: haversine(nodes[startId], goal) };

  while (openSet.size > 0) {
    // Pick the open node with the lowest f score
    let current = null;
    openSet.forEach((id) => {
      if (current === null || f[id] < f[current]) current = id;
    });

    if (current === goalId) {
      // Walk back through cameFrom to rebuild the path
      const path = [current];
      while (cameFrom[current]) {
        current = cameFrom[current];
        path.unshift(current);
      }
      return { path, distance: g[goalId] };
    }

    openSet.delete(current);

    graph[current].forEach(({ to, dist }) => {
      const tentative = g[current] + dist;
      if (g[to] === undefined || tentative < g[to]) {
        cameFrom[to] = current;
        g[to] = tentative;
        f[to] = tentative + haversine(nodes[to], goal);
        openSet.add(to);
      }
    });
  }

  return null; // goal cannot be reached
}

// ---------- Campus boundary ----------
// Until the real wall corners are collected, the boundary is drawn automatically
// around every place inside the compound (convex hull), pushed outwards by a margin.
const BOUNDARY_MARGIN_M = 30;

// Convex hull (Andrew's monotone chain algorithm). Points are {lat, lng}.
function convexHull(points) {
  const pts = [...points].sort((a, b) => a.lng - b.lng || a.lat - b.lat);
  const cross = (o, a, b) => (a.lng - o.lng) * (b.lat - o.lat) - (a.lat - o.lat) * (b.lng - o.lng);
  const half = (list) => {
    const out = [];
    list.forEach((p) => {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    });
    out.pop();
    return out;
  };
  return half(pts).concat(half([...pts].reverse()));
}

// Move every corner away from the centre by `metres`.
function expandPolygon(polygon, metres) {
  const c = {
    lat: polygon.reduce((s, p) => s + p.lat, 0) / polygon.length,
    lng: polygon.reduce((s, p) => s + p.lng, 0) / polygon.length,
  };
  const mLat = 110540;
  const mLng = 111320 * Math.cos((c.lat * Math.PI) / 180);
  return polygon.map((p) => {
    const dx = (p.lng - c.lng) * mLng;
    const dy = (p.lat - c.lat) * mLat;
    const len = Math.hypot(dx, dy) || 1;
    return { lat: p.lat + ((dy / len) * metres) / mLat, lng: p.lng + ((dx / len) * metres) / mLng };
  });
}

// Ray-casting test: is the point inside the polygon?
function pointInPolygon(p, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if (a.lat > p.lat !== b.lat > p.lat &&
        p.lng < ((b.lng - a.lng) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lng) {
      inside = !inside;
    }
  }
  return inside;
}
