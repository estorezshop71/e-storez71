export interface ResendConfig {
  apiKey: string;
  from: string;
}

export function getResendConfig(): ResendConfig | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    return null;
  }

  return { apiKey, from };
}

export async function sendViaResend(params: {
  config: ResendConfig;
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: params.config.from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    console.error("Resend gagal mengirim email:", response.status, errorText);
    return { ok: false, reason: "resend_error" };
  }

  return { ok: true };
}
