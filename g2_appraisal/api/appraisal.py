import json
import frappe


@frappe.whitelist()
def get_appraisals(status=None, search=None):
	"""Fetch appraisals with optional status and search filter."""
	filters = {}
	if status and status != "All":
		filters["status"] = status

	or_filters = {}
	if search:
		or_filters = {
			"name": ["like", f"%{search}%"],
			"employee": ["like", f"%{search}%"],
			"employee_name": ["like", f"%{search}%"],
			"department": ["like", f"%{search}%"],
		}

	fields = [
		"name",
		"employee",
		"employee_name",
		"department",
		"designation",
		"appraisal_type",
		"review_date",
		"status",
		"overall_score",
		"overall_performance_rating",
		"modified",
	]

	appraisals = frappe.get_all(
		"G2 Tech Appraisal",
		filters=filters,
		or_filters=or_filters if search else None,
		fields=fields,
		order_by="modified desc",
	)
	return appraisals


@frappe.whitelist()
def get_appraisal_doc(name):
	"""Get complete document with child tables."""
	if not frappe.db.exists("G2 Tech Appraisal", name):
		frappe.throw(f"Appraisal {name} not found")
	doc = frappe.get_doc("G2 Tech Appraisal", name)
	return doc.as_dict()


@frappe.whitelist()
def save_appraisal(data):
	"""Create or update appraisal document from client."""
	if isinstance(data, str):
		data = json.loads(data)

	name = data.get("name")
	if name and frappe.db.exists("G2 Tech Appraisal", name):
		doc = frappe.get_doc("G2 Tech Appraisal", name)
		# Clear existing child rows and update
		doc.objectives = []
		doc.competencies = []
		doc.training_plan = []
		doc.update(data)
	else:
		if "name" in data and not data["name"]:
			del data["name"]
		data["doctype"] = "G2 Tech Appraisal"
		doc = frappe.get_doc(data)

	doc.save(ignore_permissions=True)
	frappe.db.commit()
	return doc.as_dict()


@frappe.whitelist()
def delete_appraisal(name):
	"""Delete an appraisal."""
	frappe.delete_doc("G2 Tech Appraisal", name, ignore_permissions=True)
	frappe.db.commit()
	return {"success": True}


@frappe.whitelist()
def ensure_sample_employees():
	"""Ensure at least sample employees exist for testing."""
	if not frappe.db.exists("Employee", {"employee_name": "Ridha Developer"}):
		# Manager
		mgr_name = frappe.db.get_value("Employee", {"employee_name": "G2 Manager"}, "name")
		if not mgr_name:
			mgr = frappe.get_doc({
				"doctype": "Employee",
				"first_name": "G2",
				"last_name": "Manager",
				"gender": "Male",
				"date_of_birth": "1988-01-01",
				"date_of_joining": "2020-01-01",
				"company": "G2 technologies",
				"department": "Management - GT",
				"designation": "Manager",
				"status": "Active",
			}).insert(ignore_permissions=True)
			mgr_name = mgr.name

		# Employee
		frappe.get_doc({
			"doctype": "Employee",
			"first_name": "Ridha",
			"last_name": "Developer",
			"gender": "Male",
			"date_of_birth": "1998-05-15",
			"date_of_joining": "2023-03-01",
			"company": "G2 technologies",
			"department": "Research & Development - GT",
			"designation": "Software Developer",
			"reports_to": mgr_name,
			"status": "Active",
		}).insert(ignore_permissions=True)
@frappe.whitelist()
def create_test_record():
	emp = frappe.db.get_value("Employee", {"employee_name": "Ridha Developer"}, "name")
	doc = frappe.get_doc({
		"doctype": "G2 Tech Appraisal",
		"employee": emp,
		"appraisal_type": "Annual",
		"appraisal_period": "2025 - 2026",
		"review_date": frappe.utils.nowdate(),
		"status": "Draft",
		"objectives": [
			{
				"key_objective": "Deliver Core Performance System",
				"weightage": 50,
				"self_rating": 0.8,
				"mgr_rating": 0.8,
				"comments": "Completed on time"
			},
			{
				"key_objective": "Improve API Response Time",
				"weightage": 50,
				"self_rating": 1.0,
				"mgr_rating": 1.0,
				"comments": "Improved by 40%"
			}
		],
		"competencies": [
			{
				"competency": "Job Knowledge & Technical Skill",
				"self_rating": 1.0,
				"mgr_rating": 1.0,
				"comments": "Excellent knowledge"
			},
			{
				"competency": "Communication Skills",
				"self_rating": 0.8,
				"mgr_rating": 0.8,
				"comments": "Very good collaboration"
			}
		],
		"training_plan": [
			{
				"development_area": "DevOps & Cloud Architecture",
				"action_training": "Kubernetes Certification",
				"target_date": "2026-12-31",
				"resources_required": "Course material & Exam Voucher"
			}
		],
		"key_strengths": "Fast learner, excellent problem solver",
		"areas_for_improvement": "Can take more leadership in mentoring juniors",
		"recommended_for_increment": 1,
		"proposed_increment_percent": 15,
		"recommended_for_promotion": 1,
		"proposed_title": "Senior Software Developer"
	}).insert(ignore_permissions=True)

	frappe.db.commit()
	return {
		"name": doc.name,
		"total_weight": doc.total_weight,
		"objective_score": doc.total_weighted_objective_score,
		"comp_score": doc.average_competency_score,
		"overall_score": doc.overall_score,
		"rating": doc.overall_performance_rating
	}


@frappe.whitelist()
def check_layout():
	meta = frappe.get_meta("G2 Tech Appraisal")
	fields = [df.fieldname for df in meta.fields]

	col1_idx_series = fields.index("naming_series")
	col1_idx_ename = fields.index("employee_name")
	col_break_idx = fields.index("column_break_emp")
	col2_idx_emp = fields.index("employee")
	col2_idx_doj = fields.index("date_of_joining")

	assert col1_idx_series < col_break_idx, "Series must be in Col 1 before column break"
	assert col1_idx_ename < col_break_idx, "Employee Name must be in Col 1 before column break"
	assert col2_idx_emp > col_break_idx, "Employee must be in Col 2 after column break (opposite Series)"
	assert col2_idx_doj > col_break_idx, "Date of Joining must be in Col 2 (opposite Employee Name)"

	forbidden = ["Section A:", "Section B", "Section C", "Section G", "D.", "E.", "F.", "H.", "I & J."]
	for df in meta.fields:
		if df.label:
			for p in forbidden:
				if p in df.label:
					raise ValueError(f"Unwanted prefix {p} in {df.fieldname}: {df.label}")

	return {
		"status": "PASS",
		"col1": [fields[col1_idx_series], fields[col1_idx_ename], fields[fields.index("department")], fields[fields.index("designation")]],
		"col2": [fields[col2_idx_emp], fields[col2_idx_doj], fields[fields.index("reporting_manager")], fields[fields.index("reporting_manager_name")]],
		"tab_objectives_label": meta.get_field("tab_objectives").label,
		"tab_competencies_label": meta.get_field("tab_competencies").label,
		"tab_training_label": meta.get_field("tab_training").label
	}
