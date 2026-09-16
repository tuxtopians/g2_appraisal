// Copyright (c) 2026, ridha and contributors
// For license information, please see license.txt



frappe.ui.form.on('G2 Tech Appraisal', {
	setup(frm) {
		frm.set_query("key_objective", "objectives", function(doc, cdt, cdn) {
			let selected = (doc.objectives || []).map(r => r.key_objective).filter(Boolean);
			if (selected.length > 0) {
				return {
					filters: [
						['name', 'not in', selected]
					]
				};
			}
			return {};
		});
		
		frm.set_query("competency", "competencies", function(doc, cdt, cdn) {
			let selected = (doc.competencies || []).map(r => r.competency).filter(Boolean);
			if (selected.length > 0) {
				return {
					filters: [
						['name', 'not in', selected]
					]
				};
			}
			return {};
		});

		frm.set_query("development_area", "training_plan", function(doc, cdt, cdn) {
			let selected = (doc.training_plan || []).map(r => r.development_area).filter(Boolean);
			if (selected.length > 0) {
				return {
					filters: [
						['name', 'not in', selected]
					]
				};
			}
			return {};
		});
	},

	onload(frm) {
		apply_g2_form_left_alignment(frm);

		if (frm.is_new()) {
			// Set review defaults
			if (!frm.doc.appraisal_period) {
				const yr = new Date().getFullYear();
				frm.set_value('appraisal_period', `${yr} - ${yr + 1}`);
			}
			if (!frm.doc.review_date) {
				frm.set_value('review_date', frappe.datetime.nowdate());
			}

			// Pre-populate standard competencies from Master Data if empty
			if (!frm.doc.competencies || frm.doc.competencies.length === 0) {
				frappe.db.get_list('G2 Tech Competency', {
					filters: { is_active: 1 },
					fields: ['name']
				}).then(records => {
					if (records && records.length > 0) {
						frm.clear_table('competencies');
						records.forEach(r => {
							let row = frm.add_child('competencies');
							row.competency = r.name;
							row.self_rating = 0;
							row.mgr_rating = 0;
							row.comments = '';
						});
						frm.refresh_field('competencies');
						recalculate_form_scores(frm);
						setup_rating_cell_attributes(frm, 'competencies');
					}
				});
			}



			// Pre-populate initial KPI objective row if empty
			if (!frm.doc.objectives || frm.doc.objectives.length === 0) {
				let row = frm.add_child('objectives');
				row.key_objective = '';
				row.weightage = 100;
				row.self_rating = 0;
				row.mgr_rating = 0;
				row.weighted_score = 0;
				row.comments = '';
				frm.refresh_field('objectives');
			}
		}
	},

	refresh(frm) {
		apply_g2_form_left_alignment(frm);

		// 1. Enforce Status & Hierarchy Based Edit Permission
		if (!frm.is_new() && window.can_edit_g2_appraisal) {
			const can_edit = window.can_edit_g2_appraisal(frm.doc);
			if (!can_edit) {
				frm.disable_save();
				frm.set_read_only();
				frm.dashboard.set_headline_alert(
					__('This appraisal is {0} and sealed against modification.', [
						`<b>${__(frm.doc.status || 'Closed')}</b>`
					]),
					frm.doc.status === 'Approved' ? 'green' : (frm.doc.status === 'Rejected' ? 'red' : 'blue')
				);
			}
		}

		// 2. Action Workflow Buttons
		if (!frm.is_new() && !frm.doc.__islocal) {
			if (frm.doc.status === 'Draft') {
				frm.add_custom_button(__('Submit for Review'), function() {
					frappe.confirm(__('Are you sure you want to submit this appraisal for manager review?'), function() {
						frm.set_value('status', 'Pending Review');
						frm.save();
					});
				}, __('Actions')).addClass('btn-primary');
			} else if (frm.doc.status === 'Pending Review') {
				const can_review = frappe.user.has_role('System Manager') || 
					frappe.user.has_role('HR Manager') || 
					frappe.user.has_role('HR User') ||
					(frm.doc.reporting_manager && frm.doc.reporting_manager === frappe.session.user);

				if (can_review) {
					frm.add_custom_button(__('Approve Appraisal'), function() {
						frappe.confirm(__('Approve this performance appraisal?'), function() {
							frm.set_value('status', 'Approved');
							frm.save();
						});
					}, __('Actions')).addClass('btn-success');

					frm.add_custom_button(__('Reject Appraisal'), function() {
						frappe.confirm(__('Reject this performance appraisal?'), function() {
							frm.set_value('status', 'Rejected');
							frm.save();
						});
					}, __('Actions')).addClass('btn-danger');
				}
			}
		}

		window.g2_recalculate_current_scores = function() {
			recalculate_form_scores(frm);
		};

		// 3. Attach rating click triggers in child tables
		attach_form_rating_handlers(frm);

		// 4. Setup KPI child table sequential Tab navigation & rating controls
		setup_kpi_tab_navigation(frm);

		// 5. Initial score recalculation
		recalculate_form_scores(frm);
	},

	employee(frm) {
		let emp_id = frm.doc.employee;
		if (!emp_id) {
			frm.set_value('employee_name', '');
			frm.set_value('department', '');
			frm.set_value('designation', '');
			frm.set_value('date_of_joining', '');
			frm.set_value('reporting_manager', '');
			frm.set_value('reporting_manager_name', '');
			return;
		}

		frappe.db.get_value('Employee', emp_id, [
			'employee_name',
			'department',
			'designation',
			'date_of_joining',
			'reports_to'
		]).then(r => {
			if (r && r.message) {
				let d = r.message;
				frm.set_value('employee_name', d.employee_name || '');
				frm.set_value('department', d.department || '');
				frm.set_value('designation', d.designation || '');
				frm.set_value('date_of_joining', d.date_of_joining || '');
				frm.set_value('reporting_manager', d.reports_to || '');

				if (d.reports_to) {
					frappe.db.get_value('Employee', d.reports_to, 'employee_name').then(m => {
						if (m && m.message) {
							frm.set_value('reporting_manager_name', m.message.employee_name || '');
						}
					});
				} else {
					frm.set_value('reporting_manager_name', '');
				}

				// Role-based KPI Template auto-match
				if (d.designation) {
					frappe.db.get_value('G2 Appraisal Template', { designation: d.designation, is_active: 1 }, 'name').then(res => {
						let tmpl_name = (res && res.message) ? res.message.name : null;
						if (tmpl_name) {
							frm._setting_template_from_emp = true;
							frm.set_value('appraisal_template', tmpl_name);
							frm._setting_template_from_emp = false;

							// If objectives is empty or initial blank row, populate from template
							let is_empty_or_initial = !frm.doc.objectives || frm.doc.objectives.length === 0 || 
								(frm.doc.objectives.length === 1 && !frm.doc.objectives[0].key_objective);
							
							if (is_empty_or_initial) {
								load_kpis_from_template(frm, tmpl_name, false);
							}
						}
					});
				}
			}
		});
	},

	appraisal_template(frm) {
		if (frm._setting_template_from_emp) return;
		let template_name = frm.doc.appraisal_template;
		if (template_name) {
			load_kpis_from_template(frm, template_name, true);
		}
	},

	validate(frm) {
		recalculate_form_scores(frm);

		if (frm.doc.total_weight && frm.doc.total_weight !== 100) {
			frappe.msgprint({
				title: __('Weightage Notice'),
				indicator: 'orange',
				message: __('Total Objectives weight is {0}%. Standard guidelines recommend exactly 100%.', [frm.doc.total_weight])
			});
		}
	}
});

