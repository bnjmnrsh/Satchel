import { Satchel } from '../src/Satchel'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test
} from '@jest/globals'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

describe('Satchel: age() should return {age:(ms), creation:(ms), updated:(ms), expiry:(ms), fresh: boolean }', () => {
  const timeStamp = Date.now()

  test('a "fresh" record', () => {
    const taco = new Satchel('taco', { data: null, expiry: null })
    const tacoAge = taco.age()

    expect(tacoAge.age).toBeGreaterThanOrEqual(0)
    expect(tacoAge.creation).toBeLessThanOrEqual(Date.now())
    expect(tacoAge).toHaveProperty('expiry', null)
    expect(tacoAge).toHaveProperty('fresh', true)
  })

  test('an expired record', () => {
    const oldTaco = new Satchel('oldTaco', { data: null, expiry: timeStamp })
    const oldTacoAge = oldTaco.age()

    expect(oldTacoAge.creation).toBeLessThanOrEqual(Date.now())
    expect(oldTacoAge.expiry).toBe(timeStamp)
    expect(oldTacoAge).toHaveProperty('fresh', false)
  })

  test('a missing record', () => {
    const noTaco = new Satchel('noTaco')
    noTaco.bin()
    expect(noTaco.age()).toBe(null)
  })
})

describe('Satchel: age() after an entry is saved again', () => {
  const FIRST = 1666013618656

  beforeEach(() => {
    jest.useFakeTimers({ now: FIRST })
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  test('counts from when it was last saved, and remembers when it was first saved', () => {
    const taco = new Satchel('taco', { data: 'a tasty treat' })
    expect(taco.age()).toMatchObject({
      age: 0,
      creation: FIRST,
      updated: FIRST
    })

    jest.advanceTimersByTime(5000)
    expect(taco.age()).toMatchObject({ age: 5000, updated: FIRST })

    Satchel.setKey('taco', { data: 'a fresh treat' })
    expect(taco.age()).toMatchObject({
      age: 0,
      creation: FIRST,
      updated: FIRST + 5000
    })
  })

  test('counts a change to only the expiry', () => {
    const taco = new Satchel('taco', { data: 'a tasty treat' })
    jest.advanceTimersByTime(5000)
    taco.set({ expiry: null })
    expect(taco.age()).toMatchObject({ age: 0, updated: FIRST + 5000 })
  })

  test('is not changed by opening an entry without saving anything', () => {
    new Satchel('taco', { data: 'a tasty treat' })
    jest.advanceTimersByTime(5000)
    expect(new Satchel('taco').age()).toMatchObject({
      age: 5000,
      updated: FIRST
    })
    expect(new Satchel('taco').set().age()).toMatchObject({ age: 5000 })
  })

  test('starts again after bin()', () => {
    const taco = new Satchel('taco', { data: 'a tasty treat' })
    jest.advanceTimersByTime(5000)
    taco.bin()
    taco.set({ data: 'another' })
    expect(taco.age()).toMatchObject({ age: 0, creation: FIRST + 5000 })
  })

  test('uses the creation time of an entry saved before version 0.4.0', () => {
    sessionStorage.setItem(
      'stcl.pocket.taco',
      JSON.stringify({ data: 'old', expiry: null, _creation: FIRST - 1000 })
    )
    expect(Satchel.getSatchel('taco').age()).toMatchObject({
      age: 1000,
      creation: FIRST - 1000,
      updated: FIRST - 1000
    })
  })
})
