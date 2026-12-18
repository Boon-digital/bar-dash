import { useState } from 'react'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { HoursOwner, Shift, ShiftInput, User } from '@bardash/shared'
import { renderWithQueryClient, testUser } from '../../utils'
import { bar, everyDay, floor, friday, lisa, saturday, testException, testShift, tom } from './roster-data'
import { RosterPage, type RosterView } from '@/features/roster/RosterPage'

// What the API has, and what we sent to it
let shifts: Shift[]
let people: HoursOwner[]
let sent: { method: string; path: string; body?: ShiftInput & { emailTo?: string[] } }[]
let asked: string[]
let notSentTo: string[]

// A tiny version of the API
async function fakeApi(path: string, init?: RequestInit) {
  const method = init?.method ?? 'GET'

  if (method !== 'GET') {
    sent.push({ method, path, body: init?.body ? (JSON.parse(init.body as string) as ShiftInput) : undefined })

    if (path === '/api/shifts/drafts')
      return Response.json({ added: (JSON.parse(init!.body as string) as { shifts: [] }).shifts.length })

    // Nobody's email failed. The tests that need it change this
    return Response.json({ notSentTo })
  }

  asked.push(path)

  if (path.startsWith('/api/shifts/people')) return Response.json({ data: people })

  if (path.startsWith('/api/shifts')) {
    // Only the days you ask for, like the real API
    const query = new URLSearchParams(path.split('?')[1])

    return Response.json({
      data: shifts.filter((shift) => query.get('from')! <= shift.date && shift.date <= query.get('to')!),
    })
  }

  if (path === '/api/positions') return Response.json({ data: [bar, floor] })

  if (path === '/api/opening-hours/week') return Response.json({ data: everyDay })

  if (path.startsWith('/api/opening-hours/exceptions')) return Response.json({ data: [] })

  return Response.json({ name: 'My bar', legalName: '', address: '', timezone: 'Europe/Amsterdam' })
}

beforeEach(() => {
  // Friday 4 December, 12:00 at the bar. Only the date is fake: the rest needs timers that really run
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-04T11:00:00Z') })
  shifts = [testShift()]
  people = [lisa, tom].map((person) => ({ ...person, week: everyDay, exceptions: [] }))
  sent = []
  asked = []
  notSentTo = []
  vi.stubGlobal('fetch', vi.fn(fakeApi))
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(fakeBox)
})

afterEach(() => {
  vi.useRealTimers()
})

// jsdom does not draw anything, so every box is 0 by 0. For dragging we need to know where things are:
// every day is 100 wide, every person is 50 high, and the hours of the Day view are 1 pixel per minute
function fakeBox(this: Element) {
  const { day, person, track } = (this as HTMLElement).dataset
  const indexOf = (name: string) => [...document.querySelectorAll(`[data-${name}]`)].indexOf(this)

  if (day) return new DOMRect(indexOf('day') * 100, 0, 100, 50)

  if (person) return new DOMRect(0, 50 + indexOf('person') * 50, 700, 50)

  // All day open: from 00:00 until 02:00 at night
  if (track !== undefined) return new DOMRect(0, 0, 26 * 60, 50)

  return new DOMRect()
}

// The route keeps these two in the address. Here a state is enough
function Page({ role, startView }: { role: User['role']; startView: RosterView }) {
  const [address, setAddress] = useState<{ view: RosterView; date?: string }>({ view: startView })

  return <RosterPage currentUser={testUser({ ...lisa, role })} {...address} onNavigate={setAddress} />
}