// =============================================================================
// ROLE-BASED KPI TEMPLATE LOADER
// =============================================================================
function load_kpis_from_template(frm, template_name, ask_confirm = false) {
	if (!template_name) return;

	const do_load = () => {
		frappe.db.get_doc('G2 Appraisal Template', template_name).then(tmpl => {
			if (!tmpl || !tmpl.kpis || tmpl.kpis.length === 0) return;

			frm.clear_table('objectives');
			tmpl.kpis.forEach(kpi => {
				let row = frm.add_child('objectives');
				row.key_objective = kpi.key_objective;
				row.weightage = parseFloat(kpi.weightage) || 0;
				row.self_rating = 0;
				row.mgr_rating = 0;
				row.weighted_score = 0;
				row.comments = '';
			});

			frm.refresh_field('objectives');
			recalculate_form_scores(frm);
			setup_rating_cell_attributes(frm, 'objectives');

		});
	};

	let has_existing = frm.doc.objectives && frm.doc.objectives.some(r => r.key_objective);
	if (ask_confirm && has_existing) {
		frappe.confirm(
			__('Load KPIs from template <b>{0}</b>? This will replace current objectives.', [template_name]),
			() => do_load()
		);
	} else {
		do_load();
	}
}

// =============================================================================
// CHILD TABLE TRIGGERS: OBJECTIVES
// =============================================================================
frappe.ui.form.on('G2 Tech Appraisal Objective', {
	weightage(frm) { recalculate_form_scores(frm); },
	self_rating(frm) { recalculate_form_scores(frm); },
	mgr_rating(frm) { recalculate_form_scores(frm); },
	objectives_add(frm) {
		recalculate_form_scores(frm);
		setup_rating_cell_attributes(frm);
	},
	objectives_remove(frm) { recalculate_form_scores(frm); }
});

