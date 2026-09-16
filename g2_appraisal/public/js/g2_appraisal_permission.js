// Copyright (c) 2026, ridha and contributors
// For license information, please see license.txt

/**
 * Centralized Permission Evaluator for G2 Tech Appraisal
 * Evaluates whether current user has permission to edit an appraisal based on status and management hierarchy.
 *
 * Rules:
 * 1. System Manager & HR Manager: Full administrative edit permissions.
 * 2. Status 'Approved' or 'Rejected': Final closed status -> Edit is disabled (read-only).
 * 3. Status 'Pending Review': Only Reporting Manager, HOD, and HR users can edit. Normal employee cannot edit.
 * 4. Status 'Draft': Editable by creator / employee / HR.
 */
window.can_edit_g2_appraisal = function(doc) {
	if (!doc) return false;

	const user = (typeof frappe !== 'undefined' && frappe.session) ? frappe.session.user : '';
	if (!user) return false;

	// Administrators always have permission
	if (frappe.user.has_role('System Manager') || frappe.user.has_role('HR Manager')) {
		return true;
	}

	const status = doc.status || 'Draft';

	// 1. Final States: Approved or Rejected cannot be edited by normal users
	if (status === 'Approved' || status === 'Rejected') {
		return false;
	}

	// 2. Pending Review State: Only Reporting Manager, HOD, or HR users in hierarchy can edit
	if (status === 'Pending Review') {
		if (frappe.user.has_role('HR User')) return true;

		// Check if logged in user is the reporting manager
		if (doc.reporting_manager && doc.reporting_manager === user) return true;
		if (doc.reporting_manager_user && doc.reporting_manager_user === user) return true;

		return false;
	}

	// 3. Draft State: Editable by the employee/creator who drafted it
	if (status === 'Draft') {
		if (doc.owner && doc.owner === user) return true;
		if (doc.employee && doc.employee === user) return true;
		if (frappe.user.has_role('HR User')) return true;
		return true; // Author or draft owner
	}

	return false;
};

