import React, { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api";
import { save, open } from "@tauri-apps/api/dialog";

function DemoManager({ melodyData, currentStyle, currentInstrument }) {
  const [savedDemos, setSavedDemos] = useState([]);
  const [isExporting, setIsExporting] = useState(false);
  const [lastAction, setLastAction] = useState("");

  useEffect(() => {
    // Load saved demos from local storage
    const demos = localStorage.getItem("melody_demos");
    if (demos) {
      setSavedDemos(JSON.parse(demos));
    }
  }, []);

  const handleSaveDemo = async () => {
    if (!melodyData || melodyData.length === 0) {
      alert("No melody to save. Please record something first.");
      return;
    }

    try {
      const filePath = await save({
        filters: [
          { name: "Melody Demo", extensions: ["melody"] },
          { name: "All Files", extensions: ["*"] },
        ],
        defaultPath: `demo_${new Date().toISOString().slice(0, 10)}.melody`,
      });

      if (filePath) {
        await invoke("save_demo", {
          filepath: filePath,
          melodyData,
          style: currentStyle,
          instrument: currentInstrument,
        });

        // Update local list
        const newDemo = {
          path: filePath,
          name: filePath.split("/").pop() || filePath.split("\\").pop(),
          date: new Date().toISOString(),
          style: currentStyle,
          instrument: currentInstrument,
          noteCount: melodyData.length,
        };

        const updatedDemos = [...savedDemos, newDemo];
        setSavedDemos(updatedDemos);
        localStorage.setItem("melody_demos", JSON.stringify(updatedDemos));

        setLastAction(`Saved: ${newDemo.name}`);
      }
    } catch (error) {
      console.error("Failed to save demo:", error);
      alert("Failed to save demo: " + error);
    }
  };

  const handleLoadDemo = async () => {
    try {
      const selected = await open({
        filters: [
          { name: "Melody Demo", extensions: ["melody"] },
          { name: "All Files", extensions: ["*"] },
        ],
        multiple: false,
      });

      if (selected) {
        const filePath = Array.isArray(selected) ? selected[0] : selected;
        const result = await invoke("load_demo", { filepath: filePath });

        if (result.success) {
          setLastAction(`Loaded: ${filePath.split("/").pop() || filePath.split("\\").pop()}`);
          // Reload page to get new melody data
          window.location.reload();
        }
      }
    } catch (error) {
      console.error("Failed to load demo:", error);
      alert("Failed to load demo: " + error);
    }
  };

  const handleExportWav = async () => {
    if (!melodyData || melodyData.length === 0) {
      alert("No melody to export. Please record something first.");
      return;
    }

    try {
      setIsExporting(true);

      const filePath = await save({
        filters: [
          { name: "WAV Audio", extensions: ["wav"] },
          { name: "All Files", extensions: ["*"] },
        ],
        defaultPath: `melody_${new Date().toISOString().slice(0, 10)}.wav`,
      });

      if (filePath) {
        await invoke("export_audio", {
          filepath: filePath,
          melodyData,
          style: currentStyle,
          instrument: currentInstrument,
        });

        setLastAction(`Exported: ${filePath.split("/").pop() || filePath.split("\\").pop()}`);
        alert(`Audio exported successfully!`);
      }
    } catch (error) {
      console.error("Failed to export audio:", error);
      alert("Failed to export audio: " + error);
    } finally {
      setIsExporting(false);
    }
  };

  const clearHistory = () => {
    setSavedDemos([]);
    localStorage.removeItem("melody_demos");
  };

  return (
    <div className="panel">
      <h3>Demo Management</h3>

      <div className="demo-actions">
        <button
          className="demo-btn"
          onClick={handleSaveDemo}
          disabled={!melodyData || melodyData.length === 0}
        >
          💾 Save Demo
        </button>

        <button className="demo-btn" onClick={handleLoadDemo}>
          📂 Load Demo
        </button>

        <button
          className="demo-btn"
          onClick={handleExportWav}
          disabled={!melodyData || melodyData.length === 0 || isExporting}
        >
          {isExporting ? "⏳ Exporting..." : "🎵 Export WAV"}
        </button>

        {savedDemos.length > 0 && (
          <button
            className="demo-btn"
            onClick={clearHistory}
            style={{ color: "#ff4757" }}
          >
            🗑️ Clear History
          </button>
        )}
      </div>

      {lastAction && (
        <p
          style={{
            marginTop: "0.75rem",
            fontSize: "0.75rem",
            color: "#00d4ff",
          }}
        >
          {lastAction}
        </p>
      )}

      {/* Recent Demos */}
      {savedDemos.length > 0 && (
        <div
          style={{
            marginTop: "1rem",
            maxHeight: "120px",
            overflow: "auto",
          }}
        >
          <p
            style={{
              fontSize: "0.75rem",
              color: "rgba(255,255,255,0.6)",
              marginBottom: "0.5rem",
            }}
          >
            Recent Demos:
          </p>
          {savedDemos.slice(-5).map((demo, idx) => (
            <div
              key={idx}
              style={{
                padding: "0.5rem",
                background: "rgba(0,0,0,0.2)",
                borderRadius: "4px",
                marginBottom: "0.25rem",
                fontSize: "0.7rem",
              }}
            >
              <span style={{ fontWeight: 500 }}>{demo.name}</span>
              <span style={{ color: "rgba(255,255,255,0.5)", marginLeft: "0.5rem" }}>
                {demo.noteCount} notes | {demo.style} | {demo.instrument}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DemoManager;
