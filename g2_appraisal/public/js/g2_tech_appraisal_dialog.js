// Copyright (c) 2026, ridha and contributors
// For license information, please see license.txt



// =============================================================================
// CHILD TABLE FIELD DEFINITIONS (REQUIRED FOR FRAPPE DIALOG TABLES)
// =============================================================================
function get_objective_fields(read_only) {
	return [
		{ fieldname: 'key_objective', fieldtype: 'Link', options: 'G2 Tech Objective', in_list_view: 1, reqd: !read_only, read_only: read_only ? 1 : 0, columns: 3, label: __('Key Objective / KPI'), parent: 'G2 Tech Appraisal Objective' },
		{ fieldname: 'weightage', fieldtype: 'Percent', label: __('Weight %'), in_list_view: 1, reqd: !read_only, read_only: read_only ? 1 : 0, columns: 1, parent: 'G2 Tech Appraisal Objective' },
		{ fieldname: 'self_rating', fieldtype: 'Rating', label: __('Self Rating'), options: 5, in_list_view: 1, read_only: read_only ? 1 : 0, columns: 2, parent: 'G2 Tech Appraisal Objective' },
		{ fieldname: 'mgr_rating', fieldtype: 'Rating', label: __('Mgr Rating'), options: 5, in_list_view: 1, read_only: read_only ? 1 : 0, columns: 2, parent: 'G2 Tech Appraisal Objective' },
		{ fieldname: 'weighted_score', fieldtype: 'Float', label: __('Score'), in_list_view: 1, read_only: 1, precision: 2, columns: 1, parent: 'G2 Tech Appraisal Objective' },
		{ fieldname: 'comments', fieldtype: 'Data', label: __('Comments / Evidence'), in_list_view: 1, read_only: read_only ? 1 : 0, columns: 2, parent: 'G2 Tech Appraisal Objective' }
	];
}

function get_competency_fields(read_only) {
	return [
		{ fieldname: 'competency', fieldtype: 'Link', options: 'G2 Tech Competency', label: __('Core Competency'), in_list_view: 1, reqd: 1, read_only: 1, columns: 4, parent: 'G2 Tech Appraisal Competency' },
		{ fieldname: 'self_rating', fieldtype: 'Rating', label: __('Self Rating'), options: 5, in_list_view: 1, read_only: read_only ? 1 : 0, columns: 2, parent: 'G2 Tech Appraisal Competency' },
		{ fieldname: 'mgr_rating', fieldtype: 'Rating', label: __('Mgr Rating'), options: 5, in_list_view: 1, read_only: read_only ? 1 : 0, columns: 2, parent: 'G2 Tech Appraisal Competency' },
		{ fieldname: 'comments', fieldtype: 'Data', label: __('Comments / Observations'), in_list_view: 1, read_only: read_only ? 1 : 0, columns: 3, parent: 'G2 Tech Appraisal Competency' }
	];
}

function get_training_plan_fields(read_only) {
	return [
		{ fieldname: 'development_area', fieldtype: 'Link', options: 'G2 Tech Training Plan', label: __('Development Area'), in_list_view: 1, reqd: !read_only, read_only: read_only ? 1 : 0, columns: 3, parent: 'G2 Tech Appraisal Training Plan',
			get_query: function(doc, cdt, cdn) {
				let grid = frappe.dialog_instance && frappe.dialog_instance.fields_dict.training_plan ? frappe.dialog_instance.fields_dict.training_plan.grid : null;
				if (!grid) return {};
				let selected = grid.get_data().map(r => r.development_area).filter(Boolean);
				if (selected.length > 0) return { filters: [['name', 'not in', selected]] };
				return {};
			}
		},
		{ fieldname: 'action_training', fieldtype: 'Data', label: __('Action / Proposed Training'), in_list_view: 1, read_only: read_only ? 1 : 0, columns: 3, parent: 'G2 Tech Appraisal Training Plan' },
		{ fieldname: 'target_date', fieldtype: 'Date', label: __('Target Date'), in_list_view: 1, read_only: read_only ? 1 : 0, columns: 2, parent: 'G2 Tech Appraisal Training Plan' },
		{ fieldname: 'resources_required', fieldtype: 'Small Text', label: __('Resources Required'), in_list_view: 1, read_only: read_only ? 1 : 0, columns: 3, parent: 'G2 Tech Appraisal Training Plan' }
	];
}

