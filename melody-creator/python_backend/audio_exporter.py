"""
Audio Exporter Module
Handles WAV export and demo joining
"""

import numpy as np
import wave
import struct
import os
import json
from typing import List, Dict, Optional
from pydub import AudioSegment


class AudioExporter:
    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate

    def export_wav(self, melody: List[Dict], filepath: str, style: str, instrument: str) -> str:
        """Export melody to WAV file with accompaniment"""
        # Generate audio data
        audio_data = self._synthesize_melody(melody, style, instrument)

        # Ensure directory exists
        os.makedirs(os.path.dirname(os.path.abspath(filepath)) if os.path.dirname(filepath) else '.', exist_ok=True)

        # Ensure .wav extension
        if not filepath.endswith('.wav'):
            filepath += '.wav'

        # Write WAV file
        with wave.open(filepath, 'w') as wav_file:
            wav_file.setnchannels(2)  # Stereo
            wav_file.setsampwidth(2)  # 16-bit
            wav_file.setframerate(self.sample_rate)

            # Convert float audio to 16-bit PCM
            audio_int = (audio_data * 32767).astype(np.int16)
            wav_file.writeframes(audio_int.tobytes())

        return filepath

    def _synthesize_melody(self, melody: List[Dict], style: str, instrument: str) -> np.ndarray:
        """Synthesize melody into audio data using simple synthesis"""
        # Calculate total duration
        total_duration = 0
        for note in melody:
            end_time = note["start_time"] + note["duration"]
            total_duration = max(total_duration, end_time)

        # Add 4 seconds padding
        total_duration += 4

        # Create output buffer
        num_samples = int(total_duration * self.sample_rate)
        audio = np.zeros(num_samples, dtype=np.float32)

        # Synthesize each note
        for note in melody:
            pitch = note["pitch"]
            start_sample = int(note["start_time"] * self.sample_rate)
            duration_samples = int(note["duration"] * self.sample_rate)
            velocity = note.get("velocity", 80) / 127.0

            # Generate sine wave for note
            t = np.arange(duration_samples) / self.sample_rate
            frequency = pitch

            # Use different waveforms based on instrument
            if instrument == "piano":
                # Piano-like: sine with harmonics and envelope
                wave = np.sin(2 * np.pi * frequency * t)
                wave += 0.5 * np.sin(2 * np.pi * frequency * 2 * t)
                wave += 0.25 * np.sin(2 * np.pi * frequency * 3 * t)
                # ADSR envelope
                envelope = self._adsr_envelope(duration_samples, self.sample_rate, 0.01, 0.1, 0.7, 0.3)
            elif instrument == "guitar":
                # Guitar-like: richer harmonics
                wave = np.sin(2 * np.pi * frequency * t)
                wave += 0.7 * np.sin(2 * np.pi * frequency * 2 * t)
                wave += 0.5 * np.sin(2 * np.pi * frequency * 3 * t)
                wave += 0.3 * np.sin(2 * np.pi * frequency * 4 * t)
                envelope = self._adsr_envelope(duration_samples, self.sample_rate, 0.005, 0.2, 0.6, 0.4)
            elif instrument == "violin":
                # Violin-like: sawtooth-like with filter
                wave = np.zeros_like(t)
                for h in range(1, 8):
                    wave += (1/h) * np.sin(2 * np.pi * frequency * h * t)
                envelope = self._adsr_envelope(duration_samples, self.sample_rate, 0.1, 0.3, 0.8, 0.4)
            elif instrument == "electronic":
                # Electronic: simple synth
                wave = np.sin(2 * np.pi * frequency * t)
                wave += 0.3 * np.sin(2 * np.pi * frequency * 1.01 * t)  # Detune
                envelope = self._adsr_envelope(duration_samples, self.sample_rate, 0.01, 0.1, 0.5, 0.2)
            else:
                # Default sine wave
                wave = np.sin(2 * np.pi * frequency * t)
                envelope = self._adsr_envelope(duration_samples, self.sample_rate, 0.01, 0.1, 0.7, 0.2)

            # Apply envelope and velocity
            note_audio = wave * envelope * velocity * 0.5

            # Add to main audio buffer
            end_sample = min(start_sample + duration_samples, num_samples)
            actual_samples = end_sample - start_sample
            audio[start_sample:end_sample] += note_audio[:actual_samples]

        # Normalize
        max_val = np.max(np.abs(audio))
        if max_val > 0:
            audio = audio / max_val * 0.9

        # Convert to stereo
        stereo = np.column_stack((audio, audio))

        return stereo.flatten()

    def _adsr_envelope(self, num_samples: int, sample_rate: int,
                       attack: float, decay: float, sustain: float, release: float) -> np.ndarray:
        """Generate ADSR envelope"""
        attack_samples = int(attack * sample_rate)
        decay_samples = int(decay * sample_rate)
        release_samples = int(release * sample_rate)
        sustain_samples = num_samples - attack_samples - decay_samples - release_samples

        envelope = np.zeros(num_samples)

        # Attack
        if attack_samples > 0:
            envelope[:attack_samples] = np.linspace(0, 1, attack_samples)

        # Decay
        if decay_samples > 0 and attack_samples < num_samples:
            end_decay = min(attack_samples + decay_samples, num_samples)
            envelope[attack_samples:end_decay] = np.linspace(1, sustain, end_decay - attack_samples)

        # Sustain
        if sustain_samples > 0:
            sustain_start = attack_samples + decay_samples
            sustain_end = num_samples - release_samples
            if sustain_start < sustain_end:
                envelope[sustain_start:sustain_end] = sustain

        # Release
        if release_samples > 0 and num_samples > release_samples:
            envelope[-release_samples:] = np.linspace(sustain, 0, release_samples)

        return envelope

    def join_demos(self, filepaths: List[str], output_path: str, time_points: List[float]) -> str:
        """Join multiple demo files into one"""
        combined_melody = []
        current_time = 0

        for i, filepath in enumerate(filepaths):
            # Load demo file
            with open(filepath, 'r') as f:
                demo_data = json.load(f)

            melody = demo_data.get("melody_data", [])
            style = demo_data.get("style", "pop")
            instrument = demo_data.get("instrument", "piano")

            # Get time point for this demo (if specified)
            if i < len(time_points):
                current_time = time_points[i]

            # Offset melody times
            for note in melody:
                new_note = note.copy()
                new_note["start_time"] += current_time
                combined_melody.append(new_note)

            # Update current time to end of this demo
            if melody:
                max_end = max(n["start_time"] + n["duration"] for n in melody)
                current_time = max(current_time + 1, max_end)  # Add 1 second gap

        # Ensure output directory exists
        os.makedirs(os.path.dirname(os.path.abspath(output_path)) if os.path.dirname(output_path) else '.', exist_ok=True)

        # Export combined melody
        # Use style/instrument from first demo
        with open(filepaths[0], 'r') as f:
            first_demo = json.load(f)

        output_path = self.export_wav(
            combined_melody,
            output_path,
            first_demo.get("style", "pop"),
            first_demo.get("instrument", "piano")
        )

        # Also save as demo file
        demo_output = output_path.replace('.wav', '.melody')
        combined_data = {
            "version": "1.0",
            "melody_data": combined_melody,
            "style": first_demo.get("style", "pop"),
            "instrument": first_demo.get("instrument", "piano"),
            "source_demos": filepaths,
            "time_points": time_points,
        }

        with open(demo_output, 'w') as f:
            json.dump(combined_data, f, indent=2)

        return output_path

    def mix_audio(self, audio_files: List[str], output_path: str, volumes: Optional[List[float]] = None) -> str:
        """Mix multiple audio files together"""
        if not audio_files:
            raise ValueError("No audio files provided")

        if volumes is None:
            volumes = [1.0] * len(audio_files)

        # Load first audio file
        combined = AudioSegment.from_wav(audio_files[0])
        combined = combined + (20 * np.log10(volumes[0]) if volumes[0] > 0 else -100)

        # Mix in remaining files
        for i, filepath in enumerate(audio_files[1:], 1):
            audio = AudioSegment.from_wav(filepath)
            audio = audio + (20 * np.log10(volumes[i]) if volumes[i] > 0 else -100)

            # Pad or trim to match length
            if len(audio) > len(combined):
                combined = combined + AudioSegment.silent(duration=len(audio) - len(combined))
            elif len(audio) < len(combined):
                audio = audio + AudioSegment.silent(duration=len(combined) - len(audio))

            combined = combined.overlay(audio)

        # Export
        combined.export(output_path, format="wav")
        return output_path
