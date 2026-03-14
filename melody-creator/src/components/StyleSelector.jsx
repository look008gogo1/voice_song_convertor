import React, { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api";

const styles = [
  { id: "pop", name: "Pop", description: "Upbeat and catchy", color: "#ff6b6b" },
  { id: "rock", name: "Rock", description: "Energetic with drive", color: "#ee5a24" },
  { id: "classic", name: "Classic", description: "Orchestral elegance", color: "#f9ca24" },
  { id: "jazz", name: "Jazz", description: "Swing and improvisation", color: "#6c5ce7" },
  { id: "electronic", name: "Electronic", description: "Modern synth sounds", color: "#00d4ff" },
];

function StyleSelector({ currentStyle, onStyleChange }) {
  const [availableStyles, setAvailableStyles] = useState([]);
  const [styleInfo, setStyleInfo] = useState(null);

  useEffect(() => {
    fetchStyles();
  }, []);

  const fetchStyles = async () => {
    try {
      const response = await invoke("get_styles");
      if (response.success && response.data) {
        setAvailableStyles(response.data.styles);
      }
    } catch (error) {
      console.error("Failed to fetch styles:", error);
      setAvailableStyles(styles.map((s) => s.id));
    }
  };

  const handleStyleSelect = (styleId) => {
    onStyleChange(styleId);
  };

  const currentStyleInfo = styles.find((s) => s.id === currentStyle);

  return (
    <div className="panel">
      <h3>Music Style</h3>
      <div className="style-grid">
        {styles.map((style) => (
          <button
            key={style.id}
            className={`style-btn ${currentStyle === style.id ? "active" : ""}`}
            onClick={() => handleStyleSelect(style.id)}
            style={{
              borderColor:
                currentStyle === style.id ? style.color : undefined,
              background:
                currentStyle === style.id
                  ? `${style.color}33`
                  : undefined,
            }}
          >
            {style.name}
          </button>
        ))}
      </div>

      {/* Style Details */}
      {currentStyleInfo && (
        <div
          style={{
            marginTop: "1rem",
            padding: "0.75rem",
            background: "rgba(0,0,0,0.2)",
            borderRadius: "8px",
            borderLeft: `3px solid ${currentStyleInfo.color}`,
          }}
        >
          <p style={{ fontSize: "0.85rem", fontWeight: 500 }}>
            {currentStyleInfo.name} Style
          </p>
          <p
            style={{
              fontSize: "0.75rem",
              color: "rgba(255,255,255,0.6)",
              marginTop: "0.25rem",
            }}
          >
            {currentStyleInfo.description}
          </p>
          <p
            style={{
              fontSize: "0.7rem",
              color: "rgba(255,255,255,0.4)",
              marginTop: "0.5rem",
            }}
          >
            {getStyleFeatures(currentStyle)}
          </p>
        </div>
      )}
    </div>
  );
}

function getStyleFeatures(style) {
  const features = {
    pop: "Features: I-V-vi-IV chord progressions, four-on-the-floor drums",
    rock: "Features: Power chords, driving bass, rock drum patterns",
    classic: "Features: Orchestral arrangements, classical cadences",
    jazz: "Features: ii-V-I progressions, walking bass, swing rhythm",
    electronic: "Features: Synthesizer bass, electronic drums, arpeggios",
  };
  return features[style] || "";
}

export default StyleSelector;