function ensure_child_doctypes_loaded(callback) {
	let doctypes = [
		'G2 Tech Appraisal',
		'G2 Tech Appraisal Objective',
		'G2 Tech Appraisal Competency',
		'G2 Tech Appraisal Training Plan'
	];
	let load_next = function(index) {
		if (index >= doctypes.length) {
			callback();
			return;
		}
		frappe.model.with_doctype(doctypes[index], function() {
			load_next(index + 1);
		});
	};
	load_next(0);
}

// =============================================================================
// GLOBAL SAFETY GUARDS FOR FRAPPE SCRUB
// =============================================================================
(function() {
	if (typeof frappe !== 'undefined') {
		if (frappe.scrub && !frappe.scrub.__is_guarded) {
			const _orig_scrub = frappe.scrub;
			frappe.scrub = frappe.slug = function(text, spacer = "_") {
				return _orig_scrub(text || "g2-tech-appraisal", spacer);
			};
			frappe.scrub.__is_guarded = true;
		}
		if (frappe.model && frappe.model.scrub && !frappe.model.scrub.__is_guarded) {
			const _orig_model_scrub = frappe.model.scrub;
			frappe.model.scrub = function(txt) {
				return _orig_model_scrub(txt || "g2_tech_appraisal");
			};
			frappe.model.scrub.__is_guarded = true;
		}
	}
})();

// =============================================================================
// 100% NATIVE FRAPPE DIALOG (STRICTLY LEFT-ALIGNED & PURE NATIVE GRIDS)
// =============================================================================
function open_frappe_native_dialog(docname, read_only = false, listview = null) {
	try {
		if (typeof frappe !== 'undefined') {
			if (frappe.scrub && !frappe.scrub.__is_guarded) {
				const _orig_scrub = frappe.scrub;
				frappe.scrub = frappe.slug = function(text, spacer = "_") {
					return _orig_scrub(text || "g2-tech-appraisal", spacer);
				};
				frappe.scrub.__is_guarded = true;
			}
			if (frappe.model && frappe.model.scrub && !frappe.model.scrub.__is_guarded) {
				const _orig_model_scrub = frappe.model.scrub;
				frappe.model.scrub = function(txt) {
					return _orig_model_scrub(txt || "g2_tech_appraisal");
				};
				frappe.model.scrub.__is_guarded = true;
			}
		}

		ensure_child_doctypes_loaded(function() {
			try {
				if (docname) {
					frappe.call({
						method: 'g2_appraisal.api.appraisal.get_appraisal_doc',
						args: { name: docname },
						freeze: true,
						freeze_message: __('Loading Appraisal...'),
						callback: function(r) {
							if (r && r.message) {
								try {
									build_and_show_dialog(r.message, read_only, listview);
								} catch (diagErr) {
									console.error('Error building dialog:', diagErr);
									frappe.msgprint({
										title: __('Dialog Error'),
										indicator: 'red',
										message: __('Error opening dialog: {0}<br><pre style="font-size:11px; max-height:150px; overflow:auto;">{1}</pre>', [
											diagErr.message,
											diagErr.stack || ''
										])
									});
								}
							} else {
								frappe.msgprint(__('Could not load appraisal {0}', [docname]));
							}
						},
						error: function(err) {
							console.error('Failed to load appraisal document', err);
							frappe.msgprint(__('Failed to load appraisal {0}', [docname]));
						}
					});
				} else {
					frappe.db.get_list('G2 Tech Competency', {
						filters: { is_active: 1 },
						fields: ['name']
					}).then(comp_records => {
						let competencies_data = [];
						if (comp_records && comp_records.length > 0) {
							competencies_data = comp_records.map(r => ({
								name: frappe.utils.get_random(10),
								competency: r.name,
								self_rating: 0,
								mgr_rating: 0,
								comments: ''
							}));
						}
						
						let training_data = [];
						
						let new_doc = {
							doctype: 'G2 Tech Appraisal',
							status: 'Draft',
							appraisal_type: 'Annual',
							appraisal_period: `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`,
							review_date: frappe.datetime.nowdate(),
							competencies: competencies_data,
							objectives: [
								{ name: frappe.utils.get_random(10), key_objective: '', weightage: 100, self_rating: 0, mgr_rating: 0, weighted_score: 0, comments: '' }
							],
							training_plan: training_data
						};
						build_and_show_dialog(new_doc, read_only, listview);
					});
				}
			} catch (innerErr) {
				console.error('Error in loaded callback:', innerErr);
				frappe.msgprint({
					title: __('Dialog Error'),
					indicator: 'red',
					message: __('Error opening dialog: {0}<br><pre style="font-size:11px; max-height:150px; overflow:auto;">{1}</pre>', [
						innerErr.message,
						innerErr.stack || ''
					])
				});
			}
		});
	} catch (err) {
		console.error('Error in open_frappe_native_dialog:', err);
		frappe.msgprint({
			title: __('Dialog Error'),
			indicator: 'red',
			message: __('Error opening dialog: {0}<br><pre style="font-size:11px; max-height:150px; overflow:auto;">{1}</pre>', [
				err.message,
				err.stack || ''
			])
		});
	}
}

