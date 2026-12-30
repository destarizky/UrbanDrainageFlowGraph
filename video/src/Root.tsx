import React from "react";
import { Composition } from "remotion";
import { UrbanDrainageDemo } from "./Composition";
import timeline from "./data/timeline.json";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="UrbanDrainageDemo"
        component={UrbanDrainageDemo}
        durationInFrames={timeline.totalFrames}
        fps={timeline.fps}
        width={timeline.width}
        height={timeline.height}
      />
    </>
  );
};
