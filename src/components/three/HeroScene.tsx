import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, Environment, Lightformer, ContactShadows, MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';

export interface SceneDriver {
  scroll: number; // 0..1 progression dans le hero
  pointer: { x: number; y: number };
}

/** Détection WebGL — renvoie false si indisponible ou si l'utilisateur préfère réduire les animations. */
export function detectWebGL(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

// ─── Halo rose champagne (texture canvas) ───────────────────────────────────
function GlowPlane({ color = '#E8A6B5', opacity = 0.55, scale = 11 }: { color?: string; opacity?: number; scale?: number }) {
  const texture = useMemo(() => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, color);
    g.addColorStop(0.35, `${color}88`);
    g.addColorStop(1, `${color}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [color]);
  return (
    <mesh position={[0, 0.4, -2.5]} scale={[scale, scale, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

// ─── Poussière lumineuse ────────────────────────────────────────────────────
function Particles({ count = 160 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null!);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 9;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 7;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
    }
    return arr;
  }, [count]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ref.current) {
      ref.current.rotation.y = t * 0.03;
      ref.current.position.y = Math.sin(t * 0.2) * 0.15;
    }
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.03} color="#E8A6B5" transparent opacity={0.7} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

// ─── Flacon ─────────────────────────────────────────────────────────────────
function Bottle({ driver, lowPower }: { driver: MutableRefObject<SceneDriver>; lowPower: boolean }) {
  const group = useRef<THREE.Group>(null!);
  const start = useRef<number | null>(null);
  useFrame((state, delta) => {
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime;
    const intro = Math.min(1, Math.max(0, (t - start.current - 0.15) / 1.7));
    const e = 1 - Math.pow(1 - intro, 3);
    const g = group.current;
    const d = driver.current;
    const scroll = d.scroll;
    g.position.y = Math.sin(t * 0.9) * 0.07 + scroll * 0.9 + (1 - e) * -0.5;
    g.rotation.y += ((t * 0.22 + d.pointer.x * 0.35 + Math.sin(t * 0.25) * 0.08) - g.rotation.y) * Math.min(1, delta * 2.5);
    g.rotation.x += ((-d.pointer.y * 0.1 + scroll * 0.3) - g.rotation.x) * Math.min(1, delta * 2.5);
    g.rotation.z = Math.sin(t * 0.4) * 0.015 + scroll * -0.15;
    g.scale.setScalar(0.78 + e * 0.22 - scroll * 0.08);
  });
  return (
    <group ref={group} position={[0, -0.2, 0]}>
      {/* Corps en verre */}
      <RoundedBox args={[1.3, 2.2, 0.62]} radius={0.14} smoothness={6} position={[0, 0, 0]} castShadow>
        {lowPower ? (
          <meshPhysicalMaterial color="#ffffff" transmission={1} thickness={1.4} roughness={0.04} ior={1.5} clearcoat={1} attenuationColor="#fbe9ee" attenuationDistance={3.6} envMapIntensity={1.2} />
        ) : (
          <MeshTransmissionMaterial
            backside
            samples={6}
            resolution={512}
            transmission={1}
            thickness={1.1}
            roughness={0.04}
            ior={1.5}
            chromaticAberration={0.06}
            anisotropy={0.15}
            distortion={0.25}
            distortionScale={0.3}
            temporalDistortion={0.04}
            color="#ffffff"
            attenuationColor="#fbe9ee"
            attenuationDistance={3.6}
            envMapIntensity={1.1}
          />
        )}
      </RoundedBox>
      {/* Liquide rose (remplit ~ 70 % du flacon) */}
      <RoundedBox args={[1.08, 1.5, 0.42]} radius={0.1} smoothness={4} position={[0, -0.3, 0]}>
        <meshPhysicalMaterial
          color="#C97A8C"
          transmission={0.12}
          thickness={1.2}
          roughness={0.08}
          ior={1.33}
          attenuationColor="#B8576E"
          attenuationDistance={0.5}
          emissive="#3a0f1a"
          emissiveIntensity={0.3}
        />
      </RoundedBox>
      {/* Col doré */}
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.22, 0.26, 0.24, 48]} />
        <meshStandardMaterial color="#C8A45D" metalness={1} roughness={0.22} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0, 1.34, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.05, 48]} />
        <meshStandardMaterial color="#E2C98F" metalness={1} roughness={0.15} envMapIntensity={1.8} />
      </mesh>
      {/* Bouchon noir laqué */}
      <RoundedBox args={[0.64, 0.6, 0.56]} radius={0.09} smoothness={5} position={[0, 1.68, 0]} castShadow>
        <meshPhysicalMaterial color="#0b0b0b" roughness={0.18} metalness={0.1} clearcoat={1} clearcoatRoughness={0.1} envMapIntensity={1.3} />
      </RoundedBox>
    </group>
  );
}

/** `compact` : mobile — le flacon est cadré dans un bloc dédié entre le titre et les boutons. */
function Rig({ driver, compact }: { driver: MutableRefObject<SceneDriver>; compact: boolean }) {
  const { camera } = useThree();
  useFrame(() => {
    const z = (compact ? 7.6 : 15) - driver.current.scroll * (compact ? 0.6 : 2.2);
    camera.position.z += (z - camera.position.z) * 0.08;
    camera.position.y = 0.2 + driver.current.scroll * (compact ? -0.2 : -0.6);
    camera.lookAt(0, compact ? 0.5 : 0.96, 0);
  });
  return null;
}

function Scene({ driver, lowPower, compact }: { driver: MutableRefObject<SceneDriver>; lowPower: boolean; compact: boolean }) {
  const discTexture = useMemo(() => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#9a9a9a');
    g.addColorStop(1, '#000000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <>
      <ambientLight intensity={0.35} />
      <spotLight position={[-3, 4, -3]} angle={0.5} penumbra={1} intensity={lowPower ? 20 : 40} color="#E8A6B5" />
      <spotLight position={[4, 2, 3]} angle={0.6} penumbra={1} intensity={lowPower ? 10 : 25} color="#fff2ea" />
      <Environment resolution={lowPower ? 128 : 256} frames={1}>
        <Lightformer intensity={3} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={[10, 10, 1]} color="#fff6f1" />
        <Lightformer intensity={2.2} form="ring" color="#E8A6B5" position={[-5, 1, -1]} scale={6} />
        <Lightformer intensity={1.4} form="ring" color="#C8A45D" position={[5, 1, -1]} scale={4} />
        <Lightformer intensity={0.8} color="#ffffff" position={[0, 0, 5]} scale={[8, 2, 1]} />
      </Environment>
      <GlowPlane opacity={lowPower ? 0.22 : 0.3} scale={6} />
      <GlowPlane color="#C8A45D" opacity={0.07} scale={10} />
      <Bottle driver={driver} lowPower={lowPower} />
      <Particles count={lowPower ? 70 : 160} />
      {/* Podium : disque noir aux bords fondus */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -1.42, 0]}>
        <circleGeometry args={[3.6, 64]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.8} metalness={0.2} envMapIntensity={0.3} transparent alphaMap={discTexture} />
      </mesh>
      <ContactShadows position={[0, -1.41, 0]} opacity={0.6} scale={4.5} blur={2.8} far={1.6} color="#000000" />
      <Rig driver={driver} compact={compact} />
    </>
  );
}

/** Scène 3D du hero (Three.js / React Three Fiber). */
export default function HeroScene({ driver, onReady }: { driver: MutableRefObject<SceneDriver>; onReady?: () => void }) {
  const [visible, setVisible] = useState(true);
  const container = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const lowPower = useMemo(() => window.matchMedia('(max-width: 768px)').matches || (navigator.hardwareConcurrency ?? 4) <= 4, []);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setCompact(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={container} className={compact ? 'absolute inset-x-0 top-[31vh] h-[45vh]' : 'absolute inset-0'}>
      <Canvas
        dpr={[1, lowPower ? 1.5 : 1.8]}
        frameloop={visible ? 'always' : 'never'}
        camera={{ position: [0, 0.2, compact ? 7.6 : 15], fov: 30, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.05;
          onReady?.();
        }}
        style={{ background: 'transparent' }}
      >
        <Suspense fallback={null}>
          <Scene driver={driver} lowPower={lowPower} compact={compact} />
        </Suspense>
      </Canvas>
    </div>
  );
}
