export interface ContactMessage {
  name: string
  /** The visitor's company; empty when none was given. */
  company: string
  email: string
  phone: string
  country: string
  service: string
  message: string
}

/** Emails an enquiry from the Contact page to EMS. Rejects unless the server confirms that it was sent. */
export async function sendContactMessage(payload: ContactMessage): Promise<void> {
  const response = await fetch('/api/send-contact', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  })
  const result: unknown = await response.json().catch(() => null)
  if (!response.ok || !result || typeof result !== 'object' || !('success' in result) || result.success !== true) {
    throw new Error('The message could not be sent.')
  }
}
