class_name Xml
## A tiny element tree on top of XMLParser, enough to walk Tiled's files.
## Each element is {name, attrs, children, text}.


static func read(path: String) -> Dictionary:
	var parser := XMLParser.new()
	parser.open(path)
	var root := {}
	var stack: Array[Dictionary] = []
	while parser.read() == OK:
		match parser.get_node_type():
			XMLParser.NODE_ELEMENT:
				var el := {"name": parser.get_node_name(), "attrs": {}, "children": [], "text": ""}
				for i in parser.get_attribute_count():
					el.attrs[parser.get_attribute_name(i)] = parser.get_attribute_value(i)
				if stack.is_empty():
					root = el
				else:
					stack.back().children.append(el)
				if not parser.is_empty():
					stack.push_back(el)
			XMLParser.NODE_ELEMENT_END:
				stack.pop_back()
			XMLParser.NODE_TEXT:
				if not stack.is_empty():
					stack.back().text += parser.get_node_data()
	return root


static func kids(el: Dictionary, name: String) -> Array:
	return el.get("children", []).filter(func(c): return c.name == name)


static func kid(el: Dictionary, name: String) -> Dictionary:
	var found := kids(el, name)
	return found[0] if found else {}


static func num(el: Dictionary, attr: String) -> float:
	return float(el.attrs.get(attr, "0"))


static func props(el: Dictionary) -> Dictionary:
	var out := {}
	for p in kids(kid(el, "properties"), "property"):
		out[p.attrs.name] = p.attrs.get("value", "")
	return out
