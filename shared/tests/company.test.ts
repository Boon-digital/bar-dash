import { describe, expect, it } from 'vitest'
import { companySchema } from '../src/company.ts'

const details = { name: 'De Gouden Bal', legalName: '', address: '', timezone: 'Europe/Amsterdam' }

describe('companySchema', () => {
  it('lets the legal name and the address be empty', () => {
    expect(companySchema.parse(details)).toEqual(details)
  })

  it('removes the spaces around a text', () => {
    expect(companySchema.parse({ ...details, name: ' De Gouden Bal ' }).name).toBe('De Gouden Bal')
  })

  it('needs a name', () => {
    expect(companySchema.safeParse({ ...details, name: '  ' }).success).toBe(false)
  })

  it('only takes a timezone that exists', () => {
    expect(companySchema.safeParse({ ...details, timezone: 'America/New_York' }).success).toBe(true)
    expect(companySchema.safeParse({ ...details, timezone: 'Europe/Utrecht' }).success).toBe(false)
    expect(companySchema.safeParse({ ...details, timezone: '' }).success).toBe(false)
  })
})