// =============================================================================
// CHILD TABLE TRIGGERS: COMPETENCIES
// =============================================================================
frappe.ui.form.on('G2 Tech Appraisal Competency', {
	self_rating(frm) { recalculate_form_scores(frm); },
	mgr_rating(frm) { recalculate_form_scores(frm); },
	competencies_add(frm) {
		recalculate_form_scores(frm);
		setup_rating_cell_attributes(frm);
	},
	competencies_remove(frm) { recalculate_form_scores(frm); }
});

// =============================================================================
// FORM SCORE RECALCULATION & RATING MAPPING
// =============================================================================
function recalculate_form_scores(frm) {
	let total_weight = 0;
	let total_obj_score = 0;

	(frm.doc.objectives || []).forEach(row => {
		let weight = parseFloat(row.weightage) || 0;
		total_weight += weight;

		let rate = parseFloat(row.mgr_rating) || parseFloat(row.self_rating) || 0;
		if (rate > 0 && rate <= 1.0) rate = rate * 5.0;

		row.weighted_score = parseFloat(((weight / 100.0) * rate).toFixed(2));
		total_obj_score += row.weighted_score;
	});

	let comp_ratings = [];
	(frm.doc.competencies || []).forEach(row => {
		let rate = parseFloat(row.mgr_rating) || parseFloat(row.self_rating) || 0;
		if (rate > 0 && rate <= 1.0) rate = rate * 5.0;
		if (rate > 0) comp_ratings.push(rate);
	});

	let avg_comp = comp_ratings.length > 0 ? (comp_ratings.reduce((a, b) => a + b, 0) / comp_ratings.length) : 0;
	let overall = (total_obj_score > 0 && avg_comp > 0) ? (total_obj_score * 0.5 + avg_comp * 0.5) : (total_obj_score || avg_comp || 0);

	let ratingLabel = 'Not Rated';
	if (overall >= 4.5) ratingLabel = 'Outstanding';
	else if (overall >= 3.5) ratingLabel = 'Exceeds Expectations';
	else if (overall >= 2.8) ratingLabel = 'Meets Expectations';
	else if (overall >= 2.0) ratingLabel = 'Needs Improvement';
	else if (overall > 0) ratingLabel = 'Unsatisfactory';

	frm.doc.total_weight = total_weight;
	frm.doc.total_weighted_objective_score = parseFloat(total_obj_score.toFixed(2));
	frm.doc.average_competency_score = parseFloat(avg_comp.toFixed(2));
	frm.doc.overall_score = parseFloat(overall.toFixed(2));
	frm.doc.overall_performance_rating = ratingLabel;

	update_summary_badges(frm);
	frm.refresh_fields([
		'total_weight',
		'total_weighted_objective_score',
		'average_competency_score',
		'overall_score',
		'overall_performance_rating',
		'objectives'
	]);
}

