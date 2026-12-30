#![cfg_attr(all(windows,not(debug_assertions)),windows_subsystem="windows")]
use std::{path::Path,io::Write};

use tauri_plugin_fs::FsExt;

// Hanya jalur dari dialog simpan yang masuk cakupan izin jendela.
#[tauri::command]
fn tulis_proyek(app:tauri::AppHandle, tujuan:String, isi:String)->Result<(),String>{
    let path=Path::new(&tujuan);
    if !app.fs_scope().is_allowed(path) {
        return Err("Akses ditolak".into());
    }
    atomik(path,isi.as_bytes()).map_err(|e|e.to_string())
}
fn atomik(path:&Path, data:&[u8])->std::io::Result<()>{
    let direktori=path.parent().ok_or(std::io::ErrorKind::InvalidInput)?;
    let mut sementara=tempfile::NamedTempFile::new_in(direktori)?;
    sementara.write_all(data)?;
    sementara.as_file().sync_all()?;
    sementara.persist(path)?;
    Ok(())
}
fn main(){
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![tulis_proyek])
        .run(tauri::generate_context!()).expect("PixelCraft gagal dibuka");
}
#[test]
fn simpan_dan_ganti(){
    let dir=tempfile::tempdir().unwrap();
    let path=dir.path().join("nami.pcraft");
    atomik(&path,b"lama").unwrap();
    atomik(&path,b"baru").unwrap();
    assert_eq!(std::fs::read(&path).unwrap(),b"baru");
}
