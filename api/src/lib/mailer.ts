import { Resend } from 'resend'
import { env } from './env.ts'

// Every email goes through here. Unless EMAIL_REDIRECT_TO is "off", it goes to that address instead.
// Tests replace `mailer.send`, so no email leaves your computer

export interface Mail {
  to: string
  subject: string
  html: string
  text: string
}

export class MailError extends Error {}

// Resend takes at most 100 emails in one batch
const BATCH_SIZE = 100

let resend: Resend | undefined

export const mailer = {
  // One batch call: Resend allows only a few calls per second
  async send(mails: Mail[]): Promise<string[]> {
    const { RESEND_API_KEY, EMAIL_FROM, EMAIL_REDIRECT_TO } = env

    if (!RESEND_API_KEY || !EMAIL_FROM || !EMAIL_REDIRECT_TO) {
      throw new MailError('Sending email is not set up on this server (RESEND_API_KEY, EMAIL_FROM, EMAIL_REDIRECT_TO)')
    }

    resend ??= new Resend(RESEND_API_KEY)
    const outgoing = mails.map((mail) => (EMAIL_REDIRECT_TO === 'off' ? mail : redirectMail(mail, EMAIL_REDIRECT_TO)))
    const ids: string[] = []

    for (let start = 0; start < outgoing.length; start += BATCH_SIZE) {
      const batch = outgoing.slice(start, start + BATCH_SIZE).map((mail) => ({ from: EMAIL_FROM, ...mail }))
      const { data, error } = await resend.batch.send(batch)

      if (error) throw new MailError(error.message)

      ids.push(...data.data.map((sent) => sent.id))
    }

    return ids
  },
}

// A line at the top says who would have got it
export function redirectMail(mail: Mail, address: string): Mail {
  const notice = `Test email, sent to you instead of: ${mail.to}`

  return {
    ...mail,
    to: address,
    html:
      '<p style="margin: 0 0 16px 0; padding: 8px; background: #fff3cd; font-family: Arial, sans-serif;">' +
      `${escapeHtml(notice)}</p>${mail.html}`,
    text: `${notice}\n\n${mail.text}`,
  }
}

export function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
