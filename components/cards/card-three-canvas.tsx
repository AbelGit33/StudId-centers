"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { toPng } from "html-to-image";
import { CardCanvas } from "@/components/cards/card-canvas";
import type { CardOrientation, CardSettings, CardStudent, CardTemplate } from "@/lib/card-design";

type Props = {
  student: CardStudent;
  template: CardTemplate;
  orientation: CardOrientation;
  settings?: CardSettings;
};

function CardModel({ frontTexture, backTexture, flipped }: { frontTexture: THREE.Texture | null; backTexture: THREE.Texture | null; flipped: boolean }) {
  const group = useRef<THREE.Group>(null);
  const { viewport, pointer } = useThree();
  const target = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    if (!group.current) return;
    target.current.x = THREE.MathUtils.clamp(pointer.y * 0.15, -0.16, 0.16);
    target.current.y = THREE.MathUtils.clamp(pointer.x * 0.22, -0.22, 0.22);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, target.current.x, 6, delta);
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      target.current.y + (flipped ? Math.PI : 0),
      7,
      delta,
    );
  });

  const width = 85.6 / 10;
  const height = 54 / 10;
  return (
    <group ref={group} scale={viewport.width < 10 ? 0.82 : 1}>
      <RoundedBox args={[width, height, 0.42]} radius={0.55} smoothness={8} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#e9f1ec"
          metalness={0.12}
          roughness={0.24}
          clearcoat={1}
          clearcoatRoughness={0.12}
          transmission={0.04}
        />
      </RoundedBox>
      {frontTexture && (
        <mesh position={[0, 0, 0.215]}>
          <planeGeometry args={[width - 0.08, height - 0.08]} />
          <meshBasicMaterial map={frontTexture} transparent />
        </mesh>
      )}
      {backTexture && (
        <mesh position={[0, 0, -0.215]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[width - 0.08, height - 0.08]} />
          <meshBasicMaterial map={backTexture} transparent />
        </mesh>
      )}
    </group>
  );
}

export default function CardThreeCanvas(props: Props) {
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const [frontTexture, setFrontTexture] = useState<THREE.Texture | null>(null);
  const [backTexture, setBackTexture] = useState<THREE.Texture | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        if (!frontRef.current || !backRef.current) return;
        const frontUrl = await toPng(frontRef.current, { pixelRatio: 1.25, cacheBust: true });
        const backUrl = await toPng(backRef.current, { pixelRatio: 1.25, cacheBust: true });
        if (cancelled) return;
        const loader = new THREE.TextureLoader();
        const front = await loader.loadAsync(frontUrl);
        const back = await loader.loadAsync(backUrl);
        front.colorSpace = THREE.SRGBColorSpace;
        back.colorSpace = THREE.SRGBColorSpace;
        setFrontTexture(front);
        setBackTexture(back);
      } catch {
        // Card DOM preview remains available through the controls below.
      }
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [props.student, props.template, props.orientation, props.settings]);

  const cameraPosition = useMemo<[number, number, number]>(() => [0, 0, 12 / zoom], [zoom]);

  return (
    <div className="relative h-[430px] overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_25%,rgba(223,163,42,.16),transparent_35%),linear-gradient(145deg,#092318,#185939)]">
      <div className="pointer-events-none fixed left-[-2000px] top-0">
        <CardCanvas ref={frontRef} {...props} side="front" />
        <CardCanvas ref={backRef} {...props} side="back" />
      </div>
      <Canvas
        camera={{ position: cameraPosition, fov: 38, near: 0.1, far: 100 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        shadows
      >
        <ambientLight intensity={1.4} />
        <directionalLight position={[5, 8, 7]} intensity={2.4} castShadow />
        <pointLight position={[-6, -3, 4]} intensity={1.2} color="#dfa32a" />
        <CardModel frontTexture={frontTexture} backTexture={backTexture} flipped={flipped} />
        <OrbitControls
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          minDistance={8}
          maxDistance={18}
          autoRotate={autoRotate}
          autoRotateSpeed={1.4}
        />
      </Canvas>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-white/20 bg-black/35 p-1.5 backdrop-blur-md">
        <button type="button" className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white" onClick={() => setFlipped((value) => !value)}>
          {flipped ? "Front" : "Back"}
        </button>
        <button type="button" className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${autoRotate ? "bg-white/20 text-gold-300" : "text-white"}`} onClick={() => setAutoRotate((value) => !value)}>
          Auto-rotate
        </button>
        <button type="button" className="rounded-lg px-2 py-1.5 text-xs font-bold text-white" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.75, value - 0.1))}>−</button>
        <button type="button" className="rounded-lg px-2 py-1.5 text-xs font-bold text-white" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(1.5, value + 0.1))}>+</button>
      </div>
    </div>
  );
}
