import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const TRAIL = 48;
const ORBIT_SPEED = 0.38;

// A folded paper plane: nose at +z, two wings and a keel underneath.
function planeGeometry() {
  const nose = [0, 0, 1];
  const left = [-0.62, 0.02, -0.55];
  const right = [0.62, 0.02, -0.55];
  const tail = [0, 0.02, -0.5];
  const keel = [0, -0.28, -0.55];
  const tris = [nose, tail, left, nose, right, tail, nose, keel, tail, nose, tail, keel];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Circles the contact globe. It reacts to the particle system:
 * - a shockwave ring passing over it makes it barrel-roll and flash,
 * - a click right on it sends it on a loop and opens the contact form,
 * - a supernova throws it wide, and the cursor nudges it aside.
 * `world` is the live scene state shared by the particle system (centre, scale, shocks, …).
 */
export default function PaperPlane({ world, onDirectHit }) {
  const group = useRef();
  const body = useRef();
  const trail = useRef();
  const trailGroup = useRef();
  const geometry = useMemo(planeGeometry, []);
  const state = useRef({
    angle: 0,
    speed: ORBIT_SPEED,
    roll: 0,
    rollTarget: 0,
    flash: 0,
    dodge: new THREE.Vector3(),
    handled: new Set(),
    lastNova: -10,
    prev: new THREE.Vector3(),
    wasVisible: false,
  });

  const trailData = useMemo(() => {
    const positions = new Float32Array(TRAIL * 3);
    const colors = new Float32Array(TRAIL * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return { g, positions, colors };
  }, []);

  const tmp = useMemo(
    () => ({ pos: new THREE.Vector3(), next: new THREE.Vector3(), local: new THREE.Vector3(), color: new THREE.Color() }),
    [],
  );

  useFrame((_, delta) => {
    const s = state.current;
    const g = group.current;
    const visible = world.contact > 0.02;
    g.visible = visible;
    trail.current.visible = visible;
    const appeared = visible && !s.wasVisible;
    s.wasVisible = visible;
    if (!visible) return;

    const t = world.time;
    const radius = 2.65 * world.scale;
    const orbit = (a, out) =>
      out
        .set(
          Math.cos(a) * radius,
          Math.sin(a * 2) * 0.35 * world.scale + Math.sin(a) * radius * 0.32,
          Math.sin(a) * radius,
        )
        .add(world.center);

    // Speed eases back to cruising after any boost.
    s.speed = THREE.MathUtils.damp(s.speed, ORBIT_SPEED, 1.5, delta);
    s.angle += delta * s.speed;
    orbit(s.angle, tmp.pos);

    // Shockwave rings: react once per ring as it sweeps over the plane.
    for (const shock of world.shocks) {
      if (s.handled.has(shock.id)) continue;
      const age = t - shock.t;
      if (age < 0 || age > 3) continue;
      const d = Math.hypot(tmp.pos.x - shock.x, tmp.pos.y - shock.y);
      if (shock.user && world.contact > 0.9 && age < 0.05 && d < 0.7) {
        s.handled.add(shock.id);
        s.rollTarget += Math.PI * 4;
        s.speed = ORBIT_SPEED * 9;
        s.flash = 1.6;
        onDirectHit?.();
      } else if (Math.abs(d - age * 5.5) < 0.45) {
        s.handled.add(shock.id);
        s.rollTarget += Math.PI * 2;
        s.speed = ORBIT_SPEED * 4;
        s.flash = 1;
      }
    }
    if (s.handled.size > 64) s.handled.clear();

    // Supernova: thrown outward and spun.
    const novaAge = t - world.novaTime;
    if (world.novaTime !== s.lastNova && novaAge >= 0) {
      s.lastNova = world.novaTime;
      s.rollTarget += Math.PI * 6;
      s.speed = ORBIT_SPEED * 12;
      s.flash = 2;
    }
    const nova = novaAge > 0 && novaAge < 2.4 ? Math.sin((novaAge / 2.4) * Math.PI) : 0;
    tmp.pos
      .sub(world.center)
      .multiplyScalar(1 + nova * 0.8)
      .add(world.center);

    // Cursor gets close: slide out of the way.
    const dx = tmp.pos.x - world.pointer.x;
    const dy = tmp.pos.y - world.pointer.y;
    const near = Math.max(0, 1 - Math.hypot(dx, dy) / 1.1);
    s.dodge.x = THREE.MathUtils.damp(s.dodge.x, dx * near * 0.9, 6, delta);
    s.dodge.y = THREE.MathUtils.damp(s.dodge.y, dy * near * 0.9 + near * 0.3, 6, delta);
    tmp.pos.add(s.dodge);

    // Face the direction of travel, then add the barrel roll.
    g.position.copy(tmp.pos);
    orbit(s.angle + 0.05, tmp.next).add(s.dodge);
    g.lookAt(tmp.next);
    s.roll = THREE.MathUtils.damp(s.roll, s.rollTarget, 3.5, delta);
    body.current.rotation.z = s.roll + Math.sin(t * 1.3) * 0.25;
    g.scale.setScalar(0.52 * world.scale * world.contact * (1 + s.flash * 0.15));

    s.flash = THREE.MathUtils.damp(s.flash, 0, 3, delta);
    body.current.material.emissiveIntensity = 0.25 + s.flash * 1.8;

    // Fading trail behind the plane. The globe's centre follows the page as it scrolls, so the trail
    // lives in a group that moves with the centre and stores points relative to it; otherwise old
    // world-space points stay put while the plane moves on, drawing a long streak down the screen.
    const { positions, colors, g: tg } = trailData;
    trailGroup.current.position.copy(world.center);
    tmp.local.copy(tmp.pos).sub(world.center);
    if (appeared) {
      // Start collapsed on the plane rather than at the origin or where it was last seen.
      for (let i = 0; i < TRAIL; i++) tmp.local.toArray(positions, i * 3);
      s.prev.copy(tmp.local);
    } else if (s.prev.distanceToSquared(tmp.local) > 0.0004) {
      positions.copyWithin(3, 0, (TRAIL - 1) * 3);
      tmp.local.toArray(positions, 0);
      s.prev.copy(tmp.local);
    }
    tmp.color.copy(world.colorA);
    for (let i = 0; i < TRAIL; i++) {
      const fade = (1 - i / TRAIL) * world.contact * (0.6 + s.flash * 0.4);
      colors[i * 3] = tmp.color.r * fade;
      colors[i * 3 + 1] = tmp.color.g * fade;
      colors[i * 3 + 2] = tmp.color.b * fade;
    }
    tg.attributes.position.needsUpdate = true;
    tg.attributes.color.needsUpdate = true;
  });

  return (
    <>
      <group ref={group}>
        <mesh ref={body} geometry={geometry}>
          <meshStandardMaterial
            color="#e6edf3"
            emissive="#5eead4"
            emissiveIntensity={0.25}
            roughness={0.45}
            metalness={0.1}
            flatShading
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
      <group ref={trailGroup}>
        <line ref={trail} geometry={trailData.g} frustumCulled={false}>
          <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </line>
      </group>
    </>
  );
}
