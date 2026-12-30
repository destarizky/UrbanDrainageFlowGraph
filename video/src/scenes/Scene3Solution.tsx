import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  BlueprintBackground,
  COLORS,
  FONT_FAMILY,
  GlowDefs,
  SceneBadge,
} from "../components/theme";

interface SceneProps {
  durationFrames: number;
}

const CITIES = [
  { name: "Surabaya", rain: 12.4, temp: 29.5 },
  { name: "Jakarta Selatan", rain: 38.2, temp: 27.8 },
  { name: "Bandung", rain: 18.6, temp: 23.4 },
  { name: "Kota Malang", rain: 26.8, temp: 24.1 },
];

export const Scene3Solution: React.FC<SceneProps> = ({ durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const seg1 = Math.round(durationFrames * 0.34);
  const seg2 = Math.round(durationFrames * 0.67);
  const sub = frame < seg1 ? 0 : frame < seg2 ? 1 : 2;
  const subStart = sub === 0 ? 0 : sub === 1 ? seg1 : seg2;
  const local = frame - subStart;

  const slideIn = spring({
    frame: local,
    fps,
    config: { damping: 14, stiffness: 125 },
  });

  const fadeIn = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationFrames - 18, durationFrames - 1],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const cityIdx = Math.min(
    CITIES.length - 1,
    Math.floor((frame / Math.max(1, seg1)) * CITIES.length)
  );
  const city = CITIES[cityIdx];

  // Animated rolling counter for rainfall
  const cityLocal = frame - (cityIdx * seg1) / CITIES.length;
  const counterRain = interpolate(
    cityLocal,
    [0, 16],
    [Math.max(2, city.rain - 8), city.rain],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Micro-scene 2 pipe shake
  const pipeShake =
    sub === 1 && local > 10 && local < 42
      ? Math.sin(local * 2.8) * interpolate(local, [10, 42], [9, 0])
      : 0;
  const barNormal = spring({ frame: local - 8, fps, config: { damping: 14 } });
  const barBlocked = spring({ frame: local - 20, fps, config: { damping: 12 } });

  // Micro-scene 3 animated cursor dropping a new node
  const cursorT = interpolate(local, [8, 42], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cursorX = interpolate(cursorT, [0, 1], [620, 220]);
  const cursorY = interpolate(cursorT, [0, 1], [120, 265]);
  const nodeDropped = local >= 42;
  const validStamp = spring({
    frame: local - 56,
    fps,
    config: { damping: 10, stiffness: 150 },
  });

  const badges = ["Cuaca Real-Time", "Simulasi Sumbatan", "Editor & Validasi"];
  const accents = [COLORS.cyan, COLORS.red, COLORS.green];

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      {/* Crisp SFX for micro-scene wipes, blockage, and DAG valid stamp */}
      <Sequence from={seg1} durationInFrames={25}>
        <Audio src={staticFile("audio/sfx_whoosh.mp3")} volume={0.32} />
      </Sequence>
      <Sequence from={seg1 + 14} durationInFrames={25}>
        <Audio src={staticFile("audio/sfx_alert.mp3")} volume={0.3} />
      </Sequence>
      <Sequence from={seg2} durationInFrames={25}>
        <Audio src={staticFile("audio/sfx_whoosh.mp3")} volume={0.32} />
      </Sequence>
      <Sequence from={seg2 + 56} durationInFrames={20}>
        <Audio src={staticFile("audio/sfx_pop.mp3")} volume={0.42} />
      </Sequence>

      <BlueprintBackground accent={accents[sub]} />

      {/* Minimal top step label */}
      <div
        style={{
          position: "absolute",
          top: 68,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
        }}
      >
        <SceneBadge label={`0${sub + 1} / 03`} color={accents[sub]} />
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: 64,
            fontWeight: 900,
            letterSpacing: -1.5,
            color: COLORS.text,
            textShadow: `0 0 32px ${accents[sub]}55`,
          }}
        >
          {badges[sub]}
        </div>
      </div>

      {/* MICRO-SCENE 1: Animated storm cloud + falling data droplets + rolling counter */}
      {sub === 0 && (
        <div
          style={{
            position: "absolute",
            top: 230,
            left: 180,
            right: 180,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 60,
            transform: `translateX(${(1 - slideIn) * 80}px)`,
            opacity: slideIn,
          }}
        >
          <svg width="620" height="520" viewBox="0 0 620 520">
            <GlowDefs />
            {/* Animated cloud */}
            <g transform={`translate(${Math.sin(frame * 0.08) * 10}, 0)`}>
              <ellipse cx="260" cy="145" rx="150" ry="62" fill="#1e293b" stroke={COLORS.cyan} strokeWidth="2.5" strokeOpacity="0.6" />
              <ellipse cx="360" cy="122" rx="115" ry="56" fill="#0f172a" stroke={COLORS.cyan} strokeWidth="2" strokeOpacity="0.5" />
              <ellipse cx="210" cy="128" rx="90" ry="48" fill="#162238" />
            </g>
            {/* Glowing data droplets falling down */}
            {[160, 235, 310, 385, 455].map((dx, i) => {
              const py = 195 + ((frame * 9 + i * 54) % 210);
              return (
                <g key={dx} transform={`translate(${dx}, ${py})`}>
                  <path
                    d="M 0 -14 Q 10 2 0 12 Q -10 2 0 -14 Z"
                    fill={COLORS.cyan}
                    filter="url(#glowCyan)"
                    opacity={interpolate(py, [195, 405], [0.95, 0.2])}
                  />
                </g>
              );
            })}
            {/* Sensor receiver ring */}
            <ellipse
              cx="310"
              cy="435"
              rx="185"
              ry="32"
              fill="rgba(56,189,248,0.1)"
              stroke={COLORS.cyan}
              strokeWidth="2.5"
            />
            <text
              x="310"
              y="443"
              textAnchor="middle"
              fill={COLORS.cyan}
              fontFamily={FONT_FAMILY}
              fontSize="20"
              fontWeight="800"
              letterSpacing="2"
            >
              OPEN-METEO LIVE
            </text>
          </svg>

          {/* Compact sleek city telemetry card */}
          <div
            style={{
              width: 620,
              background: "linear-gradient(160deg, #0c2340 0%, #0f172a 100%)",
              border: `2px solid ${COLORS.cyan}88`,
              borderRadius: 32,
              padding: "46px 50px",
              boxShadow: `0 24px 60px rgba(0,0,0,0.45), 0 0 42px ${COLORS.cyan}24`,
            }}
          >
            <div style={{ display: "flex", gap: 10, marginBottom: 28, flexWrap: "wrap" }}>
              {CITIES.map((c, i) => (
                <span
                  key={c.name}
                  style={{
                    padding: "8px 18px",
                    borderRadius: 999,
                    fontFamily: FONT_FAMILY,
                    fontSize: 18,
                    fontWeight: 700,
                    background: i === cityIdx ? COLORS.cyan : "rgba(30,41,59,0.7)",
                    color: i === cityIdx ? "#0f172a" : COLORS.textMuted,
                  }}
                >
                  {c.name}
                </span>
              ))}
            </div>
            <div
              style={{
                fontFamily: FONT_FAMILY,
                fontSize: 96,
                fontWeight: 900,
                color: COLORS.cyan,
                lineHeight: 1,
                textShadow: `0 0 32px ${COLORS.cyan}55`,
              }}
            >
              {counterRain.toFixed(1)}
              <span style={{ fontSize: 32, color: COLORS.textMuted, marginLeft: 12 }}>
                mm/jam
              </span>
            </div>
            <div
              style={{
                marginTop: 18,
                fontFamily: FONT_FAMILY,
                fontSize: 28,
                fontWeight: 700,
                color: COLORS.text,
              }}
            >
              {city.name} • {city.temp}°C
            </div>
          </div>
        </div>
      )}

      {/* MICRO-SCENE 2: Shaking blocked pipe + animated vertical comparison bars */}
      {sub === 1 && (
        <div
          style={{
            position: "absolute",
            top: 235,
            left: 160,
            right: 160,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 70,
            transform: `translateX(${(1 - slideIn) * 80}px)`,
            opacity: slideIn,
          }}
        >
          {/* Vibrating blocked culvert illustration */}
          <svg
            width="780"
            height="460"
            viewBox="0 0 780 460"
            style={{ transform: `translate(${pipeShake}px, ${pipeShake * 0.4}px)` }}
          >
            <GlowDefs />
            <rect x="40" y="135" width="700" height="22" rx="6" fill="#334155" />
            <rect x="40" y="295" width="700" height="22" rx="6" fill="#334155" />
            <rect x="40" y="157" width="700" height="138" fill="#020617" />
            {/* Left overflowing red water */}
            <rect x="40" y="165" width="350" height="130" fill={COLORS.red} opacity={0.82} filter="url(#glowRed)" />
            {/* Right reduced yellow trickle */}
            <rect x="390" y="246" width="350" height="49" fill={COLORS.yellow} opacity={0.78} />
            {/* Debris block */}
            <g transform="translate(390, 226)">
              <rect x="-36" y="-68" width="72" height="136" rx="14" fill="#7f1d1d" stroke="#fecaca" strokeWidth="4" />
              <line x1="-18" y1="-18" x2="18" y2="18" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
              <line x1="18" y1="-18" x2="-18" y2="18" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
            </g>
            <text
              x="215"
              y="102"
              textAnchor="middle"
              fill="#fecaca"
              fontFamily={FONT_FAMILY}
              fontSize="26"
              fontWeight="800"
              letterSpacing="1.5"
            >
              TERSUMBAT 20%
            </text>
          </svg>

          {/* Animated vertical comparison bars */}
          <div
            style={{
              width: 560,
              height: 460,
              background: COLORS.panel,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 30,
              padding: "42px 54px",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-around",
            }}
          >
            {/* Normal bar */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              <span style={{ fontFamily: FONT_FAMILY, fontSize: 32, fontWeight: 900, color: COLORS.green }}>
                {Math.round(barNormal * 100)}%
              </span>
              <div
                style={{
                  width: 130,
                  height: 260 * barNormal,
                  borderRadius: "20px 20px 8px 8px",
                  background: `linear-gradient(180deg, ${COLORS.green} 0%, #15803d 100%)`,
                  boxShadow: `0 0 32px ${COLORS.green}44`,
                }}
              />
              <span style={{ fontFamily: FONT_FAMILY, fontSize: 24, fontWeight: 800, color: COLORS.text }}>
                Normal
              </span>
            </div>

            {/* Blocked bar */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              <span style={{ fontFamily: FONT_FAMILY, fontSize: 32, fontWeight: 900, color: COLORS.red }}>
                {Math.round(barBlocked * 145)}%
              </span>
              <div
                style={{
                  width: 130,
                  height: 310 * barBlocked,
                  borderRadius: "20px 20px 8px 8px",
                  background: `linear-gradient(180deg, ${COLORS.red} 0%, #991b1b 100%)`,
                  boxShadow: `0 0 38px ${COLORS.red}55`,
                }}
              />
              <span style={{ fontFamily: FONT_FAMILY, fontSize: 24, fontWeight: 800, color: COLORS.text }}>
                Tersumbat
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MICRO-SCENE 3: Animated cursor dropping node + DAG Valid stamp */}
      {sub === 2 && (
        <div
          style={{
            position: "absolute",
            top: 235,
            left: 200,
            right: 200,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            transform: `translateX(${(1 - slideIn) * 80}px)`,
            opacity: slideIn,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 1360,
              height: 490,
              background: COLORS.panel,
              border: `2px solid ${COLORS.green}66`,
              borderRadius: 34,
              position: "relative",
              overflow: "hidden",
              boxShadow: `0 24px 60px rgba(0,0,0,0.45), 0 0 42px ${COLORS.green}1f`,
            }}
          >
            <svg width="100%" height="100%" viewBox="0 0 1360 490">
              <GlowDefs />
              {/* Existing DAG edges */}
              <line x1="240" y1="140" x2="620" y2="245" stroke={COLORS.cyan} strokeWidth="6" markerEnd="url(#arrowCyan)" />
              <line x1="620" y1="245" x2="1040" y2="245" stroke={COLORS.green} strokeWidth="6" markerEnd="url(#arrowGreen)" />
              {/* New edge connecting after cursor click */}
              {nodeDropped && (
                <line
                  x1="240"
                  y1="345"
                  x2="582"
                  y2="255"
                  stroke={COLORS.cyan}
                  strokeWidth="6"
                  strokeDasharray="14 12"
                  strokeDashoffset={-frame * 4}
                  filter="url(#glowCyan)"
                />
              )}

              {/* Existing nodes */}
              <g transform="translate(240, 140)">
                <circle r="38" fill="#0f172a" stroke={COLORS.cyan} strokeWidth="4" />
                <text y="7" textAnchor="middle" fill={COLORS.cyan} fontFamily={FONT_FAMILY} fontSize="22" fontWeight="800">I1</text>
              </g>
              <g transform="translate(620, 245)">
                <circle r="42" fill="#0f172a" stroke={COLORS.yellow} strokeWidth="4" />
                <text y="7" textAnchor="middle" fill={COLORS.yellow} fontFamily={FONT_FAMILY} fontSize="22" fontWeight="800">J1</text>
              </g>
              <g transform="translate(1040, 245)">
                <circle r="42" fill="#0f172a" stroke={COLORS.green} strokeWidth="4" filter="url(#glowGreen)" />
                <text y="7" textAnchor="middle" fill={COLORS.green} fontFamily={FONT_FAMILY} fontSize="22" fontWeight="800">O1</text>
              </g>

              {/* Dropped new Inlet node */}
              {nodeDropped && (
                <g
                  transform={`translate(240, 345) scale(${spring({
                    frame: local - 42,
                    fps,
                    config: { damping: 10, stiffness: 160 },
                  })})`}
                >
                  <circle r="40" fill="#082f49" stroke={COLORS.cyan} strokeWidth="5" filter="url(#glowCyan)" />
                  <text y="7" textAnchor="middle" fill="#e0f2fe" fontFamily={FONT_FAMILY} fontSize="22" fontWeight="800">+ I2</text>
                </g>
              )}

              {/* Animated pointer cursor */}
              <g transform={`translate(${cursorX}, ${cursorY})`}>
                <polygon
                  points="0,0 0,38 11,29 20,46 27,42 18,25 32,25"
                  fill="#ffffff"
                  stroke="#0f172a"
                  strokeWidth="2.5"
                />
              </g>
            </svg>

            {/* Stamp badge: DAG Valid • Anti-Siklus */}
            {local >= 56 && (
              <div
                style={{
                  position: "absolute",
                  right: 54,
                  bottom: 46,
                  padding: "18px 34px",
                  borderRadius: 20,
                  background: "rgba(6, 78, 59, 0.94)",
                  border: `3px solid ${COLORS.green}`,
                  boxShadow: `0 0 42px ${COLORS.green}55`,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  transform: `scale(${0.7 + validStamp * 0.3}) rotate(-3deg)`,
                  opacity: validStamp,
                }}
              >
                <span style={{ fontSize: 32, color: "#bbf7d0", fontWeight: 900 }}>✓</span>
                <span
                  style={{
                    fontFamily: FONT_FAMILY,
                    fontSize: 30,
                    fontWeight: 900,
                    color: "#dcfce7",
                    letterSpacing: 0.8,
                  }}
                >
                  DAG Valid • Anti-Siklus
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