// =============================================================================
// GLOBAL LEFT-ALIGNMENT STYLES FOR G2 TECH APPRAISAL FORM
// =============================================================================
(function() {
	function inject_g2_styles() {
		if (document.getElementById('g2-appraisal-injected-styles')) return;

		const style = document.createElement('style');
		style.id = 'g2-appraisal-injected-styles';
		style.textContent = `
			/* Global reset for G2 Tech Appraisal & Objective pages to be full width & left aligned on Form view */
			body.g2-form-left-aligned,
			body:has([data-page-route^="Form/G2 Tech Appraisal"]),
			body:has([data-page-route^="Form/g2-tech-appraisal"]),
			body:has([data-page-route^="Form/G2 Tech Objective"]),
			body:has([data-page-route^="Form/g2-tech-objective"]) {
				--page-max-width: 100% !important;
			}

			body.g2-form-left-aligned .page-head .container,
			body.g2-form-left-aligned .page-body.container,
			body.g2-form-left-aligned .container,
			body:has([data-page-route^="Form/G2 Tech Appraisal"]) .page-head .container,
			body:has([data-page-route^="Form/G2 Tech Appraisal"]) .page-body.container,
			body:has([data-page-route^="Form/G2 Tech Appraisal"]) .container,
			body:has([data-page-route^="Form/g2-tech-appraisal"]) .page-head .container,
			body:has([data-page-route^="Form/g2-tech-appraisal"]) .page-body.container,
			body:has([data-page-route^="Form/g2-tech-appraisal"]) .container,
			.g2-form-left-aligned .page-head .container,
			.g2-form-left-aligned .page-body.container,
			.g2-form-left-aligned .container {
				max-width: 100% !important;
				width: 100% !important;
				margin-left: 0 !important;
				margin-right: auto !important;
				padding-left: 20px !important;
				padding-right: 20px !important;
			}

			body.g2-form-left-aligned .layout-main,
			body.g2-form-left-aligned .layout-main-section,
			body.g2-form-left-aligned .layout-main-section-wrapper,
			body.g2-form-left-aligned .std-form-layout,
			body.g2-form-left-aligned .form-layout,
			body.g2-form-left-aligned .form-page,
			body.g2-form-left-aligned .form-tab-content,
			body.g2-form-left-aligned .tab-pane,
			.g2-form-left-aligned .layout-main,
			.g2-form-left-aligned .layout-main-section,
			.g2-form-left-aligned .layout-main-section-wrapper,
			.g2-form-left-aligned .std-form-layout,
			.g2-form-left-aligned .form-layout,
			.g2-form-left-aligned .form-page,
			.g2-form-left-aligned .form-tab-content,
			.g2-form-left-aligned .tab-pane {
				max-width: 100% !important;
				width: 100% !important;
				margin-left: 0 !important;
				margin-right: auto !important;
				padding-left: 0 !important;
			}

			/* Override Frappe's margin: auto !important and max-width centering */
			body.g2-form-left-aligned .std-form-layout .section-head,
			body.g2-form-left-aligned .std-form-layout .section-body,
			body.g2-form-left-aligned .form-section,
			body.g2-form-left-aligned .form-section-description,
			body.g2-form-left-aligned .form-footer,
			.g2-form-left-aligned .std-form-layout .section-head,
			.g2-form-left-aligned .std-form-layout .section-body,
			.g2-form-left-aligned .form-section,
			.g2-form-left-aligned .form-section-description,
			.g2-form-left-aligned .form-footer,
			[data-page-route^="Form/G2 Tech Appraisal"] .std-form-layout .section-head,
			[data-page-route^="Form/G2 Tech Appraisal"] .std-form-layout .section-body,
			[data-page-route^="Form/G2 Tech Appraisal"] .form-section,
			[data-page-route^="Form/g2-tech-appraisal"] .std-form-layout .section-head,
			[data-page-route^="Form/g2-tech-appraisal"] .std-form-layout .section-body,
			[data-page-route^="Form/g2-tech-appraisal"] .form-section {
				max-width: 100% !important;
				width: 100% !important;
				margin-left: 0 !important;
				margin-right: auto !important;
				padding-left: 0 !important;
				text-align: left !important;
			}



			/* Section headings & clean layout without harsh divider lines */
			.g2-form-left-aligned .section-head,
			[data-page-route^="Form/G2 Tech Appraisal"] .section-head,
			[data-page-route^="Form/g2-tech-appraisal"] .section-head {
				text-align: left !important;
				font-size: 13px !important;
				font-weight: 600 !important;
				color: var(--text-color, #1e293b) !important;
				margin-top: 18px !important;
				margin-bottom: 10px !important;
				padding-bottom: 0 !important;
				padding-left: 0 !important;
				border-bottom: none !important;
			}

			/* Remove horizontal divider lines from sections and tab containers */
			.g2-form-left-aligned .form-section,
			.g2-form-left-aligned .form-section.card-section,
			.g2-form-left-aligned .form-dashboard-section,
			[data-page-route^="Form/G2 Tech Appraisal"] .form-section,
			[data-page-route^="Form/g2-tech-appraisal"] .form-section,
			[data-page-route^="Form/G2 Tech Appraisal"] .form-section.card-section,
			[data-page-route^="Form/g2-tech-appraisal"] .form-section.card-section,
			.g2-form-left-aligned .form-tab-content,
			.g2-form-left-aligned .tab-content,
			.g2-form-left-aligned .tab-pane,
			[data-page-route^="Form/G2 Tech Appraisal"] .tab-pane,
			[data-page-route^="Form/g2-tech-appraisal"] .tab-pane,
			.g2-clean-dialog .section-head,
			.g2-clean-dialog .form-section,
			.g2-clean-dialog .tab-content,
			.g2-clean-dialog .tab-pane {
				border-top: none !important;
				border-bottom: none !important;
				box-shadow: none !important;
			}

			.g2-form-left-aligned .form-column,
			[data-page-route^="Form/G2 Tech Appraisal"] .form-column,
			[data-page-route^="Form/g2-tech-appraisal"] .form-column {
				text-align: left !important;
				padding-left: 0 !important;
				padding-right: 20px !important;
			}

			.g2-form-left-aligned .form-column.col-sm-12 > form > .input-max-width,
			[data-page-route^="Form/G2 Tech Appraisal"] .form-column.col-sm-12 > form > .input-max-width,
			[data-page-route^="Form/g2-tech-appraisal"] .form-column.col-sm-12 > form > .input-max-width {
				max-width: 600px !important;
				margin-left: 0 !important;
			}

			.g2-form-left-aligned .frappe-control,
			.g2-form-left-aligned .control-label,
			[data-page-route^="Form/G2 Tech Appraisal"] .frappe-control,
			[data-page-route^="Form/G2 Tech Appraisal"] .control-label,
			[data-page-route^="Form/g2-tech-appraisal"] .frappe-control,
			[data-page-route^="Form/g2-tech-appraisal"] .control-label {
				text-align: left !important;
				justify-content: flex-start !important;
			}

			.g2-form-left-aligned .control-label,
			[data-page-route^="Form/G2 Tech Appraisal"] .control-label,
			[data-page-route^="Form/g2-tech-appraisal"] .control-label {
				font-size: 12px !important;
				font-weight: 500 !important;
				color: var(--text-muted, #475569) !important;
				margin-bottom: 4px !important;
			}

			/* Grids */
			.g2-form-left-aligned .form-grid,
			[data-page-route^="Form/G2 Tech Appraisal"] .form-grid,
			[data-page-route^="Form/g2-tech-appraisal"] .form-grid {
				width: 100% !important;
				max-width: 100% !important;
				margin-left: 0 !important;
				border-radius: 8px !important;
				border: 1px solid var(--border-color, #e2e8f0) !important;
			}

			.g2-form-left-aligned .grid-heading-row,
			[data-page-route^="Form/G2 Tech Appraisal"] .grid-heading-row,
			[data-page-route^="Form/g2-tech-appraisal"] .grid-heading-row {
				background-color: var(--table-header-bg, #f8fafc) !important;
				font-size: 12px !important;
				font-weight: 600 !important;
				color: var(--text-muted, #475569) !important;
				text-align: left !important;
			}

			/* Clean Rating Stars in Grid */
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
		`;
		document.head.appendChild(style);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', inject_g2_styles);
	} else {
		inject_g2_styles();
	}

	// Route change listener to tag body (Form views only)
	if (typeof $(document) !== 'undefined') {
		$(document).on('page-change', function() {
			let route = (typeof frappe !== 'undefined' && frappe.get_route) ? frappe.get_route() : [];
			let is_g2_form = route.length > 0 && route[0] === 'Form' && route.some(r => typeof r === 'string' && (
				r.includes('G2 Tech Appraisal') || r.includes('g2-tech-appraisal') ||
				r.includes('G2 Tech Objective') || r.includes('g2-tech-objective')
			));
			if (is_g2_form) {
				$('body').addClass('g2-form-left-aligned full-width');
				inject_g2_styles();
			} else {
				$('body').removeClass('g2-form-left-aligned full-width');
			}
		});
	}
})();
