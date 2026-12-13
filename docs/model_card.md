# SmartKhata Late-Payment Risk Model Card

## 1. Purpose & Intended Use
- **Goal:** Provide an advisory late-payment risk signal (`low`, `medium`, `high`, or `unknown`) on each customer's ledger page to help shopkeepers prioritize polite follow-ups.
- **Advisory Only:** Scores are statistical estimates—never automated credit denials or binding decisions.

## 2. Training & Evaluation Data
- **Source:** Synthetic ledger history generated deterministically by `app/ml/make_synthetic.py` (`300` synthetic customers over `18` months, `6,612` total labeled rows after right-censoring recent open credits).
- **Features Used (6 strictly behavioral/numeric features):**
  - `amount`, `prev_credits`, `prev_late_ratio`, `avg_days_to_repay`, `outstanding_before`, `amount_vs_avg`
- **Chronological Split:** Strict 80/20 time-based split (`5,304` training rows, `1,308` test rows) so future transactions never leak into training.

## 3. Model Comparison (Measured Test-Set Results)
Measured from `app/ml/model_report.json`:

| Model | Accuracy | Precision (Late) | Recall (Late) | ROC-AUC | Confusion Matrix `[[TN, FP], [FN, TP]]` |
| --- | ---: | ---: | ---: | ---: | --- |
| `baseline_majority` | 0.7959 | 0.7959 | 1.0000 | 0.5000 | `[[0, 267], [0, 1041]]` |
| `logistic_regression` | 0.8754 | 0.9803 | 0.8607 | 0.9521 | `[[249, 18], [145, 896]]` |
| **`random_forest` (selected)** | **0.9029** | **0.9780** | **0.8982** | **0.9627** | **`[[246, 21], [106, 935]]`** |
| `gradient_boosting` | 0.9060 | 0.9627 | 0.9174 | 0.9606 | `[[230, 37], [86, 955]]` |

- **ROC-AUC Improvement over Baseline:** `+0.463` (`0.9627` vs `0.5000`).

## 4. Limitations
- **Synthetic Training Caveat:** Current weights were trained on simulated udhaar behavior and should be re-calibrated once real shop history is collected via `scripts/export_training_rows.py`.
- **Minimum History Threshold (`MIN_CREDITS = 3`):** Customers with fewer than `3` prior credits receive `"unknown"` instead of a guess.
- **Seasonal & Local Shifts:** Festival-season spikes, harvest cycles, or shop-specific changes in `late_days` can shift repayment timing relative to training assumptions.

## 5. Ethics & Privacy
- **No Personal/Demographic Attributes:** Names, phone numbers, gender, caste, and neighborhood/area are never included in feature vectors or model inputs.
- **Human Judgement Required:** Shopkeepers retain full decision-making authority over credit limits and reminder timing.
- **Right to Delete:** Shops can soft-delete customer records at any time, and reminder messaging requires explicit customer opt-in consent.
