@tool
extends Resource
class_name SkillForgeAI

@export var data: Dictionary = {}

func load_spec(path: String) -> Error:
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not parsed is Dictionary or parsed.get("version") != 1:
		return ERR_INVALID_DATA
	data = parsed
	return OK

func export_spec(path: String) -> Error:
	if FileAccess.file_exists(path):
		return ERR_ALREADY_EXISTS
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return FileAccess.get_open_error()
	file.store_string(JSON.stringify(data, "  ", true, true))
	file.close()
	return OK
