extends AnimatedSprite2D
## Atlas dengan koordinat lokal dalam satuan piksel dan durasi milidetik.
signal peristiwa(nama: String, nilai: String)
@export var tekstur: Texture2D
@export var data: JSON
@export var normal: Texture2D
@export var spekular: Texture2D
@export var emisi: Texture2D
var urutan := {}
var simpul := {}
var cahaya: Sprite2D

func _ready() -> void:
	if not tekstur or not data or not data.data is Dictionary:
		push_error("Pilih tekstur dan data atlas")
		return
	var hasil := SpriteFrames.new()
	var sumber: Texture2D = tekstur
	if normal or spekular:
		var bahan := CanvasTexture.new()
		bahan.diffuse_texture = tekstur
		bahan.normal_texture = normal
		bahan.specular_texture = spekular
		sumber = bahan
	if emisi:
		cahaya = Sprite2D.new()
		cahaya.texture = emisi
		cahaya.centered = false
		cahaya.region_enabled = true
		var lapis := CanvasItemMaterial.new()
		lapis.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
		lapis.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
		cahaya.material = lapis
		add_child(cahaya)
	var daftar: Array = data.data["frames"]
	for klip in data.data.get("clips", [{"name":"default","indices":range(daftar.size()),"loop":true}]):
		var nama: String = klip.name
		if not hasil.has_animation(nama):
			hasil.add_animation(nama)
		hasil.set_animation_speed(nama, 1.0)
		hasil.set_animation_loop(nama, klip.loop)
		urutan[nama] = klip.indices
		for indeks in klip.indices:
			var entri: Dictionary = daftar[int(indeks)]
			var r: Dictionary = entri.frame
			var potongan := AtlasTexture.new()
			potongan.atlas = sumber
			potongan.region = Rect2(r.x, r.y, r.w, r.h)
			hasil.add_frame(nama, potongan, float(entri.duration) / 1000.0)
	sprite_frames = hasil
	centered = false
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	play("default")
	frame_changed.connect(perbarui)
	animation_changed.connect(perbarui)
	perbarui()

func perbarui() -> void:
	if not urutan.has(str(animation)) or frame >= urutan[str(animation)].size():
		return
	var entri: Dictionary = data.data.frames[int(urutan[str(animation)][frame])]
	var r: Dictionary = entri.frame
	offset = -Vector2(r.w, r.h) / 2.0
	var tanda: Array = entri.get("markers", [])
	for a in tanda:
		if a.jenis == "Pivot":
			offset = -Vector2(a.x, a.y)
	if cahaya:
		cahaya.region_rect = Rect2(r.x, r.y, r.w, r.h)
		cahaya.position = offset
	for node in simpul.values():
		node.visible = false
		if node is Area2D:
			node.get_child(0).set_deferred("disabled", true)
	for a in tanda:
		if a.jenis == "Event":
			peristiwa.emit(a.nama, str(a.get("nilai", "")))
			continue
		if a.jenis == "9-slice":
			set_meta("slice9", Rect2(a.x,a.y,a.w,a.h))
		if not a.jenis in ["Socket","Hitbox","Hurtbox"]:
			continue
		var id: String = a.jenis + "_" + a.nama
		if not simpul.has(id):
			var baru: Node2D = Marker2D.new() if a.jenis == "Socket" else Area2D.new()
			baru.name = id.validate_node_name()
			if baru is Area2D:
				var bentuk := CollisionShape2D.new()
				bentuk.shape = RectangleShape2D.new()
				baru.add_child(bentuk)
			add_child(baru)
			simpul[id] = baru
		var node: Node2D = simpul[id]
		node.visible = true
		node.position = offset + Vector2(a.x,a.y)
		node.rotation_degrees = a.sudut
		if node is Area2D:
			var ukuran := Vector2(a.w,a.h)
			node.position += ukuran / 2.0
			node.get_child(0).shape.size = ukuran
			node.get_child(0).set_deferred("disabled", false)
