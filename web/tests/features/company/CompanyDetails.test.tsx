import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../../utils'
import { CompanyDetails } from '@/features/company/CompanyDetails'

const company = { name: 'My bar', legalName: '', address: '', timezone: 'Europe/Amsterdam' }
const fetchMock = vi.fn()

// The API: gives the company, and sends back what you save
beforeEach(() => {
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (_path: string, init?: RequestInit) =>
    Response.json(init?.body ? JSON.parse(init.body as string) : company),
  )
  vi.stubGlobal('fetch', fetchMock)
})

function savedValues() {
  const save = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')

  return save && JSON.parse(save[1].body)
}

describe('CompanyDetails', () => {
  it('shows the details and saves what you change', async () => {
    renderWithRouter(<CompanyDetails />)
    const name = await screen.findByLabelText('Name')
    expect(name).toHaveValue('My bar')
    expect(screen.getByLabelText('Timezone')).toHaveTextContent('Europe/Amsterdam')

    await userEvent.clear(name)
    await userEvent.type(name, 'De Gouden Bal')
    await userEvent.type(screen.getByLabelText('Address'), 'Oudegracht 112')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(savedValues()).toEqual({ ...company, name: 'De Gouden Bal', address: 'Oudegracht 112' }))
  })

  it('needs a name', async () => {
    renderWithRouter(<CompanyDetails />)

    await userEvent.clear(await screen.findByLabelText('Name'))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Fill in this field')).toBeInTheDocument()
    expect(savedValues()).toBeUndefined()
  })

  it('lets you search for a timezone', async () => {
    renderWithRouter(<CompanyDetails />)

    await userEvent.click(await screen.findByLabelText('Timezone'))
    await userEvent.type(await screen.findByLabelText('Search for a city or region'), 'lisbon')
    await userEvent.click(await screen.findByRole('option', { name: 'Europe/Lisbon' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(savedValues()).toEqual({ ...company, timezone: 'Europe/Lisbon' }))
  })

  it('keeps the old timezone when you search and pick nothing', async () => {
    renderWithRouter(<CompanyDetails />)
    const timezone = await screen.findByLabelText('Timezone')

    await userEvent.click(timezone)
    const search = await screen.findByLabelText('Search for a city or region')
    await userEvent.type(search, 'lisbon')
    await userEvent.clear(search)
    await userEvent.keyboard('{Escape}')

    expect(timezone).toHaveTextContent('Europe/Amsterdam')
  })

  it('shows the error when saving fails, and keeps what you typed', async () => {
    renderWithRouter(<CompanyDetails />)
    const address = await screen.findByLabelText('Address')
    await userEvent.type(address, 'Oudegracht 112')
    fetchMock.mockResolvedValue(
      Response.json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } }, { status: 500 }),
    )

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Something went wrong. Please try again')).toBeInTheDocument()
    expect(address).toHaveValue('Oudegracht 112')
  })

  it('shows the error when the details cannot be loaded', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } }, { status: 500 }),
    )

    renderWithRouter(<CompanyDetails />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the details')
  })
})
