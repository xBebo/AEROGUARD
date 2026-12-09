"use client";

// Canvas, lighting and camera shared by every 3D view. The environment map is built
// from local light panels (Lightformer), so nothing is fetched at run time.
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  camera?: [number, number, number];
  fov?: number;
  autoRotate?: boolean;
  /** Sky-style backdrop for flight scenes; otherwise the dark studio. */
  sky?: boolean;
  shadowY?: number;
  minDistance?: number;
  maxDistance?: number;
  /** "never" pauses rendering, e.g. while the canvas is scrolled out of view. */
  frameloop?: "always" | "demand" | "never";
}

export function Stage({ children, camera = [4.5, 1.6, 5.5], fov = 35, autoRotate = true, sky = false, shadowY = -1.6, minDistance = 3, maxDistance = 14, frameloop = "always" }: Props) {
  const background = sky ? "#bcd3e6" : "#0f1113";
  return (
    <Canvas
      shadows
      frameloop={frameloop}
      dpr={[1, 2]}
      camera={{ position: camera, fov, near: 0.1, far: 100 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => gl.setClearColor(background)}
    >
      <color attach="background" args={[background]} />
      <fog attach="fog" args={[background, sky ? 12 : 10, sky ? 30 : 22]} />
      <ambientLight intensity={sky ? 0.7 : 0.25} />
      <directionalLight position={[5, 8, 4]} intensity={sky ? 2.2 : 1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-6, 2, -4]} intensity={sky ? 0.6 : 0.5} color={sky ? "#ffffff" : "#8db6dd"} />
      <Suspense fallback={null}>
        {children}
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.5} position={[0, 5, -2]} scale={[10, 2, 1]} />
          <Lightformer form="rect" intensity={1.2} position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} />
          <Lightformer form="rect" intensity={1.2} position={[5, 1, 2]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} color={sky ? "#ffffff" : "#f5d9b0"} />
          <Lightformer form="ring" intensity={0.8} position={[0, -3, 4]} scale={3} />
        </Environment>
        {!sky && <ContactShadows position={[0, shadowY, 0]} opacity={0.5} scale={12} blur={2.6} far={4} />}
      </Suspense>
      <OrbitControls makeDefault enableDamping dampingFactor={0.06} autoRotate={autoRotate} autoRotateSpeed={0.45} minDistance={minDistance} maxDistance={maxDistance} enablePan={false} />
    </Canvas>
  );
}
