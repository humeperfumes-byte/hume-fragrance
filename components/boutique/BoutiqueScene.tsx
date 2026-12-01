"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { gsap } from "gsap";
import * as THREE from "three";
import BoutiqueArchitecture, { createSurfaceTexture } from "./BoutiqueArchitecture";
import { BOUTIQUE_CATEGORIES, BOUTIQUE_PRODUCTS, CATEGORY_BY_ID, type BoutiqueCategory, type BoutiqueProduct, type CategoryId } from "./catalog";

export type CameraCommand = { category: CategoryId | null; sequence: number };
export type SceneControls = { reset: () => void; zoom: (direction: number) => void; pan: (direction: number) => void };
type SceneProps = {
  command: CameraCommand;
  controlsRef: RefObject<SceneControls | null>;
  reducedMotion: boolean;
  paused: boolean;
  onReady: () => void;
  onUnavailable: () => void;
  onSelect: (product: BoutiqueProduct) => void;
  onManualLook: () => void;
  onHover: (product: BoutiqueProduct | null, point?: { x: number; y: number }) => void;
};

const EYE = new THREE.Vector3(0, 1.85, 5.8);

function useBottleLabel(product: BoutiqueProduct) {
  const texture = useMemo(() => createSurfaceTexture(512, 640, (context) => {
    context.fillStyle = "#eee9df";
    context.fillRect(0, 0, 512, 640);
    context.strokeStyle = "#b9ac96";
    context.lineWidth = 2;
    context.strokeRect(22, 22, 468, 596);
    context.textAlign = "center";
    context.fillStyle = "#302922";
    context.font = "54px Georgia, serif";
    context.fillText("H U M E", 256, 145);
    context.font = "22px Arial, sans-serif";
    context.fillText("FRAGRANCE", 256, 204);
    context.fillStyle = product.color;
    context.fillRect(222, 270, 68, 3);
    context.fillStyle = "#302922";
    const words = product.name.toUpperCase().split(" ");
    context.font = "34px Georgia, serif";
    words.forEach((word, i) => context.fillText(word, 256, 350 + i * 46));
    context.font = "20px Arial, sans-serif";
    context.fillText("EAU DE PARFUM", 256, 540);
    context.fillText("50 ML · DEMO", 256, 576);
  }), [product]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function WallLettering({ text, width = 1.8, height = 0.22, color = "#d9cbb2" }: { text: string; width?: number; height?: number; color?: string }) {
  const texture = useMemo(() => createSurfaceTexture(1024, 128, (context) => {
    context.clearRect(0, 0, 1024, 128);
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "38px Georgia, serif";
    context.fillText(text.toUpperCase().split("").join(" "), 512, 64);
  }), [text, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh><planeGeometry args={[width, height]} /><meshBasicMaterial map={texture} transparent depthWrite={false} /></mesh>;
}

function Bottle({ product, position, onSelect, onHover, reducedMotion, dragDistance }: {
  product: BoutiqueProduct;
  position: [number, number, number];
  onSelect: SceneProps["onSelect"];
  onHover: SceneProps["onHover"];
  reducedMotion: boolean;
  dragDistance: RefObject<number>;
}) {
  const group = useRef<THREE.Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const [hovered, setHovered] = useState(false);
  const label = useBottleLabel(product);
  const round = product.shape === "round";
  useEffect(() => {
    if (!group.current) return;
    const tween = gsap.to(group.current.position, { y: position[1] + (hovered ? 0.065 : 0), duration: reducedMotion ? 0 : 0.3, ease: "power2.out", onUpdate: invalidate });
    return () => { tween.kill(); };
  }, [hovered, position, reducedMotion, invalidate]);

  const enter = (event: ThreeEvent<PointerEvent>) => {
    if (event.buttons) return;
    event.stopPropagation();
    setHovered(true);
    onHover(product, { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY });
  };
  const leave = () => { setHovered(false); onHover(null); };
  return (
    <group ref={group} position={position} scale={0.84}
      onPointerOver={enter} onPointerOut={leave}
      onPointerMove={(event) => { if (hovered && !event.buttons) onHover(product, { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY }); }}
      onClick={(event) => {
        event.stopPropagation();
        if (dragDistance.current > 6) return;
        leave();
        onSelect(product);
      }}>
      {round ? (
        <mesh position={[0, 0.47, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.27, 0.29, 0.78, 32]} />
          <meshPhysicalMaterial color={product.color} metalness={0.06} roughness={0.12} clearcoat={1} clearcoatRoughness={0.1} envMapIntensity={1.1} emissive={product.color} emissiveIntensity={hovered ? 0.16 : 0} />
        </mesh>
      ) : (
        <RoundedBox args={[0.57, 0.78, 0.36]} radius={0.055} smoothness={3} position={[0, 0.47, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color={product.color} metalness={0.04} roughness={0.11} clearcoat={1} clearcoatRoughness={0.1} envMapIntensity={1.1} emissive={product.color} emissiveIntensity={hovered ? 0.16 : 0} />
        </RoundedBox>
      )}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[round ? 0.42 : 0.49, 0.05, round ? 0.42 : 0.3]} />
        <meshStandardMaterial color="#e7ddc8" metalness={0.3} roughness={0.12} />
      </mesh>
      <mesh position={[0, 0.91, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.14, 24]} /><meshStandardMaterial color="#b29b72" metalness={0.85} roughness={0.26} />
      </mesh>
      {round ? <mesh position={[0, 1.075, 0]} castShadow><sphereGeometry args={[.155, 24, 16]} /><meshPhysicalMaterial color="#302a25" metalness={.25} roughness={.12} clearcoat={1} /></mesh> : <RoundedBox args={[0.33, 0.24, 0.28]} position={[0, 1.075, 0]} radius={0.025} smoothness={2} castShadow>
        <meshStandardMaterial color="#c8a45c" metalness={.92} roughness={.2} />
      </RoundedBox>}
      <mesh position={[0, 0.49, round ? 0.295 : 0.184]}>
        <planeGeometry args={[0.36, 0.45]} /><meshStandardMaterial map={label} roughness={0.84} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <mesh position={[0, 0.016, 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.32, 0.35, 40]} />
        <meshBasicMaterial color={product.color} transparent opacity={hovered ? 0.8 : 0.17} depthWrite={false} />
      </mesh>
      <mesh position={[0, .008, .01]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, .62, 1]}><circleGeometry args={[.32, 32]} /><meshBasicMaterial color="#6c5032" transparent opacity={.12} depthWrite={false} /></mesh>
    </group>
  );
}

function Shelf({ category, ...props }: { category: BoutiqueCategory } & Pick<SceneProps, "onSelect" | "onHover" | "reducedMotion"> & { dragDistance: RefObject<number> }) {
  const products = BOUTIQUE_PRODUCTS.filter((product) => product.category === category.id);
  const glow = useMemo(() => createSurfaceTexture(16, 256, (context) => {
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, "rgba(255, 221, 156, .78)");
    gradient.addColorStop(.3, "rgba(255, 225, 174, .32)");
    gradient.addColorStop(1, "rgba(255, 231, 194, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 16, 256);
  }), []);
  const recessShade = useMemo(() => createSurfaceTexture(512, 256, (context) => {
    const sides = context.createLinearGradient(0, 0, 512, 0);
    sides.addColorStop(0, "rgba(94, 68, 34, .22)"); sides.addColorStop(.08, "rgba(94, 68, 34, 0)");
    sides.addColorStop(.92, "rgba(94, 68, 34, 0)"); sides.addColorStop(1, "rgba(94, 68, 34, .22)");
    context.fillStyle = sides; context.fillRect(0, 0, 512, 256);
    const edges = context.createLinearGradient(0, 0, 0, 256);
    edges.addColorStop(0, "rgba(94, 68, 34, .16)"); edges.addColorStop(.16, "rgba(94, 68, 34, 0)");
    edges.addColorStop(.9, "rgba(94, 68, 34, 0)"); edges.addColorStop(1, "rgba(94, 68, 34, .08)");
    context.fillStyle = edges; context.fillRect(0, 0, 512, 256);
  }), []);
  useEffect(() => () => { glow.dispose(); recessShade.dispose(); }, [glow, recessShade]);
  return (
    <group position={category.position} rotation={[0, category.rotation, 0]}>
      <mesh position={[0, 0.65, 0.05]} receiveShadow>
        <planeGeometry args={[category.width + .05, 1.3]} />
        <meshStandardMaterial color="#dac5a2" roughness={.85} />
      </mesh>
      <mesh position={[0, .88, .055]}>
        <planeGeometry args={[category.width + .04, .86]} />
        <meshBasicMaterial map={glow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, .65, .06]}><planeGeometry args={[category.width + .04, 1.3]} /><meshBasicMaterial map={recessShade} transparent depthWrite={false} toneMapped={false} /></mesh>
      <RoundedBox args={[category.width + .26, .13, .86]} radius={.012} smoothness={2} position={[0, 0, .3]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#f3eee3" roughness={.28} clearcoat={.25} />
      </RoundedBox>
      <mesh position={[0, -.034, .734]}>
        <boxGeometry args={[category.width + .22, .012, .012]} /><meshStandardMaterial color="#d2bb8a" metalness={.75} roughness={.3} />
      </mesh>
      <mesh position={[0, 1.302, .16]}>
        <boxGeometry args={[category.width - .04, .02, .055]} /><meshBasicMaterial color="#ffd28a" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1, .85]} color="#ffdb9d" intensity={4} distance={3.8} decay={2} />
      <group position={[0, 1.15, .07]}><WallLettering text={category.name} width={2.7} height={.22} color="#8e7549" /></group>
      {products.map((product, index) => <Bottle key={product.id} product={product} position={[(index - 1.5) * (category.width / 5), .07, .35]} {...props} />)}
    </group>
  );
}

function CameraRig({ command, controlsRef, reducedMotion, paused, onManualLook, onHover, dragDistance }: Pick<SceneProps, "command" | "controlsRef" | "reducedMotion" | "paused" | "onManualLook" | "onHover"> & { dragDistance: RefObject<number> }) {
  const { camera, gl, size, invalidate } = useThree();
  const view = useRef({ yaw: 0, pitch: -0.015, fov: 55 });
  const target = useMemo(() => new THREE.Vector3(), []);
  const tween = useRef<gsap.core.Tween | null>(null);
  const manualView = useRef(false);
  const lastCommandSequence = useRef(-1);
  const pausedRef = useRef(paused);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    camera.position.copy(EYE);
    if (lastCommandSequence.current !== command.sequence) {
      lastCommandSequence.current = command.sequence;
      manualView.current = false;
    }
    // Resizing a manually turned view must not jump back to a previous shelf.
    if (manualView.current) { invalidate(); return; }
    const category = command.category ? CATEGORY_BY_ID[command.category] : null;
    const aspect = size.width / size.height;
    let yaw = 0, pitch = -0.015, fov = aspect < 0.8 ? 76 : 55;
    if (category) {
      const dx = category.position[0] - EYE.x;
      const dy = category.position[1] + 0.58 - EYE.y;
      const dz = category.position[2] + (category.wall === "middle" ? 0.4 : 0) - EYE.z;
      const distance = Math.hypot(dx, dz);
      yaw = Math.atan2(dx, -dz);
      pitch = Math.atan2(dy, distance);
      const projectedWidth = Math.abs(Math.cos(category.rotation) * Math.cos(yaw) - Math.sin(category.rotation) * Math.sin(yaw)) * category.width;
      fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.92 / distance, (projectedWidth / 2 + 0.5) / (distance * aspect)))), 23, 82);
    }
    tween.current?.kill();
    tween.current = gsap.to(view.current, { yaw, pitch, fov, duration: reducedMotion ? 0 : 1.25, ease: "power3.inOut", onUpdate: () => { perspective.updateProjectionMatrix(); invalidate(); } });
    return () => { tween.current?.kill(); };
  }, [camera, command, size.width, size.height, reducedMotion, invalidate]);

  useEffect(() => {
    const canvas = gl.domElement;
    let pointer: { id: number; x: number; y: number; yaw: number; pitch: number } | null = null;
    const animate = (values: Partial<typeof view.current>, duration = 0.45) => {
      tween.current?.kill();
      tween.current = gsap.to(view.current, { ...values, duration: reducedMotion ? 0 : duration, ease: "power2.out", onUpdate: invalidate });
    };
    controlsRef.current = {
      reset: () => { manualView.current = false; animate({ yaw: 0, pitch: -0.015, fov: size.width / size.height < 0.8 ? 76 : 55 }, 0.9); },
      zoom: (direction) => animate({ fov: THREE.MathUtils.clamp(view.current.fov + direction * 7, 23, 82) }),
      pan: (direction) => { manualView.current = true; onManualLook(); animate({ yaw: THREE.MathUtils.clamp(view.current.yaw + direction * 0.2, -1.1, 1.1) }); },
    };
    const down = (event: PointerEvent) => {
      if (pausedRef.current || !event.isPrimary || event.button !== 0) return;
      tween.current?.kill();
      dragDistance.current = 0;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: view.current.yaw, pitch: view.current.pitch };
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
      dragDistance.current = Math.hypot(dx, dy);
      if (dragDistance.current < 6) return;
      manualView.current = true;
      canvas.style.cursor = "grabbing";
      onHover(null);
      onManualLook();
      view.current.yaw = THREE.MathUtils.clamp(pointer.yaw - dx * 0.0025, -1.1, 1.1);
      view.current.pitch = THREE.MathUtils.clamp(pointer.pitch + dy * 0.0018, -0.3, 0.32);
      invalidate();
    };
    const up = (event: PointerEvent) => {
      if (pointer?.id !== event.pointerId) return;
      pointer = null;
      canvas.style.cursor = "grab";
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("lostpointercapture", up);
    return () => {
      tween.current?.kill();
      controlsRef.current = null;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
    };
  }, [gl, controlsRef, dragDistance, reducedMotion, onManualLook, onHover, size.width, size.height, invalidate]);

  useFrame(() => {
    const { yaw, pitch, fov } = view.current;
    target.set(EYE.x + Math.sin(yaw) * Math.cos(pitch), EYE.y + Math.sin(pitch), EYE.z - Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(target);
    const perspective = camera as THREE.PerspectiveCamera;
    // React Three Fiber owns the camera object; changing projection in the frame loop is intentional.
    // eslint-disable-next-line react-hooks/immutability
    if (perspective.fov !== fov) { perspective.fov = fov; perspective.updateProjectionMatrix(); }
  });
  return null;
}

