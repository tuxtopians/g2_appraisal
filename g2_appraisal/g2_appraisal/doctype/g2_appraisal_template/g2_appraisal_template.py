# Copyright (c) 2026, ridha and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document

class G2AppraisalTemplate(Document):
	def validate(self):
		self.calculate_total_weight()

	def calculate_total_weight(self):
		total = sum(float(row.weightage or 0) for row in (self.kpis or []))
		self.total_weight = round(total, 2)
		if self.total_weight != 100.0:
			frappe.msgprint(
				_("Total weight for KPIs is {0}%. Standard guidelines recommend exactly 100%.").format(self.total_weight),
				alert=True,
				indicator="orange"
			)
