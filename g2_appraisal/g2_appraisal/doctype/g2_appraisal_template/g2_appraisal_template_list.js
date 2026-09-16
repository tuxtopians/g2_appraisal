// Copyright (c) 2026, ridha and contributors
// For license information, please see license.txt

frappe.listview_settings['G2 Appraisal Template'] = {
	add_fields: [
		"name",
		"template_name",
		"designation",
		"department",
		"is_active",
		"total_weight"
	],

	has_indicator_for_draft: 0,

	get_indicator: function(doc) {
		if (doc.is_active) {
			return [__("Active"), "green", "is_active,=,1"];
		} else {
			return [__("Inactive"), "gray", "is_active,=,0"];
		}
	},

	// Reserve Action column via standard button hook
	button: {
		show: function(doc) {
			return true;
		},
		get_label: function(doc) {
			return __('View');
		},
		get_description: function(doc) {
			return __('View Template');
		},
		action: function(doc) {
			frappe.set_route('Form', 'G2 Appraisal Template', doc.name);
		}
	},

	// Primary Action: Open new full form page
	primary_action: function() {
		frappe.new_doc('G2 Appraisal Template');
	},

	onload: function(listview) {
		listview.page.set_primary_action(__('Add Template'), function() {
			frappe.new_doc('G2 Appraisal Template');
		}, 'add');
	},

	refresh: function(listview) {
		// Ensure Primary Action navigates to Form page directly
		listview.page.set_primary_action(__('Add Template'), function() {
			frappe.new_doc('G2 Appraisal Template');
		}, 'add');

		// 1. Remove heart/like, comment counts, and activities
		listview.$result.find('.list-row-like, .list-row-comment-count, .list-row-activity, .list-row-like-count, .like-action').remove();
		listview.page.wrapper.find('.list-liked-by-me, .list-count').remove();

		// 2. Set Header label for the Actions column
		let $headerCols = listview.$result.find('.list-row-head .list-row-col');
		let $headerActionCol = $headerCols.filter(function() {
			return $(this).text().trim() === '';
		}).last();
		if ($headerActionCol.length) {
			$headerActionCol.addClass('g2-actions-header-col').html(
				`<span class="font-weight-bold text-muted">${__('Actions')}</span>`
			);
		}

		// 3. Process each row: inject View and Edit buttons routing directly to Form
		(listview.data || []).forEach(doc => {
			let $container = listview.$result.find(`.list-row-container[data-name="${doc.name}"]`);
			if (!$container.length) return;

			let $row = $container.find('.list-row');
			let $link = $container.find('.list-subject a');

			// Ensure title link goes directly to Desk Form
			$link.attr('href', `/app/g2-appraisal-template/${encodeURIComponent(doc.name)}`);

			let $btnCol = $row.find('.list-row-col .btn-action').parent();
			if (!$btnCol.length) {
				$btnCol = $row.find('.g2-actions-col');
			}

			if ($btnCol.length) {
				$btnCol.empty().addClass('g2-actions-col').html(`
					<div class="d-flex align-items-center" style="gap: 6px;">
						<button class="btn btn-default btn-xs btn-g2-view" data-name="${doc.name}" title="${__('View Template')}">
							<i class="fa fa-eye mr-1"></i>${__('View')}
						</button>
						<button class="btn btn-primary btn-xs btn-g2-edit" data-name="${doc.name}" title="${__('Edit Template')}">
							<i class="fa fa-pencil mr-1"></i>${__('Edit')}
						</button>
					</div>
				`);

				$btnCol.find('.btn-g2-view').off('click').on('click', function(e) {
					e.preventDefault();
					e.stopPropagation();
					frappe.set_route('Form', 'G2 Appraisal Template', doc.name);
				});

				$btnCol.find('.btn-g2-edit').off('click').on('click', function(e) {
					e.preventDefault();
					e.stopPropagation();
					frappe.set_route('Form', 'G2 Appraisal Template', doc.name);
				});
			}
		});
	}
};
