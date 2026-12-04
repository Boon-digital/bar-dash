import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { allDay, type HoursDay, type HoursException, type HoursOwner } from '@bardash/shared'
import { renderWithQueryClient } from '../../utils'
import { AvailabilityPage } from '@/features/availability/AvailabilityPage'
import { OpeningHours } from '@/features/opening-hours/OpeningHours'

const tuesday: HoursDay = { dayOfWeek: 1, startTime: '16:00', endTime: '01:00' }
const friday: HoursDay = { dayOfWeek: 4, startTime: '16:00', endTime: '02:00' }
// Far away, so this is never in the past. 24 December 2099 is a Thursday
const christmas: HoursException = {
  id: 'christmas-id',
  startDate: '2099-12-24',
  endDate: '2099-12-26',
  startTime: null,
  endTime: null,
  reason: 'Christmas',
}

const weekdays = [0, 1, 2, 3, 4, 5, 6]

// What the API has, and what we sent to it
let week: HoursDay[]
let exceptions: HoursException[]
let people: HoursOwner[]
let sent: { method: string; path: string; body?: unknown }[]

// A tiny version of the API
async function fakeApi(path: string, init?: RequestInit) {
  const method = init?.method ?? 'GET'

  if (method !== 'GET') {
    sent.push({ method, path, body: init?.body ? JSON.parse(init.body as string) : undefined })
  }

  if (method === 'DELETE') {
    exceptions = []

    return new Response(null, { status: 204 })
  }

  if (path === '/api/availability') return Response.json({ data: people })

  if (path.startsWith('/api/availability/')) return Response.json(sent.at(-1)?.body)

  if (path === '/api/opening-hours/week') {
    if (method === 'PUT') week = sent.at(-1)!.body as HoursDay[]

    return Response.json({ data: week })
  }

  if (path.startsWith('/api/opening-hours/exceptions')) {
    return Response.json(method === 'GET' ? { data: exceptions } : sent.at(-1)?.body)
  }

  return Response.json({ name: 'My bar', legalName: '', address: '', timezone: 'Europe/Amsterdam' })
}

beforeEach(() => {
  week = [tuesday, friday]
  exceptions = []
  people = [
    { id: 'bart-id', name: 'Bart', week: weekdays.map((dayOfWeek) => ({ dayOfWeek, ...allDay })), exceptions: [] },
    { id: 'lisa-id', name: 'Lisa', week: [friday], exceptions: [{ ...christmas, reason: 'holiday' }] },
  ]
  sent = []
  vi.stubGlobal('fetch', vi.fn(fakeApi))
})

const button = (name: string | RegExp) => screen.findByRole('button', { name })

async function pick(field: RegExp, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: field }))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

describe('the week of the bar', () => {
  it('shows the hours of every day', async () => {
    renderWithQueryClient(<OpeningHours />)

    expect(await button('My bar, Tuesday 16:00–01:00')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'My bar, Friday 16:00–02:00' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Closed$/ })).toHaveLength(5)
  })

  it('changes one day, and keeps the others', async () => {
    renderWithQueryClient(<OpeningHours />)
    await userEvent.click(await button('My bar, Friday 16:00–02:00'))

    await pick(/^Close/, '03:00 (next day)')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await button('My bar, Friday 16:00–03:00')).toBeInTheDocument()
    expect(sent).toEqual([
      { method: 'PUT', path: '/api/opening-hours/week', body: [tuesday, { ...friday, endTime: '03:00' }] },
    ])
  })

  it('opens a day that was closed, and starts with the hours of another day', async () => {
    renderWithQueryClient(<OpeningHours />)
    await userEvent.click(await button('My bar, Monday Closed'))

    await userEvent.click(screen.getByRole('switch'))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await button('My bar, Monday 16:00–01:00')).toBeInTheDocument()
  })

  it('closes a day', async () => {
    renderWithQueryClient(<OpeningHours />)
    await userEvent.click(await button('My bar, Friday 16:00–02:00'))

    await userEvent.click(screen.getByRole('switch'))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await button('My bar, Friday Closed')).toBeInTheDocument()
    expect(sent[0]!.body).toEqual([tuesday])
  })

  it('uses the hours for every day, also the closed ones', async () => {
    renderWithQueryClient(<OpeningHours />)
    await userEvent.click(await button('My bar, Friday 16:00–02:00'))

    await userEvent.click(screen.getByRole('checkbox', { name: 'Use these hours for every day' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await button('My bar, Monday 16:00–02:00')).toBeInTheDocument()
    expect(sent[0]!.body).toHaveLength(7)
  })

  it('does not save the same time twice', async () => {
    renderWithQueryClient(<OpeningHours />)
    await userEvent.click(await button('My bar, Friday 16:00–02:00'))

    await pick(/^Open/, '02:00')

    expect(screen.getByText('Pick two different times')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })
})

describe('the exceptions of the bar', () => {
  it('adds one', async () => {
    renderWithQueryClient(<OpeningHours />)
    expect(await screen.findByText(/^No exceptions yet/)).toBeInTheDocument()
    await userEvent.click(await button('Add exception'))

    expect(screen.getByRole('switch', { name: 'Closed' })).not.toBeChecked()
    await userEvent.type(screen.getByLabelText('Reason'), 'Party')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })
    expect(sent).toEqual([
      {
        method: 'POST',
        path: '/api/opening-hours/exceptions',
        body: { startDate: today, endDate: today, startTime: null, endTime: null, reason: 'Party' },
      },
    ])
  })

  it('changes one from closed to open', async () => {
    exceptions = [{ ...christmas, endDate: christmas.startDate }]
    renderWithQueryClient(<OpeningHours />)
    await userEvent.click(await button('My bar, Thu 24 Dec 2099 Closed'))

    expect(await screen.findByText('Normally: Closed')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch'))
    await pick(/^Close/, '23:00')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({
      method: 'PUT',
      path: '/api/opening-hours/exceptions/christmas-id',
      body: { startDate: '2099-12-24', startTime: '16:00', endTime: '23:00', reason: 'Christmas' },
    })
  })

  it('says which other exception is in the way', async () => {
    renderWithQueryClient(<OpeningHours />)
    await userEvent.click(await button('Add exception'))
    const clash = { error: { code: 'EXCEPTION_CLASH', message: 'For developers', details: christmas } }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(clash, { status: 409 })))

    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText('This does not go together with Thu 24 Dec 2099 – Sat 26 Dec 2099 · Closed · Christmas'),
    ).toBeInTheDocument()
  })

  it('asks before it removes one', async () => {
    exceptions = [christmas]
    renderWithQueryClient(<OpeningHours />)
    await userEvent.click(await button(/Thu 24 Dec.* Closed$/))
    await userEvent.click(await button('Remove'))
    const question = await screen.findByRole('alertdialog')
    expect(sent).toEqual([])

    await userEvent.click(within(question).getByRole('button', { name: 'Remove' }))

    expect(await screen.findByText(/^No exceptions yet/)).toBeInTheDocument()
    expect(sent).toEqual([{ method: 'DELETE', path: '/api/opening-hours/exceptions/christmas-id', body: undefined }])
  })
})

