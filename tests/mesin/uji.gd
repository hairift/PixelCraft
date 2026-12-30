extends SceneTree
var dipicu := false

func _initialize() -> void:
	call_deferred("periksa")

func periksa() -> void:
	var klip = load("res://PixelCraft.tres")
	if not klip or klip.get_frame_count("Renang") != 4 or klip.get_frame_count("default") != 8:
		quit(5)
		return
	var adegan = load("res://PixelCraft.tscn")
	if not adegan:
		quit(1)
		return
	var pemain = adegan.instantiate()
	pemain.peristiwa.connect(peristiwa)
	root.add_child(pemain)
	if not dipicu or not pemain.has_node("Socket_Sirip") or not pemain.has_node("Hitbox_Badan"):
		quit(2)
		return
	if pemain.sprite_frames.get_frame_count("default") != 8 or pemain.sprite_frames.get_frame_count("Renang") != 4:
		quit(3)
		return
	pemain.play("Renang")
	if pemain.get_node("Socket_Sirip").visible:
		quit(4)
		return
	print("PIXELCRAFT_GODOT_LULUS")
	quit(0)

func peristiwa(nama: String, _nilai: String) -> void:
	if nama == "Mulai":
		dipicu = true