// =============================================================================
// KPI & COMPETENCY CHILD TABLE TAB & ARROW KEYBOARD NAVIGATION
// =============================================================================
function setup_kpi_tab_navigation(frm) {
	window.g2_recalculate_current_scores = function() {
		recalculate_form_scores(frm);
	};

	['objectives', 'competencies'].forEach(table_name => {
		if (!frm.fields_dict[table_name] || !frm.fields_dict[table_name].$wrapper) return;
		let wrapper = frm.fields_dict[table_name].$wrapper.get(0);
		if (!wrapper) return;

		// 1. Mark rating elements focusable and attach focus events
		setup_rating_cell_attributes(frm, table_name);

		// 2. Attach capture-phase keydown handler to manage seamless Tab navigation and keyboard rating controls
		if (!wrapper._g2_kpi_nav_attached) {
			wrapper.addEventListener('keydown', function(e) {
				handle_kpi_table_keydown(e, frm, table_name);
			}, true); // useCapture = true ensures we intercept before Frappe grid premature row addition
			wrapper._g2_kpi_nav_attached = true;
		}
	});
}

function setup_rating_cell_attributes(frm, table_name) {
	let target_tables = table_name ? [table_name] : ['objectives', 'competencies'];
	target_tables.forEach(t => {
		if (!frm.fields_dict[t] || !frm.fields_dict[t].$wrapper) return;
		let $w = frm.fields_dict[t].$wrapper;

		$w.find('.grid-row').each(function() {
			let $row = $(this);
			$row.find('[data-fieldname="self_rating"], [data-fieldname="mgr_rating"], .col-self_rating, .col-mgr_rating').each(function() {
				let $col = $(this);
				let $rating = $col.find('.rating');
				if ($rating.length) {
					$rating.attr('tabindex', '0');
				}
			});
		});

		$w.off('focusin.g2_rating focusout.g2_rating')
		  .on('focusin.g2_rating', '.rating', function() {
				$(this).addClass('is-focused');
		  })
		  .on('focusout.g2_rating', '.rating', function() {
				$(this).removeClass('is-focused');
		  });
	});
}