function build_and_show_dialog(current_doc, read_only, listview) {
	let is_new = !current_doc.name;
	let dialog_title = is_new ? __('New Employee Performance Appraisal') : 
		(read_only ? __('View Appraisal: {0}', [current_doc.name]) : __('Edit Appraisal: {0}', [current_doc.name]));

	// Ensure rows have unique temporary names if not saved yet
	(current_doc.objectives || []).forEach(r => { if (!r.name) r.name = frappe.utils.get_random(10); });
	(current_doc.competencies || []).forEach(r => { if (!r.name) r.name = frappe.utils.get_random(10); });
	(current_doc.training_plan || []).forEach(r => { if (!r.name) r.name = frappe.utils.get_random(10); });

	let dialog_fields = [
		// ================= TAB 1: EMPLOYEE DETAILS =================
		{ fieldtype: 'Tab Break', label: __('Employee & Review Details'), fieldname: 'tab_employee', parent: 'G2 Tech Appraisal', hidden: 0 },
		{ fieldname: 'sec_employee', fieldtype: 'Section Break', label: __('Employee Information'), parent: 'G2 Tech Appraisal' },
		{
			fieldname: 'employee',
			label: __('Employee'),
			fieldtype: 'Link',
			options: 'Employee',
			reqd: !read_only,
			read_only: read_only ? 1 : 0,
			parent: 'G2 Tech Appraisal'
		},
		{
			fieldname: 'employee_name',
			label: __('Employee Name'),
			fieldtype: 'Data',
			read_only: 0,
			placeholder: __('Auto-populated on employee select'),
			parent: 'G2 Tech Appraisal'
		},
		{
			fieldname: 'department',
			label: __('Department'),
			fieldtype: 'Data',
			read_only: 0,
			placeholder: __('Auto-populated on employee select'),
			parent: 'G2 Tech Appraisal'
		},
		{
			fieldname: 'designation',
			label: __('Designation'),
			fieldtype: 'Data',
			read_only: 0,
			placeholder: __('Auto-populated on employee select'),
			parent: 'G2 Tech Appraisal'
		},
		{ fieldname: 'col_emp_2', fieldtype: 'Column Break', parent: 'G2 Tech Appraisal' },
		{
			fieldname: 'date_of_joining',
			label: __('Date of Joining'),
			fieldtype: 'Data',
			read_only: 0,
			placeholder: __('Auto-populated on employee select'),
			parent: 'G2 Tech Appraisal'
		},
		{
			fieldname: 'reporting_manager',
			label: __('Reporting Manager ID'),
			fieldtype: 'Data',
			read_only: 0,
			placeholder: __('Auto-populated on employee select'),
			parent: 'G2 Tech Appraisal'
		},
		{
			fieldname: 'reporting_manager_name',
			label: __('Manager Name'),
			fieldtype: 'Data',
			read_only: 0,
			placeholder: __('Auto-populated on employee select'),
			parent: 'G2 Tech Appraisal'
		},
		
		{ fieldname: 'sec_period', fieldtype: 'Section Break', label: __('Review Period & Classification'), parent: 'G2 Tech Appraisal' },
		{
			fieldname: 'appraisal_type',
			label: __('Appraisal Type'),
			fieldtype: 'Select',
			options: 'Probation\nAnnual\nMid-Year\nPromotion\nOther',
			default: 'Annual',
			reqd: !read_only,
			read_only: read_only ? 1 : 0,
			parent: 'G2 Tech Appraisal'
		},
		{
			fieldname: 'other_appraisal_type',
			label: __('Other Appraisal Type'),
			fieldtype: 'Data',
			read_only: read_only ? 1 : 0,
			depends_on: 'eval:doc.appraisal_type=="Other"',
			parent: 'G2 Tech Appraisal'
		},
		{
			fieldname: 'appraisal_period',
			label: __('Appraisal Period'),
			fieldtype: 'Data',
			default: `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`,
			read_only: read_only ? 1 : 0,
			parent: 'G2 Tech Appraisal'
		},
		{ fieldname: 'col_period_2', fieldtype: 'Column Break', parent: 'G2 Tech Appraisal' },
		{
			fieldname: 'review_date',
			label: __('Review Date'),
			fieldtype: 'Date',
			default: frappe.datetime.nowdate(),
			reqd: !read_only,
			read_only: read_only ? 1 : 0,
			parent: 'G2 Tech Appraisal'
		},
		{
			fieldname: 'status',
			label: __('Status'),
			fieldtype: 'Select',
			options: 'Draft\nPending Review\nApproved\nRejected',
			default: 'Draft',
			read_only: read_only ? 1 : 0,
			parent: 'G2 Tech Appraisal'
		},

		// ================= TAB 2: OBJECTIVES (NATIVE TABLE) =================
		{ fieldtype: 'Tab Break', label: __('Key Objectives'), fieldname: 'tab_objectives', parent: 'G2 Tech Appraisal', hidden: 0 },
		{
			fieldname: 'objectives',
			fieldtype: 'Table',
			label: __('Key Objectives & KPIs'),
			options: 'G2 Tech Appraisal Objective',
			cannot_add_rows: read_only ? 1 : 0,
			fields: get_objective_fields(read_only),
			data: current_doc.objectives || [],
			parent: 'G2 Tech Appraisal'
		},
		{ fieldname: 'sec_obj_summary', fieldtype: 'Section Break', label: __('Objectives Summary'), parent: 'G2 Tech Appraisal' },
		{ fieldname: 'total_weight', label: __('Total Weight %'), fieldtype: 'Percent', read_only: 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'col_obj_summary', fieldtype: 'Column Break', parent: 'G2 Tech Appraisal' },
		{ fieldname: 'total_weighted_objective_score', label: __('Total Weighted Objective Score (out of 5)'), fieldtype: 'Float', precision: 2, read_only: 0, parent: 'G2 Tech Appraisal' },

		// ================= TAB 3: COMPETENCIES (NATIVE TABLE) =================
		{ fieldtype: 'Tab Break', label: __('Core Competencies'), fieldname: 'tab_competencies', parent: 'G2 Tech Appraisal', hidden: 0 },
		{
			fieldname: 'competencies',
			fieldtype: 'Table',
			label: __('Core Competency Assessment'),
			options: 'G2 Tech Appraisal Competency',
			cannot_add_rows: read_only ? 1 : 0,
			fields: get_competency_fields(read_only),
			data: current_doc.competencies || [],
			parent: 'G2 Tech Appraisal'
		},
		{ fieldname: 'sec_comp_summary', fieldtype: 'Section Break', label: __('Competencies Summary'), parent: 'G2 Tech Appraisal' },
		{ fieldname: 'average_competency_score', label: __('Average Competency Score (out of 5)'), fieldtype: 'Float', precision: 2, read_only: 0, parent: 'G2 Tech Appraisal' },

		// ================= TAB 4: TRAINING PLAN (NATIVE TABLE) =================
		{ fieldtype: 'Tab Break', label: __('Training Plan'), fieldname: 'tab_training', parent: 'G2 Tech Appraisal', hidden: 0 },
		{
			fieldname: 'training_plan',
			fieldtype: 'Table',
			label: __('Training & Development Plan'),
			options: 'G2 Tech Appraisal Training Plan',
			cannot_add_rows: read_only ? 1 : 0,
			fields: get_training_plan_fields(read_only),
			data: current_doc.training_plan || [],
			parent: 'G2 Tech Appraisal'
		},

		// ================= TAB 5: SUMMARY & SIGN-OFF =================
		{ fieldtype: 'Tab Break', label: __('Summary & Sign-off'), fieldname: 'tab_summary', parent: 'G2 Tech Appraisal', hidden: 0 },
		{ fieldname: 'sec_summary', fieldtype: 'Section Break', label: __('Overall Performance Summary'), parent: 'G2 Tech Appraisal' },
		{ fieldname: 'overall_performance_rating', hidden: 1, label: __('Overall Performance Rating'), fieldtype: 'Data', read_only: 0, placeholder: __('Calculated Rating'), parent: 'G2 Tech Appraisal' },
		{ fieldname: 'overall_score', hidden: 1, label: __('Overall Score (out of 5)'), fieldtype: 'Float', precision: 2, read_only: 0, parent: 'G2 Tech Appraisal' },
		
		{ fieldname: 'key_strengths', label: __('Key Strengths'), fieldtype: 'Small Text', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'areas_for_improvement', label: __('Areas for Improvement'), fieldtype: 'Small Text', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },

		{ fieldname: 'sec_recommendations', fieldtype: 'Section Break', label: __('Increment, Bonus & Promotion Recommendations'), parent: 'G2 Tech Appraisal' },
		{ fieldname: 'recommended_for_increment', label: __('Recommended for Increment'), fieldtype: 'Check', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'proposed_increment_percent', label: __('Proposed Increment %'), fieldtype: 'Percent', read_only: read_only ? 1 : 0, depends_on: 'eval:doc.recommended_for_increment==1', parent: 'G2 Tech Appraisal' },
		{ fieldname: 'recommended_for_promotion', label: __('Recommended for Promotion'), fieldtype: 'Check', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'proposed_title', label: __('Proposed Title'), fieldtype: 'Data', read_only: read_only ? 1 : 0, depends_on: 'eval:doc.recommended_for_promotion==1', parent: 'G2 Tech Appraisal' },
		{ fieldname: 'col_rec_2', fieldtype: 'Column Break', parent: 'G2 Tech Appraisal' },
		{ fieldname: 'recommended_for_pip', label: __('Recommended for PIP (Performance Improvement Plan)'), fieldtype: 'Check', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'justification_comments', label: __('Justification / Comments'), fieldtype: 'Small Text', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },

		{ fieldname: 'sec_signoff', fieldtype: 'Section Break', label: __('Acknowledgement & Sign-Off'), parent: 'G2 Tech Appraisal' },
		{ fieldname: 'employee_acknowledgement', label: __('Employee Acknowledged'), fieldtype: 'Check', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'employee_signature_date', label: __('Employee Signature Date'), fieldtype: 'Date', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'manager_signoff', label: __('Reporting Manager Signed'), fieldtype: 'Check', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'manager_signature_date', label: __('Manager Signature Date'), fieldtype: 'Date', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'col_signoff_2', fieldtype: 'Column Break', parent: 'G2 Tech Appraisal' },
		{ fieldname: 'hod_signoff', label: __('Department Head (HOD) Signed'), fieldtype: 'Check', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' },
		{ fieldname: 'hr_manager_signoff', label: __('HR Manager Reviewed & Filed'), fieldtype: 'Check', read_only: read_only ? 1 : 0, parent: 'G2 Tech Appraisal' }
	];

	let final_fields = dialog_fields.map(f => {
		let res = Object.assign({ parent: 'G2 Tech Appraisal' }, f);
		if (res.fieldtype === 'Tab Break') {
			res.hidden = 0;
		}
		return res;
	});

	let d = new frappe.ui.Dialog({
				on_page_show: () => { frappe.dialog_instance = d; },
				onhide: () => { frappe.dialog_instance = null; },
		title: dialog_title,
		doctype: 'G2 Tech Appraisal',
		is_child_table: true,
		size: 'extra-large',
		fields: final_fields,
		primary_action_label: read_only ? __('Close') : (is_new ? __('Create Appraisal') : __('Save Changes')),
		primary_action: function() {
			if (read_only) {
				d.hide();
			} else {
				save_frappe_dialog_data(d, current_doc, listview);
			}
		}
	});

	d.doctype = 'G2 Tech Appraisal';
	d.is_child_table = true;
	d.doc = current_doc;

	if (!read_only) {
		d.set_secondary_action_label(__('Cancel'));
		d.set_secondary_action(function() {
			d.hide();
		});
	}

	d.$wrapper.addClass('g2-clean-dialog');

	// Populate values into dialog fields
	d.set_values(current_doc);

	// Display dialog
	d.show();

	// Select first tab explicitly
	if (d.select_tab) {
		d.select_tab('tab_employee');
	}

	// Apply read-only lock to auto-populated and summary fields so they remain visible in order
	const locked_inputs = [
		'employee_name',
		'department',
		'designation',
		'date_of_joining',
		'reporting_manager',
		'reporting_manager_name',
		'total_weight',
		'total_weighted_objective_score',
		'average_competency_score',
		'overall_score',
		'overall_performance_rating'
	];

	locked_inputs.forEach(fn => {
		let ctrl = d.fields_dict[fn];
		if (ctrl && ctrl.$input) {
			ctrl.$input.prop('readonly', true).css({
				'background-color': 'var(--control-bg-read-only, #f8fafc)',
				'cursor': 'default',
				'color': 'var(--text-color, #1f272e)'
			});
		}
	});

	// Dynamic visibility updates for dependent fields
	function update_conditional_fields() {
		let app_type = d.get_value('appraisal_type');
		if (d.fields_dict.other_appraisal_type?.$wrapper) {
			d.fields_dict.other_appraisal_type.$wrapper.toggle(app_type === 'Other');
		}

		let rec_inc = d.get_value('recommended_for_increment');
		if (d.fields_dict.proposed_increment_percent?.$wrapper) {
			d.fields_dict.proposed_increment_percent.$wrapper.toggle(!!rec_inc);
		}

		let rec_prom = d.get_value('recommended_for_promotion');
		if (d.fields_dict.proposed_title?.$wrapper) {
			d.fields_dict.proposed_title.$wrapper.toggle(!!rec_prom);
		}
	}

	update_conditional_fields();

	// If read-only mode, lock all inputs and hide row add/delete buttons
	if (read_only) {
		d.$wrapper.find('input, select, textarea').prop('disabled', true).css({
			'cursor': 'not-allowed',
			'background-color': 'var(--control-bg-read-only, #f8fafc)'
		});
		d.$wrapper.find('.grid-footer, .grid-buttons, .grid-row-check, .grid-add-row, .grid-append-row').hide();
	} else {
		if (d.fields_dict.appraisal_type?.$input) {
			d.fields_dict.appraisal_type.$input.on('change', update_conditional_fields);
		}
		if (d.fields_dict.recommended_for_increment?.$input) {
			d.fields_dict.recommended_for_increment.$input.on('change', update_conditional_fields);
		}
		if (d.fields_dict.recommended_for_promotion?.$input) {
			d.fields_dict.recommended_for_promotion.$input.on('change', update_conditional_fields);
		}
		attach_grid_calculation_triggers(d, read_only);
	}

	// Tab change listener to re-align grid columns
	d.$wrapper.find('.form-tabs').off('click.g2_tab').on('click.g2_tab', '.nav-link', function() {
		setTimeout(() => {
			if (d.fields_dict.objectives?.grid) d.fields_dict.objectives.grid.refresh();
			if (d.fields_dict.competencies?.grid) d.fields_dict.competencies.grid.refresh();
			if (d.fields_dict.training_plan?.grid) d.fields_dict.training_plan.grid.refresh();
		}, 100);
	});

	// Configure Employee change listener
	if (!read_only && d.fields_dict.employee) {
		d.fields_dict.employee.df.onchange = function() {
			fetch_employee_details(d, d.get_value('employee'));
		};
		if (d.fields_dict.employee.$input) {
			d.fields_dict.employee.$input.on('change', function() {
				fetch_employee_details(d, d.get_value('employee'));
			});
		}
	}

	// Set data and refresh grids explicitly
	if (d.fields_dict.objectives && d.fields_dict.objectives.grid) {
		d.fields_dict.objectives.grid.df.data = current_doc.objectives || [];
		d.fields_dict.objectives.grid.refresh();
	}
	if (d.fields_dict.competencies && d.fields_dict.competencies.grid) {
		d.fields_dict.competencies.grid.df.data = current_doc.competencies || [];
		d.fields_dict.competencies.grid.refresh();
	}
	if (d.fields_dict.training_plan && d.fields_dict.training_plan.grid) {
		d.fields_dict.training_plan.grid.df.data = current_doc.training_plan || [];
		d.fields_dict.training_plan.grid.refresh();
	}

	recalculate_native_dialog_scores(d);
}

function fetch_employee_details(d, emp_id) {
	if (!emp_id) {
		d.set_value('employee_name', '');
		d.set_value('department', '');
		d.set_value('designation', '');
		d.set_value('date_of_joining', '');
		d.set_value('reporting_manager', '');
		d.set_value('reporting_manager_name', '');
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
			let data = r.message;
			d.set_value('employee_name', data.employee_name || '');
			d.set_value('department', data.department || '');
			d.set_value('designation', data.designation || '');
			d.set_value('date_of_joining', data.date_of_joining || '');
			d.set_value('reporting_manager', data.reports_to || '');
			if (data.reports_to) {
				frappe.db.get_value('Employee', data.reports_to, 'employee_name').then(m => {
					if (m && m.message) {
						d.set_value('reporting_manager_name', m.message.employee_name || '');
					}
				});
			} else {
				d.set_value('reporting_manager_name', '');
			}
		}
	});
}

