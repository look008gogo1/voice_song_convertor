import React, { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api";
import Recorder from "./components/Recorder";
import Player from "./components/Player";
import InstrumentPanel from "./components/InstrumentPanel";
import StyleSelector from "./components/StyleSelector";
import SceneViewer from "./components/SceneViewer";
import DemoManager from "./components/DemoManager";
import TimelineEditor from "./components/TimelineEditor";
import KaraokeMode from "./components/KaraokeMode";
import "./App.css";

function App() {
  const [currentScene, setCurrentScene] = useState("default");
  const [currentStyle, setCurrentStyle] = useState("pop");
  const [currentInstrument, setCurrentInstrument] = useState("piano");
  const [melodyData, setMelodyData] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [mcpStatus, setMcpStatus] = useState({ enabled: false });
  const [activeTab, setActiveTab] = useState("main");

  useEffect(() => {
    // Start Python backend on app launch
    startBackend();

    // Check MCP status periodically
    const interval = setInterval(() => {
      checkMcpStatus();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const startBackend = async () => {
    try {
      await invoke("start_python_backend");
      console.log("Python backend started");
    } catch (error) {
      console.error("Failed to start backend:", error);
    }
  };

  const checkMcpStatus = async () => {
    try {
      const status = await invoke("get_mcp_status");
      setMcpStatus(status.data || { enabled: false });
    } catch (error) {
      console.error("Failed to get MCP status:", error);
    }
  };

  const handleMelodyGenerated = (melody) => {
    setMelodyData(melody);
  };

  const handleStyleChange = async (style) => {
    setCurrentStyle(style);
    try {
      await invoke("set_style", { style, instrument: currentInstrument });
    } catch (error) {
      console.error("Failed to set style:", error);
    }
  };

  const handleInstrumentChange = async (instrument) => {
    setCurrentInstrument(instrument);
    try {
      await invoke("set_style", { style: currentStyle, instrument });
    } catch (error) {
      console.error("Failed to set instrument:", error);
    }
  };

  const handleSceneChange = (scene) => {
    setCurrentScene(scene);
  };

  return (
    <div className={`app ${currentScene}`}>
      <header className="app-header">
        <h1>Melody Creator</h1>
        <div className="status-bar">
          <span className={`mcp-indicator ${mcpStatus.enabled ? "active" : ""}`}>
            MCP {mcpStatus.enabled ? "Connected" : "Offline"}
          </span>
          <span className="style-indicator">Style: {currentStyle}</span>
          <span className="instrument-indicator">Instrument: {currentInstrument}</span>
        </div>
      </header>

      <div className="tab-bar">
        <button
          className={activeTab === "main" ? "active" : ""}
          onClick={() => setActiveTab("main")}
        >
          Main
        </button>
        <button
          className={activeTab === "timeline" ? "active" : ""}
          onClick={() => setActiveTab("timeline")}
        >
          Timeline
        </button>
        <button
          className={activeTab === "karaoke" ? "active" : ""}
          onClick={() => setActiveTab("karaoke")}
        >
          Karaoke
        </button>
      </div>

      <main className="app-main">
        {activeTab === "main" && (
          <div className="main-grid">
            <div className="top-left">
              <Recorder
                onMelodyGenerated={handleMelodyGenerated}
                isRecording={isRecording}
                setIsRecording={setIsRecording}
              />
            </div>

            <div className="top-right">
              <InstrumentPanel
                currentInstrument={currentInstrument}
                onInstrumentChange={handleInstrumentChange}
              />
              <StyleSelector
                currentStyle={currentStyle}
                onStyleChange={handleStyleChange}
              />
            </div>

            <div className="bottom-left">
              <Player
                melodyData={melodyData}
                isPlaying={isPlaying}
                setIsPlaying={setIsPlaying}
              />
            </div>

            <div className="bottom-right">
              <SceneViewer
                currentScene={currentScene}
                onSceneChange={handleSceneChange}
              />
              <DemoManager
                melodyData={melodyData}
                currentStyle={currentStyle}
                currentInstrument={currentInstrument}
              />
            </div>
          </div>
        )}

        {activeTab === "timeline" && (
          <TimelineEditor
            melodyData={melodyData}
            currentStyle={currentStyle}
            currentInstrument={currentInstrument}
          />
        )}

        {activeTab === "karaoke" && (
          <KaraokeMode
            melodyData={melodyData}
            currentStyle={currentStyle}
          />
        )}
      </main>
    </div>
  );
}

export default App;