function SceneReady({ onReady }: { onReady: () => void }) {
  useEffect(() => { onReady(); }, [onReady]);
  return null;
}

function ContextWatch({ onUnavailable }: { onUnavailable: () => void }) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); onUnavailable(); };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [canvas, onUnavailable]);
  return null;
}

export default function BoutiqueScene(props: SceneProps) {
  const dragDistance = useRef(0);
  const [lowPower, setLowPower] = useState(false);
  return (
    <Canvas shadows={lowPower ? false : "percentage"} dpr={lowPower ? 1 : [1, 1.5]} frameloop="demand" camera={{ position: EYE.toArray(), fov: 55, near: 0.1, far: 45 }}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
      fallback={<span>3D is unavailable. Use Browse bottles to explore the collection.</span>}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        const low = window.matchMedia("(max-width: 767px)").matches;
        setLowPower(low);
      }}>
      <color attach="background" args={["#e5dccd"]} />
      <ambientLight intensity={.75} color="#fff8ed" />
      <hemisphereLight args={["#fffaf2", "#bfb4a2", 1.3]} />
      <directionalLight position={[-3, 7, 5]} intensity={1.65} color="#fff5e3" castShadow={!lowPower} shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={8} shadow-camera-bottom={-4} shadow-normalBias={.04} shadow-bias={-.0001} shadow-radius={4} />
      <Suspense fallback={null}>
        <Environment resolution={128} frames={1}>
          <color attach="background" args={["#b7ad95"]} />
          <Lightformer form="rect" intensity={2.5} color="#fff7e8" scale={[8, 4, 1]} position={[0, 5, -2]} rotation={[Math.PI / 2, 0, 0]} />
          <Lightformer form="rect" intensity={2} color="#ffffff" scale={[2, 6, 1]} position={[-5, 2, 2]} rotation={[0, Math.PI / 2, 0]} />
          <Lightformer form="rect" intensity={2} color="#ffe5b5" scale={[2, 6, 1]} position={[5, 2, 2]} rotation={[0, -Math.PI / 2, 0]} />
          <Lightformer form="rect" intensity={1.5} color="#fffaf0" scale={[5, 3, 1]} position={[0, 2, 6]} />
        </Environment>
        <BoutiqueArchitecture />
        {BOUTIQUE_CATEGORIES.map((category) => <Shelf key={category.id} category={category} onSelect={props.onSelect} onHover={props.onHover} reducedMotion={props.reducedMotion} dragDistance={dragDistance} />)}
        <SceneReady onReady={props.onReady} />
      </Suspense>
      <CameraRig {...props} dragDistance={dragDistance} />
      <ContextWatch onUnavailable={props.onUnavailable} />
    </Canvas>
  );
}
