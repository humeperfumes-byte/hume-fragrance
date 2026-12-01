"use client";

import { useEffect, useMemo, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { BOUTIQUE_CATEGORIES, type WallId } from "./catalog";

export function createSurfaceTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function useFinishes() {
  const maps = useMemo(() => {
    let seed = 7829;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const plaster = createSurfaceTexture(256, 256, (context) => {
      const pixels = context.createImageData(256, 256);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const value = 170 + Math.floor(random() * 65);
        pixels.data[i] = value; pixels.data[i + 1] = value; pixels.data[i + 2] = value; pixels.data[i + 3] = 255;
      }
      context.putImageData(pixels, 0, 0);
    });
    plaster.colorSpace = THREE.NoColorSpace;
    plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
    plaster.repeat.set(5, 3);
    const marble = createSurfaceTexture(1024, 1024, (context) => {
      context.fillStyle = "#e8e3d9";
      context.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 28; i++) {
        context.beginPath();
        const x = random() * 1400 - 200;
        const y = random() * 900;
        context.moveTo(x, y);
        context.bezierCurveTo(x + 180, y + 90, x - 110, y + 240, x + 520, y + 650);
        context.strokeStyle = `rgba(128, 115, 94, ${0.025 + random() * 0.045})`;
        context.lineWidth = 0.5 + random() * 2;
        context.stroke();
      }
    });
    marble.wrapS = marble.wrapT = THREE.RepeatWrapping;
    marble.repeat.set(3, 4);
    const halo = createSurfaceTexture(512, 256, (context) => {
      const gradient = context.createRadialGradient(256, 128, 4, 256, 128, 255);
      gradient.addColorStop(0, "rgba(255, 199, 91, 0.65)");
      gradient.addColorStop(0.5, "rgba(255, 211, 131, 0.28)");
      gradient.addColorStop(1, "rgba(255, 216, 147, 0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 512, 256);
    });
    return { plaster, marble, halo };
  }, []);
  useEffect(() => () => Object.values(maps).forEach((map) => map.dispose()), [maps]);
  return maps;
}

/** Original serif letter outlines, extruded as real metal rather than a flat logo. */
function createWordmarkGeometry() {
  const h = new THREE.Shape();
  h.moveTo(0, 0); h.lineTo(.32, 0); h.lineTo(.32, .035); h.lineTo(.245, .06); h.lineTo(.245, .46);
  h.lineTo(.655, .46); h.lineTo(.655, .06); h.lineTo(.58, .035); h.lineTo(.58, 0); h.lineTo(.9, 0);
  h.lineTo(.9, .035); h.lineTo(.815, .06); h.lineTo(.815, .94); h.lineTo(.9, .965); h.lineTo(.9, 1);
  h.lineTo(.58, 1); h.lineTo(.58, .965); h.lineTo(.655, .94); h.lineTo(.655, .53); h.lineTo(.245, .53);
  h.lineTo(.245, .94); h.lineTo(.32, .965); h.lineTo(.32, 1); h.lineTo(0, 1); h.lineTo(0, .965);
  h.lineTo(.085, .94); h.lineTo(.085, .06); h.lineTo(0, .035); h.closePath();

  const u = new THREE.Shape();
  u.moveTo(1.1, 1); u.lineTo(1.43, 1); u.lineTo(1.43, .965); u.lineTo(1.35, .94); u.lineTo(1.35, .32);
  u.bezierCurveTo(1.35, -.01, 1.82, -.01, 1.82, .32); u.lineTo(1.82, .94); u.lineTo(1.73, .965);
  u.lineTo(1.73, 1); u.lineTo(1.98, 1); u.lineTo(1.98, .965); u.lineTo(1.9, .94); u.lineTo(1.9, .31);
  u.bezierCurveTo(1.9, -.12, 1.18, -.12, 1.18, .31); u.lineTo(1.18, .94); u.lineTo(1.1, .965); u.closePath();

  const m = new THREE.Shape();
  m.moveTo(2.19, 0); m.lineTo(2.46, 0); m.lineTo(2.46, .035); m.lineTo(2.37, .065);
  m.lineTo(2.37, .86); m.lineTo(2.73, .02); m.lineTo(2.78, .02); m.lineTo(3.13, .89);
  m.lineTo(3.13, .06); m.lineTo(3.05, .035); m.lineTo(3.05, 0); m.lineTo(3.38, 0);
  m.lineTo(3.38, .035); m.lineTo(3.3, .06); m.lineTo(3.3, .94); m.lineTo(3.38, .965); m.lineTo(3.38, 1);
  m.lineTo(3.12, 1); m.lineTo(2.81, .25); m.lineTo(2.49, 1); m.lineTo(2.19, 1);
  m.lineTo(2.19, .965); m.lineTo(2.28, .94); m.lineTo(2.28, .065); m.lineTo(2.19, .035); m.closePath();

  const e = new THREE.Shape();
  e.moveTo(3.58, 0); e.lineTo(4.38, 0); e.lineTo(4.43, .25); e.lineTo(4.39, .25);
  e.lineTo(4.27, .07); e.lineTo(3.83, .07); e.lineTo(3.83, .47); e.lineTo(4.08, .47);
  e.lineTo(4.13, .35); e.lineTo(4.17, .35); e.lineTo(4.17, .66); e.lineTo(4.13, .66);
  e.lineTo(4.08, .54); e.lineTo(3.83, .54); e.lineTo(3.83, .93); e.lineTo(4.25, .93);
  e.lineTo(4.35, .77); e.lineTo(4.39, .77); e.lineTo(4.36, 1); e.lineTo(3.58, 1);
  e.lineTo(3.58, .965); e.lineTo(3.66, .94); e.lineTo(3.66, .06); e.lineTo(3.58, .035); e.closePath();
  const geometry = new THREE.ExtrudeGeometry([h, u, m, e], { depth: .045, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 3, curveSegments: 20 });
  geometry.center();
  return geometry;
}

