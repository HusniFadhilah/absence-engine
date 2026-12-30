'use client';
import { Html, Line, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { condition } from '@/engine/engine';
import { rng } from '@/engine/montecarlo';
import type { Scenario } from '@/engine/types';
import { useI18n } from '@/lib/i18n';
import { COLORS, ICONS } from './colors';
import { useReducedMotion, useVisible, useWebGL } from './gl';

export interface CameraSync { pos: [number, number, number]; stamp: number; owner: string; enabled: boolean }
interface Props { scenario: Scenario; states: number[]; selected?: string | null; onSelect?: (id: string) => void; sync?: React.RefObject<CameraSync>; id?: string; compact?: boolean }
/** value of a node, or its baseline / fallback when the scenario has no such node */
type Read = (id: string, fallback?: number) => number;

function Instances({ count, place, geometry, color, emissive = 0 }: { count: number; place: (i: number, o: THREE.Object3D) => void; geometry: ReactNode; color: string; emissive?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { invalidate } = useThree();
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); place(i, o); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); }
    ref.current!.instanceMatrix.needsUpdate = true;
    invalidate();
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      {geometry}
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissive} />
    </instancedMesh>
  );
}
/** deterministic pseudo-random layout */
const table = (seed: number, n: number) => { const r = rng(seed); return Array.from({ length: n }, () => [r(), r(), r()]); };

function Spin({ speed, children, still }: { speed: number; children: ReactNode; still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, d) => { if (!still && ref.current) ref.current.rotation.y += d * speed; });
  return <group ref={ref}>{children}</group>;
}

function City({ v, still }: { v: Read; still: boolean }) {
  const cells = useMemo(() => table(3, 110), []);
  const power = v('light', v('nightcity', 1)), transport = v('transport', 1), water = v('water', 1);
  const pos = (i: number): [number, number] => [((i % 11) - 5) * 0.46, (Math.floor(i / 11) - 4.5) * 0.46];
  const lit = Math.round(cells.length * Math.min(1, power));
  const cars = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    cars.current?.children.forEach((c, i) => { if (!still) c.position.x = ((clock.elapsedTime * transport * 0.8 + i * 0.9) % 6) - 3; });
  });
  const h = (i: number) => 0.15 + cells[i][0] * 0.9;
  return (
    <group position={[0, -0.6, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><planeGeometry args={[6, 6]} /><meshStandardMaterial color="#111827" /></mesh>
      <Instances count={cells.length} color="#334155" geometry={<boxGeometry />} place={(i, o) => { const [x, z] = pos(i); o.position.set(x, h(i) / 2, z); o.scale.set(0.26, h(i), 0.26); }} />
      <Instances key={lit} count={Math.max(1, lit)} color="#FBBF24" emissive={1} geometry={<boxGeometry />} place={(i, o) => { const [x, z] = pos(i); o.position.set(x, h(i) + 0.02, z); o.scale.setScalar(lit ? 0.09 : 0); }} />
      <mesh position={[0, 0.02, 2.75]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[6, 0.35]} /><meshStandardMaterial color="#3B82F6" opacity={0.15 + 0.8 * water} transparent /></mesh>
      <group ref={cars}>{Array.from({ length: Math.round(7 * transport) }, (_, i) => <mesh key={i} position={[i - 3, 0.07, -0.23]}><boxGeometry args={[0.2, 0.1, 0.1]} /><meshStandardMaterial color="#22D3EE" emissive="#22D3EE" /></mesh>)}</group>
      {[0, 1, 2].map((i) => { const s = v('steam', 0); return <mesh key={i} position={[-2.9, s * 0.7, -1 + i]}><cylinderGeometry args={[0.1, 0.16, 0.05 + s * 1.4]} /><meshStandardMaterial color="#8B5CF6" /></mesh>; })}
    </group>
  );
}

function Globe({ color = '#1E3A5F', r = 1 }: { color?: string; r?: number }) {
  return (
    <group>
      <mesh><icosahedronGeometry args={[r, 4]} /><meshStandardMaterial color={color} flatShading /></mesh>
      <mesh><icosahedronGeometry args={[r * 1.01, 2]} /><meshBasicMaterial color="#3B82F6" wireframe transparent opacity={0.18} /></mesh>
    </group>
  );
}

function Moon({ v, still }: { v: Read; still: boolean }) {
  const tide = v('tides', 1), axis = v('axis', 1), night = v('nightlight', 1), moon = v('moon', 0);
  const tilt = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (tilt.current) tilt.current.rotation.z = 0.41 + (still ? 1 : Math.sin(clock.elapsedTime * 0.5)) * (1 - axis) * 0.8;
  });
  const orbit = useMemo(() => Array.from({ length: 65 }, (_, i) => [Math.cos((i / 64) * Math.PI * 2) * 2.3, 0, Math.sin((i / 64) * Math.PI * 2) * 2.3] as [number, number, number]), []);
  return (
    <group>
      <group ref={tilt}>
        <Globe />
        <mesh><cylinderGeometry args={[0.012, 0.012, 3]} /><meshBasicMaterial color="#F8FAFC" /></mesh>
      </group>
      {/* tidal bulge: the Sun alone keeps part of it */}
      <mesh scale={[1.07 + 0.3 * tide, 1.04, 1.04]}><sphereGeometry args={[1, 32, 16]} /><meshStandardMaterial color="#22D3EE" transparent opacity={0.16} depthWrite={false} /></mesh>
      <Line points={orbit} color={moon > 0.05 ? '#94A3B8' : '#475569'} dashed={moon <= 0.05} dashSize={0.1} gapSize={0.1} lineWidth={1} />
      {moon > 0.01 && <mesh position={[2.3, 0, 0]} scale={moon}><icosahedronGeometry args={[0.27, 2]} /><meshStandardMaterial color="#CBD5E1" flatShading /></mesh>}
      <pointLight position={[2.3, 0.2, 0]} intensity={night * 3} color="#BFDBFE" />
      <mesh position={[-4.6, 1.2, -2]}><sphereGeometry args={[0.45, 16, 12]} /><meshBasicMaterial color="#FBBF24" /></mesh>
    </group>
  );
}

