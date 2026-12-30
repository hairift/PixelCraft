param([string]$Godot,[string]$Unity)
$ErrorActionPreference='Stop'
if($Godot){
 $d=(Resolve-Path 'paket/mesin/Godot').Path
 Copy-Item tests/mesin/uji.gd $d
 '[application]
config/name="Uji PixelCraft"
[rendering]
renderer/rendering_method="gl_compatibility"' | Set-Content "$d/project.godot"
 & $Godot --headless --path $d --import *> "$d/impor.log"
 if($LASTEXITCODE -ne 0){throw "Impor Godot gagal"}
 & $Godot --headless --path $d --quit-after 90 -s res://uji.gd *> "$d/uji.log"
 if($LASTEXITCODE -ne 0 -or !(Select-String PIXELCRAFT_GODOT_LULUS "$d/uji.log")){Get-Content "$d/uji.log"; throw "Uji Godot gagal"}
 if(Test-Path 'paket/ujiMap/peta.tscn'){
  $peta=(Resolve-Path 'paket/ujiMap').Path
  Copy-Item tests/mesin/uji-peta.gd "$peta/uji.gd"
  Copy-Item "$d/project.godot" $peta
  & $Godot --headless --path $peta --import *> "$peta/impor.log"
  if($LASTEXITCODE -ne 0){throw 'Impor peta gagal'}
  & $Godot --headless --path $peta -s res://uji.gd *> "$peta/uji.log"
  if($LASTEXITCODE -ne 0 -or !(Select-String 'GODOT LULUS' "$peta/uji.log")){throw 'Uji peta gagal'}
 }
 Write-Output 'Godot lulus'
}
if($Unity){
 $d=(Resolve-Path 'paket/mesin/Unity').Path
 New-Item -ItemType Directory -Force "$d/Assets/Editor"|Out-Null
 Copy-Item tests/mesin/UjiPixelCraft.cs "$d/Assets/Editor"
 $p=Start-Process -FilePath $Unity -WindowStyle Hidden -Wait -PassThru -ArgumentList "-batchmode -nographics -quit -projectPath `"$d`" -executeMethod UjiPixelCraft.Periksa -logFile `"$d/uji.log`""
 if($p.ExitCode -ne 0 -or !(Select-String PIXELCRAFT_UNITY_LULUS "$d/uji.log")){Get-Content "$d/uji.log" -Tail 30;throw "Uji Unity gagal"}
 Write-Output 'Unity lulus'
}
