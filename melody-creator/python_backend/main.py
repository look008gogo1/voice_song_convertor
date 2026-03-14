"""
Melody Creator - Python Backend
FastAPI server for audio processing, pitch detection, and music generation
"""

import os
import json
import asyncio
import numpy as np
from typing import List, Optional, Dict, Any
from datetime import datetime
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

# Import our modules
from pitch_detector import PitchDetector
from music_generator import MusicGenerator
from audio_exporter import AudioExporter
from mcp_server import MCPServer

app = FastAPI(title="Melody Creator API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global instances
pitch_detector = PitchDetector()
music_generator = MusicGenerator()
audio_exporter = AudioExporter()
mcp_server = MCPServer()

# State
app_state = {
    "is_recording": False,
    "current_style": "pop",
    "current_instrument": "piano",
    "recorded_melody": [],
    "current_scene": "default",
}


# Pydantic models
class NoteData(BaseModel):
    pitch: float
    velocity: int
    start_time: float
    duration: float


class StyleRequest(BaseModel):
    style: str
    instrument: str


class PlaybackRequest(BaseModel):
    action: str
    melody_data: Optional[List[NoteData]] = None


class ExportRequest(BaseModel):
    filepath: str
    melody_data: List[NoteData]
    style: str
    instrument: str


class DemoSaveRequest(BaseModel):
    filepath: str
    melody_data: List[NoteData]
    style: str
    instrument: str


class DemoLoadRequest(BaseModel):
    filepath: str


class JoinDemosRequest(BaseModel):
    filepaths: List[str]
    output_path: str
    time_points: List[float]


class ApiResponse(BaseModel):
    success: bool
    message: str
    data: Optional[Dict[str, Any]] = None


class RecordingResponse(BaseModel):
    success: bool
    message: str
    melody_data: Optional[List[NoteData]] = None


# Health check
@app.get("/")
async def root():
    return {"status": "ok", "service": "Melody Creator API"}


# Recording endpoints
@app.post("/api/recording/start", response_model=ApiResponse)
async def start_recording():
    try:
        if app_state["is_recording"]:
            return ApiResponse(success=False, message="Already recording")

        pitch_detector.start_recording()
        app_state["is_recording"] = True

        return ApiResponse(success=True, message="Recording started")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/recording/stop", response_model=RecordingResponse)
async def stop_recording():
    try:
        if not app_state["is_recording"]:
            return RecordingResponse(success=False, message="Not recording", melody_data=[])

        pitch_data = pitch_detector.stop_recording()
        app_state["is_recording"] = False

        # Convert pitch data to melody notes
        melody = pitch_detector.pitch_to_melody(pitch_data)
        app_state["recorded_melody"] = melody

        notes = [NoteData(**note) for note in melody]

        return RecordingResponse(
            success=True,
            message="Recording stopped and melody extracted",
            melody_data=notes
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Style and instrument endpoints
@app.post("/api/style/set", response_model=ApiResponse)
async def set_style(request: StyleRequest):
    try:
        app_state["current_style"] = request.style
        app_state["current_instrument"] = request.instrument

        return ApiResponse(
            success=True,
            message=f"Style set to {request.style} with {request.instrument}",
            data={"style": request.style, "instrument": request.instrument}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/styles", response_model=ApiResponse)
async def get_styles():
    styles = music_generator.get_available_styles()
    return ApiResponse(
        success=True,
        message="Available styles retrieved",
        data={"styles": styles}
    )


@app.get("/api/instruments", response_model=ApiResponse)
async def get_instruments():
    instruments = music_generator.get_available_instruments()
    return ApiResponse(
        success=True,
        message="Available instruments retrieved",
        data={"instruments": instruments}
    )


# Playback control
@app.post("/api/playback/control", response_model=ApiResponse)
async def control_playback(request: PlaybackRequest):
    try:
        action = request.action.lower()

        if action == "play":
            melody = request.melody_data if request.melody_data else app_state["recorded_melody"]
            if not melody:
                return ApiResponse(success=False, message="No melody to play")

            music_generator.play_melody(
                [note.dict() for note in melody],
                app_state["current_style"],
                app_state["current_instrument"]
            )
            return ApiResponse(success=True, message="Playback started")

        elif action == "pause":
            music_generator.pause()
            return ApiResponse(success=True, message="Playback paused")

        elif action == "stop":
            music_generator.stop()
            return ApiResponse(success=True, message="Playback stopped")

        else:
            return ApiResponse(success=False, message=f"Unknown action: {action}")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Export audio
@app.post("/api/export/wav", response_model=ApiResponse)
async def export_wav(request: ExportRequest):
    try:
        melody = [note.dict() for note in request.melody_data]

        filepath = audio_exporter.export_wav(
            melody,
            request.filepath,
            request.style,
            request.instrument
        )

        return ApiResponse(
            success=True,
            message=f"Audio exported to {filepath}",
            data={"filepath": filepath}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Demo management
@app.post("/api/demo/save", response_model=ApiResponse)
async def save_demo(request: DemoSaveRequest):
    try:
        demo_data = {
            "version": "1.0",
            "created_at": datetime.now().isoformat(),
            "melody_data": [note.dict() for note in request.melody_data],
            "style": request.style,
            "instrument": request.instrument,
        }

        # Ensure directory exists
        os.makedirs(os.path.dirname(request.filepath), exist_ok=True)

        with open(request.filepath, 'w') as f:
            json.dump(demo_data, f, indent=2)

        return ApiResponse(
            success=True,
            message=f"Demo saved to {request.filepath}",
            data={"filepath": request.filepath}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/demo/load", response_model=ApiResponse)
async def load_demo(request: DemoLoadRequest):
    try:
        with open(request.filepath, 'r') as f:
            demo_data = json.load(f)

        # Update app state
        app_state["recorded_melody"] = demo_data.get("melody_data", [])
        app_state["current_style"] = demo_data.get("style", "pop")
        app_state["current_instrument"] = demo_data.get("instrument", "piano")

        return ApiResponse(
            success=True,
            message=f"Demo loaded from {request.filepath}",
            data=demo_data
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/demo/join", response_model=ApiResponse)
async def join_demos(request: JoinDemosRequest):
    try:
        result_path = audio_exporter.join_demos(
            request.filepaths,
            request.output_path,
            request.time_points
        )

        return ApiResponse(
            success=True,
            message=f"Demos joined and saved to {result_path}",
            data={"filepath": result_path}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# MCP Server status
@app.get("/api/mcp/status", response_model=ApiResponse)
async def get_mcp_status():
    return ApiResponse(
        success=True,
        message="MCP Server status",
        data={
            "enabled": True,
            "port": 8001,
            "is_recording": app_state["is_recording"],
            "current_style": app_state["current_style"],
            "current_instrument": app_state["current_instrument"],
        }
    )


# Karaoke endpoints
@app.post("/api/karaoke/start", response_model=ApiResponse)
async def start_karaoke():
    try:
        # Start karaoke mode - play accompaniment, record voice
        music_generator.start_karaoke_mode(
            app_state["recorded_melody"],
            app_state["current_style"]
        )
        return ApiResponse(success=True, message="Karaoke mode started")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/karaoke/stop", response_model=ApiResponse)
async def stop_karaoke():
    try:
        result = music_generator.stop_karaoke_mode()
        return ApiResponse(
            success=True,
            message="Karaoke mode stopped",
            data={"voice_recording": result}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Scene management
@app.post("/api/scene/set/{scene_name}", response_model=ApiResponse)
async def set_scene(scene_name: str):
    app_state["current_scene"] = scene_name
    return ApiResponse(
        success=True,
        message=f"Scene set to {scene_name}",
        data={"scene": scene_name}
    )


@app.get("/api/scenes", response_model=ApiResponse)
async def get_scenes():
    scenes = ["default", "concert", "studio", "nature", "space", "neon"]
    return ApiResponse(
        success=True,
        message="Available scenes",
        data={"scenes": scenes, "current": app_state["current_scene"]}
    )


async def start_mcp_server():
    """Start MCP server in background"""
    await mcp_server.start()


if __name__ == "__main__":
    # Start MCP server in background task
    loop = asyncio.get_event_loop()
    loop.create_task(start_mcp_server())

    # Start FastAPI server
    uvicorn.run(app, host="0.0.0.0", port=8000)
