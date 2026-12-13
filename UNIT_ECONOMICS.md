# Unit Economics — TokenTrim by Meterline

## Value of a Converted Customer (LTV Assumptions)
Meterline sells **committed-use LLM API capacity at a discount** plus a **complexity-routing gateway**. Because TokenTrim intentionally surfaces Meterline prominently only when a team shows **>\$1,000/month** in savings potential, qualified leads represent engineering teams spending roughly **\$5,000–\$25,000/month** on LLM APIs.

- **Average qualified customer gross LLM spend:** **\$10,000/month** (\$120,000/year).
- **Meterline take rate / net spread:** Assume Meterline buys committed provider capacity at a ~30% wholesale discount, passes **20%** savings to the customer, and retains a **10% gross spread** on routed/committed spend—or charges an equivalent **\$1,000/month** (\$12,000 ACV) platform + committed-capacity margin.
- **Gross Margin:** **80%** after gateway infrastructure, observability, and support overhead (assuming wholesale token costs are netted in the 10% spread, or ~\$9,600/year gross profit per customer; if modeled on gross billed pass-through revenue of \$96,000/yr at 10% spread minus 2% infra, net contribution margin is **\$7,680–\$9,600/year**). Using a conservative **\$8,400/year** net contribution per customer:
- **Logo Retention & Lifetime:** Assume **24-month average lifetime** (4.2% monthly logo churn / net expansion from growing token volumes offsetting churn).
- **Estimated Customer Lifetime Value (LTV):**
  $$\text{LTV} = \$700/\text{month contribution} \times 24\text{ months} = \$16,800$$

## Customer Acquisition Cost (CAC) by GTM Channel
With zero paid ad spend in Phase 1, CAC consists of engineering/founder content time, transactional email/hosting infra, and sales-assisted onboarding time:
1. **Show HN / Reddit / Community Organic:** ~12 hours of founder/engineer writing + infra (~$\$1,200$ implied effort) yielding ~150 visits, 45 reports, and 1–2 customers → **Blended CAC $\approx$ \$600–\$1,000**.
2. **Newsletter / Teardown Shares (`/report/[id]` viral loop):** Near-zero marginal cost once live; assuming 4 hours/week content + SDR follow-up → **Blended CAC $\approx$ \$400–\$800**.
3. **Outbound Audit DMs (Founder-led):** 30 targeted outreach notes (5 hours) yielding ~5 calls and 1 customer → **Sales-time CAC $\approx$ \$750–\$1,500**.
4. **Blended Fully-Loaded CAC (including founder/AE call time):** **\$1,400 per closed customer**, yielding an **LTV : CAC ratio of $16,800 : $1,400 = 12 : 1$** and a **2-month CAC payback**.

## Funnel Conversion Math (`Report → Call → Customer`)
For TokenTrim to stay profitable per 1,000 qualified analyzer runs:
- **1,000 completed analyses** (infra cost: <\$5 in extraction LLM tokens + <\$20 hosting = **\$25 total**)
- **25% save report via email** → **250 leads**
- **30% of leads exceed `\$1,000/mo` savings** → **75 high-savings leads**
- **20% of high-savings leads book a Meterline call** → **15 calls booked** (1.5% report-to-call rate across all reports)
- **25% call-to-customer close rate** → **3.75 paying customers** (~0.375% overall report-to-customer rate)
- **Net contribution generated:** $3.75 \times \$8,400/\text{yr} = \$31,500$ first-year contribution against ~\$5,250 in sales/onboarding effort (**~6x return**).

## Path to \$1M ARR in 18 Months
At an average **\$12,000 ACV** (\$1,000/month net revenue to Meterline):
$$\text{Customers needed} = \frac{\$1,000,000}{\$12,000} \approx 84\text{ active customers}$$

Working backward through the funnel over 18 months (~5 new customers/month average, scaling from 2/month in Q1 to 8/month by Q4):
- At **0.375% report-to-customer**, 84 customers require **~22,400 completed analyses** over 18 months (**~1,250/month**, or ~42 analyses/day)—or **~14,000 analyses** if higher-ACV Series B teams (\$20k+ ACV, needing only 50 customers) convert at **0.6%**.
- **What must be true:** (1) TokenTrim must reliably convert `>\$1k/mo` users into booked calls (`>=20%`) via credible, non-inflated math; (2) the shareable `/report/[id]` OG loop must generate at least **1.2x** organic referral traffic; and (3) Meterline's actual wholesale discount must sustain a $\ge 8\%$–$10\%$ net margin after routing overhead.

