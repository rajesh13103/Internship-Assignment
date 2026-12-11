import { Resend } from "resend";
import { formatPreciseCurrency } from "@/lib/utils";

export interface ReportEmailParams {
  toEmail: string;
  reportUrl: string;
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  reductionPct: number;
}

export type EmailSendResult =
  | { status: "sent"; messageId: string }
  | { status: "skipped"; reason: string }
  | { status: "failed"; error: string };

export interface EmailSender {
  sendReportReady(params: ReportEmailParams): Promise<EmailSendResult>;
}

export function buildReportEmailHtml(params: ReportEmailParams): string {
  const current = formatPreciseCurrency(params.currentMonthlyUsd);
  const optimized = formatPreciseCurrency(params.optimizedMonthlyUsd);
  const monthly = formatPreciseCurrency(params.monthlySavingsUsd);
  const annual = formatPreciseCurrency(params.annualSavingsUsd);
  const pct = params.reductionPct.toFixed(1);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your TokenTrim AI Cost Optimization Report</title>
</head>
<body style="margin:0;padding:24px;background-color:#070B14;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#F8FAFC;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background-color:#0D1424;border:1px solid #1E293B;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="padding:28px 28px 16px 28px;border-bottom:1px solid #1E293B;">
        <div style="font-size:12px;font-weight:600;color:#2DD4BF;letter-spacing:0.06em;text-transform:uppercase;">TokenTrim by Meterline</div>
        <h1 style="margin:8px 0 0 0;font-size:22px;line-height:1.3;color:#F8FAFC;">Your AI Cost Optimization Report is Ready</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#CBD5E1;">
          Here is your deterministic LLM cost optimization summary. Your full breakdown, model alternatives, and sequential lever chart are saved at your shareable link below.
        </p>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:24px;background-color:#070B14;border:1px solid #1E293B;border-radius:12px;">
          <tr>
            <td style="padding:16px;border-bottom:1px solid #1E293B;">
              <div style="font-size:11px;color:#94A3B8;text-transform:uppercase;">Estimated Monthly Savings</div>
              <div style="font-size:26px;font-weight:700;color:#22D3EE;margin-top:4px;">${monthly}/mo <span style="font-size:14px;color:#2DD4BF;">(-${pct}%)</span></div>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 16px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:13px;color:#94A3B8;">Current Monthly Spend:</td>
                  <td align="right" style="font-size:13px;font-weight:600;color:#F8FAFC;">${current}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#94A3B8;padding-top:6px;">Optimized Monthly Spend:</td>
                  <td align="right" style="font-size:13px;font-weight:600;color:#2DD4BF;padding-top:6px;">${optimized}</td>
                </tr>
                <tr>
                  <td style="font-size:13px;color:#94A3B8;padding-top:6px;">Projected Annual Savings:</td>
                  <td align="right" style="font-size:13px;font-weight:600;color:#34D399;padding-top:6px;">${annual}/yr</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <div style="text-align:center;margin:24px 0;">
          <a href="${params.reportUrl}" style="display:inline-block;background-color:#14B8A6;color:#020617;font-weight:700;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:10px;">
            View Full Saved Report
          </a>
        </div>

        <p style="margin:20px 0 0 0;font-size:12px;line-height:1.5;color:#64748B;">
          Privacy note: Public report URLs strip your email address and company name so you can share savings figures safely with your team.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function createResendEmailSender(): EmailSender {
  return {
    async sendReportReady(params) {
      const apiKey = process.env.RESEND_API_KEY?.trim();
      const fromEmail =
        process.env.RESEND_FROM_EMAIL?.trim() ||
        "TokenTrim by Meterline <onboarding@resend.dev>";

      if (!apiKey) {
        return {
          status: "skipped",
          reason: "RESEND_API_KEY is not configured.",
        };
      }

      try {
        const resend = new Resend(apiKey);
        const { data, error } = await resend.emails.send({
          from: fromEmail,
          to: [params.toEmail],
          subject: `Your TokenTrim AI Cost Report — Save ${formatPreciseCurrency(params.monthlySavingsUsd)}/mo`,
          html: buildReportEmailHtml(params),
        });

        if (error || !data?.id) {
          return {
            status: "failed",
            error: error?.message ?? "Resend delivery rejected.",
          };
        }

        return { status: "sent", messageId: data.id };
      } catch (err: unknown) {
        return {
          status: "failed",
          error: err instanceof Error ? err.message : "Unknown Resend error.",
        };
      }
    },
  };
}

let activeEmailSender: EmailSender = createResendEmailSender();

export function getEmailSender(): EmailSender {
  return activeEmailSender;
}

export function setEmailSenderForTests(sender: EmailSender): void {
  activeEmailSender = sender;
}

