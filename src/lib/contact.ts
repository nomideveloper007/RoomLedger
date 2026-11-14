/**
 * Contact form delivery.
 *
 * There is no email service wired into this project yet. The form posts JSON to
 * VITE_CONTACT_ENDPOINT when it is configured (Formspree, a serverless function,
 * Resend via an API route, etc). When it is not configured the UI says so plainly
 * instead of pretending the message was sent.
 */

export const SUPPORT_EMAIL = (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) || 'support@roomledger.app';

const CONTACT_ENDPOINT = (import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined) || '';

export const isContactEndpointConfigured = Boolean(CONTACT_ENDPOINT);

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export type ContactResult =
  | { status: 'sent' }
  | { status: 'not-configured' }
  | { status: 'error'; message: string };

export async function submitContactForm(payload: ContactPayload): Promise<ContactResult> {
  if (!isContactEndpointConfigured) return { status: 'not-configured' };

  try {
    const response = await fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...payload,
        source: 'roomledger-web',
        submittedAt: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      return { status: 'error', message: `The message could not be delivered (status ${response.status}).` };
    }

    return { status: 'sent' };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Network error while sending the message.',
    };
  }
}

export function buildMailtoLink(payload: ContactPayload): string {
  const subject = encodeURIComponent(payload.subject || 'RoomLedger support request');
  const body = encodeURIComponent(`${payload.message}\n\n— ${payload.name} (${payload.email})`);
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
}