describe('the availability of the staff', () => {
  it('shows a row for everyone', async () => {
    renderWithQueryClient(<AvailabilityPage />)

    expect(await button('Lisa, Friday 16:00–02:00')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Bart, .* All day$/ })).toHaveLength(7)
    // Six days of the week and one exception
    expect(screen.getAllByRole('button', { name: /^Lisa, .* Unavailable$/ })).toHaveLength(7)
    expect(screen.getByText('Holiday')).toBeInTheDocument()
  })

  it('only shows the people you pick in the filter', async () => {
    renderWithQueryClient(<AvailabilityPage />)
    const rows = (name: string) => screen.queryAllByRole('button', { name: new RegExp(`^${name}, `) })

    // Lisa: seven days and one exception. The list stays open, so you can pick more people
    await userEvent.click(await button('Filter people: Everyone'))
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Lisa' }))
    await waitFor(() => expect(screen.queryByText('Bart', { selector: 'li > span' })).not.toBeInTheDocument())
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Bart' }))
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Lisa' }))
    await userEvent.keyboard('{Escape}')

    expect(await button('Filter people: Bart')).toBeInTheDocument()
    expect(rows('Bart')).toHaveLength(7)
    expect(rows('Lisa')).toHaveLength(0)

    // Everyone again
    await userEvent.click(screen.getByRole('button', { name: 'Filter people: Bart' }))
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Everyone' }))
    await userEvent.keyboard('{Escape}')

    expect(await button('Filter people: Everyone')).toBeInTheDocument()
    expect(rows('Bart')).toHaveLength(7)
    expect(rows('Lisa')).toHaveLength(8)
  })

  it('changes all day into certain hours, only for that person', async () => {
    renderWithQueryClient(<AvailabilityPage />)
    await userEvent.click(await button('Bart, Monday All day'))

    await userEvent.click(screen.getByRole('checkbox', { name: 'All day' }))
    await pick(/^Until/, '23:00')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({ method: 'PUT', path: '/api/availability/bart-id/week' })
    expect(sent[0]!.body).toHaveLength(7)
    expect(sent[0]!.body).toContainEqual({ dayOfWeek: 0, startTime: '16:00', endTime: '23:00' })
  })

  it('needs a person for a new exception, and takes the reason from a list', async () => {
    renderWithQueryClient(<AvailabilityPage />)
    await userEvent.click(await button('Add exception'))

    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Pick a person')
    expect(sent).toEqual([])

    await pick(/^Person/, 'Lisa')
    await pick(/^Reason/, 'Sick')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({
      method: 'POST',
      path: '/api/availability/lisa-id/exceptions',
      body: { startTime: null, endTime: null, reason: 'sick' },
    })
  })

  it('removes an exception of the right person', async () => {
    renderWithQueryClient(<AvailabilityPage />)
    await userEvent.click(await button(/^Lisa, Thu 24 Dec/))
    await userEvent.click(await button('Remove'))

    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({ method: 'DELETE', path: '/api/availability/lisa-id/exceptions/christmas-id' })
  })
})

it('shows the error when the opening hours cannot be loaded', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockImplementation(async () =>
        Response.json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } }, { status: 500 }),
      ),
  )

  renderWithQueryClient(<OpeningHours />)

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the opening hours')
})