function Network({ s, v, still }: { s: Scenario; v: Read; still: boolean }) {
  const pts = useMemo(() => table(11, 46).map(([a, b]) => new THREE.Vector3().setFromSphericalCoords(1.12, Math.acos(2 * a - 1), b * Math.PI * 2)), []);
  const arcs = useMemo(() => pts.slice(0, 26).map((a, i) => {
    const b = pts[(i * 7 + 13) % pts.length], mid = a.clone().add(b).multiplyScalar(0.5).setLength(1.55);
    return new THREE.QuadraticBezierCurve3(a, mid, b);
  }), [pts]);
  const removed = s.nodes.find((n) => n.kind === 'removed')!.id;
  const own = v(removed, 0), alt = v('phone', v('sms', 0.5));
  const live = Math.round(arcs.length * own);
  const dots = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    dots.current?.children.forEach((d, i) => d.position.copy(arcs[i % arcs.length].getPoint(still ? 0.5 : (clock.elapsedTime * 0.25 + i * 0.137) % 1)));
  });
  return (
    <Spin speed={0.08} still={still}>
      <Globe />
      {arcs.map((c, i) => <Line key={i} points={c.getPoints(24)} color={i < live ? '#22D3EE' : '#475569'} dashed={i >= live} dashSize={0.05} gapSize={0.05} transparent opacity={i < live ? 0.9 : 0.35} lineWidth={1} />)}
      {/* surviving older channels */}
      {arcs.slice(0, Math.round(10 * alt)).map((c, i) => <Line key={`a${i}`} points={c.getPoints(12).map((p) => p.clone().setLength(1.04))} color="#8B5CF6" lineWidth={2} />)}
      <group ref={dots}>{Array.from({ length: live }, (_, i) => <mesh key={i}><sphereGeometry args={[0.022, 8, 6]} /><meshBasicMaterial color="#F8FAFC" /></mesh>)}</group>
      <Instances count={pts.length} color="#22D3EE" emissive={0.6} geometry={<boxGeometry />} place={(i, o) => { o.position.copy(pts[i]); o.lookAt(0, 0, 0); o.scale.setScalar(0.04); }} />
    </Spin>
  );
}

