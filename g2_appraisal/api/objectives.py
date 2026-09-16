# Copyright (c) 2026, ridha and contributors
# For license information, please see license.txt

import json
import frappe
from frappe import _


@frappe.whitelist()
def get_master_kpis(designation=None, department=None, status=None, search=None):
	"""Fetch all master KPIs mapped to roles/designations."""
	conditions = []
	values = {}

	if designation and designation != "All":
		conditions.append("t.designation = %(designation)s")
		values["designation"] = designation

	if department and department != "All":
		conditions.append("t.department = %(department)s")
		values["department"] = department

	if status and status != "All":
		if status == "Active":
			conditions.append("t.is_active = 1")
		elif status == "Inactive":
			conditions.append("t.is_active = 0")

	if search:
		conditions.append("""(
			k.name LIKE %(search)s OR
			k.key_objective LIKE %(search)s OR
			k.description LIKE %(search)s OR
			t.designation LIKE %(search)s OR
			t.department LIKE %(search)s
		)""")
		values["search"] = f"%{search}%"

	where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""

	sql = f"""
		SELECT
			k.name,
			k.parent as template_name,
			k.key_objective,
			k.weightage,
			k.description,
			k.modified,
			t.designation,
			t.department,
			t.is_active,
			t.total_weight
		FROM `tabG2 Appraisal Template KPI` k
		INNER JOIN `tabG2 Appraisal Template` t ON k.parent = t.name
		{where_clause}
		ORDER BY t.designation ASC, k.idx ASC
	"""
	return frappe.db.sql(sql, values, as_dict=True)


@frappe.whitelist()
def get_master_kpi(name):
	"""Fetch a single master KPI by row name."""
	sql = """
		SELECT
			k.name,
			k.parent as template_name,
			k.key_objective,
			k.weightage,
			k.description,
			t.designation,
			t.department,
			t.is_active,
			t.total_weight
		FROM `tabG2 Appraisal Template KPI` k
		INNER JOIN `tabG2 Appraisal Template` t ON k.parent = t.name
		WHERE k.name = %s
	"""
	rows = frappe.db.sql(sql, (name,), as_dict=True)
	if not rows:
		frappe.throw(_("KPI {0} not found").format(name))
	return rows[0]


@frappe.whitelist()
def save_master_kpi(data):
	"""Create or update a master KPI for a given role (designation)."""
	if isinstance(data, str):
		data = json.loads(data)

	name = data.get("name")
	designation = data.get("designation")
	key_objective = data.get("key_objective")
	weightage = float(data.get("weightage") or 0)
	description = data.get("description") or ""
	department = data.get("department") or None

	if not designation:
		frappe.throw(_("Role / Designation is required"))
	if not key_objective:
		frappe.throw(_("Key Objective / KPI description is required"))

	# Auto-create designation in master if not present
	if not frappe.db.exists("Designation", designation):
		d_doc = frappe.get_doc({"doctype": "Designation", "designation_name": designation})
		d_doc.insert(ignore_permissions=True)

	# Find or create G2 Appraisal Template for this designation
	template_name = frappe.db.get_value("G2 Appraisal Template", {"designation": designation}, "name")
	if not template_name:
		template_title = f"{designation} Template"
		template_doc = frappe.get_doc({
			"doctype": "G2 Appraisal Template",
			"template_name": template_title,
			"designation": designation,
			"department": department,
			"is_active": 1,
			"description": f"Standard KPI template for {designation}."
		})
		template_doc.insert(ignore_permissions=True)
		template_name = template_doc.name

	template_doc = frappe.get_doc("G2 Appraisal Template", template_name)
	if department and not template_doc.department:
		template_doc.department = department

	# Check if we are updating an existing row
	row_found = None
	if name:
		for row in template_doc.kpis:
			if row.name == name:
				row_found = row
				break

	if row_found:
		row_found.key_objective = key_objective
		row_found.weightage = weightage
		row_found.description = description
	else:
		template_doc.append("kpis", {
			"key_objective": key_objective,
			"weightage": weightage,
			"description": description
		})

	# Save template doc: recalculates total_weight
	template_doc.save(ignore_permissions=True)
	frappe.db.commit()

	target_row = row_found if row_found else template_doc.kpis[-1]
	return get_master_kpi(target_row.name)


