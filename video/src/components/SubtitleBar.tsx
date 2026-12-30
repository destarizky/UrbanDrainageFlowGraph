import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, FONT_FAMILY } from "./theme";

interface SubtitleBarProps {
  text: string;
  audioDurationFrames: number;
  sceneDurationFrames: number;
}

export const SubtitleBar: React.FC<SubtitleBarProps> = ({
  text,
  audioDurationFrames,
  sceneDurationFrames,
}) => {
  const frame = useCurrentFrame();

  const fadeIn = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [sceneDurationFrames - 10, sceneDurationFrames - 1],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const opacity = Math.min(fadeIn, fadeOut);

  const chunks = splitIntoChunks(text);
  const totalChars = chunks.reduce((acc, c) => acc + c.length, 0);

  let activeIndex = 0;
  let accChars = 0;
  const progress = Math.min(
    1,
    Math.max(0, frame / Math.max(1, audioDurationFrames))
  );
  const targetChar = progress * totalChars;

  for (let i = 0; i < chunks.length; i++) {
    accChars += chunks[i].length;
    if (targetChar <= accChars) {
      activeIndex = i;
      break;
    }
    activeIndex = i;
  }

  const activeText = chunks[activeIndex] ?? text;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 28,
        display: "flex",
        justifyContent: "center",
        padding: "0 180px",
        pointerEvents: "none",
        opacity,
        zIndex: 40,
      }}
    >
      <div
        style={{
          background: "rgba(2, 6, 23, 0.76)",
          border: `1px solid rgba(148, 163, 184, 0.18)`,
          backdropFilter: "blur(10px)",
          borderRadius: 14,
          padding: "11px 24px",
          maxWidth: 1180,
          boxShadow: "0 10px 32px rgba(0, 0, 0, 0.42)",
        }}
      >
        <p
          style={{
            margin: 0,
            fontFamily: FONT_FAMILY,
            fontSize: 23,
            lineHeight: 1.38,
            fontWeight: 500,
            color: "#f1f5f9",
            textAlign: "center",
            letterSpacing: 0.15,
          }}
        >
          {activeText}
        </p>
      </div>
    </div>
  );
};

function splitIntoChunks(text: string): string[] {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const s of sentences) {
    if (s.length <= 82) {
      chunks.push(s);
    } else {
      const parts = s
        .split(/(?<=[,:—])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);
      let current = "";
      for (const p of parts) {
        if (!current) {
          current = p;
        } else if ((current + " " + p).length <= 86) {
          current += " " + p;
        } else {
          chunks.push(current);
          current = p;
        }
      }
      if (current) chunks.push(current);
    }
  }
  return chunks.length > 0 ? chunks : [text];
}
