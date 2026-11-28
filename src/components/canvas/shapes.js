import * as THREE from "three";
import { fibonacciSphere, latLonToVector, seeded } from "./geometry";

// Every shape returns exactly `count` points (Float32Array, xyz) so the shader can blend between them.
// Index i of one shape is matched with index i of the next, which is what makes particles "fly" between forms.

const v = new THREE.Vector3();

function fill(count, generator) {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) generator(i, v).toArray(out, i * 3);
  return out;
}

// Hero: faceted core (icosahedron edges) inside a dotted shell, circled by two orbit rings.
export function coreShape(count, rand) {
  const ico = new THREE.IcosahedronGeometry(1.5, 1);
  const edges = new THREE.EdgesGeometry(ico).attributes.position.array;
  const edgeCount = edges.length / 6;
  const shell = fibonacciSphere(Math.floor(count * 0.35), 2.45);
  const ringA = new THREE.Euler(0.45, 0, 0.3);
  const ringB = new THREE.Euler(-0.5, 0.2, -0.45);

  return fill(count, (i, p) => {
    const r = i / count;
    if (r < 0.4) {
      const e = Math.floor(rand() * edgeCount) * 6;
      const t = rand();
      return p.set(
        edges[e] + (edges[e + 3] - edges[e]) * t,
        edges[e + 1] + (edges[e + 4] - edges[e + 1]) * t,
        edges[e + 2] + (edges[e + 5] - edges[e + 2]) * t
      );
    }
    if (r < 0.75) {
      const s = shell[Math.floor(rand() * shell.length)];
      return p.copy(s).multiplyScalar(1 + (rand() - 0.5) * 0.04);
    }
    const a = rand() * Math.PI * 2;
    const radius = r < 0.88 ? 3.05 : 3.4;
    p.set(Math.cos(a) * radius, (rand() - 0.5) * 0.04, Math.sin(a) * radius);
    return p.applyEuler(r < 0.88 ? ringA : ringB);
  });
}

// About: the initials, sampled from text drawn on a 2D canvas.
export function initialsShape(count, rand, text = "AG") {
  const w = 512;
  const h = 220;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.font = '700 190px "Space Grotesk", "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + 8);
  const data = ctx.getImageData(0, 0, w, h).data;
  const pixels = [];
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) if (data[(y * w + x) * 4 + 3] > 128) pixels.push([x, y]);
  }
  if (!pixels.length) return coreShape(count, rand);

  return fill(count, (i, p) => {
    const [x, y] = pixels[Math.floor(rand() * pixels.length)];
    return p.set((x / w - 0.5) * 5.4 + (rand() - 0.5) * 0.02, -(y / h - 0.5) * 2.3, (rand() - 0.5) * 0.5);
  });
}

// Experience: a double helix, the timeline as a strand of DNA.
export function helixShape(count, rand) {
  const height = 6.2;
  const radius = 1.15;
  const turns = 2.6;
  return fill(count, (i, p) => {
    const t = rand();
    const y = (t - 0.5) * height;
    const angle = t * turns * Math.PI * 2;
    if (i % 5 === 0) {
      // Rungs between the two strands.
      const step = Math.round(t * 34) / 34;
      const a = step * turns * Math.PI * 2;
      const k = rand() * 2 - 1;
      return p.set(Math.cos(a) * radius * k, (step - 0.5) * height, Math.sin(a) * radius * k);
    }
    const strand = i % 2 ? Math.PI : 0;
    const jitter = 0.08;
    return p.set(
      Math.cos(angle + strand) * radius + (rand() - 0.5) * jitter,
      y,
      Math.sin(angle + strand) * radius + (rand() - 0.5) * jitter
    );
  });
}

// Skills: three hexagonal layers, frontend / backend / data: literally a full stack.
export function stackShape(count, rand) {
  const layers = [1.45, 0, -1.45];
  return fill(count, (i, p) => {
    const layer = layers[i % 3];
    const ring = Math.floor(rand() * 7) + 1;
    const radius = (ring / 7) * 2.3;
    const a = rand() * Math.PI * 2;
    // Pull the circle onto a hexagon outline.
    const sector = Math.PI / 3;
    const local = ((a % sector) + sector) % sector - sector / 2;
    const hex = radius * Math.cos(Math.PI / 6) / Math.cos(local);
    return p.set(Math.cos(a) * hex, layer + (rand() - 0.5) * 0.05, Math.sin(a) * hex);
  });
}

// Projects: a torus knot, things tied together.
export function knotShape(count, rand) {
  const curve = (t, target) => {
    const p = 2;
    const q = 3;
    const r = 1.6 + 0.65 * Math.cos(q * t);
    return target.set(r * Math.cos(p * t), 0.65 * Math.sin(q * t) * 1.4, r * Math.sin(p * t));
  };
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const n = new THREE.Vector3();
  return fill(count, (i, p) => {
    const t = rand() * Math.PI * 2;
    curve(t, a);
    curve(t + 0.01, b);
    const tangent = b.sub(a).normalize();
    n.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).cross(tangent).normalize().multiplyScalar(0.28 * Math.sqrt(rand()));
    return p.copy(a).add(n);
  });
}

// Contact: a globe with a bright cluster where Cairo is.
export function globeShape(count, rand) {
  const R = 2.3;
  const surface = fibonacciSphere(Math.floor(count * 0.7), R);
  const home = latLonToVector(30.04, 31.24, R);
  return fill(count, (i, p) => {
    const r = i / count;
    if (r < 0.62) return p.copy(surface[i % surface.length]);
    if (r < 0.92) {
      // Latitude / longitude lines.
      const lat = r < 0.77 ? Math.round((rand() * 2 - 1) * 3) * 25 : (rand() * 2 - 1) * 90;
      const lon = r < 0.77 ? rand() * 360 - 180 : Math.round(rand() * 6) * 30 - 180;
      return p.copy(latLonToVector(lat, lon, R * 1.01));
    }
    return p
      .copy(home)
      .add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.25))
      .setLength(R * 1.02);
  });
}

// Where particles start before the intro assembles them.
export function scatterShape(count, rand) {
  return fill(count, (i, p) =>
    p.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(6 + rand() * 10)
  );
}

export function buildShapes(count) {
  const rand = seeded(1337);
  return {
    shapes: [
      coreShape(count, rand),
      initialsShape(count, rand),
      helixShape(count, rand),
      stackShape(count, rand),
      knotShape(count, rand),
      globeShape(count, rand),
    ],
    scatter: scatterShape(count, rand),
    random: Float32Array.from({ length: count }, () => rand()),
  };
}
