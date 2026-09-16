// Copyright (c) 2026, ridha and contributors
// For license information, please see license.txt

frappe.ui.form.on('G2 Tech Objective', {
	onload(frm) {
		apply_g2_objective_left_alignment(frm);
	},

	refresh(frm) {
		apply_g2_objective_left_alignment(frm);
	},

	designation(frm) {
		if (frm.doc.designation && !frm.doc.department) {
			frappe.db.get_value('G2 Appraisal Template', { designation: frm.doc.designation }, 'department').then(r => {
				if (r && r.message && r.message.department) {
					frm.set_value('department', r.message.department);
				}
			});
		}
	},

	objective_name(frm) {
		// If key_objective is empty, auto-fill with objective_name
		if (frm.doc.objective_name && !frm.doc.key_objective) {
			frm.set_value('key_objective', frm.doc.objective_name);
		}
	}
});

function apply_g2_objective_left_alignment(frm) {
	if (!frm || !frm.page) return;
	$('body').addClass('g2-form-left-aligned');
	frm.$wrapper.addClass('g2-form-left-aligned');
	if (frm.page.wrapper) {
		frm.page.wrapper.addClass('g2-form-left-aligned');
		frm.page.wrapper.closest('.page-container').addClass('g2-form-left-aligned');
	}

	$(document).one('page-change', function() {
		let route = (typeof frappe !== 'undefined' && frappe.get_route) ? frappe.get_route() : [];
		let is_form = route.length > 0 && route[0] === 'Form';
		if (!is_form) {
			$('body').removeClass('g2-form-left-aligned full-width');
		}
	});
}
