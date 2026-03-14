import React, { useState, useRef } from "react";
import { invoke } from "@tauri-apps/api";

function Recorder({ onMelodyGenerated, isRecording, setIsRecording }) {
  const [recordedNotes, setRecordedNotes] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleRecordStart = async () => {
    try {
      await invoke("start_recording");
      setIsRecording(true);
      setRecordedNotes([]);
    } catch (error) {
      console.error("Failed to start recording:", error);
      alert("Failed to start recording. Make sure the backend is running.");
    }
  };

  const handleRecordStop = async () => {
    try {
      setIsProcessing(true);
      const result = await invoke("stop_recording");

      if (result.success && result.melody_data) {
        setRecordedNotes(result.melody_data);
        onMelodyGenerated(result.melody_data);
      }

      setIsRecording(false);
      setIsProcessing(false);
    } catch (error) {
      console.error("Failed to stop recording:", error);
      setIsProcessing(false);
      setIsRecording(false);
    }
  };

  const handleMouseDown = () => {
    if (!isRecording && !isProcessing) {
      handleRecordStart();
    }
  };

  const handleMouseUp = () => {
    if (isRecording) {
      handleRecordStop();
    }
  };

  const handleTouchStart = (e) => {
    e.preventDefault();
    handleMouseDown();
  };

  const handleTouchEnd = (e) => {
    e.preventDefault();
    handleMouseUp();
  };

  return (
    <div className="panel">
      <h3>Voice Recorder</h3>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "1rem",
          padding: "1rem",
        }}
      >
        <button
          className={`record-btn ${isRecording ? "recording" : ""}`}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={isRecording ? handleMouseUp : undefined}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          disabled={isProcessing}
        >
          {isRecording ? "●" : "●"}
        </button>

        <p style={{ textAlign: "center", color: "rgba(255,255,255,0.7)" }}>
          {isRecording
            ? "Recording... Release to stop"
            : "Press and hold to record"}
        </p>

        {isProcessing && (
          <p style={{ color: "#00d4ff" }}>Processing...</p>
        )}

        {recordedNotes.length > 0 && !isRecording && (
          <div
            style={{
              background: "rgba(0,0,0,0.2)",
              borderRadius: "8px",
              padding: "0.75rem",
              width: "100%",
            }}
          >
            <p
              style={{
                fontSize: "0.8rem",
                color: "rgba(255,255,255,0.6)",
                marginBottom: "0.5rem",
              }}
            >
              Detected {recordedNotes.length} notes
            </p>
            <div
              style={{
                display: "flex",
                gap: "0.25rem",
                flexWrap: "wrap",
                maxHeight: "80px",
                overflow: "auto",
              }}
            >
              {recordedNotes.slice(0, 20).map((note, idx) => (
                <span
                  key={idx}
                  style={{
                    background: "rgba(0, 212, 255, 0.3)",
                    padding: "0.25rem 0.5rem",
                    borderRadius: "4px",
                    fontSize: "0.75rem",
                  }}
                >
                  {Math.round(note.pitch)}Hz
                </span>
              ))}
              {recordedNotes.length > 20 && (
                <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.5)" }}>
                  +{recordedNotes.length - 20} more
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Recorder;
