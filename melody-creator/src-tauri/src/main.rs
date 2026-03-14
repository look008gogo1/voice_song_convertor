// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use std::process::{Child, Command};
use std::sync::Mutex;
use tauri::{Manager, State};

struct AppState {
    python_process: Mutex<Option<Child>>,
}

#[derive(Serialize, Deserialize, Debug)]
struct RecordingResponse {
    success: bool,
    message: String,
    melody_data: Option<Vec<NoteData>>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
struct NoteData {
    pitch: f32,
    velocity: u8,
    start_time: f32,
    duration: f32,
}

#[derive(Serialize, Deserialize, Debug)]
struct StyleRequest {
    style: String,
    instrument: String,
}

#[derive(Serialize, Deserialize, Debug)]
struct PlaybackRequest {
    action: String, // "play", "pause", "stop"
    melody_data: Option<Vec<NoteData>>,
}

#[derive(Serialize, Deserialize, Debug)]
struct ExportRequest {
    filepath: String,
    melody_data: Vec<NoteData>,
    style: String,
    instrument: String,
}

#[derive(Serialize, Deserialize, Debug)]
struct ApiResponse {
    success: bool,
    message: String,
    data: Option<serde_json::Value>,
}

// Start Python backend
#[tauri::command]
async fn start_python_backend(state: State<'_, AppState>) -> Result<ApiResponse, String> {

    let should_start = {
        let mut process_guard = state.python_process.lock().map_err(|e| e.to_string())?;

        if process_guard.is_none() {
            let child = Command::new("python")
                .arg("python_backend/main.py")
                .spawn()
                .map_err(|e| format!("Failed to start Python backend: {}", e))?;

            *process_guard = Some(child);
            true
        } else {
            false
        }
    }; // 这里 Mutex 自动释放

    if should_start {
        // Wait a moment for the server to start
        tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;

        Ok(ApiResponse {
            success: true,
            message: "Python backend started".to_string(),
            data: None,
        })
    } else {
        Ok(ApiResponse {
            success: true,
            message: "Python backend already running".to_string(),
            data: None,
        })
    }
}
// Stop Python backend
#[tauri::command]
async fn stop_python_backend(state: State<'_, AppState>) -> Result<ApiResponse, String> {
    let mut process_guard = state.python_process.lock().map_err(|e| e.to_string())?;

    if let Some(mut child) = process_guard.take() {
        child.kill().map_err(|e| e.to_string())?;
        Ok(ApiResponse {
            success: true,
            message: "Python backend stopped".to_string(),
            data: None,
        })
    } else {
        Ok(ApiResponse {
            success: true,
            message: "Python backend not running".to_string(),
            data: None,
        })
    }
}

// Recording commands
#[tauri::command]
async fn start_recording() -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let response = client
        .post("http://localhost:8000/api/recording/start")
        .send()
        .await
        .map_err(|e| format!("Failed to start recording: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

#[tauri::command]
async fn stop_recording() -> Result<RecordingResponse, String> {
    let client = reqwest::Client::new();
    let response = client
        .post("http://localhost:8000/api/recording/stop")
        .send()
        .await
        .map_err(|e| format!("Failed to stop recording: {}", e))?;

    let result: RecordingResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

// Style and instrument
#[tauri::command]
async fn set_style(style: String, instrument: String) -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let request = StyleRequest { style, instrument };

    let response = client
        .post("http://localhost:8000/api/style/set")
        .json(&request)
        .send()
        .await
        .map_err(|e| format!("Failed to set style: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

// Playback controls
#[tauri::command]
async fn control_playback(action: String, melody_data: Option<Vec<NoteData>>) -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let request = PlaybackRequest { action, melody_data };

    let response = client
        .post("http://localhost:8000/api/playback/control")
        .json(&request)
        .send()
        .await
        .map_err(|e| format!("Playback control failed: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

// Export audio
#[tauri::command]
async fn export_audio(filepath: String, melody_data: Vec<NoteData>, style: String, instrument: String) -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let request = ExportRequest { filepath, melody_data, style, instrument };

    let response = client
        .post("http://localhost:8000/api/export/wav")
        .json(&request)
        .send()
        .await
        .map_err(|e| format!("Export failed: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

// Get available styles
#[tauri::command]
async fn get_styles() -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let response = client
        .get("http://localhost:8000/api/styles")
        .send()
        .await
        .map_err(|e| format!("Failed to get styles: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

// Get available instruments
#[tauri::command]
async fn get_instruments() -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let response = client
        .get("http://localhost:8000/api/instruments")
        .send()
        .await
        .map_err(|e| format!("Failed to get instruments: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

// Save/load demo
#[tauri::command]
async fn save_demo(filepath: String, melody_data: Vec<NoteData>, style: String, instrument: String) -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let request = serde_json::json!({
        "filepath": filepath,
        "melody_data": melody_data,
        "style": style,
        "instrument": instrument,
    });

    let response = client
        .post("http://localhost:8000/api/demo/save")
        .json(&request)
        .send()
        .await
        .map_err(|e| format!("Failed to save demo: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

#[tauri::command]
async fn load_demo(filepath: String) -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let request = serde_json::json!({ "filepath": filepath });

    let response = client
        .post("http://localhost:8000/api/demo/load")
        .json(&request)
        .send()
        .await
        .map_err(|e| format!("Failed to load demo: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

// Join demos
#[tauri::command]
async fn join_demos(filepaths: Vec<String>, output_path: String, time_points: Vec<f32>) -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let request = serde_json::json!({
        "filepaths": filepaths,
        "output_path": output_path,
        "time_points": time_points,
    });

    let response = client
        .post("http://localhost:8000/api/demo/join")
        .json(&request)
        .send()
        .await
        .map_err(|e| format!("Failed to join demos: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

// MCP Server status
#[tauri::command]
async fn get_mcp_status() -> Result<ApiResponse, String> {
    let client = reqwest::Client::new();
    let response = client
        .get("http://localhost:8000/api/mcp/status")
        .send()
        .await
        .map_err(|e| format!("Failed to get MCP status: {}", e))?;

    let result: ApiResponse = response.json().await.map_err(|e| e.to_string())?;
    Ok(result)
}

fn main() {
    let app_state = AppState {
        python_process: Mutex::new(None),
    };

    tauri::Builder::default()
        .manage(app_state)
        .invoke_handler(tauri::generate_handler![
            start_python_backend,
            stop_python_backend,
            start_recording,
            stop_recording,
            set_style,
            control_playback,
            export_audio,
            get_styles,
            get_instruments,
            save_demo,
            load_demo,
            join_demos,
            get_mcp_status,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
