import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { CAMERA, STATIONS, TIMES, WORDS } from "../film/plan";

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function makeCharacterTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f2c6a0";
  ctx.strokeStyle = "#141414";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 200, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#141414";
  ctx.beginPath();
  ctx.arc(216, 185, 14, 0, Math.PI * 2);
  ctx.arc(296, 185, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(256, 232, 34, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.fillStyle = "#2b4c7e";
  ctx.fillRect(166, 315, 180, 150);
  ctx.strokeRect(166, 315, 180, 150);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, 256, 495);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const Scene: React.FC<{ timeSec: number }> = ({ timeSec }) => {
  const activeEvent = useMemo(() => {
    let currentStation = STATIONS.S1_TAVAN;
    for (const ev of CAMERA) {
      const t = TIMES[ev.atWord]?.start ?? 0;
      if (timeSec >= t) {
        currentStation = STATIONS[ev.to];
      }
    }
    return currentStation;
  }, [timeSec]);

  const charTex = useMemo(() => makeCharacterTexture("ANLATICI"), []);

  return (
    <>
      <color attach="background" args={["#d9c3a3"]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 9, 6]} intensity={1.6} color="#fff1d6" />

      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#b88b62" />
      </mesh>
      <mesh position={[0, 2.5, -4]}>
        <boxGeometry args={[12, 5, 0.4]} />
        <meshStandardMaterial color="#9e734e" />
      </mesh>

      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[1.1, 1.3, 0.9, 24]} />
        <meshStandardMaterial color="#7d5a3c" />
      </mesh>

      <mesh position={[0, 1.45, 0.6]}>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial map={charTex} transparent side={THREE.DoubleSide} />
      </mesh>

      <perspectiveCamera
        makeDefault
        fov={activeEvent.fovDeg}
        position={activeEvent.pos}
        onUpdate={(c) => c.lookAt(...activeEvent.lookAt)}
      />
    </>
  );
};

export const ShortMain: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;

  const activeWord = useMemo(() => {
    for (let i = 0; i < TIMES.length; i++) {
      if (timeSec >= TIMES[i].start && timeSec <= TIMES[i].end + 0.15) {
        return WORDS[i];
      }
    }
    return "";
  }, [timeSec]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#1a1410" }}>
      <CanvasErrorBoundary
        fallback={
          <AbsoluteFill style={{ backgroundColor: "#3b2d22" }} />
        }
      >
        <ThreeCanvas
          width={width}
          height={height}
          gl={{ preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: false }}
        >
          <Scene timeSec={timeSec} />
        </ThreeCanvas>
      </CanvasErrorBoundary>

      {activeWord ? (
        <div
          style={{
            position: "absolute",
            top: "70%",
            left: 0,
            right: 0,
            textAlign: "center",
            color: "#ffffff",
            fontSize: 96,
            fontWeight: 900,
            letterSpacing: 2,
            textShadow:
              "-4px -4px 0 #000, 4px -4px 0 #000, -4px 4px 0 #000, 4px 4px 0 #000",
            fontFamily: "sans-serif",
          }}
        >
          {activeWord.replace(/[",.!?]/g, "")}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