function Ecosystem({ v, still }: { v: Read; still: boolean }) {
  const plants = useMemo(() => table(5, 140), []);
  const farm = v('farming', 0.0001), crops = v('crops', farm), wild = v('wild', v('wildland', 0.6));
  const bees = v('bees', 0), hands = v('hand', v('forage', 0.1)), settle = v('density', 0);
  const swarm = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    swarm.current?.children.forEach((b, i) => {
      const a = (still ? 0 : clock.elapsedTime * 0.7) + i * 2.4, r = 0.8 + (i % 5) * 0.35;
      b.position.set(Math.cos(a) * r, 0.55 + Math.sin(a * 2 + i) * 0.15, Math.sin(a) * r);
    });
  });
  const field = (i: number): [number, number] => [-2.4 + (i % 10) * 0.24, -1.6 + Math.floor(i / 10) * 0.45];
  const people = Math.round(16 * hands);
  return (
    <group position={[0, -0.6, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><circleGeometry args={[3.2, 40]} /><meshStandardMaterial color="#132A22" /></mesh>
      {/* cultivated rows */}
      <Instances count={70} color={crops > 0.6 ? '#FBBF24' : '#78716C'} geometry={<coneGeometry args={[1, 2, 5]} />} place={(i, o) => { const [x, z] = field(i); const h = 0.04 + 0.2 * crops; o.position.set(x, h, z); o.scale.set(0.05, h, 0.05); }} />
      {/* wild vegetation */}
      <Instances count={plants.length} color="#34D399" geometry={<coneGeometry args={[1, 2, 6]} />} place={(i, o) => {
        const [a, b, c] = plants[i]; const x = 0.2 + a * 2.6, z = (b - 0.5) * 4.6, h = (0.08 + c * 0.3) * (0.3 + wild * 0.9);
        o.position.set(x, h, z); o.scale.set(0.09, h, 0.09);
        if (x * x + z * z > 9) o.scale.setScalar(0);
      }} />
      <group ref={swarm}>{Array.from({ length: Math.round(40 * bees) }, (_, i) => <mesh key={i}><sphereGeometry args={[0.035, 8, 6]} /><meshBasicMaterial color="#FBBF24" /></mesh>)}</group>
      {Array.from({ length: people }, (_, i) => <mesh key={i} position={[-2.3 + (i % 8) * 0.28, 0.14, 1.5 + Math.floor(i / 8) * 0.3]}><capsuleGeometry args={[0.05, 0.14, 2, 8]} /><meshStandardMaterial color="#8B5CF6" /></mesh>)}
      {Array.from({ length: Math.round(12 * settle) }, (_, i) => <mesh key={`h${i}`} position={[-1.8 + (i % 4) * 0.35, 0.12, -2.4 + Math.floor(i / 4) * 0.3]}><boxGeometry args={[0.22, 0.24, 0.2]} /><meshStandardMaterial color="#CBD5E1" /></mesh>)}
    </group>
  );
}

function MathWorld({ v, still }: { v: Read; still: boolean }) {
  const layers = [['positional', 2.1], ['arithmetic', 1.75], ['algebra', 1.4], ['calculus', 1.05], ['physics', 0.7]] as const;
  return (
    <group>
      {layers.map(([id, r], i) => {
        const x = v(id, 1);
        return (
          <Spin key={id} speed={0.06 * (i % 2 ? -1 : 1)} still={still}>
            <group position={[0, -1.2 + i * 0.55, 0]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.02, 8, 64, Math.PI * 2 * Math.max(0.04, x)]} /><meshBasicMaterial color={x > 0.6 ? '#22D3EE' : '#F87171'} /></mesh>
              {Array.from({ length: Math.round(10 * x) }, (_, k) => <mesh key={k} position={[Math.cos(k * 0.628) * r, 0, Math.sin(k * 0.628) * r]}><octahedronGeometry args={[0.07]} /><meshStandardMaterial color="#F8FAFC" emissive="#3B82F6" emissiveIntensity={0.4} /></mesh>)}
            </group>
          </Spin>
        );
      })}
      {/* the empty set stays: removing the idea does not remove the fact */}
      <mesh position={[0, 1.75, 0]}><boxGeometry args={[0.45, 0.45, 0.45]} /><meshBasicMaterial color="#8B5CF6" wireframe /></mesh>
    </group>
  );
}