function attach_grid_calculation_triggers(d, read_only) {
	let recalc = frappe.utils.debounce(() => {
		recalculate_native_dialog_scores(d);
	}, 100);

	d.$wrapper.off('click.g2_rating').on('click.g2_rating', '.rating svg', function(e) {
		if (read_only) return;
		e.preventDefault();
		e.stopPropagation();

		let $svg = $(this);
		let star_val = parseInt($svg.attr('data-rating')) || 1;
		let $col = $svg.closest('.grid-static-col, .col');
		let $row = $svg.closest('.grid-row');
		let grid_row = $row.data('grid_row');
		if (!grid_row || !grid_row.doc) return;

		let fieldname = $col.data('df')?.fieldname || $col.attr('data-fieldname');
		if (!fieldname) {
			if ($col.find('[data-fieldname="self_rating"]').length || $col.hasClass('col-self_rating')) {
				fieldname = 'self_rating';
			} else if ($col.find('[data-fieldname="mgr_rating"]').length || $col.hasClass('col-mgr_rating')) {
				fieldname = 'mgr_rating';
			} else {
				let col_index = $col.index();
				if (grid_row.doc.key_objective !== undefined) {
					fieldname = (col_index <= 3) ? 'self_rating' : 'mgr_rating';
				} else {
					fieldname = (col_index <= 2) ? 'self_rating' : 'mgr_rating';
				}
			}
		}

		if (fieldname) {
			let frac = parseFloat((star_val / 5.0).toFixed(2));
			grid_row.doc[fieldname] = frac;

			if (grid_row.columns && grid_row.columns[fieldname]?.field) {
				grid_row.columns[fieldname].field.set_value(frac);
			}

			$col.find('.rating svg').each(function(i) {
				let filled = (i + 1) <= star_val;
				$(this).find('.left-half, .right-half').toggleClass('star-click', filled);
			});

			recalculate_native_dialog_scores(d);
		}
	});

	if (d.fields_dict.objectives && d.fields_dict.objectives.grid) {
		d.fields_dict.objectives.grid.wrapper.off('change.g2 input.g2').on('change.g2 input.g2', 'input, select', recalc);
		d.fields_dict.objectives.df.on_add_row = recalc;
	}
	if (d.fields_dict.competencies && d.fields_dict.competencies.grid) {
		d.fields_dict.competencies.grid.wrapper.off('change.g2 input.g2').on('change.g2 input.g2', 'input, select', recalc);
		d.fields_dict.competencies.df.on_add_row = recalc;
	}

	$(document).off('change.g2_row_form input.g2_row_form click.g2_row_form')
		.on('change.g2_row_form input.g2_row_form click.g2_row_form', '.form-in-grid input, .form-in-grid select, .form-in-grid .rating svg', function() {
			setTimeout(recalc, 100);
		});
}


	function update_dialog_badges(d, current_doc) {
		if (!d.fields_dict.sec_summary) return;
		let $wrapper = d.fields_dict.sec_summary.wrapper;

		let score = current_doc.overall_score || 0;
		let rating = current_doc.overall_performance_rating || 'Not Rated';

		let color = 'secondary';
		if (score >= 4.5) color = 'success';
		else if (score >= 3.5) color = 'primary';
		else if (score >= 2.8) color = 'warning';
		else if (score > 0) color = 'danger';

		let badge_html = `
			<div class="g2-score-badge" style="position: absolute; right: 15px; top: 10px; z-index: 99;">
				<span class="badge badge-pill badge-${color} px-3 py-1 text-white" style="font-size: 14px; font-weight: 600; box-shadow: 0 2px 4px rgba(0,0,0,0.1); background-color: var(--${color}-500, ${color});">
					Score: ${score.toFixed(2)} &nbsp;|&nbsp; ${rating}
				</span>
			</div>
		`;
        
        $wrapper.css('position', 'relative');
		let $existing = $wrapper.find('.g2-score-badge');
		if ($existing.length) {
			$existing.replaceWith(badge_html);
		} else {
			$wrapper.prepend(badge_html);
		}
	}

