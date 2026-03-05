import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Text3D, Center } from "@react-three/drei";
// @ts-expect-error typeface JSON has no type declarations
import helvetikerBold from "three/examples/fonts/helvetiker_bold.typeface.json";

function Scene() {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const progress = (frame / durationInFrames) * Math.PI * 2;

  // Gentle oscillating rotation for a seamless loop
  const rotationY = Math.sin(progress) * 0.3;

  // Orbiting directional light for dynamic shadows
  const lightX = Math.cos(progress) * 6;
  const lightZ = Math.sin(progress) * 6;

  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[lightX, 3, lightZ]} intensity={1.8} />

      <group rotation={[0, rotationY, 0]}>
        <Center>
          <Text3D
            font={helvetikerBold}
            size={2.6}
            height={0.55}
            bevelEnabled
            bevelThickness={0.03}
            bevelSize={0.015}
            bevelSegments={2}
          >
            PROJECTS
            <meshStandardMaterial
              color="white"
              metalness={0.1}
              roughness={0.6}
            />
          </Text3D>
        </Center>
      </group>
    </>
  );
}

export const ProjectsText: React.FC = () => {
  const { width, height } = useVideoConfig();

  return (
    <ThreeCanvas
      width={width}
      height={height}
      camera={{ position: [0, 0, 12], fov: 68 }}
      style={{ backgroundColor: "black" }}
    >
      <Scene />
    </ThreeCanvas>
  );
};
