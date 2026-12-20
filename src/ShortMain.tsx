import React, { useEffect, useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { CAMERA, LIGHTS, STATIONS, TIMES, WORDS } from "../film/plan";
import voiceAmp from "../public/audio/voice_amp.json";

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

function makeMouthTexture(openAmount: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const h = Math.max(8, Math.min(68, openAmount * 64));
  ctx.fillStyle = "#2b0d0d";
  ctx.strokeStyle = "#141414";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(128, 64, 48, h * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (openAmount > 0.25) {
    ctx.fillStyle = "#f4f1ea";
    ctx.fillRect(96, 36, 64, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFaceTexture(speaking: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#141414";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  const browLift = speaking ? -10 : 0;
  ctx.beginPath();
  ctx.moveTo(145, 195 + browLift);
  ctx.lineTo(222, 175 + browLift);
  ctx.moveTo(290, 175 + browLift);
  ctx.lineTo(367, 195 + browLift);
  ctx.stroke();

  ctx.fillStyle = "#141414";
  ctx.beginPath();
  ctx.arc(196, 236, 20, 0, Math.PI * 2);
  ctx.arc(316, 236, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(203, 229, 6, 0, Math.PI * 2);
  ctx.arc(323, 229, 6, 0, Math.PI * 2);
  ctx.fill();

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

type StationKey = keyof typeof STATIONS;

function getActiveStationKey(timeSec: number): StationKey {
  let key: StationKey = "S1_TAVAN";
  for (const ev of CAMERA) {
    const t = TIMES[ev.atWord]?.start ?? 0;
    if (timeSec >= t) key = ev.to as StationKey;
  }
  return key;
}

const CameraRig: React.FC<{ timeSec: number }> = ({ timeSec }) => {
  const { camera } = useThree();

  useEffect(() => {
    const transDur = 1.05;
    let prev: StationKey = "S1_TAVAN";
    let target: StationKey = "S1_TAVAN";
    let eventTime = 0;

    for (const ev of CAMERA) {
      const t = TIMES[ev.atWord]?.start ?? 0;
      if (timeSec >= t) {
        prev = target;
        target = ev.to as StationKey;
        eventTime = t;
      }
    }

    const alpha = smoothstep((timeSec - eventTime) / transDur);
    const pA = STATIONS[prev];
    const pB = STATIONS[target];

    const swayX = Math.sin(timeSec * 1.1) * 0.24;
    const swayY = Math.cos(timeSec * 0.8) * 0.12;

    camera.position.set(
      lerp(pA.pos[0], pB.pos[0], alpha) + swayX,
      lerp(pA.pos[1], pB.pos[1], alpha) + swayY,
      lerp(pA.pos[2], pB.pos[2], alpha)
    );

    camera.lookAt(
      lerp(pA.lookAt[0], pB.lookAt[0], alpha),
      lerp(pA.lookAt[1], pB.lookAt[1], alpha),
      lerp(pA.lookAt[2], pB.lookAt[2], alpha)
    );

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = lerp(pA.fovDeg, pB.fovDeg, alpha);
      camera.updateProjectionMatrix();
    }
  }, [camera, timeSec]);

  return null;
};

const AnimatedCharacter: React.FC<{
  timeSec: number;
  activeWord: string;
  stationKey: StationKey;
  mouthOpen: number;
  isSpeaking: boolean;
}> = ({ timeSec, stationKey, mouthOpen, isSpeaking }) => {
  const faceTex = useMemo(() => makeFaceTexture(isSpeaking), [isSpeaking]);
  const mouthTex = useMemo(() => makeMouthTexture(mouthOpen), [mouthOpen]);

  const emphasis = isSpeaking ? 1 : 0.3;
  const stride = Math.sin(timeSec * 4.4);
  const bounce = Math.abs(Math.cos(timeSec * 4.4)) * 0.09 * emphasis;
  const torsoRotY =
    Math.sin(timeSec * 1.7) * 0.22 +
    (stationKey === "S3_OCAK" ? -0.25 : stationKey === "S2_ODAK" ? 0.18 : 0);

  const leftArmRotZ = 0.55 + Math.sin(timeSec * 6.4) * 0.52 * emphasis;
  const rightArmRotZ = -0.55 - Math.cos(timeSec * 5.8) * 0.52 * emphasis;
  const headPitch = Math.sin(timeSec * 7.2) * 0.08 * emphasis;
  const headRoll = Math.cos(timeSec * 3.5) * 0.09 * emphasis;

  return (
    <group position={[0, 0.92 + bounce, 0.45]} rotation={[0, torsoRotY, 0]}>
      <mesh position={[-0.22, -0.45, stride * 0.14]} rotation={[stride * 0.38, 0, 0]}>
        <boxGeometry args={[0.19, 0.66, 0.19]} />
        <meshStandardMaterial color="#253246" />
      </mesh>
      <mesh position={[0.22, -0.45, -stride * 0.14]} rotation={[-stride * 0.38, 0, 0]}>
        <boxGeometry args={[0.19, 0.66, 0.19]} />
        <meshStandardMaterial color="#253246" />
      </mesh>

      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[0.82, 0.88, 0.44]} />
        <meshStandardMaterial color="#2b4c7e" />
      </mesh>
      <mesh position={[0, 0.58, 0.04]}>
        <boxGeometry args={[0.52, 0.12, 0.36]} />
        <meshStandardMaterial color="#d9c3a3" />
      </mesh>

      <group position={[-0.54, 0.5, 0]} rotation={[0.2 * emphasis, 0, leftArmRotZ]}>
        <mesh position={[0, -0.28, 0]}>
          <boxGeometry args={[0.17, 0.58, 0.17]} />
          <meshStandardMaterial color="#2b4c7e" />
        </mesh>
        <mesh position={[0, -0.61, 0]}>
          <sphereGeometry args={[0.12, 12, 12]} />
          <meshStandardMaterial color="#f2c6a0" />
        </mesh>
      </group>

      <group position={[0.54, 0.5, 0]} rotation={[-0.2 * emphasis, 0, rightArmRotZ]}>
        <mesh position={[0, -0.28, 0]}>
          <boxGeometry args={[0.17, 0.58, 0.17]} />
          <meshStandardMaterial color="#2b4c7e" />
        </mesh>
        <mesh position={[0, -0.61, 0]}>
          <sphereGeometry args={[0.12, 12, 12]} />
          <meshStandardMaterial color="#f2c6a0" />
        </mesh>
      </group>

      <group position={[0, 0.96, 0]} rotation={[headPitch, 0, headRoll]}>
        <mesh>
          <sphereGeometry args={[0.4, 22, 22]} />
          <meshStandardMaterial color="#f2c6a0" />
        </mesh>
        <mesh position={[0, 0.24, -0.02]}>
          <cylinderGeometry args={[0.36, 0.42, 0.22, 20]} />
          <meshStandardMaterial color="#3c2a1e" />
        </mesh>
        <mesh position={[0, 0.04, 0.38]}>
          <planeGeometry args={[0.68, 0.68]} />
          <meshBasicMaterial map={faceTex} transparent side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.17, 0.395]} scale={[1, 0.55 + mouthOpen * 0.75, 1]}>
          <planeGeometry args={[0.36, 0.22]} />
          <meshBasicMaterial map={mouthTex} transparent side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};

const SceneStructures: React.FC<{ timeSec: number; stationKey: StationKey }> = ({
  timeSec,
  stationKey,
}) => {
  const flameScale = 0.85 + Math.sin(timeSec * 15) * 0.22;
  const steamOffset = (timeSec * 0.7) % 1.4;

  return (
    <group>
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[22, 22]} />
        <meshStandardMaterial color="#b4865c" />
      </mesh>
      {[-3, 0, 3].map((x) => (
        <mesh key={x} position={[x, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.08, 14]} />
          <meshStandardMaterial color="#7d5838" />
        </mesh>
      ))}

      <mesh position={[0, 2.9, -4.4]}>
        <boxGeometry args={[18, 5.8, 0.45]} />
        <meshStandardMaterial color="#8a6242" />
      </mesh>
      <mesh position={[0, 3.3, -4.12]}>
        <boxGeometry args={[3.2, 2.2, 0.15]} />
        <meshStandardMaterial color="#e8dcc4" />
      </mesh>
      <mesh position={[0, 3.3, -4.04]}>
        <boxGeometry args={[0.14, 2.2, 0.22]} />
        <meshStandardMaterial color="#4a3220" />
      </mesh>
      <mesh position={[0, 3.3, -4.04]}>
        <boxGeometry args={[3.2, 0.14, 0.22]} />
        <meshStandardMaterial color="#4a3220" />
      </mesh>

      <mesh position={[-6.8, 2.6, 0.4]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[12, 5.2, 0.35]} />
        <meshStandardMaterial color="#785639" />
      </mesh>
      <mesh position={[6.8, 2.6, 0.4]} rotation={[0, -Math.PI / 2, 0]}>
        <boxGeometry args={[12, 5.2, 0.35]} />
        <meshStandardMaterial color="#785639" />
      </mesh>

      <mesh position={[0, 0.48, 1.65]}>
        <boxGeometry args={[4.2, 0.96, 1.0]} />
        <meshStandardMaterial color="#583b25" />
      </mesh>
      <mesh position={[1.15, 1.24, 1.65]}>
        <cylinderGeometry args={[0.42, 0.48, 0.56, 20]} />
        <meshStandardMaterial color="#3c434d" />
      </mesh>
      <mesh position={[1.15, 0.97, 1.65]} scale={[flameScale, flameScale, flameScale]}>
        <coneGeometry args={[0.32, 0.24, 12]} />
        <meshStandardMaterial color="#ff7b29" emissive="#ff5500" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[1.15, 1.65 + steamOffset, 1.65]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24 + steamOffset * 0.12, 0.04, 10, 20]} />
        <meshStandardMaterial color="#eceff4" transparent opacity={0.45} />
      </mesh>

      <mesh position={[-3.3, 2.5, -3.9]}>
        <boxGeometry args={[2.8, 0.16, 0.6]} />
        <meshStandardMaterial color="#4a3220" />
      </mesh>
      <mesh position={[3.3, 2.2, -3.9]}>
        <boxGeometry args={[2.8, 0.16, 0.6]} />
        <meshStandardMaterial color="#4a3220" />
      </mesh>
      <mesh position={[-3.9, 2.86, -3.85]}>
        <cylinderGeometry args={[0.25, 0.25, 0.56, 16]} />
        <meshStandardMaterial color="#4f7c8a" />
      </mesh>
      <mesh position={[-2.9, 2.8, -3.85]}>
        <boxGeometry args={[0.5, 0.45, 0.45]} />
        <meshStandardMaterial color="#c48b3f" />
      </mesh>
      <mesh position={[3.4, 2.58, -3.85]}>
        <cylinderGeometry args={[0.34, 0.38, 0.64, 18]} />
        <meshStandardMaterial color="#9c4a38" />
      </mesh>

      {stationKey === "S2_ODAK" ? (
        <mesh position={[-1.05, 1.04, 1.65]} rotation={[0, 0.35, 0]}>
          <boxGeometry args={[0.75, 0.14, 0.52]} />
          <meshStandardMaterial color="#d8b878" />
        </mesh>
      ) : null}
      {stationKey === "S3_OCAK" ? (
        <mesh position={[1.15, 0.98, 1.65]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.65 + Math.sin(timeSec * 8) * 0.06, 0.05, 12, 28]} />
          <meshStandardMaterial color="#ff9d42" emissive="#ff6a00" emissiveIntensity={1.6} />
        </mesh>
      ) : null}

      <mesh position={[-3.6, 0.55, -1.2]} rotation={[0, 0.28, 0]}>
        <boxGeometry args={[1.15, 1.15, 1.15]} />
        <meshStandardMaterial color="#8c6239" />
      </mesh>
      <mesh position={[3.7, 0.52, -0.6]}>
        <cylinderGeometry args={[0.52, 0.56, 1.04, 18]} />
        <meshStandardMaterial color="#755231" />
      </mesh>

      <mesh position={[0, 4.9, 0.3]}>
        <cylinderGeometry args={[0.65, 0.25, 0.38, 22]} />
        <meshStandardMaterial color="#d6b47c" />
      </mesh>
    </group>
  );
};