function GoldWordmark({ halo }: { halo: THREE.Texture }) {
  const geometry = useMemo(createWordmarkGeometry, []);
  const subtitle = useMemo(() => createSurfaceTexture(1024, 160, (context) => {
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "44px Arial, sans-serif";
    const gradient = context.createLinearGradient(0, 35, 0, 130);
    gradient.addColorStop(0, "#a27a2e"); gradient.addColorStop(.4, "#c2a05b"); gradient.addColorStop(.6, "#87601f"); gradient.addColorStop(1, "#aa823b");
    context.fillStyle = gradient;
    context.shadowColor = "rgba(111, 77, 24, 0.35)"; context.shadowBlur = 3; context.shadowOffsetY = 4;
    context.fillText("F R A G R A N C E", 512, 80);
  }), []);
  useEffect(() => () => { geometry.dispose(); subtitle.dispose(); }, [geometry, subtitle]);
  return <group position={[0, 4.72, -5.095]}>
    <mesh position={[0, 0, -.035]}><planeGeometry args={[5.2, 1.55]} /><meshBasicMaterial map={halo} transparent depthWrite={false} opacity={.85} /></mesh>
    <mesh geometry={geometry} scale={[.92, .92, .92]} position={[0, .12, .07]} castShadow>
      <meshPhysicalMaterial color="#be963f" metalness={.9} roughness={.25} clearcoat={.3} envMapIntensity={1.4} />
    </mesh>
    <mesh position={[0, -.62, .045]}><planeGeometry args={[3.8, .5]} /><meshBasicMaterial map={subtitle} transparent depthWrite={false} toneMapped={false} /></mesh>
    <pointLight position={[0, .15, .3]} color="#ffce82" intensity={1.2} distance={2.2} />
  </group>;
}

function CabinetFrame({ wall }: { wall: WallId }) {
  const rows = BOUTIQUE_CATEGORIES.filter((category) => category.wall === wall);
  const first = rows[0];
  const bottom = Math.min(...rows.map((row) => row.position[1])) - .08;
  const top = Math.max(...rows.map((row) => row.position[1])) + 1.36;
  const height = top - bottom;
  return <group position={[first.position[0], 0, first.position[2]]} rotation={[0, first.rotation, 0]}>
    <mesh position={[0, (top + bottom) / 2, -.025]} receiveShadow><boxGeometry args={[first.width + .42, height, .13]} /><meshStandardMaterial color="#e5d8c0" roughness={.9} /></mesh>
    {[-1, 1].map((side) => <group key={side}>
      <RoundedBox args={[.16, height + .12, .86]} radius={.015} smoothness={2} position={[side * (first.width / 2 + .12), (top + bottom) / 2, .3]} castShadow receiveShadow><meshPhysicalMaterial color="#f3eee3" roughness={.3} clearcoat={.2} /></RoundedBox>
      <mesh position={[side * (first.width / 2 + .225), (top + bottom) / 2, .715]}><boxGeometry args={[.013, height + .12, .012]} /><meshStandardMaterial color="#c3a36c" metalness={.75} roughness={.3} /></mesh>
    </group>)}
    <RoundedBox args={[first.width + .4, .16, .86]} radius={.015} smoothness={2} position={[0, top + .015, .3]} castShadow receiveShadow><meshPhysicalMaterial color="#f3eee3" roughness={.3} clearcoat={.2} /></RoundedBox>
    <mesh position={[0, bottom - .1, .16]}><boxGeometry args={[first.width + .32, .08, .55]} /><meshStandardMaterial color="#be9f67" metalness={.65} roughness={.28} /></mesh>
  </group>;
}

