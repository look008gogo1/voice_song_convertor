"""
Music Generator Module
Handles style-based accompaniment generation and instrument synthesis
"""

import numpy as np
import os
from typing import List, Dict, Optional, Tuple
from enum import Enum


class MusicStyle(Enum):
    POP = "pop"
    ROCK = "rock"
    CLASSIC = "classic"
    JAZZ = "jazz"
    ELECTRONIC = "electronic"


class Instrument(Enum):
    PIANO = "piano"
    GUITAR = "guitar"
    VIOLIN = "violin"
    SAXOPHONE = "saxophone"
    ELECTRONIC = "electronic"
    MIDI = "midi"


class MusicGenerator:
    def __init__(self):
        self.is_playing = False
        self.is_paused = False
        self.current_position = 0
        self.karaoke_mode = False
        self.voice_recording = []

        # Style configurations with chord progressions
        self.style_configs = {
            "pop": {
                "tempo": 120,
                "chord_progressions": [
                    ["C", "G", "Am", "F"],  # I-V-vi-IV
                    ["C", "Am", "F", "G"],  # I-vi-IV-V
                    ["F", "G", "Em", "Am"],  # VI-V-iii-vi
                ],
                "drum_pattern": "four_on_floor",
                "bass_style": "simple_root",
            },
            "rock": {
                "tempo": 140,
                "chord_progressions": [
                    ["E", "A", "B", "E"],  # Classic rock
                    ["A", "D", "E", "A"],  # Blues rock
                    ["G", "C", "D", "G"],  # Rock and roll
                ],
                "drum_pattern": "rock_beat",
                "bass_style": "driving",
            },
            "classic": {
                "tempo": 100,
                "chord_progressions": [
                    ["C", "F", "G", "C"],  # Classical cadence
                    ["Am", "F", "C", "G"],  # Minor classical
                    ["C", "G", "Am", "Em", "F", "C", "F", "G"],  # Extended
                ],
                "drum_pattern": "orchestral",
                "bass_style": "classical",
            },
            "jazz": {
                "tempo": 110,
                "chord_progressions": [
                    ["Dm7", "G7", "Cmaj7", "Cmaj7"],  # ii-V-I
                    ["Cmaj7", "Am7", "Dm7", "G7"],  # Jazz standard
                    ["Cm7", "F7", "Bbmaj7", "Ebmaj7"],  # Jazz minor
                ],
                "drum_pattern": "jazz_swing",
                "bass_style": "walking",
            },
            "electronic": {
                "tempo": 128,
                "chord_progressions": [
                    ["C", "C", "G", "G", "Am", "Am", "F", "F"],  # House
                    ["Cm", "Eb", "Bb", "F"],  # Trance
                    ["Dm", "Bb", "F", "C"],  # EDM
                ],
                "drum_pattern": "electronic",
                "bass_style": "synth",
            },
        }

        # Instrument configurations
        self.instrument_configs = {
            "piano": {"program": 0, "octave_shift": 0},
            "guitar": {"program": 24, "octave_shift": 0},
            "violin": {"program": 40, "octave_shift": 1},
            "saxophone": {"program": 65, "octave_shift": -1},
            "electronic": {"program": 80, "octave_shift": 0},
            "midi": {"program": 0, "octave_shift": 0},
        }

        # Chord note mappings
        self.chord_notes = {
            "C": [60, 64, 67], "Cm": [60, 63, 67],
            "D": [62, 66, 69], "Dm": [62, 65, 69], "Dm7": [62, 65, 69, 72],
            "E": [64, 68, 71], "Em": [64, 67, 71],
            "F": [65, 69, 72], "Fmaj7": [65, 69, 72, 76],
            "G": [67, 71, 74], "G7": [67, 71, 74, 77],
            "A": [69, 73, 76], "Am": [69, 72, 76], "Am7": [69, 72, 76, 79],
            "B": [71, 75, 78], "Bm": [71, 74, 78],
            "Bb": [70, 74, 77], "Bbmaj7": [70, 74, 77, 81],
            "Eb": [63, 67, 70], "Ebmaj7": [63, 67, 70, 74],
            "Cm": [60, 63, 67], "Cm7": [60, 63, 67, 70],
            "Cmaj7": [60, 64, 67, 71],
        }

    def get_available_styles(self) -> List[str]:
        """Get list of available music styles"""
        return list(self.style_configs.keys())

    def get_available_instruments(self) -> List[str]:
        """Get list of available instruments"""
        return list(self.instrument_configs.keys())

    def generate_accompaniment(self, melody: List[Dict], style: str) -> Dict:
        """Generate accompaniment for a melody based on style"""
        if style not in self.style_configs:
            style = "pop"

        config = self.style_configs[style]
        progression = np.random.choice(config["chord_progressions"])

        # Calculate total duration of melody
        total_duration = sum(note["duration"] for note in melody) if melody else 16

        # Generate chord sequence
        chords = self._generate_chord_sequence(progression, total_duration)

        # Generate bass line
        bass_line = self._generate_bass_line(chords, config["bass_style"])

        # Generate drum pattern
        drums = self._generate_drums(total_duration, config["drum_pattern"])

        return {
            "chords": chords,
            "bass": bass_line,
            "drums": drums,
            "tempo": config["tempo"],
        }

    def _generate_chord_sequence(self, progression: List[str], duration: float) -> List[Dict]:
        """Generate chord sequence for the given duration"""
        chords = []
        chord_duration = 2.0  # Each chord lasts 2 seconds

        time = 0
        chord_idx = 0
        while time < duration:
            chord_name = progression[chord_idx % len(progression)]
            notes = self.chord_notes.get(chord_name, [60, 64, 67])

            chords.append({
                "name": chord_name,
                "notes": notes,
                "start_time": time,
                "duration": chord_duration,
            })

            time += chord_duration
            chord_idx += 1

        return chords

    def _generate_bass_line(self, chords: List[Dict], bass_style: str) -> List[Dict]:
        """Generate bass line based on chords and style"""
        bass_notes = []

        for chord in chords:
            root_note = chord["notes"][0] - 24  # Two octaves down

            if bass_style == "walking":
                # Walking bass - add passing notes
                for i in range(4):
                    bass_notes.append({
                        "pitch": root_note + (i % 2) * 7,
                        "start_time": chord["start_time"] + i * 0.5,
                        "duration": 0.5,
                        "velocity": 70,
                    })
            elif bass_style == "driving":
                # Driving rock bass - eighth notes
                for i in range(8):
                    bass_notes.append({
                        "pitch": root_note if i % 2 == 0 else root_note + 7,
                        "start_time": chord["start_time"] + i * 0.25,
                        "duration": 0.25,
                        "velocity": 90,
                    })
            else:
                # Simple root notes
                bass_notes.append({
                    "pitch": root_note,
                    "start_time": chord["start_time"],
                    "duration": chord["duration"],
                    "velocity": 80,
                })

        return bass_notes

    def _generate_drums(self, duration: float, pattern_type: str) -> List[Dict]:
        """Generate drum pattern"""
        drums = []

        if pattern_type == "four_on_floor":
            # Pop/electronic kick on every beat
            for beat in range(int(duration)):
                drums.append({
                    "instrument": "kick",
                    "start_time": float(beat),
                    "duration": 0.1,
                    "velocity": 100,
                })
                # Snare on 2 and 4
                if beat % 2 == 1:
                    drums.append({
                        "instrument": "snare",
                        "start_time": float(beat),
                        "duration": 0.1,
                        "velocity": 80,
                    })
                # Hi-hats on eighth notes
                for i in range(2):
                    drums.append({
                        "instrument": "hihat",
                        "start_time": float(beat) + i * 0.5,
                        "duration": 0.05,
                        "velocity": 60,
                    })

        elif pattern_type == "rock_beat":
            # Rock pattern
            for beat in range(int(duration)):
                # Kick on 1 and 3
                if beat % 2 == 0:
                    drums.append({
                        "instrument": "kick",
                        "start_time": float(beat),
                        "duration": 0.1,
                        "velocity": 100,
                    })
                # Snare on 2 and 4
                else:
                    drums.append({
                        "instrument": "snare",
                        "start_time": float(beat),
                        "duration": 0.1,
                        "velocity": 90,
                    })
                # Hi-hats on every eighth
                for i in range(2):
                    drums.append({
                        "instrument": "hihat",
                        "start_time": float(beat) + i * 0.5,
                        "duration": 0.05,
                        "velocity": 70,
                    })

        elif pattern_type == "jazz_swing":
            # Jazz ride cymbal pattern
            for beat in range(int(duration)):
                for i in range(3):  # Swing feel
                    drums.append({
                        "instrument": "ride",
                        "start_time": float(beat) + i * 0.33,
                        "duration": 0.1,
                        "velocity": 60,
                    })
                # Snare on 2 and 4
                if beat % 2 == 1:
                    drums.append({
                        "instrument": "snare",
                        "start_time": float(beat),
                        "duration": 0.1,
                        "velocity": 70,
                    })

        return drums

    def play_melody(self, melody: List[Dict], style: str, instrument: str):
        """Play melody with accompaniment"""
        self.is_playing = True
        self.is_paused = False

        # Generate accompaniment
        accompaniment = self.generate_accompaniment(melody, style)

        # In a real implementation, this would send the notes to a synthesizer
        # For now, we just store the state
        print(f"Playing melody with {style} style on {instrument}")
        print(f"Accompaniment: {len(accompaniment['chords'])} chords, "
              f"{len(accompaniment['bass'])} bass notes, "
              f"{len(accompaniment['drums'])} drum hits")

    def pause(self):
        """Pause playback"""
        self.is_paused = True
        print("Playback paused")

    def stop(self):
        """Stop playback"""
        self.is_playing = False
        self.is_paused = False
        self.current_position = 0
        print("Playback stopped")

    def start_karaoke_mode(self, melody: List[Dict], style: str):
        """Start karaoke mode with accompaniment"""
        self.karaoke_mode = True
        self.voice_recording = []

        # Play accompaniment
        accompaniment = self.generate_accompaniment(melody, style)
        print(f"Karaoke mode started with {style} accompaniment")

        # In a real implementation, this would:
        # 1. Play the accompaniment
        # 2. Start recording the voice
        # 3. Display lyrics if available

    def stop_karaoke_mode(self) -> List[float]:
        """Stop karaoke mode and return recorded voice"""
        self.karaoke_mode = False
        print("Karaoke mode stopped")
        return self.voice_recording

    def get_midi_program(self, instrument: str) -> int:
        """Get MIDI program number for instrument"""
        return self.instrument_configs.get(instrument, {}).get("program", 0)

    def quantize_melody(self, melody: List[Dict], grid_size: float = 0.25) -> List[Dict]:
        """Quantize melody to a rhythmic grid"""
        quantized = []
        for note in melody:
            quantized_note = note.copy()
            quantized_note["start_time"] = round(note["start_time"] / grid_size) * grid_size
            quantized_note["duration"] = max(grid_size, round(note["duration"] / grid_size) * grid_size)
            quantized.append(quantized_note)
        return quantized
