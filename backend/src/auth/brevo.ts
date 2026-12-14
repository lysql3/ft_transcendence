export const emailOtpPeriodMinutes = 5;

export function createBrevoOtpSender(env: NodeJS.ProcessEnv) {
  const apiKey = env.BREVO_API_KEY?.trim();
  const senderEmail = env.BREVO_SENDER_EMAIL?.trim();
  const senderName = env.BREVO_SENDER_NAME?.trim() || 'ft_transcendence';

  if (!apiKey || !senderEmail) return undefined;

  return async (recipient: string, code: string): Promise<void> => {
    if (apiKey.startsWith('xsmtpsib-')) {
      throw new Error(
        'BREVO_API_KEY contains an SMTP key. Use an API key from Brevo’s API Keys & MCP settings.',
      );
    }

    let response: Response;
    try {
      response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { email: senderEmail, name: senderName },
          to: [{ email: recipient }],
          subject: 'Your ft_transcendence sign-in code',
          textContent:
            `Your sign-in code is ${code}. It expires in ${emailOtpPeriodMinutes} minutes.\n\n` +
            'You can ignore this email if you did not request it.',
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
      });
    } catch {
      throw new Error('Could not reach the Brevo transactional email API');
    }

    if (!response.ok) {
      throw new Error(
        `Brevo rejected the transactional email (HTTP ${response.status})`,
      );
    }
  };
}
