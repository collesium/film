import React from "react";
import { Composition } from "remotion";
import { TIMES } from "../film/plan";
import { ShortMain } from "./ShortMain";

const FPS = 30;
const lastEnd = TIMES.at(-1)?.end ?? 60;
const durationInFrames = Math.max(300, Math.ceil((lastEnd + 1) * FPS));

export const Root: React.FC = () => {
  return (
    <Composition
      id="ShortMain"
      component={ShortMain}
      durationInFrames={durationInFrames}
      fps={FPS}
      width={1080}
      height={1920}
    />
  );
};