function handle_kpi_table_keydown(e, frm, table_name) {
	let $target = $(e.target);
	let $row = $target.closest('.grid-row');
	if (!$row.length) return;

	let grid_row = $row.data('grid_row');
	if (!grid_row || !grid_row.doc) return;

	let is_obj = (table_name === 'objectives');
	let fieldname = null;

	if ($target.closest('[data-fieldname="key_objective"], .col-key_objective').length) {
		fieldname = 'key_objective';
	} else if ($target.closest('[data-fieldname="weightage"], .col-weightage').length) {
		fieldname = 'weightage';
	} else if ($target.closest('[data-fieldname="competency"], .col-competency').length) {
		fieldname = 'competency';
	} else if ($target.closest('[data-fieldname="self_rating"], .col-self_rating').length) {
		fieldname = 'self_rating';
	} else if ($target.closest('[data-fieldname="mgr_rating"], .col-mgr_rating').length) {
		fieldname = 'mgr_rating';
	} else if ($target.closest('[data-fieldname="comments"], .col-comments').length) {
		fieldname = 'comments';
	}

	if (!fieldname) return;

	let $rating_col = $target.closest('[data-fieldname="self_rating"], [data-fieldname="mgr_rating"], .col-self_rating, .col-mgr_rating');

	// 1. Keyboard Number Keys 1-5, 0, Backspace, Delete, and Arrow navigation on Rating cell
	if (fieldname === 'self_rating' || fieldname === 'mgr_rating') {
		if (['1', '2', '3', '4', '5'].includes(e.key)) {
			e.preventDefault();
			e.stopPropagation();
			set_rating_value(frm, grid_row, fieldname, parseInt(e.key), $rating_col);
			return;
		}
		if (e.key === '0' || e.key === 'Delete' || e.key === 'Backspace') {
			e.preventDefault();
			e.stopPropagation();
			set_rating_value(frm, grid_row, fieldname, 0, $rating_col);
			return;
		}
		if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
			e.preventDefault();
			e.stopPropagation();
			let cur = Math.round((parseFloat(grid_row.doc[fieldname]) || 0) * 5);
			let nxt = Math.min(5, cur + 1);
			set_rating_value(frm, grid_row, fieldname, nxt, $rating_col);
			return;
		}
		if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
			e.preventDefault();
			e.stopPropagation();
			let cur = Math.round((parseFloat(grid_row.doc[fieldname]) || 0) * 5);
			let nxt = Math.max(0, cur - 1);
			set_rating_value(frm, grid_row, fieldname, nxt, $rating_col);
			return;
		}
	}

	// 2. Tab Navigation Flow
	if (e.key === 'Tab') {
		let grid_control = frm.fields_dict[table_name];
		if (!grid_control || !grid_control.grid) return;
		let grid = grid_control.grid;
		let rows = grid.grid_rows || [];
		let curr_idx = grid_row.doc.idx; // 1-based index in Frappe
		let total_rows = (frm.doc[table_name] || []).length;
		let has_mgr_rating = $row.find('[data-fieldname="mgr_rating"]:visible, .col-mgr_rating:visible').length > 0;

		// --- FORWARD TAB (Tab without Shift) ---
		if (!e.shiftKey) {
			if (is_obj && fieldname === 'key_objective') {
				e.preventDefault();
				e.stopImmediatePropagation();
				focus_cell_in_row(grid_row, 'weightage');
			} else if (is_obj && fieldname === 'weightage') {
				e.preventDefault();
				e.stopImmediatePropagation();
				focus_cell_in_row(grid_row, 'self_rating');
			} else if (!is_obj && fieldname === 'competency') {
				e.preventDefault();
				e.stopImmediatePropagation();
				focus_cell_in_row(grid_row, 'self_rating');
			} else if (fieldname === 'self_rating') {
				e.preventDefault();
				e.stopImmediatePropagation();
				if (has_mgr_rating) {
					focus_cell_in_row(grid_row, 'mgr_rating');
				} else {
					focus_cell_in_row(grid_row, 'comments');
				}
			} else if (fieldname === 'mgr_rating') {
				e.preventDefault();
				e.stopImmediatePropagation();
				focus_cell_in_row(grid_row, 'comments');
			} else if (fieldname === 'comments') {
				e.preventDefault();
				e.stopImmediatePropagation();

				if (curr_idx < total_rows) {
					// Advance to next existing row
					let next_row = rows[curr_idx];
					if (next_row) {
						if (next_row.toggle_editable_row) next_row.toggle_editable_row(true);
						setTimeout(() => {
							focus_cell_in_row(next_row, is_obj ? 'key_objective' : 'self_rating');
							setup_rating_cell_attributes(frm, table_name);
						}, 50);
					}
				} else if (is_obj) {
					// Last row of objectives: add a new row
					let new_child = frm.add_child('objectives', {
						key_objective: '',
						weightage: 0,
						self_rating: 0,
						mgr_rating: 0,
						weighted_score: 0,
						comments: ''
					});
					frm.refresh_field('objectives');
					recalculate_form_scores(frm);

					setTimeout(() => {
						let updated_rows = frm.fields_dict.objectives.grid.grid_rows || [];
						let last_row = updated_rows[updated_rows.length - 1];
						if (last_row) {
							if (last_row.toggle_editable_row) last_row.toggle_editable_row(true);
							setTimeout(() => {
								focus_cell_in_row(last_row, 'key_objective');
								setup_rating_cell_attributes(frm, 'objectives');
							}, 60);
						}
					}, 80);
				}
			}
		}
		// --- BACKWARD TAB (Shift + Tab) ---
		else {
			if (fieldname === 'comments') {
				e.preventDefault();
				e.stopImmediatePropagation();
				if (has_mgr_rating) {
					focus_cell_in_row(grid_row, 'mgr_rating');
				} else {
					focus_cell_in_row(grid_row, 'self_rating');
				}
			} else if (fieldname === 'mgr_rating') {
				e.preventDefault();
				e.stopImmediatePropagation();
				focus_cell_in_row(grid_row, 'self_rating');
			} else if (fieldname === 'self_rating') {
				e.preventDefault();
				e.stopImmediatePropagation();
				focus_cell_in_row(grid_row, is_obj ? 'weightage' : 'competency');
			} else if (is_obj && fieldname === 'weightage') {
				e.preventDefault();
				e.stopImmediatePropagation();
				focus_cell_in_row(grid_row, 'key_objective');
			} else if ((is_obj && fieldname === 'key_objective') || (!is_obj && fieldname === 'competency')) {
				if (curr_idx > 1) {
					e.preventDefault();
					e.stopImmediatePropagation();
					let prev_row = rows[curr_idx - 2];
					if (prev_row) {
						if (prev_row.toggle_editable_row) prev_row.toggle_editable_row(true);
						setTimeout(() => {
							focus_cell_in_row(prev_row, 'comments');
							setup_rating_cell_attributes(frm, table_name);
						}, 50);
					}
				}
			}
		}
	}
}

