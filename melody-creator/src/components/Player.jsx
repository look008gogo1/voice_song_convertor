import React, { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api";
import * as Tone from "tone";

function Player({ melodyData, isPlaying, setIsPlaying }) {
  const [synth, setSynth] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    // Initialize Tone.js synth
    const newSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "triangle" },
      envelope: {
        attack: 0.02,
        decay: 0.1,
        sustain: 0.3,
        release: 1,
      },
    }).toDestination();

    // Add some effects
    const reverb = new Tone.Reverb({ decay: 2, wet: 0.3 }).toDestination();
    const delay = new Tone.FeedbackDelay("8n", 0.2).toDestination();

    newSynth.connect(reverb);
    newSynth.connect(delay);

    setSynth(newSynth);

    return () => {
      newSynth.dispose();
      reverb.dispose();
      delay.dispose();
    };
  }, []);

  useEffect(() => {
    // Calculate total duration
    if (melodyData && melodyData.length > 0) {
      const lastNote = melodyData[melodyData.length - 1];
      setDuration(lastNote.start_time + lastNote.duration);
    }
  }, [melodyData]);

  const playMelody = async () => {
    if (!synth || !melodyData || melodyData.length === 0) return;

    await Tone.start();

    const now = Tone.now();

    melodyData.forEach((note) => {
      const freq = note.pitch;
      const startTime = now + note.start_time;
      const duration = note.duration;
      const velocity = note.velocity / 127;

      synth.triggerAttackRelease(freq, duration, startTime, velocity);
    });

    setIsPlaying(true);

    // Update current time
    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        if (prev >= duration) {
          clearInterval(interval);
          setIsPlaying(false);
          return 0;
        }
        return prev + 0.1;
      });
    }, 100);

    // Also try to call backend playback
    try {
      await invoke("control_playback", { action: "play", melodyData });
    } catch (error) {
      console.error("Backend playback error:", error);
    }
  };

  const pausePlayback = async () => {
    if (synth) {
      synth.releaseAll();
    }
    setIsPlaying(false);

    try {
      await invoke("control_playback", { action: "pause" });
    } catch (error) {
      console.error("Backend pause error:", error);
    }
  };

  const stopPlayback = async () => {
    if (synth) {
      synth.releaseAll();
    }
    setIsPlaying(false);
    setCurrentTime(0);

    try {
      await invoke("control_playback", { action: "stop" });
    } catch (error) {
      console.error("Backend stop error:", error);
    }
  };

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  return (
    <div className="panel">
      <h3>Playback Controls</h3>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "1rem",
          padding: "1rem",
        }}
      >
        <div className="playback-controls">
          <button
            className="control-btn"
            onClick={stopPlayback}
            title="Stop"
          >
            ⏹
          </button>

          <button
            className="play-btn"
            onClick={isPlaying ? pausePlayback : playMelody}
            disabled={!melodyData || melodyData.length === 0}
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? "⏸" : "▶"}
          </button>

          <button
            className="control-btn"
            onClick={() => {
              if (!isPlaying) {
                playMelody();
              }
            }}
            disabled={isPlaying || !melodyData || melodyData.length === 0}
            title="Replay"
          >
            ↺
          </button>
        </div>

        {/* Progress Bar */}
        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.6)" }}>
            {formatTime(currentTime)}
          </span>
          <div
            style={{
              flex: 1,
              height: "6px",
              background: "rgba(255,255,255,0.1)",
              borderRadius: "3px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%`,
                height: "100%",
                background: "linear-gradient(90deg, #00d4ff, #7b2cbf)",
                borderRadius: "3px",
                transition: "width 0.1s linear",
              }}
            />
          </div>
          <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.6)" }}>
            {formatTime(duration)}
          </span>
        </div>

        {!melodyData || melodyData.length === 0 ? (
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.85rem" }}>
            Record or load a melody to play
          </p>
        ) : (
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.85rem" }}>
            {melodyData.length} notes ready
          </p>
        )}
      </div>
    </div>
  );
}

export default Player;