function recalculate_native_dialog_scores(d) {
	let objectives = (d.fields_dict.objectives && d.fields_dict.objectives.grid) ?
		d.fields_dict.objectives.grid.get_data() : (d.fields_dict.objectives?.df?.data || []);
	let competencies = (d.fields_dict.competencies && d.fields_dict.competencies.grid) ?
		d.fields_dict.competencies.grid.get_data() : (d.fields_dict.competencies?.df?.data || []);

	let total_weight = 0;
	let total_obj_score = 0;

	(objectives || []).forEach(row => {
		let weight = parseFloat(row.weightage) || 0;
		total_weight += weight;

		let rate = parseFloat(row.mgr_rating) || parseFloat(row.self_rating) || 0;
		if (rate > 0 && rate <= 1.0) rate = rate * 5.0;

		row.weighted_score = parseFloat(((weight / 100.0) * rate).toFixed(2));
		total_obj_score += row.weighted_score;
	});

	let comp_ratings = [];
	(competencies || []).forEach(row => {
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

	d.set_value('total_weight', total_weight);
	d.set_value('total_weighted_objective_score', total_obj_score.toFixed(2));
	d.set_value('average_competency_score', avg_comp.toFixed(2));
	d.set_value('overall_score', overall.toFixed(2));
	d.set_value('overall_performance_rating', ratingLabel);

	if (d.fields_dict.objectives?.grid?.grid_rows) {
		d.fields_dict.objectives.grid.grid_rows.forEach(gr => {
			if (gr.doc && gr.columns?.weighted_score) {
				gr.columns.weighted_score.static_area.text(gr.doc.weighted_score || 0);
			}
		});
	}
}

function save_frappe_dialog_data(d, current_doc, listview) {
	let form_values = d.get_values();
	if (!form_values) return;

	Object.assign(current_doc, form_values);

	let obj_data = (d.fields_dict.objectives && d.fields_dict.objectives.grid) ?
		d.fields_dict.objectives.grid.get_data() : (d.fields_dict.objectives.df.data || []);
	let comp_data = (d.fields_dict.competencies && d.fields_dict.competencies.grid) ?
		d.fields_dict.competencies.grid.get_data() : (d.fields_dict.competencies.df.data || []);
	let train_data = (d.fields_dict.training_plan && d.fields_dict.training_plan.grid) ?
		d.fields_dict.training_plan.grid.get_data() : (d.fields_dict.training_plan.df.data || []);

	current_doc.objectives = (obj_data || []).map(r => {
		let copy = Object.assign({}, r);
		if (copy.name && copy.name.length === 10 && !copy.creation) {
			delete copy.name;
		}
		return copy;
	});

	current_doc.competencies = (comp_data || []).map(r => {
		let copy = Object.assign({}, r);
		if (copy.name && copy.name.length === 10 && !copy.creation) {
			delete copy.name;
		}
		return copy;
	});

	current_doc.training_plan = (train_data || []).map(r => {
		let copy = Object.assign({}, r);
		if (copy.name && copy.name.length === 10 && !copy.creation) {
			delete copy.name;
		}
		return copy;
	});

	if (current_doc.total_weight && current_doc.total_weight !== 100) {
		frappe.msgprint({
			title: __('Weightage Notice'),
			indicator: 'orange',
			message: __('Total Objectives weight is {0}%. Standard guidelines recommend 100%.', [current_doc.total_weight])
		});
	}

	d.get_primary_btn().prop('disabled', true).text(__('Saving...'));

	frappe.call({
		method: 'g2_appraisal.api.appraisal.save_appraisal',
		args: { data: current_doc },
		callback: function(r) {
			d.get_primary_btn().prop('disabled', false).text(__('Save Changes'));
			if (!r.exc && r.message) {
				frappe.show_alert({
					message: __('Appraisal {0} saved successfully!', [r.message.name]),
					indicator: 'green'
				});
				d.hide();
				if (typeof listview === 'function') {
					listview();
				} else if (listview && listview.refresh) {
					listview.refresh();
				} else if (cur_list && cur_list.refresh) {
					cur_list.refresh();
				}
			}
		},
		error: function() {
			d.get_primary_btn().prop('disabled', false).text(__('Save Changes'));
		}
	});
}

// Global export
window.open_frappe_native_dialog = open_frappe_native_dialog;
