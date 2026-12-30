'use client';
import { Line, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { rng } from '@/engine/montecarlo';
import { HERO_ITEMS, type HeroItem } from './heroItems';
import { useReducedMotion, useVisible, useWebGL } from './gl';

const at = (lat: number, lon: number, r: number) => new THREE.Vector3().setFromSphericalCoords(r, ((90 - lat) * Math.PI) / 180, (lon * Math.PI) / 180);

function Glyph({ id }: { id: string }) {
  const m = (color: string, glow = 0.35) => <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} />;
  switch (id) {
    case 'electricity': return <group>{[[-0.07, 0.16, 0], [0.03, 0.26, 0.04], [0.09, 0.12, -0.05], [-0.02, 0.1, 0.08]].map(([x, h, z], i) => <mesh key={i} position={[x, h / 2, z]}><boxGeometry args={[0.055, h, 0.055]} />{m('#FBBF24')}</mesh>)}</group>;
    case 'agriculture': return <group>{Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[((i % 4) - 1.5) * 0.06, 0.04, (Math.floor(i / 4) - 1) * 0.07]}><coneGeometry args={[0.02, 0.09, 5]} />{m('#D6B98C')}</mesh>)}<mesh position={[0.17, 0.05, 0]}><boxGeometry args={[0.09, 0.08, 0.08]} />{m('#CBD5E1', 0.1)}</mesh></group>;
    case 'bees': return <group>{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[((i % 3) - 1) * 0.09, 0.08, (Math.floor(i / 3) - 1) * 0.09]}><coneGeometry args={[0.045, 0.16, 6]} />{m('#34D399', 0.2)}</mesh>)}</group>;
    case 'writing': return <group>{[0, 1, 2].map((i) => <mesh key={i} position={[(i - 1) * 0.09, 0.09, 0]} rotation={[0, i * 0.3, 0]}><boxGeometry args={[0.07, 0.16, 0.025]} />{m('#D6B98C')}</mesh>)}</group>;
    case 'money': return <group>{[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 0.02 + i * 0.035, 0]}><cylinderGeometry args={[0.08, 0.08, 0.025, 18]} />{m('#FBBF24')}</mesh>)}</group>;
    case 'smartphones': return <mesh position={[0, 0.12, 0]}><boxGeometry args={[0.1, 0.2, 0.02]} />{m('#22D3EE', 0.6)}</mesh>;
    case 'sleep': return <mesh position={[0, 0.1, 0]} rotation={[0, 0, -0.6]}><torusGeometry args={[0.08, 0.025, 8, 24, Math.PI * 1.35]} />{m('#BFDBFE', 0.6)}</mesh>;
    case 'zero': return <mesh position={[0, 0.16, 0]}><torusKnotGeometry args={[0.085, 0.012, 80, 8]} />{m('#8B5CF6', 0.6)}</mesh>;
    case 'moon': return <mesh position={[0, 0.55, 0]}><icosahedronGeometry args={[0.17, 2]} /><meshStandardMaterial color="#CBD5E1" flatShading /></mesh>;
    case 'satellites': return <group position={[0, 0.3, 0]}><mesh><boxGeometry args={[0.06, 0.06, 0.06]} />{m('#F8FAFC')}</mesh>{[-0.1, 0.1].map((x) => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.11, 0.05, 0.008]} />{m('#3B82F6')}</mesh>)}</group>;
    default: return <group><mesh position={[0, 0.11, 0]}><coneGeometry args={[0.03, 0.22, 4]} />{m('#22D3EE', 0.6)}</mesh><mesh position={[0, 0.23, 0]}><sphereGeometry args={[0.035, 10, 8]} />{m('#22D3EE', 1)}</mesh></group>;
  }
}

