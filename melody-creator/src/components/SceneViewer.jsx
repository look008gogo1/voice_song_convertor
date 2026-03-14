import React, { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api";

const scenes = [
  { id: "default", name: "Default", gradient: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)" },
  { id: "concert", name: "Concert", gradient: "linear-gradient(135deg, #2d1b4e 0%, #1a0f2e 100%)" },
  { id: "studio", name: "Studio", gradient: "linear-gradient(135deg, #2c3e50 0%, #34495e 100%)" },
  { id: "nature", name: "Nature", gradient: "linear-gradient(135deg, #1b5e20 0%, #2e7d32 100%)" },
  { id: "space", name: "Space", gradient: "linear-gradient(135deg, #0d1b2a 0%, #1b263b 50%, #415a77 100%)" },
  { id: "neon", name: "Neon", gradient: "linear-gradient(135deg, #0f0f23 0%, #1a1a3e 50%, #2d1b69 100%)" },
];

function SceneViewer({ currentScene, onSceneChange }) {
  const [availableScenes, setAvailableScenes] = useState([]);

  useEffect(() => {
    fetchScenes();
  }, []);

  const fetchScenes = async () => {
    try {
      const response = await invoke("get_scenes");
      if (response.success && response.data) {
        setAvailableScenes(response.data.scenes);
      }
    } catch (error) {
      console.error("Failed to fetch scenes:", error);
      setAvailableScenes(scenes.map((s) => s.id));
    }
  };

  const handleSceneSelect = async (sceneId) => {
    onSceneChange(sceneId);

    try {
      await invoke("set_scene", { sceneName: sceneId });
    } catch (error) {
      console.error("Failed to set scene:", error);
    }
  };

  return (
    <div className="panel">
      <h3>Background Scene</h3>
      <div className="scene-grid">
        {scenes.map((scene) => (
          <button
            key={scene.id}
            className={`scene-btn ${currentScene === scene.id ? "active" : ""}`}
            onClick={() => handleSceneSelect(scene.id)}
            style={{
              background: scene.gradient,
              border: currentScene === scene.id ? "2px solid #ffd700" : undefined,
            }}
          >
            <span
              style={{
                position: "relative",
                zIndex: 1,
                fontSize: "0.75rem",
                fontWeight: 500,
              }}
            >
              {scene.name}
            </span>
          </button>
        ))}
      </div>

      {/* Visual Preview */}
      <div
        style={{
          marginTop: "1rem",
          padding: "1rem",
          borderRadius: "8px",
          background: scenes.find((s) => s.id === currentScene)?.gradient || scenes[0].gradient,
          textAlign: "center",
        }}
      >
        <p style={{ fontSize: "0.8rem", opacity: 0.8 }}>
          Current: {scenes.find((s) => s.id === currentScene)?.name || "Default"}
        </p>
      </div>
    </div>
  );
}

export default SceneViewer;
