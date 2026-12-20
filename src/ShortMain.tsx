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

function makeFaceCompositeTexture(
  mouthOpen: number,
  speaking: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Kaşlar
  ctx.strokeStyle = "#181412";
  ctx.lineWidth = 16;
  ctx.lineCap = "round";
  const lift = speaking ? -14 : 0;
  ctx.beginPath();
  ctx.moveTo(128, 185 + lift);
  ctx.lineTo(216, 165 + lift);
  ctx.moveTo(296, 165 + lift);
  ctx.lineTo(384, 185 + lift);
  ctx.stroke();

  // Gözler
  ctx.fillStyle = "#181412";
  ctx.beginPath();
  ctx.arc(178, 234, 24, 0, Math.PI * 2);
  ctx.arc(334, 234, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(186, 226, 7, 0, Math.PI * 2);
  ctx.arc(342, 226, 7, 0, Math.PI * 2);
  ctx.fill();

  // Hafif burun gölgesi (çıkıntı/kutu olmadan)
  ctx.strokeStyle = "rgba(65, 38, 22, 0.55)";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(256, 235);
  ctx.lineTo(246, 292);
  ctx.lineTo(268, 298);
  ctx.stroke();

  // Ağız
  const openH = Math.max(8, Math.min(54, mouthOpen * 48));
  ctx.fillStyle = "#3a1212";
  ctx.strokeStyle = "#181412";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(256, 362, 46, openH * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (mouthOpen > 0.28) {
    ctx.fillStyle = "#f5f2eb";
    ctx.fillRect(224, 340, 64, 11);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBackdropTexture(bgTop: string, bgBottom: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Yatay mimari çizgiler / doku
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 2;
  for (let y = 40; y < canvas.height; y += 56) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Pencere / kemer parıltısı
  const glow = ctx.createRadialGradient(512, 210, 20, 512, 210, 260);
  glow.addColorStop(0, "rgba(255, 236, 196, 0.45)");
  glow.addColorStop(1, "rgba(255, 236, 196, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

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

    const swayX = Math.sin(timeSec * 1.1) * 0.2;
    const swayY = Math.cos(timeSec * 0.8) * 0.1;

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
  stationKey: StationKey;
  mouthOpen: number;
  isSpeaking: boolean;
}> = ({ timeSec, stationKey, mouthOpen, isSpeaking }) => {
  const faceTex = useMemo(
    () => makeFaceCompositeTexture(mouthOpen, isSpeaking),
    [mouthOpen, isSpeaking]
  );

  const emphasis = isSpeaking ? 1 : 0.35;
  const stride = Math.sin(timeSec * 4.2);
  const bounce = Math.abs(Math.cos(timeSec * 4.2)) * 0.07 * emphasis;
  const torsoRotY =
    Math.sin(timeSec * 1.5) * 0.16 +
    (stationKey === "S3_OCAK" ? -0.18 : stationKey === "S2_ODAK" ? 0.14 : 0);

  const leftArmRotZ = 0.25 + Math.sin(timeSec * 5.6) * 0.38 * emphasis;
  const rightArmRotZ = -0.25 - Math.cos(timeSec * 5.0) * 0.38 * emphasis;
  const headPitch = Math.sin(timeSec * 6.5) * 0.06 * emphasis;
  const headRoll = Math.cos(timeSec * 3.2) * 0.07 * emphasis;

  return (
    <group position={[0, 1.05 + bounce, 0.2]} rotation={[0, torsoRotY, 0]}>
      {/* Bacaklar */}
      <mesh position={[-0.2, -0.58, stride * 0.1]} rotation={[stride * 0.3, 0, 0]}>
        <boxGeometry args={[0.18, 0.72, 0.18]} />
        <meshStandardMaterial color="#233044" />
      </mesh>
      <mesh position={[0.2, -0.58, -stride * 0.1]} rotation={[-stride * 0.3, 0, 0]}>
        <boxGeometry args={[0.18, 0.72, 0.18]} />
        <meshStandardMaterial color="#233044" />
      </mesh>

      {/* Gövde */}
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[0.76, 0.84, 0.38]} />
        <meshStandardMaterial color="#2d5282" />
      </mesh>

      {/* Sol Kol (pivot dışarıda) */}
      <group position={[-0.56, 0.42, 0]} rotation={[0, 0, leftArmRotZ]}>
        <mesh position={[0, -0.26, 0]}>
          <boxGeometry args={[0.16, 0.52, 0.16]} />
          <meshStandardMaterial color="#2d5282" />
        </mesh>
        <mesh position={[0, -0.56, 0]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color="#f2c6a0" />
        </mesh>
      </group>

      {/* Sağ Kol (pivot dışarıda) */}
      <group position={[0.56, 0.42, 0]} rotation={[0, 0, rightArmRotZ]}>
        <mesh position={[0, -0.26, 0]}>
          <boxGeometry args={[0.16, 0.52, 0.16]} />
          <meshStandardMaterial color="#2d5282" />
        </mesh>
        <mesh position={[0, -0.56, 0]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color="#f2c6a0" />
        </mesh>
      </group>

      {/* Kafa + Tek Yüz Katmanı */}
      <group position={[0, 0.92, 0]} rotation={[headPitch, 0, headRoll]}>
        <mesh>
          <sphereGeometry args={[0.39, 24, 24]} />
          <meshStandardMaterial color="#f2c6a0" />
        </mesh>
        <mesh position={[0, 0.25, -0.02]}>
          <cylinderGeometry args={[0.33, 0.4, 0.18, 22]} />
          <meshStandardMaterial color="#3c2a1e" />
        </mesh>
        <mesh position={[0, 0.02, 0.395]}>
          <planeGeometry args={[0.68, 0.68]} />
          <meshBasicMaterial
            map={faceTex}
            transparent
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      </group>
    </group>
  );
};

const SceneStructures: React.FC<{
  timeSec: number;
  stationKey: StationKey;
  backdropTex: THREE.CanvasTexture;
}> = ({ timeSec, stationKey, backdropTex }) => {
  const flameScale = 0.85 + Math.sin(timeSec * 15) * 0.22;
  const steamOffset = (timeSec * 0.7) % 1.4;

  return (
    <group>
      {/* Zemin */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#8f6b4d" />
      </mesh>

      {/* Arka duvar: gradyan + pencere dokusu */}
      <mesh position={[0, 3.0, -4.8]}>
        <planeGeometry args={[22, 8.5]} />
        <meshBasicMaterial map={backdropTex} />
      </mesh>

      {/* Yan paneller */}
      <mesh position={[-7.5, 2.8, 0.5]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[14, 6, 0.35]} />
        <meshStandardMaterial color="#594335" />
      </mesh>
      <mesh position={[7.5, 2.8, 0.5]} rotation={[0, -Math.PI / 2, 0]}>
        <boxGeometry args={[14, 6, 0.35]} />
        <meshStandardMaterial color="#594335" />
      </mesh>

      {/* Alçak ön tezgâh (karakteri kesmez) */}
      <mesh position={[0, 0.26, 2.45]}>
        <boxGeometry args={[4.4, 0.52, 0.75]} />
        <meshStandardMaterial color="#4a3323" />
      </mesh>

      {/* Sağda kazan / ocak */}
      <mesh position={[1.85, 0.74, 2.35]}>
        <cylinderGeometry args={[0.38, 0.44, 0.48, 20]} />
        <meshStandardMaterial color="#363d47" />
      </mesh>
      <mesh position={[1.85, 0.52, 2.35]} scale={[flameScale, flameScale, flameScale]}>
        <coneGeometry args={[0.28, 0.2, 12]} />
        <meshStandardMaterial color="#ff8533" emissive="#ff5500" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[1.85, 1.15 + steamOffset, 2.35]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.22 + steamOffset * 0.1, 0.035, 10, 20]} />
        <meshStandardMaterial color="#f1f5f9" transparent opacity={0.4} />
      </mesh>

      {/* Duvar rafları ve objeler */}
      <mesh position={[-3.4, 2.6, -4.2]}>
        <boxGeometry args={[2.6, 0.14, 0.5]} />
        <meshStandardMaterial color="#3b281c" />
      </mesh>
      <mesh position={[3.4, 2.3, -4.2]}>
        <boxGeometry args={[2.6, 0.14, 0.5]} />
        <meshStandardMaterial color="#3b281c" />
      </mesh>
      <mesh position={[-3.9, 2.9, -4.15]}>
        <cylinderGeometry args={[0.24, 0.24, 0.5, 16]} />
        <meshStandardMaterial color="#4e7c8a" />
      </mesh>
      <mesh position={[3.5, 2.62, -4.15]}>
        <cylinderGeometry args={[0.3, 0.34, 0.56, 18]} />
        <meshStandardMaterial color="#9e4d3b" />
      </mesh>

      {stationKey === "S2_ODAK" ? (
        <mesh position={[-1.4, 0.58, 2.35]} rotation={[0, 0.3, 0]}>
          <boxGeometry args={[0.7, 0.1, 0.48]} />
          <meshStandardMaterial color="#d8b878" />
        </mesh>
      ) : null}
      {stationKey === "S3_OCAK" ? (
        <mesh position={[1.85, 0.55, 2.35]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62 + Math.sin(timeSec * 8) * 0.05, 0.045, 12, 28]} />
          <meshStandardMaterial color="#ff9d42" emissive="#ff6a00" emissiveIntensity={1.6} />
        </mesh>
      ) : null}
    </group>
  );
};

const Scene: React.FC<{
  timeSec: number;
  mouthOpen: number;
  isSpeaking: boolean;
}> = ({ timeSec, mouthOpen, isSpeaking }) => {
  const stationKey = useMemo(() => getActiveStationKey(timeSec), [timeSec]);

  const palette = useMemo(() => {
    let mood = LIGHTS[0]?.id ?? "GUN_BASLANGIC";
    for (const l of LIGHTS) {
      const t = TIMES[l.fromWord]?.start ?? 0;
      if (timeSec >= t) mood = l.id;
    }
    if (mood === "OGLEN_ACIK")
      return { top: "#5b7fa6", bottom: "#d9b482", dir: "#ffe6c2", int: 1.95 };
    if (mood === "DONUS_AKSAM")
      return { top: "#2b3954", bottom: "#7d6875", dir: "#c5d8f0", int: 1.5 };
    if (mood === "SON_KARAR")
      return { top: "#1c1824", bottom: "#5c3b2e", dir: "#ffd199", int: 2.15 };
    return { top: "#486581", bottom: "#c7a37a", dir: "#fff1d6", int: 1.7 };
  }, [timeSec]);

  const backdropTex = useMemo(
    () => makeBackdropTexture(palette.top, palette.bottom),
    [palette.top, palette.bottom]
  );

  return (
    <>
      <color attach="background" args={[palette.top]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 9, 6]} intensity={palette.int} color={palette.dir} />

      <SceneStructures
        timeSec={timeSec}
        stationKey={stationKey}
        backdropTex={backdropTex}
      />
      <AnimatedCharacter
        timeSec={timeSec}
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

  const cleanWord = activeWord.replace(/[",.!?]/g, "");

  return (
    <AbsoluteFill style={{ backgroundColor: "#141216" }}>
      <Audio src={staticFile("audio/voice.wav")} />

      <CanvasErrorBoundary fallback={<AbsoluteFill style={{ backgroundColor: "#26202b" }} />}>
        <ThreeCanvas
          width={width}
          height={height}
          gl={{ preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: false }}
        >
          <Scene timeSec={timeSec} mouthOpen={mouthOpen} isSpeaking={isSpeaking} />
        </ThreeCanvas>
      </CanvasErrorBoundary>

      {cleanWord ? (
        <div
          style={{
            position: "absolute",
            top: "74%",
            left: "8%",
            right: "8%",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              padding: "14px 36px",
              borderRadius: 20,
              backgroundColor: "rgba(14, 12, 16, 0.72)",
              border: "3px solid rgba(255, 255, 255, 0.28)",
              color: "#ffffff",
              fontSize: 82,
              fontWeight: 900,
              letterSpacing: 1.5,
              textShadow: "0 4px 12px rgba(0, 0, 0, 0.85)",
              fontFamily: "sans-serif",
              textAlign: "center",
            }}
          >
            {cleanWord}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
