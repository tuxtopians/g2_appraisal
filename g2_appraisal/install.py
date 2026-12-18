from __future__ import annotations

import json
import os

APP_NAME = "g2_appraisal"
MODULE = "G2 Appraisal"
TEMPLATE_DIR = "templates/print_formats"
STABLE_GIT_TIMESTAMP = "2000-01-01 00:00:00.000000"
PRINT_FORMAT_NAME = "G2 Tech Appraisal"
PRINT_FORMAT_DOCTYPE = "G2 Tech Appraisal"

TEMPLATE_PARTIALS = (
	"g2_appraisal_header_company.html",
	"g2_tech_appraisal_details.html",
	"g2_tech_appraisal_objectives.html",
	"g2_tech_appraisal_competencies.html",
	"g2_tech_appraisal_training.html",
)


def after_install():
	sync_print_formats()
	set_default_print_format()


def after_migrate():
	sync_print_formats()
	set_default_print_format()


def sync_print_formats():
	"""Create or update the G2 Tech Appraisal print format from templates."""
	import frappe

	previous_in_migrate = getattr(frappe.flags, "in_migrate", False)
	frappe.flags.in_migrate = True
	try:
		_sync_print_formats()
	finally:
		frappe.flags.in_migrate = previous_in_migrate


def _sync_print_formats():
	import frappe

	if not frappe.db.exists("DocType", PRINT_FORMAT_DOCTYPE):
		return

	html = _read_compiled_template("g2_tech_appraisal.html")
	if not html:
		return

	css = _read_template("g2_styles.css")

	if frappe.db.exists("Print Format", PRINT_FORMAT_NAME):
		doc = frappe.get_doc("Print Format", PRINT_FORMAT_NAME)
	else:
		doc = frappe.new_doc("Print Format")
		doc.name = PRINT_FORMAT_NAME

	doc.update(
		{
			"doc_type": PRINT_FORMAT_DOCTYPE,
			"module": MODULE,
			"standard": "Yes",
			"custom_format": 1,
			"disabled": 0,
			"print_format_type": "Jinja",
			"print_format_for": "DocType",
			"print_format_builder": 0,
			"raw_printing": 0,
			"page_number": "Hide",
			"pdf_generator": "wkhtmltopdf",
			"font_size": 11,
			"margin_top": 10.0,
			"margin_bottom": 10.0,
			"margin_left": 10.0,
			"margin_right": 10.0,
			"html": html,
			"css": css,
		}
	)
	doc.save(ignore_permissions=True)
	frappe.clear_cache()
	normalize_git_json_files()


def set_default_print_format():
	import frappe

	if not frappe.db.exists("DocType", PRINT_FORMAT_DOCTYPE):
		return
	if not frappe.db.exists("Print Format", PRINT_FORMAT_NAME):
		return

	frappe.make_property_setter(
		{
			"doctype": PRINT_FORMAT_DOCTYPE,
			"doctype_or_field": "DocType",
			"property": "default_print_format",
			"value": PRINT_FORMAT_NAME,
			"property_type": "Data",
		},
		validate_fields_for_doctype=False,
	)
	frappe.clear_cache()


def normalize_git_json_files(app_root: str | None = None) -> list[str]:
	if app_root is None:
		app_root = os.path.dirname(os.path.abspath(__file__))

	updated_files: list[str] = []
	print_format_root = os.path.join(app_root, "g2_appraisal", "print_format")
	if os.path.isdir(print_format_root):
		for folder in os.listdir(print_format_root):
			json_path = os.path.join(print_format_root, folder, f"{folder}.json")
			if os.path.isfile(json_path) and _normalize_json_file(json_path):
				updated_files.append(json_path)
	return updated_files


def _normalize_json_file(path: str) -> bool:
	with open(path, encoding="utf-8") as handle:
		data = json.load(handle)

	changed = _normalize_json_timestamps(data)
	if not changed:
		return False

	with open(path, "w", encoding="utf-8") as handle:
		json.dump(data, handle, indent=1, ensure_ascii=False)
		handle.write("\n")
	return True


def _normalize_json_timestamps(data) -> bool:
	if isinstance(data, list):
		changed = False
		for item in data:
			if _normalize_json_timestamps(item):
				changed = True
		return changed
	if isinstance(data, dict):
		changed = False
		for field in ("creation", "modified"):
			if field in data and data[field] != STABLE_GIT_TIMESTAMP:
				data[field] = STABLE_GIT_TIMESTAMP
				changed = True
		for value in data.values():
			if isinstance(value, (dict, list)) and _normalize_json_timestamps(value):
				changed = True
		return changed
	return False


def _read_compiled_template(filename: str) -> str:
	content = _read_template(filename)
	for partial in TEMPLATE_PARTIALS:
		partial_content = _read_template(partial)
		if partial_content:
			content = content.replace(
				f'{{% include "templates/print_formats/{partial}" %}}',
				partial_content,
			)
	return content


def _read_template(filename: str) -> str:
	import frappe

	path = os.path.join(frappe.get_app_path(APP_NAME), TEMPLATE_DIR, filename)
	if not os.path.exists(path):
		frappe.log_error(f"G2 appraisal print template missing: {path}", "G2 Appraisal")
		return ""
	with open(path, encoding="utf-8") as handle:
		return handle.read()