function focus_cell_in_row(grid_row, fieldname, retries = 3) {
	if (!grid_row) return;
	let $row = grid_row.row || $(grid_row.wrapper);
	if (!$row || !$row.length) return;

	let $el = null;
	if (fieldname === 'key_objective') {
		if (grid_row.toggle_editable_row && !grid_row.is_row_open?.()) {
			grid_row.toggle_editable_row(true);
		}
		$el = $row.find('[data-fieldname="key_objective"] input, [data-fieldname="key_objective"] textarea, [data-fieldname="key_objective"] [contenteditable]').filter(':visible').first();
	} else if (fieldname === 'weightage') {
		if (grid_row.toggle_editable_row && !grid_row.is_row_open?.()) {
			grid_row.toggle_editable_row(true);
		}
		$el = $row.find('[data-fieldname="weightage"] input').filter(':visible').first();
	} else if (fieldname === 'competency') {
		if (grid_row.toggle_editable_row && !grid_row.is_row_open?.()) {
			grid_row.toggle_editable_row(true);
		}
		$el = $row.find('[data-fieldname="competency"] input, [data-fieldname="competency"] textarea').filter(':visible').first();
	} else if (fieldname === 'self_rating' || fieldname === 'mgr_rating') {
		let $col = $row.find(`[data-fieldname="${fieldname}"], .col-${fieldname}`);
		$el = $col.find('.rating:visible').first();
		if (!$el.length) {
			$el = $col.find('.rating').first();
		}
		if ($el.length) {
			$el.attr('tabindex', '0');
		}
	} else if (fieldname === 'comments') {
		if (grid_row.toggle_editable_row && !grid_row.is_row_open?.()) {
			grid_row.toggle_editable_row(true);
		}
		$el = $row.find('[data-fieldname="comments"] input, [data-fieldname="comments"] textarea').filter(':visible').first();
	}

	if ($el && $el.length && $el.is(':visible')) {
		$el.focus();
		if ($el.is('input[type="text"]') && fieldname === 'weightage' && $el.get(0).select) {
			$el.get(0).select();
		}
	} else if (retries > 0) {
		setTimeout(() => focus_cell_in_row(grid_row, fieldname, retries - 1), 50);
	}
}

