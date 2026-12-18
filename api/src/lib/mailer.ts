import { Resend } from 'resend'
import { env } from './env.ts'

// Every email the app sends goes through here, the same as in Miceflow. Two jobs:
// 1. The safety net: unless EMAIL_REDIRECT_TO is "off", every email goes to that one address instead of to the
//    staff. Not set at all? Then nothing is sent
// 2. Talking to Resend. `mailer.send` is the only call to the outside, so a test can replace it (vi.spyOn)
//    and no email ever leaves your computer

export interface Mail {
  to: string
  subject: string
  html: string
  // The same without HTML, for email apps that only show text
  text: string
}

// Sending failed, or is not set up on this server. The message says why: it goes into the email log
export class MailError extends Error {}

// Resend takes at most 100 emails in one batch
const BATCH_SIZE = 100

let resend: Resend | undefined

export const mailer = {
  // All emails in one go, as a batch: Resend allows only a few calls per second, and publishing a week can mean
  // fifteen emails. Gives back the id Resend gave each email, in the same order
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

// Sends the email to `address` only. A line at the top says who would have got it, so you can check that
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

// Text in HTML: < > & " ' become entities, so a name like "<b>" shows as text and can never become HTML
export function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
