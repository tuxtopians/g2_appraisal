# Copyright (c) 2026, ridha and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document

class G2TechObjective(Document):
	def validate(self):
		if not self.objective_name:
			frappe.throw(frappe._("Objective Name / Title is required"))
		if not self.key_objective:
			# Auto-fill key_objective with objective_name if empty
			self.key_objective = self.objective_name