function Ancient({ v }: { v: Read }) {
  const commerce = v('trade', v('markets', 1)), state = v('states', v('tax', 1)), records = v('records', v('prices', 1)), oral = v('oral', v('gift', 0));
  const huts = useMemo(() => table(9, 40), []);
  return (
    <group position={[0, -0.7, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><circleGeometry args={[3.2, 40]} /><meshStandardMaterial color="#2A2117" /></mesh>
      <Instances count={huts.length} color="#A8A29E" geometry={<boxGeometry />} place={(i, o) => { const [a, b, c] = huts[i]; const ang = a * Math.PI * 2, r = 1.2 + b * 1.8; o.position.set(Math.cos(ang) * r, 0.1, Math.sin(ang) * r); o.scale.set(0.2, 0.2 + c * 0.15, 0.2); o.rotation.y = c * 3; }} />
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, i * 0.22 + 0.11, 0]} scale={[1, state > i * 0.25 ? 1 : 0.02, 1]}><boxGeometry args={[1.3 - i * 0.28, 0.22, 1.3 - i * 0.28]} /><meshStandardMaterial color="#D6B98C" /></mesh>)}
      {Array.from({ length: Math.round(14 * records) }, (_, i) => <mesh key={`r${i}`} position={[-1 + (i % 7) * 0.32, 0.09, 1 + Math.floor(i / 7) * 0.28]} rotation={[-0.5, 0, 0]}><boxGeometry args={[0.18, 0.2, 0.04]} /><meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={0.3} /></mesh>)}
      {Array.from({ length: Math.round(8 * commerce) }, (_, i) => <mesh key={`m${i}`} position={[-2.4 + i * 0.68, 0.16, 2.1]}><coneGeometry args={[0.2, 0.3, 4]} /><meshStandardMaterial color="#FBBF24" /></mesh>)}
      {Array.from({ length: Math.round(12 * oral) }, (_, i) => <mesh key={`o${i}`} position={[2 + Math.cos(i * 0.52) * 0.45, 0.14, -1.6 + Math.sin(i * 0.52) * 0.45]}><capsuleGeometry args={[0.05, 0.14, 2, 8]} /><meshStandardMaterial color="#8B5CF6" /></mesh>)}
    </group>
  );
}