function set_rating_value(frm, grid_row, fieldname, star_val, $cell) {
	if (frm.doc.__read_only || frm.is_form_read_only()) return;
	let frac = parseFloat((star_val / 5.0).toFixed(2));
	
	grid_row.doc[fieldname] = frac;
	if (grid_row.columns && grid_row.columns[fieldname]?.field) {
		grid_row.columns[fieldname].field.set_value(frac);
	}
	frappe.model.set_value(grid_row.doc.doctype, grid_row.doc.name, fieldname, frac);

	$cell.find('.rating svg, svg').each(function(i) {
		let filled = (i + 1) <= star_val;
		$(this).toggleClass('star-click', filled);
		$(this).find('path, .left-half, .right-half').toggleClass('star-click', filled);
	});

	recalculate_form_scores(frm);

	setTimeout(() => {
		let $rating = $cell.find('.rating');
		if ($rating.length) {
			$rating.attr('tabindex', '0');
			$rating.focus();
		}
	}, 20);
}

function attach_form_rating_handlers(frm) {
	frm.$wrapper.off('click.g2_form_rating').on('click.g2_form_rating', '.rating svg, .rating', function(e) {
		if (frm.doc.__read_only || frm.is_form_read_only()) return;

		let $target = $(this);
		let $svg = $target.is('svg') ? $target : $target.find('svg');
		let star_val = parseInt($svg.attr('data-rating')) || 1;
		let $col = $target.closest('.grid-static-col, .col');
		let $row = $target.closest('.grid-row');
		let grid_row = $row.data('grid_row');
		if (!grid_row || !grid_row.doc) return;

		let fieldname = $col.data('df')?.fieldname || $col.attr('data-fieldname');
		if (!fieldname) {
			if ($col.find('[data-fieldname="self_rating"]').length || $col.hasClass('col-self_rating')) {
				fieldname = 'self_rating';
			} else if ($col.find('[data-fieldname="mgr_rating"]').length || $col.hasClass('col-mgr_rating')) {
				fieldname = 'mgr_rating';
			}
		}

		if (fieldname) {
			let frac = parseFloat((star_val / 5.0).toFixed(2));
			grid_row.doc[fieldname] = frac;
			if (grid_row.columns && grid_row.columns[fieldname]?.field) {
				grid_row.columns[fieldname].field.set_value(frac);
			}
			frappe.model.set_value(grid_row.doc.doctype, grid_row.doc.name, fieldname, frac);

			$col.find('.rating svg, svg').each(function(i) {
				let filled = (i + 1) <= star_val;
				$(this).toggleClass('star-click', filled);
				$(this).find('path, .left-half, .right-half').toggleClass('star-click', filled);
			});

			recalculate_form_scores(frm);

			setTimeout(() => {
				let $rating = $col.find('.rating');
				if ($rating.length) {
					$rating.attr('tabindex', '0');
					$rating.focus();
				}
			}, 20);
		}
	});
}

