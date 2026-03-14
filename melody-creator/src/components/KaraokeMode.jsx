import React, { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api";
import * as Tone from "tone";

// Sample lyrics - in a real app, these would be loaded from a file
const sampleLyrics = [
  { time: 0, text: "Welcome to Melody Creator" },
  { time: 3, text: "Sing along with your melody" },
  { time: 6, text: "Your voice creates the music" },
  { time: 9, text: "Express yourself freely" },
  { time: 12, text: "Let the rhythm guide you" },
];

function KaraokeMode({ melodyData, currentStyle }) {
  const [isActive, setIsActive] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [currentLyricIndex, setCurrentLyricIndex] = useState(0);
  const [voiceVolume, setVoiceVolume] = useState(50);
  const [musicVolume, setMusicVolume] = useState(70);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [recordedChunks, setRecordedChunks] = useState([]);
  const synthRef = useRef(null);
  const audioContextRef = useRef(null);

  useEffect(() => {
    // Initialize audio
    const synth = new Tone.PolySynth(Tone.Synth).toDestination();
    synth.volume.value = -10;
    synthRef.current = synth;

    return () => {
      if (synthRef.current) {
        synthRef.current.dispose();
      }
    };
  }, []);

  useEffect(() => {
    let interval;
    if (isActive) {
      // Update lyrics based on time
      interval = setInterval(() => {
        setCurrentLyricIndex((prev) => {
          const next = prev + 1;
          return next < sampleLyrics.length ? next : 0;
        });
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isActive]);

  const startKaraoke = async () => {
    try {
      await Tone.start();
      await invoke("karaoke_start");
      setIsActive(true);
      setCurrentLyricIndex(0);

      // Play accompaniment
      if (melodyData && melodyData.length > 0) {
        const now = Tone.now();
        melodyData.forEach((note) => {
          synthRef.current.triggerAttackRelease(
            note.pitch,
            note.duration,
            now + note.start_time,
            note.velocity / 127
          );
        });
      }
    } catch (error) {
      console.error("Failed to start karaoke:", error);
    }
  };

  const stopKaraoke = async () => {
    try {
      await invoke("karaoke_stop");
      setIsActive(false);
      setIsRecordingVoice(false);

      if (synthRef.current) {
        synthRef.current.releaseAll();
      }

      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
      }
    } catch (error) {
      console.error("Failed to stop karaoke:", error);
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/wav" });
        const url = URL.createObjectURL(blob);
        console.log("Voice recording saved:", url);
        setRecordedChunks(chunks);
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecordingVoice(true);
    } catch (error) {
      console.error("Failed to start voice recording:", error);
      alert("Could not access microphone. Please check permissions.");
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach((track) => track.stop());
      setIsRecordingVoice(false);
    }
  };

  return (
    <div className="karaoke-container">
      <h2>Karaoke Mode</h2>

      {/* Lyrics Display */}
      <div className="lyrics-display">
        {isActive ? (
          <>
            {currentLyricIndex > 0 && (
              <p style={{ opacity: 0.4, fontSize: "1.5rem" }}>
                {sampleLyrics[currentLyricIndex - 1]?.text}
              </p>
            )}
            <p className="lyrics-current">
              {sampleLyrics[currentLyricIndex]?.text || "♪ ♪ ♪"}
            </p>
            {currentLyricIndex < sampleLyrics.length - 1 && (
              <p style={{ opacity: 0.4, fontSize: "1.5rem" }}>
                {sampleLyrics[currentLyricIndex + 1]?.text}
              </p>
            )}
          </>
        ) : (
          <p style={{ opacity: 0.5 }}>Press Start to begin karaoke mode</p>
        )}
      </div>

      {/* Volume Controls */}
      <div
        style={{
          display: "flex",
          gap: "2rem",
          margin: "2rem 0",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: "0.8rem", marginBottom: "0.5rem" }}>Music</p>
          <input
            type="range"
            min="0"
            max="100"
            value={musicVolume}
            onChange={(e) => setMusicVolume(parseInt(e.target.value))}
            disabled={!isActive}
          />
          <p style={{ fontSize: "0.75rem", marginTop: "0.25rem" }}>{musicVolume}%</p>
        </div>

        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: "0.8rem", marginBottom: "0.5rem" }}>Voice</p>
          <input
            type="range"
            min="0"
            max="100"
            value={voiceVolume}
            onChange={(e) => setVoiceVolume(parseInt(e.target.value))}
            disabled={!isActive}
          />
          <p style={{ fontSize: "0.75rem", marginTop: "0.25rem" }}>{voiceVolume}%</p>
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: "flex", gap: "1rem" }}>
        {!isActive ? (
          <button
            className="btn btn-primary"
            onClick={startKaraoke}
            style={{ fontSize: "1.1rem", padding: "1rem 2rem" }}
          >
            ▶ Start Karaoke
          </button>
        ) : (
          <>
            {!isRecordingVoice ? (
              <button
                className="btn btn-danger"
                onClick={startVoiceRecording}
                style={{ fontSize: "1.1rem", padding: "1rem 2rem" }}
              >
                ● Record Voice
              </button>
            ) : (
              <button
                className="btn btn-secondary"
                onClick={stopVoiceRecording}
                style={{ fontSize: "1.1rem", padding: "1rem 2rem" }}
              >
                ⏹ Stop Recording
              </button>
            )}

            <button
              className="btn btn-secondary"
              onClick={stopKaraoke}
              style={{ fontSize: "1.1rem", padding: "1rem 2rem" }}
            >
              ⏹ Stop Karaoke
            </button>
          </>
        )}
      </div>

      {/* Info */}
      <div
        style={{
          marginTop: "2rem",
          padding: "1rem",
          background: "rgba(0,0,0,0.3)",
          borderRadius: "8px",
          maxWidth: "500px",
        }}
      >
        <h4 style={{ marginBottom: "0.5rem" }}>How it works:</h4>
        <ul
          style={{
            fontSize: "0.8rem",
            color: "rgba(255,255,255,0.7)",
            paddingLeft: "1.5rem",
          }}
        >
          <li>Start karaoke to play accompaniment</li>
          <li>Sing along with the lyrics display</li>
          <li>Record your voice separately</li>
          <li>Adjust volumes to mix your voice with music</li>
        </ul>
      </div>

      {recordedChunks.length > 0 && (
        <div
          style={{
            marginTop: "1rem",
            padding: "1rem",
            background: "rgba(0,212,255,0.1)",
            borderRadius: "8px",
          }}
        >
          <p style={{ color: "#00d4ff" }}>Voice recording captured!</p>
        </div>
      )}
    </div>
  );
}

export default KaraokeMode;
