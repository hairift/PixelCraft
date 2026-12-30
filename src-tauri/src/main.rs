#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]
use std::{io::Write, path::Path};

use tauri_plugin_fs::FsExt;

// Hanya jalur dari dialog simpan yang masuk cakupan izin jendela.
#[tauri::command]
fn tulis_proyek(app: tauri::AppHandle, tujuan: String, isi: String) -> Result<(), String> {
    let path = Path::new(&tujuan);
    if !app.fs_scope().is_allowed(path) {
        return Err("Akses ditolak".into());
    }
    atomik(path, isi.as_bytes()).map_err(|e| e.to_string())
}
fn atomik(path: &Path, data: &[u8]) -> std::io::Result<()> {
    let direktori = path.parent().ok_or(std::io::ErrorKind::InvalidInput)?;
    let mut sementara = tempfile::NamedTempFile::new_in(direktori)?;
    sementara.write_all(data)?;
    sementara.as_file().sync_all()?;
    sementara.persist(path)?;
    Ok(())
}
fn jalur_aset(
    app: &tauri::AppHandle,
    folder: String,
    bagian: Vec<String>,
    buat: bool,
) -> Result<std::path::PathBuf, String> {
    let mut jalur = Path::new(&folder).to_path_buf();
    if !jalur.is_absolute() || bagian.is_empty() {
        return Err("Jalur tidak valid".into());
    }
    for nama in bagian {
        if nama.is_empty()
            || nama.contains(['/', '\\', ':'])
            || nama.trim_end_matches([' ', '.']) != nama
            || !matches!(
                Path::new(&nama).components().next(),
                Some(std::path::Component::Normal(_))
            )
        {
            return Err("Nama tidak valid".into());
        }
        jalur.push(nama);
        if jalur.is_symlink() {
            return Err("Tautan ditolak".into());
        }
    }
    if !app.fs_scope().is_allowed(&jalur) {
        return Err("Pilih folder tujuan terlebih dahulu".into());
    }
    if buat {
        std::fs::create_dir_all(jalur.parent().unwrap()).map_err(|e| e.to_string())?;
    }
    Ok(jalur)
}
#[tauri::command]
fn baca_aset(
    app: tauri::AppHandle,
    folder: String,
    bagian: Vec<String>,
) -> Result<Option<Vec<u8>>, String> {
    let alamat = jalur_aset(&app, folder, bagian, false)?;
    match std::fs::read(alamat) {
        Ok(data) => Ok(Some(data)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}
#[tauri::command]
fn simpan_aset(
    app: tauri::AppHandle,
    folder: String,
    bagian: Vec<String>,
    data: Vec<u8>,
) -> Result<(), String> {
    let alamat = jalur_aset(&app, folder, bagian, true)?;
    atomik(&alamat, &data).map_err(|e| e.to_string())
}
fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            tulis_proyek,
            baca_aset,
            simpan_aset
        ])
        .run(tauri::generate_context!())
        .expect("PixelCraft gagal dibuka");
}
#[test]
fn simpan_dan_ganti() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("nami.pcraft");
    atomik(&path, b"lama").unwrap();
    atomik(&path, b"baru").unwrap();
    assert_eq!(std::fs::read(&path).unwrap(), b"baru");
}
