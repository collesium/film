import React, { useEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CAMERA, LIGHTS, STATIONS, TIMES, WORDS } from "../film/plan";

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

function makeFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f2c6a0";
  ctx.strokeStyle = "#141414";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 185, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kaşlar
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(155, 195);
  ctx.lineTo(225, 178);
  ctx.moveTo(287, 178);
  ctx.lineTo(357, 195);
  ctx.stroke();

  // Gözler
  ctx.fillStyle = "#141414";
  ctx.beginPath();
  ctx.arc(198, 232, 18, 0, Math.PI * 2);
  ctx.arc(314, 232, 18, 0, Math.PI * 2);
  ctx.fill();

  // Ağız
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(256, 315, 58, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

const CameraRig: React.FC<{ timeSec: number }> = ({ timeSec }) => {
  const { camera } = useThree();

  useEffect(() => {
    const transDur = 1.1;
    let prev = STATIONS.S1_TAVAN;
    let target = STATIONS.S1_TAVAN;
    let eventTime = 0;

    for (const ev of CAMERA) {
      const t = TIMES[ev.atWord]?.start ?? 0;
      if (timeSec >= t) {
        prev = target;
        target = STATIONS[ev.to];
        eventTime = t;
      }
    }

    const alpha = smoothstep((timeSec - eventTime) / transDur);
    const swayX = Math.sin(timeSec * 0.95) * 0.22;
    const swayY = Math.cos(timeSec * 0.7) * 0.1;

    camera.position.set(
      lerp(prev.pos[0], target.pos[0], alpha) + swayX,
      lerp(prev.pos[1], target.pos[1], alpha) + swayY,
      lerp(prev.pos[2], target.pos[2], alpha)
    );

    camera.lookAt(
      lerp(prev.lookAt[0], target.lookAt[0], alpha),
      lerp(prev.lookAt[1], target.lookAt[1], alpha),
      lerp(prev.lookAt[2], target.lookAt[2], alpha)
    );

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = lerp(prev.fovDeg, target.fovDeg, alpha);
      camera.updateProjectionMatrix();
    }
  }, [camera, timeSec]);

  return null;
};

