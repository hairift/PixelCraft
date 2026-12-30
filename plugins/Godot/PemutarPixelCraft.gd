extends AnimatedSprite2D
## Pasang pada AnimatedSprite2D. Pilih atlas.png dan atlas.json di Inspector.
@export var tekstur: Texture2D
@export var data: JSON

func _ready() -> void:
	if not tekstur or not data or not data.data is Dictionary:
		push_error("Pilih tekstur dan data atlas")
		return
	var hasil := SpriteFrames.new()
	hasil.set_animation_speed("default", 1.0)
	for entri in data.data["frames"]:
		var r: Dictionary = entri["frame"]
		var potongan := AtlasTexture.new()
		potongan.atlas = tekstur
		potongan.region = Rect2(r.x, r.y, r.w, r.h)
		hasil.add_frame("default", potongan, float(entri.duration) / 1000.0)
	sprite_frames = hasil
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	play("default")