@frappe.whitelist()
def delete_master_kpi(name):
	"""Delete a master KPI row and update parent template total weight."""
	parent = frappe.db.get_value("G2 Appraisal Template KPI", name, "parent")
	if not parent or not frappe.db.exists("G2 Appraisal Template", parent):
		frappe.throw(_("KPI {0} not found").format(name))

	template_doc = frappe.get_doc("G2 Appraisal Template", parent)
	template_doc.kpis = [row for row in template_doc.kpis if row.name != name]
	template_doc.save(ignore_permissions=True)
	frappe.db.commit()
	return {"success": True}


@frappe.whitelist()
def get_designations_for_dropdown():
	"""Fetch all available designations for dropdown filters."""
	return frappe.get_all("Designation", fields=["name", "designation_name"], order_by="name asc")


@frappe.whitelist()
def get_departments_for_dropdown():
	"""Fetch all available departments for dropdown filters."""
	return frappe.get_all("Department", fields=["name", "department_name"], order_by="name asc")


def test_master_crud():
	"""Automated self-verification for Role-Based Master KPI CRUD API."""
	print("--- Starting Role-Based Master KPI CRUD Verification ---")

	# 1. Test get_master_kpis
	kpis = get_master_kpis()
	assert isinstance(kpis, list) and len(kpis) > 0, f"Expected non-empty list of seeded master KPIs, got {len(kpis)}"
	print(f"✓ get_master_kpis returned {len(kpis)} master KPIs")

	sample = kpis[0]
	assert "designation" in sample, "designation field missing"
	assert "key_objective" in sample, "key_objective field missing"
	assert "weightage" in sample, "weightage field missing"
	assert "template_name" in sample, "template_name field missing"
	print(f"✓ Verified sample KPI: '{sample['key_objective'][:35]}...' for Role: {sample['designation']}")

	# 2. Test save_master_kpi [CREATE]
	test_role = "QA Engineer"
	create_data = {
		"designation": test_role,
		"department": "Research & Development - GT",
		"key_objective": "Automated Test Strategy: Maintain End-to-End Test Reliability",
		"weightage": 15.0,
		"description": "Zero flaky tests in release pipeline"
	}
	created = save_master_kpi(create_data)
	assert created and created.get("name"), "save_master_kpi failed to create KPI"
	created_name = created["name"]
	assert created["designation"] == test_role, "Designation mismatch"
	assert created["weightage"] == 15.0, "Weightage mismatch"
	print(f"✓ save_master_kpi [CREATE] successful: {created_name} for Role {test_role}")

	# 3. Test get_master_kpi [READ]
	fetched = get_master_kpi(created_name)
	assert fetched["name"] == created_name, "Name mismatch in get_master_kpi"
	assert fetched["key_objective"] == create_data["key_objective"], "Objective text mismatch"
	print(f"✓ get_master_kpi [READ] verified: {fetched['name']}")

	# 4. Test save_master_kpi [UPDATE]
	update_data = {
		"name": created_name,
		"designation": test_role,
		"key_objective": "Updated Test Strategy: Expanded Automation Coverage to 90%",
		"weightage": 20.0,
		"description": "Expanded API regression suites"
	}
	updated = save_master_kpi(update_data)
	assert updated["name"] == created_name, "Updated KPI name mismatch"
	assert updated["weightage"] == 20.0, f"Expected weightage 20.0, got {updated['weightage']}"
	print(f"✓ save_master_kpi [UPDATE] successful: updated weightage to {updated['weightage']}%")

	# 5. Test delete_master_kpi [DELETE]
	del_res = delete_master_kpi(created_name)
	assert del_res.get("success") is True, "delete_master_kpi failed"
	assert not frappe.db.exists("G2 Appraisal Template KPI", created_name), f"KPI {created_name} still exists in DB after delete"
	print(f"✓ delete_master_kpi [DELETE] successful: removed {created_name}")

	print("\nALL ROLE-BASED MASTER KPI CRUD TESTS PASSED! ✓✓✓")
