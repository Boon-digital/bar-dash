import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Position, PositionInput } from '@bardash/shared'
import { renderWithQueryClient } from '../../utils'
import { Positions } from '@/features/positions/Positions'

const bar: Position = { id: 'bar-id', name: 'Bar', color: 'blue' }
const kitchen: Position = { id: 'kitchen-id', name: 'Kitchen', color: 'violet' }

// What the API has, and what we sent to it
let saved: Position[]
let sent: { method: string; path: string; body?: PositionInput }[]

// A tiny version of the API
async function fakeApi(path: string, init?: RequestInit) {
  const method = init?.method ?? 'GET'

  if (method === 'GET') return Response.json({ data: saved })

  const body = init?.body ? (JSON.parse(init.body as string) as PositionInput) : undefined
  sent.push({ method, path, body })

  if (method === 'DELETE') {
    saved = saved.filter((position) => !path.endsWith(position.id))

    return new Response(null, { status: 204 })
  }

  const position = { id: 'new-id', ...body! }
  saved = [...saved.filter((other) => !path.endsWith(other.id)), position]

  return Response.json(position)
}

beforeEach(() => {
  saved = [bar, kitchen]
  sent = []
  vi.stubGlobal('fetch', vi.fn(fakeApi))
})

describe('Positions', () => {
  it('adds one, with a color that is still free', async () => {
    renderWithQueryClient(<Positions />)
    await userEvent.click(await screen.findByRole('button', { name: 'Add position' }))

    // Blue is already the color of Bar
    expect(screen.getByRole('radio', { name: 'Green' })).toBeChecked()

    await userEvent.type(screen.getByLabelText('Name'), 'Dishes')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent).toEqual([{ method: 'POST', path: '/api/positions', body: { name: 'Dishes', color: 'green' } }])
    expect(screen.getByRole('button', { name: 'Edit Dishes' })).toBeInTheDocument()
  })

  it('changes the name and the color', async () => {
    renderWithQueryClient(<Positions />)
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Kitchen' }))

    const name = screen.getByLabelText('Name')
    expect(name).toHaveValue('Kitchen')
    expect(screen.getByRole('radio', { name: 'Violet' })).toBeChecked()

    await userEvent.clear(name)
    await userEvent.type(name, 'Dishes')
    await userEvent.click(screen.getByRole('radio', { name: 'Teal' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent).toEqual([
      { method: 'PUT', path: '/api/positions/kitchen-id', body: { name: 'Dishes', color: 'teal' } },
    ])
  })

  it('forgets what you typed when you cancel', async () => {
    renderWithQueryClient(<Positions />)
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Bar' }))
    await userEvent.type(screen.getByLabelText('Name'), ' 2')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: 'Edit Bar' }))

    expect(screen.getByLabelText('Name')).toHaveValue('Bar')
    expect(sent).toEqual([])
  })

  it('shows it at the name when the position already exists', async () => {
    renderWithQueryClient(<Positions />)
    await userEvent.click(await screen.findByRole('button', { name: 'Add position' }))
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ error: { code: 'POSITION_EXISTS', message: 'For developers' } }, { status: 409 }),
        ),
    )

    await userEvent.type(screen.getByLabelText('Name'), 'bar')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('This position already exists')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
  })

  it('asks before it removes one', async () => {
    renderWithQueryClient(<Positions />)
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Kitchen' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    const question = screen.getByRole('alertdialog', { name: 'Remove Kitchen?' })
    expect(sent).toEqual([])

    await userEvent.click(within(question).getByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(screen.queryByText('Kitchen')).not.toBeInTheDocument())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(sent).toEqual([{ method: 'DELETE', path: '/api/positions/kitchen-id', body: undefined }])
  })

  it('does not let you remove the last one, and says why', async () => {
    saved = [bar]
    renderWithQueryClient(<Positions />)

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Bar' }))

    expect(screen.getByRole('button', { name: 'Remove' })).toBeDisabled()
    expect(screen.getByText(/^You cannot remove the last position/)).toBeInTheDocument()
  })

  it('shows the error when the positions cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } }, { status: 500 }),
        ),
    )

    renderWithQueryClient(<Positions />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the positions')
  })
})
