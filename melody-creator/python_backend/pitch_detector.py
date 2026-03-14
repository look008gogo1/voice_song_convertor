"""
Pitch Detector Module
Handles voice recording and pitch detection using librosa
"""

import numpy as np
import librosa
import sounddevice as sd
from typing import List, Dict, Optional, Tuple
from collections import deque
import threading
import queue


class PitchDetector:
    def __init__(self, sample_rate: int = 44100, buffer_duration: float = 10.0):
        self.sample_rate = sample_rate
        self.buffer_size = int(sample_rate * buffer_duration)
        self.audio_buffer = np.zeros(self.buffer_size)
        self.buffer_index = 0
        self.is_recording = False
        self.stream = None
        self.pitch_history = []

        # Pitch detection parameters
        self.fmin = librosa.note_to_hz('C2')  # ~65 Hz
        self.fmax = librosa.note_to_hz('C7')  # ~2093 Hz
        self.frame_length = 2048
        self.hop_length = 512

    def start_recording(self):
        """Start recording from microphone"""
        if self.is_recording:
            return

        self.is_recording = True
        self.buffer_index = 0
        self.pitch_history = []

        def audio_callback(indata, frames, time_info, status):
            if self.is_recording:
                # Add audio to buffer
                data = indata[:, 0]  # Mono
                end_index = min(self.buffer_index + len(data), self.buffer_size)
                space_available = end_index - self.buffer_index

                if space_available > 0:
                    self.audio_buffer[self.buffer_index:end_index] = data[:space_available]
                    self.buffer_index = end_index

        self.stream = sd.InputStream(
            callback=audio_callback,
            channels=1,
            samplerate=self.sample_rate,
            dtype=np.float32
        )
        self.stream.start()

    def stop_recording(self) -> List[Dict]:
        """Stop recording and return pitch data"""
        if not self.is_recording:
            return []

        self.is_recording = False
        if self.stream:
            self.stream.stop()
            self.stream.close()
            self.stream = None

        # Get recorded audio
        recorded_audio = self.audio_buffer[:self.buffer_index]

        # Detect pitch
        pitch_data = self.detect_pitch(recorded_audio)

        return pitch_data

    def detect_pitch(self, audio: np.ndarray) -> List[Dict]:
        """Detect pitch from audio using librosa piptrack"""
        if len(audio) < self.frame_length:
            return []

        # Compute pitch using piptrack
        pitches, magnitudes = librosa.piptrack(
            y=audio,
            sr=self.sample_rate,
            fmin=self.fmin,
            fmax=self.fmax,
            frame_length=self.frame_length,
            hop_length=self.hop_length
        )

        # Extract pitch contour
        pitch_contour = []
        for t in range(pitches.shape[1]):
            index = magnitudes[:, t].argmax()
            pitch = pitches[index, t]
            magnitude = magnitudes[index, t]

            if magnitude > 0.1:  # Threshold for voiced
                pitch_contour.append({
                    "time": t * self.hop_length / self.sample_rate,
                    "pitch": float(pitch),
                    "magnitude": float(magnitude)
                })

        return pitch_contour

    def pitch_to_melody(self, pitch_data: List[Dict]) -> List[Dict]:
        """Convert pitch contour to quantized MIDI-like melody notes"""
        if not pitch_data:
            return []

        # Quantize pitches to MIDI notes
        melody = []
        current_note = None
        note_start = 0
        min_note_duration = 0.1  # Minimum note duration in seconds

        for i, data in enumerate(pitch_data):
            time = data["time"]
            pitch = data["pitch"]

            # Convert frequency to MIDI note number
            midi_note = self.freq_to_midi(pitch)
            midi_note = round(midi_note)  # Quantize

            if current_note is None:
                current_note = midi_note
                note_start = time
            elif midi_note != current_note:
                # Note change - save previous note
                duration = time - note_start
                if duration >= min_note_duration:
                    melody.append({
                        "pitch": self.midi_to_freq(current_note),
                        "velocity": 80,
                        "start_time": note_start,
                        "duration": duration
                    })
                current_note = midi_note
                note_start = time

        # Add final note
        if current_note is not None and pitch_data:
            duration = pitch_data[-1]["time"] - note_start
            if duration >= min_note_duration:
                melody.append({
                    "pitch": self.midi_to_freq(current_note),
                    "velocity": 80,
                    "start_time": note_start,
                    "duration": duration
                })

        return melody

    @staticmethod
    def freq_to_midi(freq: float) -> float:
        """Convert frequency to MIDI note number"""
        if freq <= 0:
            return 0
        return 69 + 12 * np.log2(freq / 440.0)

    @staticmethod
    def midi_to_freq(midi: float) -> float:
        """Convert MIDI note number to frequency"""
        return 440.0 * (2.0 ** ((midi - 69) / 12.0))

    @staticmethod
    def midi_to_note_name(midi: int) -> str:
        """Convert MIDI note number to note name"""
        notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
        octave = (midi // 12) - 1
        note = notes[midi % 12]
        return f"{note}{octave}"