async function renderPage({ role = 'admin', view = 'week' }: { role?: User['role']; view?: RosterView } = {}) {
  renderWithQueryClient(<Page role={role} startView={view} />)
  await screen.findByRole('table')
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const shiftOfLisa = () => button('Lisa, Fri 4 Dec, 17:00–23:00, Bar')
const dialog = () => screen.findByRole('dialog')
const field = (name: string) => screen.getByRole('combobox', { name })

async function pick(name: string, option: string) {
  await userEvent.click(field(name))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

async function save() {
  await userEvent.click(button('Save'))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
}

type Point = { x: number; y: number }

const mouse = ({ x, y }: Point) => ({ pointerType: 'mouse', button: 0, clientX: x, clientY: y, bubbles: true })

// Press on the element and move the mouse, but don't let go yet. Gives back a function that lets go
function hold(element: Element, from: Point, to: Point) {
  fireEvent(element, new PointerEvent('pointerdown', mouse(from)))
  fireEvent(window, new PointerEvent('pointermove', mouse(to)))

  return () => fireEvent(window, new PointerEvent('pointerup', mouse(to)))
}

// Press on the element, and let go on another place
function drag(element: Element, from: Point, to: Point) {
  hold(element, from, to)()
}

describe('the Week view', () => {
  it('shows this week, with the hours and the people', async () => {
    shifts = [testShift(), testShift({ id: 'other', person: tom, position: floor, date: saturday, endTime: '01:30' })]
    await renderPage()

    expect(asked).toContain('/api/shifts?from=2026-11-30&to=2026-12-06')
    expect(button(/^Pick a date: Week 49 · 30 Nov\s–\s6 Dec$/)).toBeInTheDocument()
    expect(shiftOfLisa()).toBeInTheDocument()
    expect(button('Tom, Sat 5 Dec, 17:00–01:30, Floor')).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: /Tom/ })).toHaveTextContent('8.5h')
    expect(screen.getByRole('rowheader', { name: /Planned/ })).toHaveTextContent('14.5h')
  })

  it('goes to the next week, and opens a day', async () => {
    await renderPage()
    await userEvent.click(button('Next week'))

    expect(button(/^Pick a date: Week 50 · 7\s–\s13 Dec$/)).toBeInTheDocument()
    await waitFor(() => expect(asked).toContain('/api/shifts?from=2026-12-07&to=2026-12-13'))

    await userEvent.click(button(/^Tue 8/))

    expect(screen.getByRole('tab', { name: 'Day' })).toHaveAttribute('aria-selected', 'true')
    expect(button('Pick a date: Tue 8 Dec')).toBeInTheDocument()

    await userEvent.click(button('Go to today'))

    expect(button('Pick a date: Fri 4 Dec')).toBeInTheDocument()
  })

  it('shows Copy last week only in a week that is not over yet', async () => {
    // Also when the week already has a shift
    shifts = [testShift()]
    await renderPage()

    expect(button('Copy last week')).toBeInTheDocument()

    await userEvent.click(button('Previous week'))

    expect(screen.queryByRole('button', { name: 'Copy last week' })).not.toBeInTheDocument()

    // Not in the Day view
    await userEvent.click(button('Go to this week'))
    await userEvent.click(screen.getByRole('tab', { name: 'Day' }))

    expect(screen.queryByRole('button', { name: 'Copy last week' })).not.toBeInTheDocument()
  })

  it('copies last week, and says which shifts it can not copy and why', async () => {
    shifts = [
      // This week: Lisa already works on Friday
      testShift(),
      // Last week. Monday is over now
      testShift({ id: 'monday', person: tom, date: '2026-11-23' }),
      testShift({ id: 'friday', date: '2026-11-27' }),
      testShift({ id: 'saturday', person: tom, date: '2026-11-28' }),
    ]
    await renderPage()
    await userEvent.click(button('Copy last week'))
    const copyDialog = within(await screen.findByRole('alertdialog', { name: 'Copy week 48 to week 49?' }))

    expect(await copyDialog.findByText('1 shift will be copied as a draft.')).toBeInTheDocument()
    expect(copyDialog.getByRole('list')).toHaveTextContent(
      [
        'Tom · Mon 30 Nov · 17:00–23:00',
        'This day is already over',
        'Lisa · Fri 4 Dec · 17:00–23:00',
        'Lisa already works 17:00–23:00',
      ].join(''),
    )

    await userEvent.click(copyDialog.getByRole('button', { name: 'Copy 1 shift' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(sent).toEqual([
      {
        method: 'POST',
        path: '/api/shifts/drafts',
        body: {
          shifts: [
            { userId: tom.id, positionId: bar.id, date: saturday, startTime: '17:00', endTime: '23:00', notes: '' },
          ],
        },
      },
    ])
  })

  it('adds a shift in the cell you click: the person, the day and the position are filled in', async () => {
    await renderPage()
    await userEvent.click(button('Add shift for Lisa, Sat 5 Dec'))
    await dialog()

    expect(field('Person')).toHaveTextContent('Lisa')
    expect(field('Position')).toHaveTextContent('Bar')
    expect(screen.getByRole('radio', { name: 'Draft' })).toBeChecked()

    // You still have to pick the times
    await userEvent.click(button('Save'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Fill in this field')

    await pick('Start', '18:00')
    await pick('End', '02:00 (next day)')
    await userEvent.type(screen.getByLabelText(/Note/), 'Bring your keys')
    await save()

    expect(sent).toEqual([
      {
        method: 'POST',
        path: '/api/shifts',
        body: {
          userId: lisa.id,
          positionId: bar.id,
          date: saturday,
          startTime: '18:00',
          endTime: '02:00',
          status: 'draft',
          notes: 'Bring your keys',
          // A draft: the staff can't see it, so nobody gets an email
          emailTo: [],
        },
      },
    ])
  })

  it('has no empty cells to click in the past', async () => {
    await renderPage()

    expect(screen.queryByRole('button', { name: 'Add shift for Lisa, Thu 3 Dec' })).not.toBeInTheDocument()
    expect(button('Add shift for Tom, Fri 4 Dec')).toBeInTheDocument()
  })

  it('drags a shift to another day and person, and only saves after you click Save', async () => {
    await renderPage()
    // Friday is the fifth column, and Lisa the first row. To Saturday, and to Tom
    drag(shiftOfLisa(), { x: 450, y: 75 }, { x: 550, y: 125 })

    await dialog()

    // The roster already shows where it goes, so the dialog only has the new values
    expect(screen.queryByText(/You changed/)).not.toBeInTheDocument()
    expect(field('Person')).toHaveTextContent('Tom')
    expect(screen.getByLabelText('Date')).toHaveTextContent('Sat 5 Dec')
    expect(sent).toEqual([])

    await save()

    expect(sent).toMatchObject([
      { method: 'PUT', path: '/api/shifts/shift-id', body: { userId: tom.id, date: saturday, startTime: '17:00' } },
    ])
  })

  it('puts the shift back when you cancel', async () => {
    await renderPage()
    drag(shiftOfLisa(), { x: 450, y: 75 }, { x: 550, y: 75 })
    await userEvent.click(within(await dialog()).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    expect(sent).toEqual([])
    expect(button('Add shift for Lisa, Sat 5 Dec')).toBeInTheDocument()
  })

  it('does nothing when you drop it on a day in the past, or on the same place', async () => {
    await renderPage()
    drag(shiftOfLisa(), { x: 450, y: 75 }, { x: 350, y: 75 })
    drag(shiftOfLisa(), { x: 450, y: 75 }, { x: 470, y: 75 })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows with the mouse where a shift can not go', async () => {
    shifts = [testShift(), testShift({ id: 'over', date: '2026-12-01', endTime: '20:00' })]
    await renderPage()
    // The cursor, see index.css
    const cursor = () => document.documentElement.dataset.drag

    // Thursday is in the past
    let release = hold(shiftOfLisa(), { x: 450, y: 75 }, { x: 350, y: 75 })

    expect(cursor()).toBe('not-allowed')

    release()

    expect(cursor()).toBeUndefined()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // Saturday is fine
    release = hold(shiftOfLisa(), { x: 450, y: 75 }, { x: 550, y: 75 })

    expect(cursor()).toBe('grabbing')

    release()
    await dialog()
    await userEvent.click(button('Cancel'))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    // This one is over, so it can't go anywhere
    release = hold(button(/^Lisa, Tue 1 Dec/), { x: 150, y: 75 }, { x: 550, y: 75 })

    expect(cursor()).toBe('not-allowed')

    release()

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('warns when someone can not work, but you can still save it', async () => {
    people[1]!.exceptions = [testException({ reason: 'holiday' })]
    await renderPage()
    drag(shiftOfLisa(), { x: 450, y: 75 }, { x: 450, y: 125 })
    await dialog()

    expect(screen.getByRole('list', { name: 'Warning' })).toHaveTextContent(
      'Tom is not available on this day (Holiday)',
    )

    await save()

    expect(sent).toHaveLength(1)
  })

  it('shows who is sick, and does not count them', async () => {
    people[0]!.exceptions = [testException({ reason: 'sick' })]
    await renderPage()

    expect(button('Lisa, Fri 4 Dec, 17:00–23:00, Bar, Sick')).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: /Lisa/ })).toHaveTextContent('0h')
    expect(screen.getByRole('rowheader', { name: /Planned/ })).toHaveTextContent('0h')
  })

  it('keeps the row of someone who left but still has a shift', async () => {
    people = people.filter((person) => person.id !== lisa.id)
    await renderPage()

    expect(shiftOfLisa()).toHaveAttribute('title', expect.stringContaining('Lisa does not work here any more'))
    expect(screen.queryByRole('button', { name: /^Add shift for Lisa/ })).not.toBeInTheDocument()
  })
})

describe('the Day view', () => {
  it('moves and resizes a shift', async () => {
    await renderPage({ view: 'day' })
    drag(shiftOfLisa(), { x: 1100, y: 75 }, { x: 1160, y: 75 })

    await dialog()

    expect(field('Start')).toHaveTextContent('18:00')
    expect(field('End')).toHaveTextContent('00:00')
    await userEvent.click(button('Cancel'))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    drag(shiftOfLisa().querySelector('[data-side=end]')!, { x: 1380, y: 75 }, { x: 1410, y: 75 })

    await dialog()

    expect(field('Start')).toHaveTextContent('17:00')
    expect(field('End')).toHaveTextContent('23:30')
  })

  it('draws a new shift in an empty place', async () => {
    await renderPage({ view: 'day' })
    const row = screen.getByRole('row', { name: /Tom/ })
    drag(row.querySelector('[data-track]')!, { x: 18 * 60, y: 125 }, { x: 25 * 60, y: 125 })
    await dialog()

    expect(field('Person')).toHaveTextContent('Tom')
    expect(field('Start')).toHaveTextContent('18:00')
    expect(field('End')).toHaveTextContent('01:00')
    // Tom has no shift this week, so we can't guess the position
    expect(field('Position')).toHaveTextContent('Pick')

    await pick('Position', 'Floor')
    await save()

    expect(sent).toMatchObject([{ method: 'POST', body: { userId: tom.id, date: friday, positionId: floor.id } }])
  })

  it('adds a shift in the hour you click, but not after midnight: that is the next day', async () => {
    await renderPage({ view: 'day' })
    const row = screen.getByRole('row', { name: /Tom/ })

    expect(row.querySelector('[data-hour="23:00"]')).toBeInTheDocument()
    // This day has 00:00 twice: at the start, and at the end. Only the first one is on this day
    expect(row.querySelectorAll('[data-hour="00:00"]')).toHaveLength(1)

    await userEvent.click(row.querySelector('[data-hour="18:00"]')!)
    await dialog()

    expect(field('Person')).toHaveTextContent('Tom')
    expect(field('Start')).toHaveTextContent('18:00')
    expect(field('End')).toHaveTextContent('–')
  })

  it('shows as many hours as you pick, and remembers that', async () => {
    await renderPage({ view: 'day' })
    const zoom = (name: string) => screen.getByRole('radio', { name })

    expect(zoom('12h')).toBeChecked()

    await userEvent.click(zoom('6h'))

    expect(zoom('6h')).toBeChecked()
    expect(localStorage.getItem('bardash:roster-zoom')).toBe('6')

    // The Week view always has 7 days
    await userEvent.click(screen.getByRole('tab', { name: 'Week' }))

    expect(screen.queryByRole('radio')).not.toBeInTheDocument()

    cleanup()
    await renderPage({ view: 'day' })

    expect(zoom('6h')).toBeChecked()
  })

  it('counts the people per hour', async () => {
    shifts = [testShift(), testShift({ id: 'other', person: tom, startTime: '20:00', endTime: '22:00' })]
    await renderPage({ view: 'day' })
    const cells = within(screen.getByRole('row', { name: /^Planned/ })).getAllByRole('cell')

    expect([16, 17, 20, 22, 23].map((hour) => cells[hour]!.textContent)).toEqual(['0', '1', '2', '1', '0'])
  })
})

describe('the order of the rows', () => {
  // The cell also has the initials and the hours, e.g. "LILisa6h"
  const names = () =>
    screen
      .getAllByRole('rowheader', { name: /Lisa|Tom/ })
      .map((cell) => (cell.textContent!.includes('Tom') ? 'Tom' : 'Lisa'))
  // Lisa is the first row (y 50 to 100) and Tom the second (y 100 to 150)
  const dragTomToTheTop = () =>
    drag(screen.getByRole('rowheader', { name: /Tom/ }), { x: 50, y: 125 }, { x: 50, y: 55 })

  it('changes when a manager drags a name, and this browser remembers it', async () => {
    await renderPage()

    expect(names()).toEqual(['Lisa', 'Tom'])

    dragTomToTheTop()

    expect(names()).toEqual(['Tom', 'Lisa'])
    expect(JSON.parse(localStorage.getItem('bardash:roster-order')!)).toEqual([tom.id, lisa.id])
    // Saved straight away, without a dialog and without the API
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(sent).toEqual([])

    // The Day view and the Person field follow it
    await userEvent.click(screen.getByRole('tab', { name: 'Day' }))

    expect(names()).toEqual(['Tom', 'Lisa'])

    await userEvent.click(button('Add shift'))
    await dialog()
    await userEvent.click(field('Person'))

    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['Tom', 'Lisa'])
  })

  it('stays A–Z for the staff, and they can not drag a name', async () => {
    shifts = [testShift({ person: tom })]
    await renderPage({ role: 'user' })
    dragTomToTheTop()

    expect(names()).toEqual(['Lisa', 'Tom'])
    expect(localStorage.getItem('bardash:roster-order')).toBeNull()
  })
})

describe('the dialog', () => {
  it('puts the people who can work then first, and the others below', async () => {
    // Tom is on holiday today
    people[1]!.exceptions = [testException({ reason: 'holiday' })]
    await renderPage()
    await userEvent.click(button('Add shift'))
    await dialog()
    await userEvent.click(field('Person'))
    const names = async (group: string) =>
      within(await screen.findByRole('group', { name: group }))
        .getAllByRole('option')
        .map((option) => option.textContent)

    expect(await names('Available')).toEqual(['Lisa'])
    expect(await names('Not available')).toEqual(['Tom'])
  })

  it('marks someone sick on the day of the shift when you save', async () => {
    await renderPage()
    await userEvent.click(shiftOfLisa())
    await userEvent.click(within(await dialog()).getByRole('button', { name: 'Mark sick' }))

    expect(screen.getByText(/^Lisa will be marked sick on Fri 4 Dec\. The shift stays with Lisa/)).toBeInTheDocument()

    await pick('Person', 'Tom')

    expect(screen.getByText('Lisa will be marked sick on Fri 4 Dec.')).toBeInTheDocument()

    await save()

    expect(sent).toMatchObject([
      { method: 'PUT', path: '/api/shifts/shift-id', body: { userId: tom.id } },
      {
        method: 'POST',
        path: `/api/availability/${lisa.id}/exceptions`,
        body: { startDate: friday, endDate: friday, startTime: null, endTime: null, reason: 'sick' },
      },
    ])
  })

  it('can take back Mark sick before you save', async () => {
    await renderPage()
    await userEvent.click(shiftOfLisa())
    await userEvent.click(within(await dialog()).getByRole('button', { name: 'Mark sick' }))
    await userEvent.click(screen.getByRole('button', { name: 'Undo sick' }))
    await save()

    expect(sent).toMatchObject([{ method: 'PUT' }])
    expect(sent).toHaveLength(1)
  })

  it('can publish a draft, but a published shift never goes back', async () => {
    shifts = [testShift({ status: 'draft' }), testShift({ id: 'other', person: tom })]
    await renderPage()
    await userEvent.click(button('Tom, Fri 4 Dec, 17:00–23:00, Bar'))
    await dialog()

    expect(screen.queryByRole('radiogroup', { name: 'Status' })).not.toBeInTheDocument()

    await userEvent.click(button('Cancel'))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await userEvent.click(button('Lisa, Fri 4 Dec, 17:00–23:00, Bar, Draft'))
    await userEvent.click(await screen.findByRole('radio', { name: 'Published' }))
    await save()

    expect(sent).toMatchObject([{ method: 'PUT', body: { status: 'published' } }])
  })

  it('only lets you change the note of a shift that is over', async () => {
    shifts = [testShift({ date: '2026-12-03' })]
    await renderPage()
    const old = button('Lisa, Thu 3 Dec, 17:00–23:00, Bar')
    // And you can't drag it
    drag(old, { x: 350, y: 75 }, { x: 550, y: 75 })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await userEvent.click(old)

    expect(await dialog()).toHaveTextContent('This shift is over. You can only change the note.')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()

    await userEvent.type(screen.getByLabelText(/Note/), 'Left early')
    await save()

    expect(sent).toMatchObject([{ body: { userId: lisa.id, date: '2026-12-03', notes: 'Left early' } }])
  })

  it('asks before it deletes', async () => {
    await renderPage()
    await userEvent.click(shiftOfLisa())
    await userEvent.click(within(await dialog()).getByRole('button', { name: 'Delete' }))
    const question = await screen.findByRole('alertdialog')

    expect(question).toHaveTextContent('Lisa, Fri 4 Dec, 17:00–23:00')
    // It is published, so Lisa gets an email that it is cancelled, unless you untick it
    expect(within(question).getByRole('checkbox', { name: 'Email Lisa that the shift is cancelled' })).toBeChecked()
    expect(sent).toEqual([])

    await userEvent.click(within(question).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(sent).toMatchObject([{ method: 'DELETE', path: '/api/shifts/shift-id?email=true' }]))
  })
})

describe('the staff', () => {
  it('can only look, and see themselves also without a shift', async () => {
    shifts = [testShift({ person: tom })]
    await renderPage({ role: 'user' })

    expect(screen.getByRole('rowheader', { name: /Lisa/ })).toHaveTextContent('You · 0h')
    expect(screen.getByRole('row', { name: /Tom/ })).toHaveTextContent('17:00–23:00')
    expect(within(screen.getByRole('row', { name: /Tom/ })).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Add shift/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copy last week' })).not.toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /Planned/ })).not.toBeInTheDocument()
    // They are not allowed to ask who can work when
    expect(asked.some((path) => path.startsWith('/api/shifts/people'))).toBe(false)
  })

  it('can zoom, but has no places to add a shift', async () => {
    await renderPage({ role: 'user', view: 'day' })

    expect(screen.getByRole('radio', { name: '18h' })).toBeInTheDocument()
    expect(document.querySelector('[data-hour]')).not.toBeInTheDocument()
  })
})

it('shows an error with a button to try again', async () => {
  let works = false
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string, init?: RequestInit) =>
      !works && path.startsWith('/api/shifts?')
        ? Response.json({ error: { code: 'INTERNAL', message: 'Oops' } }, { status: 500 })
        : fakeApi(path, init),
    ),
  )
  renderWithQueryClient(<Page role="admin" startView="week" />)
  expect(await screen.findByText('Could not load the roster')).toBeInTheDocument()

  works = true
  await userEvent.click(button('Try again'))

  expect(await screen.findByRole('table')).toBeInTheDocument()
})
