# Product Metrics — TokenTrim by Meterline

## North Star Metric
**Weekly High-Savings Reports Saved (`>$1,000/month` identified savings with verified email capture).**

**Why this metric (and not DAU):** Teams audit their LLM API costs a few times a year—after a pricing change, a model release, or an invoice spike—so Daily Active Users (DAU) is the wrong metric for a diagnostic lead-generation tool. What creates real value for both the user and Meterline is a completed, credible calculation that uncovers meaningful waste (`>$1,000/month`) and leads the user to save and share the report.

## Three Input Metrics That Drive It
1. **Analyzer Completion Rate (`%` of `/analyze` visitors who submit confirmed workloads):** Measures whether plain-English AI intake + manual entry removes friction without overwhelming users on token counts.
2. **Post-Result Email Capture Rate (`%` of completed analyses where the user saves/emails the report):** Measures user trust in the deterministic numbers; skeptical engineers only enter an email if the model tiers and assumptions look credible.
3. **Share & Referral Multiplier (`new `/analyze` sessions originating from `/report/[id]` links / total saved reports`):** Measures whether the privacy-safe public report and dynamic OG card work as an organic growth loop inside engineering teams and Slack channels.

## Initial Analytics Instrumentation
Instrument five lightweight, privacy-safe server/client events (storing no raw prompts or emails in analytics):
1. `intake_submitted` (`mode`: `"ai" | "manual"`, `char_count`, `status`: `"ok" | "fallback"`)
2. `analysis_completed` (`workload_count`, `baseline_band`, `savings_band`, `has_over_1k_savings`)
3. `report_saved` (`public_slug`, `source`: `"link_only" | "email_lead"`)
4. `price_alert_joined` (`models_count` — for `<$50/mo` honest low-savings users)
5. `public_report_viewed` (`is_new_visitor`: boolean)

## Direction-Changing Threshold
If after **200 completed analyses** our **Post-Result Email Capture Rate is below 8%** *or* **Call-Booked Rate among `>$1,000/mo` reports is below 5%**, we would pivot away from a standalone web calculator toward an **automated read-only OpenAI/Anthropic usage CSV & billing-key audit CLI/GitHub Action**, because manual token estimation would be failing to build CFO-grade confidence.

