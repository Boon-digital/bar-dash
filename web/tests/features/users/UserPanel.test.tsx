import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '@bardash/shared'
import { renderWithQueryClient, testUser } from '../../utils'
import { UserPanel } from '@/features/users/UserPanel'

const me = testUser({ name: 'Ruben Boon', email: 'ruben@bardash.test', role: 'admin' })
let anna: User

// A tiny API: it remembers changes to Anna, except an email that is already in use
const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
  if (init?.method !== 'PATCH') return Response.json({ data: [anna, me] })

  const input = JSON.parse(init.body as string) as Partial<User>

  if (input.email === me.email) {
    const error = { code: 'CONFLICT', message: 'A user with this email already exists' }

    return Response.json({ error }, { status: 409 })
  }

  expect(path).toBe(`/api/users/${anna.id}`)
  anna = { ...anna, ...input }

  return Response.json(anna)
})

beforeEach(() => {
  anna = testUser()
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
})

function renderPanel(user: User) {
  const onClose = vi.fn()
  renderWithQueryClient(<UserPanel id={user.id} currentUser={me} onClose={onClose} />)

  return { onClose }
}

async function startEditing() {
  await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
}

async function retype(label: string, text: string) {
  await userEvent.clear(screen.getByLabelText(label))
  await userEvent.type(screen.getByLabelText(label), text)
}

describe('UserPanel', () => {
  it('shows a user, and saves what you change', async () => {
    renderPanel(anna)
    await startEditing()

    await retype('Name', 'Anna Bakker')
    await userEvent.click(screen.getByLabelText('Role'))
    await userEvent.click(await screen.findByRole('option', { name: 'Admin' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    // Back in view mode, with the new name
    expect(await screen.findByRole('button', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy name' })).toHaveTextContent('Anna Bakker')
    expect(anna).toMatchObject({ name: 'Anna Bakker', email: 'anna@bardash.test', role: 'admin' })
  })

  it('shows at the email that someone else already has it', async () => {
    renderPanel(anna)
    await startEditing()

    await retype('Email', me.email)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('A user with this email already exists')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInvalid()
  })

  it('asks before it throws away your changes', async () => {
    renderPanel(anna)
    await startEditing()

    await retype('Name', 'Someone else')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(await screen.findByText('Discard changes?')).toBeInTheDocument()
    // So pressing Enter too fast does not lose your work
    await waitFor(() => expect(screen.getByRole('button', { name: 'Keep editing' })).toHaveFocus())

    await userEvent.click(screen.getByRole('button', { name: 'Keep editing' }))
    expect(screen.getByLabelText('Name')).toHaveValue('Someone else')
  })

  it('does not let you change your own role, or remove yourself', async () => {
    renderPanel(me)

    expect(await screen.findByText('Password link')).toBeInTheDocument()
    expect(screen.queryByText('Remove access')).not.toBeInTheDocument()

    await startEditing()
    expect(screen.getByText('You cannot change your own role.')).toBeInTheDocument()
  })

  it('says so when the user does not exist', async () => {
    renderPanel(testUser())

    expect(await screen.findByText('User not found')).toBeInTheDocument()
  })
})