function Markers({ scenario: s, states, selected, onSelect, compact }: Props) {
  const { p } = useI18n();
  const top = useMemo(() => new Set(s.nodes.map((n, i) => ({ id: n.id, d: (n.base - states[i]) / n.base })).filter((x) => x.d > 0.4).sort((a, b) => b.d - a.d).slice(0, 3).map((x) => x.id)), [s, states]);
  return (
    <group>
      {s.nodes.map((n, i) => {
        const a = (i / s.nodes.length) * Math.PI * 2, c = condition(n, states[i]), sel = selected === n.id;
        const pos: [number, number, number] = [Math.cos(a) * 3.1, -0.85 + (i % 2) * 0.22, Math.sin(a) * 3.1];
        return (
          <group key={n.id} position={pos}>
            <mesh onClick={(e) => { e.stopPropagation(); onSelect?.(n.id); }} scale={0.07 + 0.09 * states[i] + (sel ? 0.05 : 0)}>
              {n.kind === 'alternative' ? <octahedronGeometry args={[1.2]} /> : <sphereGeometry args={[1, 14, 10]} />}
              <meshStandardMaterial color={sel ? COLORS.selected : COLORS[c]} emissive={sel ? COLORS.selected : COLORS[c]} emissiveIntensity={0.35} wireframe={n.kind === 'removed'} />
            </mesh>
            {!compact && (sel || n.kind === 'removed' || top.has(n.id)) && (
              <Html center position={[0, 0.32, 0]} zIndexRange={[5, 0]}><button className="tag3d" onClick={() => onSelect?.(n.id)}>{ICONS[c]} {p(n.name)}</button></Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

function Rig({ sync, id, still }: { sync?: React.RefObject<CameraSync>; id: string; still: boolean }) {
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const seen = useRef(0);
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    // fit the ring of markers on narrow screens
    camera.position.setLength(Math.max(7.2, 7.2 * (1.25 / Math.max(0.4, size.width / size.height))));
    controls.current?.update();
    invalidate();
  }, [camera, size.width, size.height, invalidate]);
  useFrame(() => {
    const s = sync?.current;
    if (s?.enabled && s.owner !== id && s.stamp !== seen.current) { seen.current = s.stamp; camera.position.set(...s.pos); controls.current?.update(); }
  });
  return (
    <OrbitControls ref={controls} enablePan={false} enableZoom={false} enableDamping={!still} minPolarAngle={0.3} maxPolarAngle={1.55}
      onStart={() => { if (sync?.current) sync.current.owner = id; }}
      onChange={() => { const s = sync?.current; if (s?.enabled && s.owner === id) { s.pos = camera.position.toArray() as [number, number, number]; s.stamp++; } }} />
  );
}

export default function Scene3D(props: Props) {
  const { scenario: s, states, sync, id = 'main' } = props;
  const { t, p } = useI18n();
  const gl = useWebGL(), still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const visible = useVisible(box);
  const v: Read = (nid, fallback = 1) => { const i = s.nodes.findIndex((n) => n.id === nid); return i < 0 ? fallback : states[i]; };
  return (
    <figure className="scene" ref={box}>
      {gl === false ? (
        <div className="nogl">
          <p>{t('noWebgl')}</p>
          <ul>{s.nodes.map((n, i) => <li key={n.id}>{ICONS[condition(n, states[i])]} {p(n.name)} <span className="mono">{states[i].toFixed(2)}</span></li>)}</ul>
        </div>
      ) : gl && (
        <Canvas dpr={[1, 1.75]} camera={{ position: [0, 3.2, 6.4], fov: 45 }} frameloop={!visible ? 'never' : still ? 'demand' : 'always'} aria-label={`${t('world')}: ${p(s.title)}`} role="img">
          <ambientLight intensity={0.7} />
          <directionalLight position={[-4, 4, 3]} intensity={1.6} />
          {s.scene === 'network' && <Network s={s} v={v} still={still} />}
          {s.scene === 'moon' && <Moon v={v} still={still} />}
          {(s.scene === 'city' || s.scene === 'sleep') && <City v={v} still={still} />}
          {s.scene === 'ecosystem' && <Ecosystem v={v} still={still} />}
          {s.scene === 'math' && <MathWorld v={v} still={still} />}
          {s.scene === 'ancient' && <Ancient v={v} />}
          <Markers {...props} />
          <Rig sync={sync} id={id} still={still} />
        </Canvas>
      )}
      {!props.compact && <figcaption>{t('illustrative')}</figcaption>}
    </figure>
  );
}
