import { describe, expect, it } from 'vitest'
import { mailer, MailError, redirectMail } from '../../src/lib/mailer.ts'

const mail = { to: 'lisa@test.local', subject: 'Week 49', html: '<p>Hi Lisa</p>', text: 'Hi Lisa' }

describe('the safety net', () => {
  it('sends a test email to your own address, and says who would have got it', () => {
    const redirected = redirectMail(mail, 'me@test.local')

    expect(redirected.to).toBe('me@test.local')
    expect(redirected.subject).toBe('Week 49')
    expect(redirected.text).toBe('Test email, sent to you instead of: lisa@test.local\n\nHi Lisa')
    expect(redirected.html).toContain('instead of: lisa@test.local</p><p>Hi Lisa</p>')
  })

  it('sends nothing when email is not set up, and says so', async () => {
    // The test settings have no Resend key
    await expect(mailer.send([mail])).rejects.toThrow(MailError)
  })
})