const Scene: React.FC<{
  timeSec: number;
  activeWord: string;
  mouthOpen: number;
  isSpeaking: boolean;
}> = ({ timeSec, activeWord, mouthOpen, isSpeaking }) => {
  const stationKey = useMemo(() => getActiveStationKey(timeSec), [timeSec]);

  const lightMood = useMemo(() => {
    let mood = LIGHTS[0]?.id ?? "GUN_BASLANGIC";
    for (const l of LIGHTS) {
      const t = TIMES[l.fromWord]?.start ?? 0;
      if (timeSec >= t) mood = l.id;
    }
    if (mood === "OGLEN_ACIK") return { bg: "#e2c398", dir: "#ffe2b8", int: 1.95 };
    if (mood === "DONUS_AKSAM") return { bg: "#6c7a96", dir: "#c5d8f0", int: 1.45 };
    if (mood === "SON_KARAR") return { bg: "#3a312c", dir: "#ffd199", int: 2.15 };
    return { bg: "#d9c3a3", dir: "#fff1d6", int: 1.65 };
  }, [timeSec]);

  return (
    <>
      <color attach="background" args={[lightMood.bg]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 9, 6]} intensity={lightMood.int} color={lightMood.dir} />

      <SceneStructures timeSec={timeSec} stationKey={stationKey} />
      <AnimatedCharacter
        timeSec={timeSec}
        activeWord={activeWord}
        stationKey={stationKey}
        mouthOpen={mouthOpen}
        isSpeaking={isSpeaking}
      />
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

  const ampList: number[] = Array.isArray((voiceAmp as { amps?: number[] }).amps)
    ? (voiceAmp as { amps: number[] }).amps
    : [];
  const ampVal = ampList[frame] ?? 0;
  const isSpeaking = ampVal > 0.14 || activeWord.length > 0;
  const mouthOpen =
    ampList.length > 0
      ? Math.max(0.05, Math.min(1, ampVal * 1.25))
      : isSpeaking
        ? Math.min(1, Math.abs(Math.sin(timeSec * 14.5)) * 0.65 + 0.25)
        : 0.08;

  return (
    <AbsoluteFill style={{ backgroundColor: "#1a1410" }}>
      <Audio src={staticFile("audio/voice.wav")} />

      <CanvasErrorBoundary fallback={<AbsoluteFill style={{ backgroundColor: "#3b2d22" }} />}>
        <ThreeCanvas
          width={width}
          height={height}
          gl={{ preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: false }}
        >
          <Scene
            timeSec={timeSec}
            activeWord={activeWord}
            mouthOpen={mouthOpen}
            isSpeaking={isSpeaking}
          />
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
