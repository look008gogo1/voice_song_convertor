# Melody Creator

A desktop application that converts voice/humming into full musical arrangements with multiple instruments, styles, and editing capabilities.

## Features

### 1. Voice-to-Melody Conversion
- Press-and-hold recording (release to stop)
- Real-time pitch detection from voice/humming/whistling
- Automatic conversion to MIDI melody notes

### 2. Music Generation
- Multiple main instruments: guitar, piano, violin, MIDI, saxophone, electronic
- Auto-accompaniment with drums, bass, and harmony based on style
- Music styles: pop, rock, classic, jazz, electronic

### 3. Playback & Controls
- Play, pause, stop controls
- Real-time audio synthesis using Tone.js
- Background scene switcher (default, concert, studio, nature, space, neon)
- Style and instrument selectors

### 4. Demo Management
- Save demos to selected folder
- Load previously saved demos
- Join multiple demos with adjustable time points in timeline editor
- Export high-quality WAV files

### 5. Karaoke Mode
- Play music with lyrics display
- Record human voice separately
- Mix voice with music using volume controls

### 6. MCP Server Integration
- Remote control capabilities via JSON-RPC
- Automation support
- Status monitoring

## Project Structure

```
melody-creator/
├── src/                          # React frontend
│   ├── App.jsx                   # Main application component
│   ├── App.css                   # Styles
│   ├── main.jsx                  # Entry point
│   └── components/
│       ├── Recorder.jsx          # Voice recording
│       ├── Player.jsx            # Playback controls
│       ├── InstrumentPanel.jsx   # Instrument selector
│       ├── StyleSelector.jsx     # Music style selector
│       ├── SceneViewer.jsx       # Background scenes
│       ├── DemoManager.jsx       # Save/load demos
│       ├── TimelineEditor.jsx    # Join demos
│       └── KaraokeMode.jsx       # Karaoke functionality
├── src-tauri/                    # Rust/Tauri backend
│   ├── src/main.rs               # Rust entry point
│   ├── Cargo.toml                # Rust dependencies
│   └── tauri.conf.json           # Tauri configuration
├── python_backend/               # Python audio processing
│   ├── main.py                   # FastAPI server
│   ├── pitch_detector.py         # Voice to MIDI
│   ├── music_generator.py        # Style-based generation
│   ├── audio_exporter.py         # WAV export
│   ├── mcp_server.py             # MCP integration
│   └── requirements.txt          # Python dependencies
└── package.json                  # Node dependencies
```

## Prerequisites

- **Node.js** (v18 or later)
- **Rust** (latest stable)
- **Python** (3.8 or later)
- **Windows** (for Windows installer)

## Installation

### 1. Install Rust
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

### 2. Install Node.js dependencies
```bash
cd melody-creator
npm install
```

### 3. Install Python dependencies
```bash
cd python_backend
pip install -r requirements.txt
```

## Running in Development Mode

### Terminal 1: Start Python Backend
```bash
cd python_backend
python main.py
```

### Terminal 2: Start Tauri Dev Server
```bash
cd melody-creator
npm run tauri:dev
```

## Building for Production

### 1. Build the application
```bash
cd melody-creator
npm run tauri:build
```

### 2. Find the installer
The Windows installer (`.msi`) will be located at:
```
src-tauri/target/release/bundle/msi/
```

## Usage

### Recording a Melody
1. Go to the **Main** tab
2. Press and hold the red **Record** button
3. Hum or sing your melody
4. Release the button to stop
5. View detected notes in the display

### Playing Back
1. After recording, click the **Play** button
2. Use **Pause** and **Stop** controls as needed
3. The melody plays with synthesized audio

### Changing Style
1. Select a style from the **Music Style** panel (pop, rock, classic, jazz, electronic)
2. The accompaniment will adapt to the selected style

### Changing Instrument
1. Click an instrument in the **Main Instrument** panel
2. The melody playback will use the selected instrument

### Saving a Demo
1. Click **Save Demo** in the Demo Management panel
2. Choose a location and filename
3. The demo includes melody data, style, and instrument

### Joining Demos
1. Go to the **Timeline** tab
2. Click **Add Demo** to load demo files
3. Adjust time points for each demo
4. Click **Join Demos** to create a combined WAV file

### Exporting Audio
1. Click **Export WAV** in the Demo Management panel
2. Choose a location for the audio file
3. The melody is rendered with the current style and instrument

### Karaoke Mode
1. Go to the **Karaoke** tab
2. Click **Start Karaoke**
3. Sing along with the lyrics
4. Click **Record Voice** to capture your vocals
5. Adjust music and voice volumes
6. Click **Stop Karaoke** when done

### Changing Background Scene
1. Click a scene in the **Background Scene** panel
2. The app background changes to match the selected theme

## MCP Server

The MCP (Model Context Protocol) server runs on port 8001 and exposes remote control capabilities.

### Available Commands
- `record.start` - Start recording
- `record.stop` - Stop recording
- `playback.play` - Start playback
- `playback.pause` - Pause playback
- `playback.stop` - Stop playback
- `style.set` - Change music style
- `instrument.set` - Change instrument
- `scene.set` - Change background scene
- `export.wav` - Export audio
- `demo.save` - Save demo
- `demo.load` - Load demo
- `karaoke.start` - Start karaoke mode
- `karaoke.stop` - Stop karaoke mode

### MCP Status
The status bar shows "MCP Connected" when the Python backend is running and responding.

## Troubleshooting

### Python backend not starting
- Ensure Python 3.8+ is installed
- Install requirements: `pip install -r python_backend/requirements.txt`
- Check port 8000 is not in use

### Audio not playing
- Check system volume
- Ensure browser audio permissions are granted
- Try refreshing the app

### Recording not working
- Ensure microphone permissions are granted
- Check that `sounddevice` is installed: `pip install sounddevice`

## License

MIT