function Item({ item, selected, onSelect, children }: { item: HeroItem; selected: boolean; onSelect: (id: string) => void; children: ReactNode }) {
  const pos = useMemo(() => at(item.lat, item.lon, 1.5), [item]);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize()), [pos]);
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect(item.id); };
  return (
    <group position={pos} quaternion={quat} scale={selected ? 1.5 : 1.1} onClick={click}>
      {children}
      {/* generous invisible hit target for touch */}
      <mesh position={[0, item.id === 'moon' ? 0.55 : 0.12, 0]}><sphereGeometry args={[0.22, 8, 6]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      {selected && <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><torusGeometry args={[0.2, 0.01, 8, 32]} /><meshBasicMaterial color="#3B82F6" /></mesh>}
    </group>
  );
}

function World({ selected, onSelect, still }: { selected: string | null; onSelect: (id: string) => void; still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const dots = useRef<THREE.Group>(null);
  const paths = useMemo(() => HERO_ITEMS.slice(0, 9).map((a, i) => {
    const b = HERO_ITEMS[(i * 4 + 3) % 9], from = at(a.lat, a.lon, 1.52), to = at(b.lat, b.lon, 1.52);
    return { key: `${a.id}-${b.id}`, ids: [a.id, b.id], curve: new THREE.QuadraticBezierCurve3(from, from.clone().add(to).multiplyScalar(0.5).setLength(2.05), to) };
  }), []);
  const stars = useMemo(() => { const r = rng(2); return new Float32Array(Array.from({ length: 300 }, () => new THREE.Vector3().setFromSphericalCoords(7 + r() * 5, Math.acos(2 * r() - 1), r() * 6.283).toArray()).flat()); }, []);
  const land = useMemo(() => { const r = rng(4); return Array.from({ length: 260 }, (_, i) => { const c = HERO_ITEMS[i % 9]; return at(c.lat + (r() - 0.5) * 34, c.lon + (r() - 0.5) * 44, 1.505); }); }, []);
  const landRef = useMemo(() => new Float32Array(land.flatMap((v) => v.toArray())), [land]);
  useFrame(({ clock }, d) => {
    if (still) return;
    if (group.current && !selected) group.current.rotation.y += d * 0.06;
    dots.current?.children.forEach((m, i) => m.position.copy(paths[i].curve.getPoint((clock.elapsedTime * 0.18 + i * 0.21) % 1)));
  });
  return (
    <>
      <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[stars, 3]} /></bufferGeometry><pointsMaterial size={0.025} color="#64748B" /></points>
      <group ref={group}>
        <mesh><icosahedronGeometry args={[1.48, 6]} /><meshStandardMaterial color="#14304F" flatShading /></mesh>
        <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[landRef, 3]} /></bufferGeometry><pointsMaterial size={0.03} color="#34D399" /></points>
        <mesh><icosahedronGeometry args={[1.5, 2]} /><meshBasicMaterial color="#3B82F6" wireframe transparent opacity={0.12} /></mesh>
        {paths.map((p) => {
          const lit = !selected || p.ids.includes(selected);
          return <Line key={p.key} points={p.curve.getPoints(32)} color={lit ? '#22D3EE' : '#334155'} lineWidth={selected && lit ? 2 : 1} transparent opacity={lit ? 0.6 : 0.3} />;
        })}
        <group ref={dots}>{paths.map((p) => <mesh key={p.key} position={p.curve.getPoint(0.5)}><sphereGeometry args={[0.02, 8, 6]} /><meshBasicMaterial color="#F8FAFC" /></mesh>)}</group>
        {HERO_ITEMS.map((it) => <Item key={it.id} item={it} selected={selected === it.id} onSelect={onSelect}><Glyph id={it.id} /></Item>)}
      </group>
    </>
  );
}

export default function HeroScene({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  const gl = useWebGL(), still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const visible = useVisible(box);
  return (
    <div ref={box} className="herocanvas">
      {gl && (
        <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.2, 5.2], fov: 45 }} frameloop={!visible ? 'never' : still ? 'demand' : 'always'} role="img" aria-label="Interactive globe with selectable elements">
          <ambientLight intensity={0.8} />
          <directionalLight position={[-3, 3, 4]} intensity={1.6} />
          <World selected={selected} onSelect={onSelect} still={still} />
          <OrbitControls enablePan={false} enableZoom={false} />
        </Canvas>
      )}
    </div>
  );
}
