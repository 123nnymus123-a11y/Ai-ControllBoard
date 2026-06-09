#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const DOCUMENT_FILE_NAME: &str = "warroom-document.json";
const PROJECT_INDEX_FILE_NAME: &str = "warroom-project-index.json";
const PROJECTS_DIR_NAME: &str = "projects";

fn document_path(app: &AppHandle) -> Result<PathBuf, String> {
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("failed to resolve app data directory: {error}"))?;

    fs::create_dir_all(&app_data_dir)
        .map_err(|error| format!("failed to create app data directory: {error}"))?;

    Ok(app_data_dir.join(DOCUMENT_FILE_NAME))
}

fn project_index_path(app: &AppHandle) -> Result<PathBuf, String> {
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("failed to resolve app data directory: {error}"))?;

    fs::create_dir_all(&app_data_dir)
        .map_err(|error| format!("failed to create app data directory: {error}"))?;

    Ok(app_data_dir.join(PROJECT_INDEX_FILE_NAME))
}

fn validate_project_id(project_id: &str) -> Result<(), String> {
    if project_id.contains('/') || project_id.contains('\\') || project_id.contains("..") {
        return Err("invalid project id".to_string());
    }

    Ok(())
}

fn project_document_path(app: &AppHandle, project_id: &str) -> Result<PathBuf, String> {
    validate_project_id(project_id)?;

    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("failed to resolve app data directory: {error}"))?;
    let projects_dir = app_data_dir.join(PROJECTS_DIR_NAME);

    fs::create_dir_all(&projects_dir)
        .map_err(|error| format!("failed to create projects directory: {error}"))?;

    Ok(projects_dir.join(format!("{project_id}.json")))
}

#[tauri::command]
fn load_document(app: AppHandle) -> Result<Option<String>, String> {
    let path = document_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }

    let content = fs::read_to_string(path)
        .map_err(|error| format!("failed to read document: {error}"))?;

    Ok(Some(content))
}

#[tauri::command]
fn load_project_index(app: AppHandle) -> Result<Option<String>, String> {
    let path = project_index_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }

    let content = fs::read_to_string(path)
        .map_err(|error| format!("failed to read project index: {error}"))?;

    Ok(Some(content))
}

#[tauri::command]
fn save_project_index(app: AppHandle, content: String) -> Result<(), String> {
    let path = project_index_path(&app)?;
    fs::write(path, content).map_err(|error| format!("failed to write project index: {error}"))
}

#[tauri::command]
fn load_project_document(app: AppHandle, project_id: String) -> Result<Option<String>, String> {
    let path = project_document_path(&app, &project_id)?;
    if !path.exists() {
        return Ok(None);
    }

    let content = fs::read_to_string(path)
        .map_err(|error| format!("failed to read project document: {error}"))?;

    Ok(Some(content))
}

#[tauri::command]
fn save_project_document(app: AppHandle, project_id: String, content: String) -> Result<(), String> {
    let path = project_document_path(&app, &project_id)?;
    fs::write(path, content).map_err(|error| format!("failed to write project document: {error}"))
}

#[tauri::command]
fn delete_project_document(app: AppHandle, project_id: String) -> Result<(), String> {
    let path = project_document_path(&app, &project_id)?;
    if path.exists() {
        fs::remove_file(path)
            .map_err(|error| format!("failed to delete project document: {error}"))?;
    }

    Ok(())
}

#[tauri::command]
fn export_document(filename: String, content: String) -> Result<(), String> {
    let save_path = rfd::FileDialog::new().set_file_name(&filename).save_file();
    if let Some(path) = save_path {
        fs::write(path, content).map_err(|error| format!("failed to export document: {error}"))?;
    }

    Ok(())
}

#[tauri::command]
fn export_binary_document(filename: String, bytes: Vec<u8>) -> Result<(), String> {
    let save_path = rfd::FileDialog::new().set_file_name(&filename).save_file();
    if let Some(path) = save_path {
        fs::write(path, bytes)
            .map_err(|error| format!("failed to export binary document: {error}"))?;
    }

    Ok(())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            load_document,
            load_project_index,
            save_project_index,
            load_project_document,
            save_project_document,
            delete_project_document,
            export_document,
            export_binary_document
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::validate_project_id;

    #[test]
    fn rejects_project_ids_with_path_separators_and_parent_segments() {
        for project_id in ["project/one", "project\\one", "../project", "project..backup"] {
            assert_eq!(validate_project_id(project_id), Err("invalid project id".to_string()));
        }
    }

    #[test]
    fn accepts_normal_generated_project_ids() {
        for project_id in ["project_abc123", "project-2026-05-27", "project_01JWF8F8T8H4"] {
            assert!(validate_project_id(project_id).is_ok());
        }
    }
}
