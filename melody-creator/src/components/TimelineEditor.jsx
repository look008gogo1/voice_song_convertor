import React, { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api";
import { save, open } from "@tauri-apps/api/dialog";

function TimelineEditor({ melodyData, currentStyle, currentInstrument }) {
  const [demos, setDemos] = useState([]);
  const [timePoints, setTimePoints] = useState([]);
  const [isJoining, setIsJoining] = useState(false);
  const [zoom, setZoom] = useState(50); // pixels per second
  const timelineRef = useRef(null);

  const handleAddDemo = async () => {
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
          const demo = {
            path: filePath,
            name: filePath.split("/").pop() || filePath.split("\\").pop(),
            melody: result.data.melody_data,
            style: result.data.style,
            instrument: result.data.instrument,
            duration: result.data.melody_data.reduce(
              (max, note) => Math.max(max, note.start_time + note.duration),
              0
            ),
          };

          // Calculate start time based on previous demos
          const lastEnd = demos.reduce(
            (max, d) => Math.max(max, (d.startTime || 0) + d.duration),
            0
          );

          demo.startTime = lastEnd + 1; // 1 second gap

          setDemos([...demos, demo]);
          setTimePoints([...timePoints, demo.startTime]);
        }
      }
    } catch (error) {
      console.error("Failed to add demo:", error);
    }
  };

  const handleRemoveDemo = (index) => {
    const newDemos = demos.filter((_, i) => i !== index);
    const newTimePoints = timePoints.filter((_, i) => i !== index);
    setDemos(newDemos);
    setTimePoints(newTimePoints);
  };

  const handleTimePointChange = (index, newTime) => {
    const newTimePoints = [...timePoints];
    newTimePoints[index] = parseFloat(newTime);
    setTimePoints(newTimePoints);

    // Update demo start times
    const newDemos = demos.map((demo, i) => ({
      ...demo,
      startTime: i === index ? parseFloat(newTime) : demo.startTime,
    }));
    setDemos(newDemos);
  };

  const handleJoinDemos = async () => {
    if (demos.length < 2) {
      alert("Please add at least 2 demos to join.");
      return;
    }

    try {
      setIsJoining(true);

      const outputPath = await save({
        filters: [
          { name: "WAV Audio", extensions: ["wav"] },
          { name: "All Files", extensions: ["*"] },
        ],
        defaultPath: `joined_melody_${new Date().toISOString().slice(0, 10)}.wav`,
      });

      if (outputPath) {
        const filePaths = demos.map((d) => d.path);

        const result = await invoke("join_demos", {
          filepaths: filePaths,
          outputPath: outputPath,
          timePoints: timePoints,
        });

        if (result.success) {
          alert("Demos joined successfully!");
        }
      }
    } catch (error) {
      console.error("Failed to join demos:", error);
      alert("Failed to join demos: " + error);
    } finally {
      setIsJoining(false);
    }
  };

  const totalDuration = demos.reduce(
    (max, d) => Math.max(max, (d.startTime || 0) + d.duration),
    0
  );

  return (
    <div className="timeline-container">
      <h3 style={{ marginBottom: "1rem" }}>Timeline Editor</h3>

      {/* Controls */}
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem" }}>
        <button className="btn btn-secondary" onClick={handleAddDemo}>
          + Add Demo
        </button>

        <button
          className="btn btn-primary"
          onClick={handleJoinDemos}
          disabled={demos.length < 2 || isJoining}
        >
          {isJoining ? "Joining..." : "Join Demos"}
        </button>

        <button
          className="btn btn-secondary"
          onClick={() => setDemos([])}
          disabled={demos.length === 0}
        >
          Clear All
        </button>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ fontSize: "0.8rem" }}>Zoom:</span>
          <input
            type="range"
            min="20"
            max="100"
            value={zoom}
            onChange={(e) => setZoom(parseInt(e.target.value))}
          />
        </div>
      </div>

      {/* Timeline */}
      <div
        ref={timelineRef}
        style={{
          background: "rgba(0,0,0,0.3)",
          borderRadius: "8px",
          padding: "1rem",
          overflowX: "auto",
          minHeight: "200px",
        }}
      >
        {/* Time ruler */}
        <div
          style={{
            height: "30px",
            borderBottom: "1px solid rgba(255,255,255,0.2)",
            display: "flex",
            alignItems: "flex-end",
            paddingBottom: "0.25rem",
            marginBottom: "0.5rem",
            width: `${Math.max(totalDuration * zoom, 500)}px`,
          }}
        >
          {Array.from({ length: Math.ceil(totalDuration) + 1 }).map((_, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${i * zoom + 10}px`,
                fontSize: "0.7rem",
                color: "rgba(255,255,255,0.5)",
              }}
            >
              {i}s
            </div>
          ))}
        </div>

        {/* Demo tracks */}
        {demos.map((demo, index) => (
          <div
            key={index}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              marginBottom: "0.5rem",
              padding: "0.5rem",
              background: "rgba(255,255,255,0.05)",
              borderRadius: "8px",
            }}
          >
            <div style={{ width: "150px", fontSize: "0.8rem" }}>
              <div style={{ fontWeight: 500 }}>{demo.name}</div>
              <div style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.5)" }}>
                {demo.style} | {demo.duration.toFixed(1)}s
              </div>
            </div>

            <div style={{ width: "80px" }}>
              <input
                type="number"
                value={timePoints[index] || 0}
                onChange={(e) => handleTimePointChange(index, e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.25rem",
                  background: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: "4px",
                  color: "#fff",
                  fontSize: "0.8rem",
                }}
                step="0.5"
                min="0"
              />
            </div>

            <div
              style={{
                flex: 1,
                height: "40px",
                background: "rgba(0,0,0,0.2)",
                borderRadius: "4px",
                position: "relative",
                overflow: "hidden",
                width: `${Math.max(totalDuration * zoom, 500)}px`,
              }}
            >
              {/* Visual representation of demo */}
              <div
                style={{
                  position: "absolute",
                  left: `${(timePoints[index] || 0) * zoom}px`,
                  width: `${demo.duration * zoom}px`,
                  height: "100%",
                  background: `linear-gradient(90deg, #00d4ff, #7b2cbf)`,
                  borderRadius: "4px",
                  opacity: 0.7,
                }}
              />

              {/* Note markers */}
              {demo.melody &&
                demo.melody.slice(0, 20).map((note, noteIdx) => (
                  <div
                    key={noteIdx}
                    style={{
                      position: "absolute",
                      left: `${((timePoints[index] || 0) + note.start_time) * zoom}px`,
                      width: `${Math.max(note.duration * zoom, 2)}px`,
                      height: `${(note.velocity / 127) * 30 + 5}px`,
                      background: "rgba(255,255,255,0.5)",
                      borderRadius: "2px",
                      top: "50%",
                      transform: "translateY(-50%)",
                    }}
                  />
                ))}
            </div>

            <button
              onClick={() => handleRemoveDemo(index)}
              style={{
                padding: "0.25rem 0.5rem",
                background: "rgba(255,71,87,0.3)",
                border: "none",
                borderRadius: "4px",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              ✕
            </button>
          </div>
        ))}

        {demos.length === 0 && (
          <div
            style={{
              textAlign: "center",
              padding: "3rem",
              color: "rgba(255,255,255,0.5)",
            }}
          >
            <p>No demos added yet.</p>
            <p style={{ fontSize: "0.8rem", marginTop: "0.5rem" }}>
              Click "Add Demo" to start building your timeline.
            </p>
          </div>
        )}
      </div>

      {/* Info */}
      {demos.length > 0 && (
        <div
          style={{
            marginTop: "1rem",
            padding: "0.75rem",
            background: "rgba(0,0,0,0.2)",
            borderRadius: "8px",
            fontSize: "0.8rem",
          }}
        >
          <p>
            Total Duration: <strong>{totalDuration.toFixed(1)}s</strong> | Demos: {demos.length}
          </p>
        </div>
      )}
    </div>
  );
}

export default TimelineEditor;
