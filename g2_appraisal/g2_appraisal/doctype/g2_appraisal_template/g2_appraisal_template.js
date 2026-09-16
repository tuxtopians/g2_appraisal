// Copyright (c) 2026, ridha and contributors
// For license information, please see license.txt

frappe.ui.form.on('G2 Appraisal Template', {
	refresh(frm) {
		setup_template_layout_styling(frm);
		setup_template_kpi_table_navigation(frm);
		calculate_template_total(frm);
	},

	onload_post_render(frm) {
		setup_template_layout_styling(frm);
		setup_template_kpi_table_navigation(frm);
	}
});

frappe.ui.form.on('G2 Appraisal Template KPI', {
	weightage(frm) {
		calculate_template_total(frm);
	},
	kpis_add(frm) {
		calculate_template_total(frm);
		setTimeout(() => setup_template_kpi_table_navigation(frm), 100);
	},
	kpis_remove(frm) {
		calculate_template_total(frm);
	}
});

function calculate_template_total(frm) {
	let total = 0;
	(frm.doc.kpis || []).forEach(row => {
		total += parseFloat(row.weightage) || 0;
	});
	total = Math.round(total * 100) / 100;
	frm.set_value('total_weight', total);

	if (total === 100) {
		frm.dashboard.set_headline_alert(
			__('Total Weight is 100% - Ready for Appraisals'),
			'green'
		);
	} else {
		frm.dashboard.set_headline_alert(
			__('Total Weight is {0}% - Standard guidelines recommend exactly 100%', [total]),
			'orange'
		);
	}
}

function setup_template_layout_styling(frm) {
	$('body').addClass('g2-form-left-aligned full-width');
	frm.$wrapper.addClass('g2-form-left-aligned');
	if (frm.page.wrapper) {
		frm.page.wrapper.addClass('g2-form-left-aligned');
		frm.page.wrapper.closest('.page-container').addClass('g2-form-left-aligned');
	}

	const apply_inline = () => {
		let $p = frm.page.wrapper ? frm.page.wrapper.closest('.page-container') : frm.$wrapper;

		// Force container levels to full width and left alignment
		$p.find('.container, .page-head .container, .page-body.container, .page-toolbar .container').css({
			'max-width': '100%',
			'width': '100%',
			'margin-left': '0',
			'margin-right': 'auto',
			'padding-left': '20px',
			'padding-right': '20px'
		});

		$p.find('.layout-main, .layout-main-section, .layout-main-section-wrapper, .std-form-layout, .form-layout, .form-page, .form-tab-content, .tab-pane').css({
			'max-width': '100%',
			'width': '100%',
			'margin-left': '0',
			'margin-right': 'auto',
			'padding-left': '0',
			'border-top': 'none',
			'border-bottom': 'none'
		});

		$p.find('.std-form-layout .section-head, .std-form-layout .section-body, .form-section, .form-section-description, .form-footer').css({
			'max-width': '100%',
			'width': '100%',
			'margin-left': '0',
			'margin-right': 'auto',
			'padding-left': '0',
			'text-align': 'left',
			'border-top': 'none',
			'border-bottom': 'none'
		});

		$p.find('.form-column').css({
			'text-align': 'left',
			'padding-left': '0',
			'padding-right': '20px'
		});

		$p.find('.form-grid, .grid-heading-row, .grid-row').css({
			'max-width': '100%',
			'width': '100%',
			'margin-left': '0',
			'text-align': 'left'
		});
	};

	apply_inline();
	setTimeout(apply_inline, 50);
	setTimeout(apply_inline, 200);

	$(document).one('page-change', function() {
		let route = (typeof frappe !== 'undefined' && frappe.get_route) ? frappe.get_route() : [];
		let is_form = route.length > 0 && route[0] === 'Form' && (route.includes('G2 Appraisal Template') || route.includes('G2 Tech Appraisal'));
		if (!is_form) {
			$('body').removeClass('g2-form-left-aligned full-width');
		}
	});
}

function setup_template_kpi_table_navigation(frm) {
	if (!frm.fields_dict.kpis || !frm.fields_dict.kpis.$wrapper) return;
	let wrapper = frm.fields_dict.kpis.$wrapper.get(0);
	if (!wrapper || wrapper._g2_template_kpi_nav_attached) return;

	wrapper.addEventListener('keydown', function(e) {
		handle_template_kpi_keydown(e, frm);
	}, true);
	wrapper._g2_template_kpi_nav_attached = true;
}