const AnimatedCharacter: React.FC<{ timeSec: number; activeWord: string }> = ({
  timeSec,
  activeWord,
}) => {
  const faceTex = useMemo(() => makeFaceTexture(), []);
  const emphasis = activeWord.length > 0 ? 1 : 0.35;

  const stride = Math.sin(timeSec * 4.2);
  const bounce = Math.abs(Math.cos(timeSec * 4.2)) * 0.08 * emphasis;
  const torsoRotY = Math.sin(timeSec * 1.6) * 0.18;
  const leftArmRotZ = 0.45 + Math.sin(timeSec * 5.2) * 0.45 * emphasis;
  const rightArmRotZ = -0.45 - Math.cos(timeSec * 4.6) * 0.45 * emphasis;
  const headTiltZ = Math.sin(timeSec * 3.1) * 0.09 * emphasis;

  return (
    <group position={[0, 0.9 + bounce, 0.5]} rotation={[0, torsoRotY, 0]}>
      {/* Bacaklar */}
      <mesh position={[-0.22, -0.45, stride * 0.12]} rotation={[stride * 0.35, 0, 0]}>
        <boxGeometry args={[0.18, 0.65, 0.18]} />
        <meshStandardMaterial color="#27364b" />
      </mesh>
      <mesh position={[0.22, -0.45, -stride * 0.12]} rotation={[-stride * 0.35, 0, 0]}>
        <boxGeometry args={[0.18, 0.65, 0.18]} />
        <meshStandardMaterial color="#27364b" />
      </mesh>

      {/* Gövde */}
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[0.78, 0.85, 0.42]} />
        <meshStandardMaterial color="#2b4c7e" />
      </mesh>

      {/* Sol / Sağ Kol */}
      <group position={[-0.52, 0.48, 0]} rotation={[0, 0, leftArmRotZ]}>
        <mesh position={[0, -0.28, 0]}>
          <boxGeometry args={[0.16, 0.58, 0.16]} />
          <meshStandardMaterial color="#2b4c7e" />
        </mesh>
        <mesh position={[0, -0.6, 0]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color="#f2c6a0" />
        </mesh>
      </group>

      <group position={[0.52, 0.48, 0]} rotation={[0, 0, rightArmRotZ]}>
        <mesh position={[0, -0.28, 0]}>
          <boxGeometry args={[0.16, 0.58, 0.16]} />
          <meshStandardMaterial color="#2b4c7e" />
        </mesh>
        <mesh position={[0, -0.6, 0]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color="#f2c6a0" />
        </mesh>
      </group>

      {/* Kafa + Yüz */}
      <group position={[0, 0.92, 0]} rotation={[0, 0, headTiltZ]}>
        <mesh>
          <sphereGeometry args={[0.38, 20, 20]} />
          <meshStandardMaterial color="#f2c6a0" />
        </mesh>
        <mesh position={[0, 0, 0.36]}>
          <planeGeometry args={[0.66, 0.66]} />
          <meshBasicMaterial map={faceTex} transparent side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};

const SceneStructures: React.FC<{ timeSec: number }> = ({ timeSec }) => {
  const shelfPulse = 1 + Math.sin(timeSec * 2.0) * 0.02;

  return (
    <group>
      {/* Zemin */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color="#b88b62" />
      </mesh>

      {/* Arka duvar + sütunlar */}
      <mesh position={[0, 2.8, -4.2]}>
        <boxGeometry args={[16, 5.6, 0.4]} />
        <meshStandardMaterial color="#8f6746" />
      </mesh>
      <mesh position={[-4.5, 2.8, -3.7]}>
        <boxGeometry args={[0.65, 5.6, 0.65]} />
        <meshStandardMaterial color="#684930" />
      </mesh>
      <mesh position={[4.5, 2.8, -3.7]}>
        <boxGeometry args={[0.65, 5.6, 0.65]} />
        <meshStandardMaterial color="#684930" />
      </mesh>

      {/* Yan duvar panelleri */}
      <mesh position={[-6.5, 2.5, 0.5]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[10, 5, 0.35]} />
        <meshStandardMaterial color="#7d5a3c" />
      </mesh>
      <mesh position={[6.5, 2.5, 0.5]} rotation={[0, -Math.PI / 2, 0]}>
        <boxGeometry args={[10, 5, 0.35]} />
        <meshStandardMaterial color="#7d5a3c" />
      </mesh>

      {/* Ön tezgâh / ada */}
      <mesh position={[0, 0.48, 1.55]}>
        <boxGeometry args={[3.4, 0.96, 0.9]} />
        <meshStandardMaterial color="#5e3f28" />
      </mesh>

      {/* Duvar rafları ve kaplar */}
      <group scale={[shelfPulse, 1, 1]}>
        <mesh position={[-2.6, 2.5, -3.6]}>
          <boxGeometry args={[2.6, 0.16, 0.55]} />
          <meshStandardMaterial color="#4a3220" />
        </mesh>
        <mesh position={[2.6, 2.1, -3.6]}>
          <boxGeometry args={[2.6, 0.16, 0.55]} />
          <meshStandardMaterial color="#4a3220" />
        </mesh>
      </group>

      {/* Kavanoz / kazan / kutu yapıları */}
      <mesh position={[-3.2, 2.85, -3.55]}>
        <cylinderGeometry args={[0.24, 0.24, 0.52, 16]} />
        <meshStandardMaterial color="#4f7c8a" />
      </mesh>
      <mesh position={[-2.2, 2.8, -3.55]}>
        <boxGeometry args={[0.45, 0.42, 0.42]} />
        <meshStandardMaterial color="#c48b3f" />
      </mesh>
      <mesh position={[2.8, 2.48, -3.55]}>
        <cylinderGeometry args={[0.3, 0.35, 0.6, 18]} />
        <meshStandardMaterial color="#9c4a38" />
      </mesh>

      {/* Yan sandıklar */}
      <mesh position={[-3.2, 0.55, -1.3]} rotation={[0, 0.25, 0]}>
        <boxGeometry args={[1.1, 1.1, 1.1]} />
        <meshStandardMaterial color="#8c6239" />
      </mesh>
      <mesh position={[3.3, 0.42, -0.8]} rotation={[0, -0.3, 0]}>
        <boxGeometry args={[0.85, 0.85, 0.85]} />
        <meshStandardMaterial color="#755231" />
      </mesh>

      {/* Tavan lambası / kemer */}
      <mesh position={[0, 4.7, 0.4]}>
        <cylinderGeometry args={[0.55, 0.2, 0.35, 20]} />
        <meshStandardMaterial color="#d6b47c" />
      </mesh>
    </group>
  );
};

const Scene: React.FC<{ timeSec: number; activeWord: string }> = ({ timeSec, activeWord }) => {
  const lightMood = useMemo(() => {
    let mood = LIGHTS[0]?.id ?? "GUN_BASLANGIC";
    for (const l of LIGHTS) {
      const t = TIMES[l.fromWord]?.start ?? 0;
      if (timeSec >= t) mood = l.id;
    }
    if (mood === "OGLEN_ACIK") return { bg: "#e0c097", dir: "#ffe0b2", int: 1.9 };
    if (mood === "DONUS_AKSAM") return { bg: "#6c7a96", dir: "#c5d8f0", int: 1.4 };
    if (mood === "SON_KARAR") return { bg: "#3a312c", dir: "#ffd199", int: 2.1 };
    return { bg: "#d9c3a3", dir: "#fff1d6", int: 1.6 };
  }, [timeSec]);

  return (
    <>
      <color attach="background" args={[lightMood.bg]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 9, 6]} intensity={lightMood.int} color={lightMood.dir} />

      <SceneStructures timeSec={timeSec} />
      <AnimatedCharacter timeSec={timeSec} activeWord={activeWord} />
      <CameraRig timeSec={timeSec} />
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
      <CanvasErrorBoundary fallback={<AbsoluteFill style={{ backgroundColor: "#3b2d22" }} />}>
        <ThreeCanvas
          width={width}
          height={height}
          gl={{ preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: false }}
        >
          <Scene timeSec={timeSec} activeWord={activeWord} />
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
