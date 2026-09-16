# Copyright (c) 2026, ridha and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


def get_star_score(val):
	"""Convert Frappe Rating (which may be a fraction 0.0-1.0 or 1-5 scale) to a 1-5 float."""
	if not val:
		return 0.0
	try:
		fval = float(val)
		if 0 < fval <= 1.0:
			return round(fval * 5.0, 2)
		return round(fval, 2)
	except (ValueError, TypeError):
		return 0.0


class G2TechAppraisal(Document):
	def validate(self):
		if self.reporting_manager and not self.reporting_manager_name:
			self.reporting_manager_name = frappe.db.get_value("Employee", self.reporting_manager, "employee_name")
		self.calculate_scores()

	def calculate_scores(self):
		# 1. Objectives Scoring (Section B)
		total_weight = 0.0
		total_weighted_obj_score = 0.0

		for row in self.get("objectives", []):
			weight = float(row.weightage or 0.0)
			total_weight += weight

			rating = get_star_score(row.mgr_rating) if row.mgr_rating else get_star_score(row.self_rating)
			row.weighted_score = round((weight / 100.0) * rating, 2)
			total_weighted_obj_score += row.weighted_score

		self.total_weight = round(total_weight, 2)
		self.total_weighted_objective_score = round(total_weighted_obj_score, 2)

		# 2. Competencies Scoring (Section C)
		comp_scores = []
		for row in self.get("competencies", []):
			rating = get_star_score(row.mgr_rating) if row.mgr_rating else get_star_score(row.self_rating)
			if rating > 0:
				comp_scores.append(rating)

		if comp_scores:
			self.average_competency_score = round(sum(comp_scores) / len(comp_scores), 2)
		else:
			self.average_competency_score = 0.0

		# 3. Overall Performance Score & Rating (Section D)
		if self.total_weighted_objective_score > 0 and self.average_competency_score > 0:
			self.overall_score = round(
				(self.total_weighted_objective_score * 0.5) + (self.average_competency_score * 0.5), 2
			)
		elif self.total_weighted_objective_score > 0:
			self.overall_score = self.total_weighted_objective_score
		elif self.average_competency_score > 0:
			self.overall_score = self.average_competency_score
		else:
			self.overall_score = 0.0

		# Map score to performance category
		score = self.overall_score or 0.0
		if score >= 4.5:
			self.overall_performance_rating = "Outstanding"
		elif score >= 3.5:
			self.overall_performance_rating = "Exceeds Expectations"
		elif score >= 2.8:
			self.overall_performance_rating = "Meets Expectations"
		elif score >= 2.0:
			self.overall_performance_rating = "Needs Improvement"
		elif score > 0:
			self.overall_performance_rating = "Unsatisfactory"
		else:
			self.overall_performance_rating = ""