function OliveTree() {
  const leaves = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (!leaves.current) return;
    const object = new THREE.Object3D();
    for (let i = 0; i < 60; i++) {
      const angle = i * 2.399963;
      const radius = .13 + (i % 9) * .055;
      object.position.set(Math.cos(angle) * radius, .75 + (i % 17) * .077, Math.sin(angle) * radius);
      object.rotation.set(Math.sin(angle) * .9, angle, Math.cos(angle) * .7);
      object.scale.set(.08, .17 + (i % 3) * .025, .025);
      object.updateMatrix();
      leaves.current.setMatrixAt(i, object.matrix);
      leaves.current.setColorAt(i, new THREE.Color(i % 3 === 0 ? "#7c8260" : "#566044"));
    }
    leaves.current.instanceMatrix.needsUpdate = true;
    if (leaves.current.instanceColor) leaves.current.instanceColor.needsUpdate = true;
  }, []);
  return <group position={[-4.52, -.95, -4.3]}>
    <mesh position={[0, .28, 0]} castShadow receiveShadow><cylinderGeometry args={[.29, .22, .56, 32]} /><meshStandardMaterial color="#d8ccb5" roughness={.72} /></mesh>
    <mesh position={[0, .566, 0]}><cylinderGeometry args={[.265, .265, .015, 24]} /><meshStandardMaterial color="#655444" roughness={1} /></mesh>
    <mesh position={[0, 1.12, 0]}><cylinderGeometry args={[.018, .034, 1.2, 8]} /><meshStandardMaterial color="#796146" roughness={1} /></mesh>
    <instancedMesh ref={leaves} args={[undefined, undefined, 60]}><sphereGeometry args={[1, 6, 4]} /><meshStandardMaterial roughness={.8} /></instancedMesh>
  </group>;
}

export default function BoutiqueArchitecture() {
  const { plaster, marble, halo } = useFinishes();
  return <group>
    <mesh position={[0, 2.4, -5.34]} receiveShadow><boxGeometry args={[11.4, 6.7, .4]} /><meshStandardMaterial color="#e5dccd" bumpMap={plaster} bumpScale={.035} roughness={.93} /></mesh>
    {[-5.57, 5.57].map((x) => <mesh key={x} position={[x, 2.4, 0]} receiveShadow><boxGeometry args={[.4, 6.7, 11]} /><meshStandardMaterial color="#e2d8c7" bumpMap={plaster} bumpScale={.035} roughness={.93} /></mesh>)}
    <mesh position={[0, -.95, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[11.5, 14]} /><meshStandardMaterial map={marble} roughness={.32} metalness={.12} envMapIntensity={.45} /></mesh>
    <mesh position={[0, 5.74, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[11.5, 14]} /><meshStandardMaterial color="#e8dfcf" roughness={.95} /></mesh>
    {[-4.65, 4.65].map((x) => <group key={x}>
      <mesh position={[x, 2.3, -5.105]}><boxGeometry args={[.15, 6.5, .08]} /><meshStandardMaterial color="#b29258" metalness={.8} roughness={.3} /></mesh>
      <mesh position={[x + (x < 0 ? .13 : -.13), 2.3, -5.065]}><boxGeometry args={[.035, 6.5, .025]} /><meshBasicMaterial color="#ffe3a5" /></mesh>
      <mesh position={[x + (x < 0 ? .2 : -.2), 2.3, -5.085]}><planeGeometry args={[.42, 6.5]} /><meshBasicMaterial map={halo} transparent opacity={.5} depthWrite={false} /></mesh>
    </group>)}
    {[-1, 1].map((side) => <mesh key={side} position={[side * 5.32, 5.56, 0]}><boxGeometry args={[.035, .025, 10.5]} /><meshBasicMaterial color="#ffe1a4" /></mesh>)}
    {[-3.5, -1.2, 1.1, 3.4].map((x) => <mesh key={x} position={[x, -.943, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[.008, 14]} /><meshBasicMaterial color="#a89e8b" transparent opacity={.3} /></mesh>)}
    {[-3.2, -.9, 1.4, 3.7, 6].map((z) => <mesh key={z} position={[0, -.942, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[11.5, .008]} /><meshBasicMaterial color="#a89e8b" transparent opacity={.3} /></mesh>)}
    <GoldWordmark halo={halo} />
    <CabinetFrame wall="left" /><CabinetFrame wall="middle" /><CabinetFrame wall="right" />
    <OliveTree />
  </group>;
}
