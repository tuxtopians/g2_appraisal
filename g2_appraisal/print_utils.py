from g2_appraisal.g2_appraisal.doctype.g2_tech_appraisal.g2_tech_appraisal import get_star_score


def rating_stars(val):
	"""Format a Frappe Rating value as stars plus a 1-5 score for print templates."""
	score = get_star_score(val)
	if not score:
		return "-"
	filled = max(0, min(5, int(round(score))))
	stars = ("★" * filled) + ("☆" * (5 - filled))
	return f"{stars} {score:g}"
