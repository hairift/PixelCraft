extends SceneTree
func _initialize():
 var scene=load("res://peta.tscn")
 if scene==null:
  quit(1)
  return
 var peta:TileMapLayer=scene.instantiate()
 var data=JSON.parse_string(FileAccess.get_file_as_string("res://peta.json"))
 var jumlah=0
 for i in range(data.isi.size()):
  var sel=Vector2i(int(i)%int(data.kolom),floori(float(i)/data.kolom))
  var aktif=data.isi[i]>=0
  if aktif: jumlah+=1
  if aktif!=(peta.get_cell_source_id(sel)==0):
   printerr("Petak berbeda ",i)
   quit(1)
   return
  if aktif and peta.get_cell_tile_data(sel)==null:
   printerr("Ubin kosong ",i)
   quit(1)
   return
 print("GODOT LULUS ",jumlah)
 peta.free()
 quit(0)
