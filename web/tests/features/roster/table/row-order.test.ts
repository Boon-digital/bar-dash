import { describe, expect, it } from 'vitest'
import { inOrder, moveRow } from '@/features/roster/table/row-order'

// Already A–Z, like the roster gives them
const people = ['apu', 'bart', 'homer', 'lisa'].map((id) => ({ id }))
const ids = (list: { id: string }[]) => list.map((person) => person.id)

describe('inOrder', () => {
  it('is A–Z when nobody dragged a name yet', () => {
    expect(ids(inOrder(people, []))).toEqual(['apu', 'bart', 'homer', 'lisa'])
  })

  it('follows the saved order, and puts someone new at the bottom, A–Z', () => {
    expect(ids(inOrder(people, ['lisa', 'homer']))).toEqual(['lisa', 'homer', 'apu', 'bart'])
  })

  it('skips people from the saved order who are not there now', () => {
    expect(ids(inOrder(people, ['moe', 'lisa', 'bart', 'homer', 'apu']))).toEqual(['lisa', 'bart', 'homer', 'apu'])
  })
})

describe('moveRow', () => {
  const list = ['apu', 'bart', 'homer', 'lisa']

  it('moves up: the place is above that row', () => {
    expect(moveRow(list, 'lisa', 0)).toEqual(['lisa', 'apu', 'bart', 'homer'])
    expect(moveRow(list, 'homer', 1)).toEqual(['apu', 'homer', 'bart', 'lisa'])
  })

  it('moves down: the rows below move up by one', () => {
    expect(moveRow(list, 'apu', 2)).toEqual(['bart', 'apu', 'homer', 'lisa'])
    expect(moveRow(list, 'apu', 4)).toEqual(['bart', 'homer', 'lisa', 'apu'])
  })
})
