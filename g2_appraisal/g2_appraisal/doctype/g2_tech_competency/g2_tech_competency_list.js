// Copyright (c) 2026, ridha and contributors
// For license information, please see license.txt

frappe.listview_settings['G2 Tech Competency'] = {
	hide_name_column: true,

	add_fields: [
		"name",
		"competency_name",
		"description",
		"is_active"
	],

	get_indicator: function(doc) {
		if (doc.is_active) {
			return [__("Active"), "green", "is_active,=,1"];
		} else {
			return [__("Inactive"), "gray", "is_active,=,0"];
		}
	},

	button: {
		show: function(doc) {
			return true;
		},
		get_label: function(doc) {
			return __('View');
		},
		get_description: function(doc) {
			return __('View Competency');
		},
		action: function(doc) {
			frappe.set_route('Form', 'G2 Tech Competency', doc.name);
		}
	},

	primary_action: function() {
		frappe.new_doc('G2 Tech Competency');
	},

	onload: function(listview) {
		listview.page.set_primary_action(__('Add G2 Tech Competency'), function() {
			frappe.new_doc('G2 Tech Competency');
		}, 'add');
	},

	refresh: function(listview) {
		listview.page.set_primary_action(__('Add G2 Tech Competency'), function() {
			frappe.new_doc('G2 Tech Competency');
		}, 'add');

		listview.$result.find('.list-row-like, .list-row-comment-count, .list-row-activity, .list-row-like-count, .like-action').remove();
		listview.page.wrapper.find('.list-liked-by-me, .list-count').remove();

		let $headerCols = listview.$result.find('.list-row-head .list-row-col');
		let $headerActionCol = $headerCols.filter(function() {
			return $(this).text().trim() === '';
		}).last();
		if ($headerActionCol.length) {
			$headerActionCol.addClass('g2-actions-header-col').html(
				`<span class="font-weight-bold text-muted">${__('Actions')}</span>`
			);
		}

		(listview.data || []).forEach(doc => {
			let $container = listview.$result.find(`.list-row-container[data-name="${doc.name}"]`);
			if (!$container.length) return;

			let $row = $container.find('.list-row');
			
			// Optional: Update the subject link if needed, but not strictly necessary if standard routing works.
			
			let $btnCol = $row.find('.list-row-col .btn-action').parent();
			if (!$btnCol.length) {
				$btnCol = $row.find('.g2-actions-col');
			}

			if ($btnCol.length) {
				$btnCol.empty().addClass('g2-actions-col').html(`
					<div class="d-flex align-items-center" style="gap: 6px;">
						<button class="btn btn-default btn-xs btn-g2-view" data-name="${doc.name}" title="${__('View Competency')}">
							<i class="fa fa-eye mr-1"></i>${__('View')}
						</button>
						<button class="btn btn-primary btn-xs btn-g2-edit" data-name="${doc.name}" title="${__('Edit Competency')}">
							<i class="fa fa-pencil mr-1"></i>${__('Edit')}
						</button>
					</div>
				`);

				$btnCol.find('.btn-g2-view').off('click').on('click', function(e) {
					e.preventDefault();
					e.stopPropagation();
					frappe.set_route('Form', 'G2 Tech Competency', doc.name);
				});

				$btnCol.find('.btn-g2-edit').off('click').on('click', function(e) {
					e.preventDefault();
					e.stopPropagation();
					frappe.set_route('Form', 'G2 Tech Competency', doc.name);
				});
			}
		});
	}
};
