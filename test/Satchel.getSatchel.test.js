import { Satchel } from '../src/Satchel'
import { expect, jest, test, describe, beforeEach } from '@jest/globals'

describe('Satchel: Tests related to Satchel.getSatchel()', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  test('Satchel.getSatchel() should throw if a key is not set.', () => {
    const ERROR_MESSAGE = 'Satchel.getSatchel(key): a "key" is required.'
    expect(() => Satchel.getSatchel()).toThrow(new TypeError(ERROR_MESSAGE))
  })

  test('Satchel.getSatchel() should throw if a key is not a string.', () => {
    const ERROR_MESSAGE = 'Satchel.getSatchel(key): "key" must be a string.'
    expect(() => Satchel.getSatchel(42)).toThrow(new TypeError(ERROR_MESSAGE))
  })

  test('Satchel.getSatchel() should throw if the localStore parameter is not a boolean.', () => {
    const ERROR_MESSAGE =
      'Satchel.getSatchel(key, local): "local" must be a boolean.'
    expect(() => Satchel.getSatchel('taco', null)).toThrow(
      new TypeError(ERROR_MESSAGE)
    )
  })

  test('Satchel.getSatchel() should throw if the pocket parameter is not a string.', () => {
    const ERROR_MESSAGE =
      'Satchel.getSatchel(key, local, pocket): "pocket" must be a string.'
    expect(() => Satchel.getSatchel('taco', true, 42)).toThrow(
      new TypeError(ERROR_MESSAGE)
    )
  })

  test('Satchel.getSatchel() to create a Satchel object, from a given key, pocket, store', () => {
    new Satchel('taco', { data: 'a tasty treat' })
    const retrievedTaco = Satchel.getSatchel('taco')
    expect(retrievedTaco).toBeInstanceOf(Satchel)
    expect(retrievedTaco.get()).toHaveProperty('data', 'a tasty treat')
  })

  test('Satchel.getSatchel() to return null if no object in store', () => {
    const notThere = Satchel.getSatchel('burrito')
    expect(notThere).toBe(null)
  })

  test('Satchel.getSatchel() only reads: the stored entry is unchanged and no event fires', () => {
    new Satchel('taco', { data: 'a tasty treat', expiry: 5 })
    const before = sessionStorage.getItem('stcl.pocket.taco')
    const listener = jest.fn()

    window.addEventListener('Satchel', listener)
    Satchel.getSatchel('taco')
    window.removeEventListener('Satchel', listener)

    expect(listener).not.toHaveBeenCalled()
    expect(sessionStorage.getItem('stcl.pocket.taco')).toBe(before)
  })

  test('Satchel.getSatchel() can be called from a Satchel event listener', () => {
    const listener = jest.fn(() => Satchel.getSatchel('taco').get().data)

    window.addEventListener('Satchel', listener)
    Satchel.setKey('taco', { data: 'a tasty treat' })
    window.removeEventListener('Satchel', listener)

    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveLastReturnedWith('a tasty treat')
  })

  test.each(['not json', '5', '[1]', 'null'])(
    'Satchel.getSatchel() to return null for an entry Satchel did not write: %s',
    (value) => {
      sessionStorage.setItem('stcl.pocket.taco', value)
      expect(Satchel.getSatchel('taco')).toBe(null)
    }
  )
})