function handle_template_kpi_keydown(e, frm) {
	if (e.key !== 'Tab') return;

	let $target = $(e.target);
	let $row = $target.closest('.grid-row');
	if (!$row.length) return;

	let grid_row = $row.data('grid_row');
	if (!grid_row || !grid_row.doc) return;

	let fieldname = null;
	if ($target.closest('[data-fieldname="key_objective"], .col-key_objective').length) {
		fieldname = 'key_objective';
	} else if ($target.closest('[data-fieldname="weightage"], .col-weightage').length) {
		fieldname = 'weightage';
	} else if ($target.closest('[data-fieldname="description"], .col-description').length) {
		fieldname = 'description';
	}

	if (!fieldname) return;

	let grid_control = frm.fields_dict.kpis;
	if (!grid_control || !grid_control.grid) return;
	let grid = grid_control.grid;
	let rows = grid.grid_rows || [];
	let curr_idx = grid_row.doc.idx;
	let total_rows = (frm.doc.kpis || []).length;

	// --- FORWARD TAB (Tab without Shift) ---
	if (!e.shiftKey) {
		if (fieldname === 'key_objective') {
			e.preventDefault();
			e.stopImmediatePropagation();
			focus_cell_in_template_row(grid_row, 'weightage');
		} else if (fieldname === 'weightage') {
			e.preventDefault();
			e.stopImmediatePropagation();
			focus_cell_in_template_row(grid_row, 'description');
		} else if (fieldname === 'description') {
			e.preventDefault();
			e.stopImmediatePropagation();

			if (curr_idx < total_rows) {
				let next_row = rows[curr_idx];
				if (next_row) {
					if (next_row.toggle_editable_row) next_row.toggle_editable_row(true);
					setTimeout(() => {
						focus_cell_in_template_row(next_row, 'key_objective');
					}, 50);
				}
			} else {
				// Last row: add a new child row
				frm.add_child('kpis', {
					key_objective: '',
					weightage: 0,
					description: ''
				});
				frm.refresh_field('kpis');
				calculate_template_total(frm);

				setTimeout(() => {
					let updated_rows = frm.fields_dict.kpis.grid.grid_rows || [];
					let last_row = updated_rows[updated_rows.length - 1];
					if (last_row) {
						if (last_row.toggle_editable_row) last_row.toggle_editable_row(true);
						setTimeout(() => {
							focus_cell_in_template_row(last_row, 'key_objective');
						}, 60);
					}
				}, 80);
			}
		}
	}
	// --- BACKWARD TAB (Shift + Tab) ---
	else {
		if (fieldname === 'description') {
			e.preventDefault();
			e.stopImmediatePropagation();
			focus_cell_in_template_row(grid_row, 'weightage');
		} else if (fieldname === 'weightage') {
			e.preventDefault();
			e.stopImmediatePropagation();
			focus_cell_in_template_row(grid_row, 'key_objective');
		} else if (fieldname === 'key_objective') {
			if (curr_idx > 1) {
				e.preventDefault();
				e.stopImmediatePropagation();
				let prev_row = rows[curr_idx - 2];
				if (prev_row) {
					if (prev_row.toggle_editable_row) prev_row.toggle_editable_row(true);
					setTimeout(() => {
						focus_cell_in_template_row(prev_row, 'description');
					}, 50);
				}
			}
		}
	}
}

function focus_cell_in_template_row(grid_row, fieldname, retries = 3) {
	if (!grid_row) return;
	let $row = grid_row.row || $(grid_row.wrapper);
	if (!$row || !$row.length) return;

	if (grid_row.toggle_editable_row && !grid_row.is_row_open?.()) {
		grid_row.toggle_editable_row(true);
	}

	let $el = null;
	if (fieldname === 'key_objective') {
		$el = $row.find('[data-fieldname="key_objective"] input, [data-fieldname="key_objective"] textarea').filter(':visible').first();
	} else if (fieldname === 'weightage') {
		$el = $row.find('[data-fieldname="weightage"] input').filter(':visible').first();
	} else if (fieldname === 'description') {
		$el = $row.find('[data-fieldname="description"] input, [data-fieldname="description"] textarea').filter(':visible').first();
	}

	if ($el && $el.length && $el.is(':visible')) {
		$el.focus();
		if ($el.is('input[type="text"]') && fieldname === 'weightage' && $el.get(0).select) {
			$el.get(0).select();
		}
	} else if (retries > 0) {
		setTimeout(() => focus_cell_in_template_row(grid_row, fieldname, retries - 1), 50);
	}
}
