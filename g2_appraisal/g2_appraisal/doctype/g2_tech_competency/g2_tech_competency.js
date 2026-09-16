// Copyright (c) 2026, ridha and contributors
// For license information, please see license.txt

frappe.ui.form.on('G2 Tech Competency', {
	onload(frm) {
		apply_g2_competency_left_alignment(frm);
	},

	refresh(frm) {
		apply_g2_competency_left_alignment(frm);
	}
});

function apply_g2_competency_left_alignment(frm) {
	if (!frm || !frm.page) return;
	$('body').addClass('g2-form-left-aligned');
	frm.$wrapper.addClass('g2-form-left-aligned');
	if (frm.page.wrapper) {
		frm.page.wrapper.addClass('g2-form-left-aligned');
		frm.page.wrapper.closest('.page-container').addClass('g2-form-left-aligned');
	}

	const apply_inline = () => {
		let $p = frm.page.wrapper ? frm.page.wrapper.closest('.page-container') : frm.$wrapper;
		
		$p.find('.container, .page-head .container, .page-body.container, .page-toolbar .container').css({
			'max-width': '100%',
			'width': '100%',
			'margin-left': '0',
			'margin-right': 'auto',
			'padding-left': '20px',
			'padding-right': '20px'
		});

		$p.find('.layout-main, .layout-main-section, .layout-main-section-wrapper, .std-form-layout, .form-layout, .form-page').css({
			'max-width': '100%',
			'width': '100%',
			'margin-left': '0',
			'margin-right': 'auto',
			'padding-left': '0',
			'border-top': 'none',
			'border-bottom': 'none'
		});

		$p.find('.std-form-layout .section-head, .std-form-layout .section-body, .form-section').css({
			'max-width': '100%',
			'width': '100%',
			'margin-left': '0',
			'margin-right': 'auto',
			'padding-left': '0',
			'text-align': 'left'
		});
	};

	apply_inline();
	setTimeout(apply_inline, 50);
	setTimeout(apply_inline, 150);

	$(document).one('page-change', function() {
		let route = (typeof frappe !== 'undefined' && frappe.get_route) ? frappe.get_route() : [];
		let is_form = route.length > 0 && route[0] === 'Form';
		if (!is_form) {
			$('body').removeClass('g2-form-left-aligned full-width');
		}
	});
}
