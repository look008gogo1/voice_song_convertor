import React, { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api";

const instruments = [
  { id: "piano", name: "Piano", icon: "🎹" },
  { id: "guitar", name: "Guitar", icon: "🎸" },
  { id: "violin", name: "Violin", icon: "🎻" },
  { id: "saxophone", name: "Saxophone", icon: "🎷" },
  { id: "electronic", name: "Electronic", icon: "🎛️" },
  { id: "midi", name: "MIDI", icon: "🎵" },
];

function InstrumentPanel({ currentInstrument, onInstrumentChange }) {
  const [availableInstruments, setAvailableInstruments] = useState([]);

  useEffect(() => {
    fetchInstruments();
  }, []);

  const fetchInstruments = async () => {
    try {
      const response = await invoke("get_instruments");
      if (response.success && response.data) {
        setAvailableInstruments(response.data.instruments);
      }
    } catch (error) {
      console.error("Failed to fetch instruments:", error);
      // Fallback to default list
      setAvailableInstruments(instruments.map((i) => i.id));
    }
  };

  const handleInstrumentSelect = async (instrumentId) => {
    onInstrumentChange(instrumentId);
  };

  return (
    <div className="panel">
      <h3>Main Instrument</h3>
      <div className="instrument-grid">
        {instruments.map((instrument) => (
          <button
            key={instrument.id}
            className={`instrument-btn ${
              currentInstrument === instrument.id ? "active" : ""
            }`}
            onClick={() => handleInstrumentSelect(instrument.id)}
            title={instrument.name}
          >
            <span className="instrument-icon">{instrument.icon}</span>
            <span style={{ fontSize: "0.75rem" }}>{instrument.name}</span>
          </button>
        ))}
      </div>

      {/* Instrument Details */}
      <div
        style={{
          marginTop: "1rem",
          padding: "0.75rem",
          background: "rgba(0,0,0,0.2)",
          borderRadius: "8px",
        }}
      >
        <p style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.7)" }}>
          Currently selected:
          <strong style={{ color: "#7b2cbf", marginLeft: "0.5rem" }}>
            {instruments.find((i) => i.id === currentInstrument)?.name || "Piano"}
          </strong>
        </p>
        <p
          style={{
            fontSize: "0.75rem",
            color: "rgba(255,255,255,0.5)",
            marginTop: "0.25rem",
          }}
        >
          {getInstrumentDescription(currentInstrument)}
        </p>
      </div>
    </div>
  );
}

function getInstrumentDescription(instrument) {
  const descriptions = {
    piano: "Rich, versatile sound with clear attack and sustain",
    guitar: "Warm acoustic tones with natural resonance",
    violin: "Expressive bowed strings with rich harmonics",
    saxophone: "Smooth jazz tones with breathy character",
    electronic: "Modern synthesizer with customizable waveforms",
    midi: "Raw MIDI data for external processing",
  };
  return descriptions[instrument] || "Select an instrument for your melody";
}

export default InstrumentPanel;