// =============================================================================
// STRICT LEFT-ALIGNMENT ENFORCEMENT ON DOM ELEMENTS
// =============================================================================
function apply_g2_form_left_alignment(frm) {
	if (!frm || !frm.page) return;

	$('#g2-rating-focus-style').remove();
	$('head').append(`
		<style id="g2-rating-focus-style">
			/* Clean Rating Stars with Focus Ring in Grid */
			.grid-row [data-fieldname="self_rating"] .rating,
			.grid-row [data-fieldname="mgr_rating"] .rating,
			.grid-row .col-self_rating .rating,
			.grid-row .col-mgr_rating .rating {
				display: inline-flex !important;
				align-items: center !important;
				justify-content: flex-start !important;
				padding: 2px 6px !important;
				gap: 2px !important;
				border-radius: 4px !important;
				border: 1px solid transparent !important;
				outline: none !important;
				cursor: pointer !important;
				min-height: 28px !important;
				height: 30px !important;
				box-sizing: border-box !important;
				transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out !important;
			}

			/* Clean focus ring around rating stars */
			.grid-row [data-fieldname="self_rating"] .rating:focus,
			.grid-row [data-fieldname="mgr_rating"] .rating:focus,
			.grid-row .col-self_rating .rating:focus,
			.grid-row .col-mgr_rating .rating:focus,
			.grid-row .rating[tabindex]:focus,
			.grid-row .rating.is-focused {
				border: 1px solid #7c7c7c !important;
				box-shadow: inset 0px 0px 0 2px rgba(124, 124, 124, 0.25) !important;
				background-color: #ffffff !important;
				outline: none !important;
			}

			.grid-row [data-fieldname="self_rating"] .rating svg,
			.grid-row [data-fieldname="mgr_rating"] .rating svg,
			.grid-row .col-self_rating .rating svg,
			.grid-row .col-mgr_rating .rating svg {
				width: 16px !important;
				height: 16px !important;
				min-width: 16px !important;
				min-height: 16px !important;
				margin: 0 1px !important;
				cursor: pointer !important;
				flex-shrink: 0 !important;
			}

			.grid-row .rating svg .star-click,
			.grid-row .rating svg.star-click,
			.grid-row .rating path.star-click,
			.rating svg .star-click,
			.rating svg.star-click {
				fill: #f59e0b !important;
				stroke: #d97706 !important;
			}

			.grid-row .rating svg .star-hover,
			.grid-row .rating svg.star-hover,
			.grid-row .rating path.star-hover,
			.rating svg .star-hover,
			.rating svg.star-hover {
				fill: #fbbf24 !important;
				stroke: #f59e0b !important;
			}

			/* Clean layout without stacked horizontal divider lines */
			.section-head {
				border-bottom: none !important;
				padding-bottom: 0 !important;
				margin-top: 18px !important;
				margin-bottom: 10px !important;
			}

			.form-section,
			.form-section.card-section,
			.form-dashboard-section,
			.form-tab-content,
			.tab-content,
			.tab-pane {
				border-top: none !important;
				border-bottom: none !important;
				box-shadow: none !important;
			}
		</style>
	`);

	$('body').addClass('g2-form-left-aligned full-width');
	frm.$wrapper.addClass('g2-form-left-aligned');
	if (frm.page.wrapper) {
		frm.page.wrapper.addClass('g2-form-left-aligned');
		frm.page.wrapper.closest('.page-container').addClass('g2-form-left-aligned');
	}

	const apply_inline = () => {
		let $p = frm.page.wrapper ? frm.page.wrapper.closest('.page-container') : frm.$wrapper;
		
		// Force all container levels to 100% width and margin-left: 0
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

		// Force sections, headings, and section bodies to be strictly left-aligned (no auto margin centering, no extra divider lines)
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

		// Left align columns and table grids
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
	setTimeout(apply_inline, 150);
	setTimeout(apply_inline, 400);

	$(document).one('page-change', function() {
		let route = (typeof frappe !== 'undefined' && frappe.get_route) ? frappe.get_route() : [];
		let is_form = route.length > 0 && route[0] === 'Form' && (route.includes('G2 Tech Appraisal') || route.includes('g2-tech-appraisal'));
		if (!is_form) {
			$('body').removeClass('g2-form-left-aligned full-width');
		}
	});
}



function update_summary_badges(frm) {
	if (!frm.fields_dict.section_overall_summary) return;
	let $wrapper = frm.fields_dict.section_overall_summary.wrapper;
	let $head = $wrapper.find('.section-head');
	if (!$head.length) return;

	let score = frm.doc.overall_score || 0;
	let rating = frm.doc.overall_performance_rating || 'Not Rated';

	let color = 'secondary';
	if (score >= 4.5) color = 'success';
	else if (score >= 3.5) color = 'primary';
	else if (score >= 2.8) color = 'warning';
	else if (score > 0) color = 'danger';

	let badge_html = `
		<div class="g2-score-badge pull-right" style="float: right; margin-top: -4px;">
			<span class="badge badge-pill badge-${color} px-3 py-1 text-white" style="font-size: 14px; font-weight: 600; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
				Score: ${score.toFixed(2)} &nbsp;|&nbsp; ${rating}
			</span>
		</div>
	`;

	let $existing = $head.find('.g2-score-badge');
	if ($existing.length) {
		$existing.replaceWith(badge_html);
	} else {
		$head.append(badge_html);
		$head.css({'display': 'flex', 'justify-content': 'space-between', 'align-items': 'center'});
	}
}
