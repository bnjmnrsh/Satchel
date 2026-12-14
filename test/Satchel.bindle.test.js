import { Satchel } from '../src/Satchel'
import { emptyPocket, tidyPocket, getAllPocketKeys } from '../src/bindle'
import { expect, test, describe, beforeEach } from '@jest/globals'

describe('Satchel: testing pocket cleanup methods exported from bindle.js', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    Satchel.stcl = 'stcl'
  })

  test('Test getAllPocketKeys() to retrieve all keys in a "pocket"', () => {
    // create non-pocket entries
    ;[...Array(10)].forEach((element, i) =>
      sessionStorage.setItem(`test-${i}`, 'test')
    )
    // create pocket entries
    ;[...Array(10)].forEach(
      (element, i) => new Satchel(`test-${i}`, {}, false, 'taco-truck')
    )
    const pocketKeys = getAllPocketKeys(false, 'taco-truck')
    expect(pocketKeys.length).toEqual(10)
  })

  test('Test getAllPocketKeys() does not match other pockets with a shared prefix', () => {
    new Satchel('item1', { data: 'a' }, false, 'taco')
    new Satchel('item2', { data: 'b' }, false, 'taco-truck')

    expect(getAllPocketKeys(false, 'taco')).toEqual(['stcl.taco.item1'])
    expect(getAllPocketKeys(false, 'taco-truck')).toEqual([
      'stcl.taco-truck.item2'
    ])
  })

  test('Test getAllPocketKeys() for custom "pocket" and Satchel.stcl in localStore', () => {
    Satchel.stcl = 'test'

    // create pocket entries
    ;[...Array(10)].forEach(
      (element, i) => new Satchel(`test-${i}`, {}, true, 'taco-truck')
    )
    const pocketKeys = getAllPocketKeys(true, 'taco-truck', 'test')
    expect(pocketKeys.length).toEqual(10)
    Satchel.stcl = 'stcl'
  })

  test('Test getAllPocketKeys() to return 0 when no items in pocket', () => {
    const pocketKeys = getAllPocketKeys(false, 'false-pocket')
    expect(pocketKeys.length).toEqual(0)
  })

  test('Test emptyPocket() to remove all entries from a "pocket"', () => {
    // create non-pocket entries
    ;[...Array(10)].forEach((element, i) =>
      sessionStorage.setItem(`test-${i}`, 'test')
    )
    // create pocket entries
    ;[...Array(10)].forEach(
      (element, i) => new Satchel(`test-${i}`, {}, false, 'taco-truck')
    )

    expect(sessionStorage.length).toEqual(20)
    const empty = emptyPocket(false, 'taco-truck')
    expect(empty).toEqual([0, 10])
    expect(sessionStorage.length).toEqual(10)
  })

  test('Test emptyPocket() to return null when no items found for a "pocket"', () => {
    expect(emptyPocket()).toBe(null)
  })

  test('Test tidyPocket() to remove stale entries from a "pocket"', () => {
    // create non-pocket entries
    ;[...Array(10)].forEach((element, i) =>
      sessionStorage.setItem(`test-${i}`, 'test')
    )
    // create expired pocket entries
    ;[...Array(9)].forEach(
      (element, i) =>
        new Satchel(
          `test-${i}`,
          { expiry: Date.now() - 1000 },
          false,
          'taco-truck'
        )
    )
    // create one that is not expired
    new Satchel(
      'not expired!',
      { data: 'some data', expiry: null },
      false,
      'taco-truck'
    )
    expect(sessionStorage.length).toEqual(20)
    const tidy = tidyPocket(false, 'taco-truck')
    expect(sessionStorage.length).toEqual(11)
    expect(tidy).toStrictEqual([1, 11])
  })

  test('Test tidyPocket() returns accurate remaining count with custom Satchel.stcl prefix and expiry: 0', () => {
    Satchel.stcl = 'custom'
    new Satchel('expired-zero', { data: 'old', expiry: 0 }, false, 'menu')
    new Satchel('fresh', { data: 'new', expiry: null }, false, 'menu')

    const tidy = tidyPocket(false, 'menu', 'custom')
    expect(tidy).toStrictEqual([1, 1])
    Satchel.stcl = 'stcl'
  })

  test('Test tidyPocket() to return null when no items to prune', () => {
    expect(tidyPocket()).toBe(null)
  })

  test('Test tidyPocket() skips unreadable entries and still removes stale ones', () => {
    sessionStorage.setItem('stcl.pocket.broken', 'not json')
    new Satchel('stale', { expiry: Date.now() - 1000 })

    expect(tidyPocket()).toStrictEqual([1, 1])
    expect(sessionStorage.getItem('stcl.pocket.broken')).toBe('not json')
  })
})
