# Proposal: data science in Studio and the demos

Status: waiting for founder approval · 2026-12-05

## Objective
Make "it explains your numbers honestly" the reason people choose Studio. Every forecast is a model fitted to the
customer's own data, its accuracy is measured and shown, and every insight answers: what happened, why, and what to do.

## Where it stands today (honest)
- Forecast (`tuition-saas/lib/analytics.js`):
  - With 13+ months of data it uses a seasonal naive model with a growth factor.
  - Otherwise it uses Holt linear smoothing with fixed alpha = 0.5 and beta = 0.3.
  - Nothing is fitted to the customer's data, and accuracy is never measured.
  - The 80% band comes from in-sample errors, so it is likely too narrow.
- Anomalies (robust z-score with median and MAD), the "why profit moved" breakdown, and seasonality are real statistics, but simple ones.

## Plan
### M1: Fitted, backtested forecast (Studio)
- Candidate models:
  - seasonal naive;
  - simple and Holt exponential smoothing;
  - additive Holt-Winters when there are 24+ months;
  - damped trend.
- Fitting: parameters are fitted by minimising one-step squared error (grid search, then golden-section refinement). Pure JS, no new dependency.
- Choosing a model: rolling-origin backtest on the last 6 months (refit at each origin). The model with the lowest MASE wins, and it must beat seasonal naive, or we show seasonal naive.
- Range: an 80% interval built from the backtest errors at each horizon (empirical quantiles), not from an in-sample sd.
- In the UI, a "How this forecast works" panel shows:
  - which model was chosen and why;
  - its typical error ("usually within ±RM X, or Y%");
  - how many months it learned from;
  - a "not enough history" state under 6 months.
- Tests: unit tests on synthetic series with known parameters.

### M2: Insights that explain and advise
- Each insight answers what happened, why (the drivers, with numbers), how sure we are, and what to try.
- New analyses:
  - price-volume-mix split of sales changes;
  - cost-ratio drift (for example, ingredients as a % of sales);
  - customer concentration risk;
  - days-to-pay trend;
  - cash runway under the forecast's low case.
- Every insight shows its evidence (a mini chart), and you can dismiss it with "helpful / not helpful", which tunes the thresholds.

### M3: Demo admins (Serambi, Garing, Pusat Cerdik)
- Each admin gets an "Insights" tab using the same honest approach:
  - café: best-sellers by hour and day, and basket pairs;
  - fast food: branch comparison and promotion uplift against a baseline;
  - tuition: retention and churn risk, and class fill.
- One shared module (`demos/_shared/insights.js`) so nothing is duplicated.

## Risks
- Short histories: most SMEs have under 24 months. We fall back openly to simpler models.
- Speed: grid search per business takes milliseconds in JS, so no risk.

## Alternatives
- Python, statsmodels or Prophet as a separate service: more models, but adds hosting and cost. Revisit later.

## Acceptance
- The forecast panel names the model and its backtested error.
- A synthetic test recovers the true alpha within ±0.1.
- Every insight has why, evidence and advice in EN and BM.

## Order
M1 → M2 → M3. M1 is the honesty fix and the selling point.
