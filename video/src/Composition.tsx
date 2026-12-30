import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import timeline from "./data/timeline.json";
import { SubtitleBar } from "./components/SubtitleBar";
import { ProgressBar } from "./components/theme";
import { Scene1Problem } from "./scenes/Scene1Problem";
import { Scene2Goal } from "./scenes/Scene2Goal";
import { Scene3Solution } from "./scenes/Scene3Solution";
import { Scene4Tech } from "./scenes/Scene4Tech";
import { Scene5Outro } from "./scenes/Scene5Outro";

interface SceneEntry {
  id: string;
  audioFile: string;
  text: string;
  audioDurationSec: number;
  paddingSec: number;
  totalDurationSec: number;
  startFrame: number;
  durationFrames: number;
}

const scenes = timeline.scenes as SceneEntry[];

const renderSceneVisual = (id: string, durationFrames: number) => {
  switch (id) {
    case "scene1":
      return <Scene1Problem durationFrames={durationFrames} />;
    case "scene2":
      return <Scene2Goal durationFrames={durationFrames} />;
    case "scene3":
      return <Scene3Solution durationFrames={durationFrames} />;
    case "scene4":
      return <Scene4Tech durationFrames={durationFrames} />;
    case "scene5":
      return <Scene5Outro durationFrames={durationFrames} />;
    default:
      return null;
  }
};

export const UrbanDrainageDemo: React.FC = () => {
  const fps = timeline.fps;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0f172a" }}>
      {/* Soft ambient/tech background music */}
      <Audio src={staticFile("audio/bgm.mp3")} volume={0.14} />

      {/* 5 sequential scenes with synced voiceover + refined subtitles */}
      {scenes.map((scene) => {
        const audioDurationFrames = Math.round(scene.audioDurationSec * fps);
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationFrames}
            name={scene.id}
          >
            <Audio src={staticFile(scene.audioFile)} volume={1.0} />
            {renderSceneVisual(scene.id, scene.durationFrames)}
            <SubtitleBar
              text={scene.text}
              audioDurationFrames={audioDurationFrames}
              sceneDurationFrames={scene.durationFrames}
            />
          </Sequence>
        );
      })}

      {/* Thin bottom progress bar */}
      <ProgressBar />
    </AbsoluteFill>
  );
};
