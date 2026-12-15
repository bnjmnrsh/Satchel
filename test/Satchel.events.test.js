import { Satchel } from '../src/Satchel'
import { expect, jest, test, describe, beforeEach } from '@jest/globals'

describe('Satchel: testing custom events', () => {
  const fn = jest.fn((e) => {
    const eventData = { ...e.detail }

    // We nuke the creation timestamps so we can run deterministic tests
    if (eventData.newValue) {
      const newValue = JSON.parse(eventData.newValue)
      newValue._creation = null
      newValue._updated = null
      eventData.newValue = JSON.stringify(newValue)
    }

    if (eventData.oldValue) {
      const oldValue = JSON.parse(eventData.oldValue)
      oldValue._creation = null
      oldValue._updated = null
      eventData.oldValue = JSON.stringify(oldValue)
    }

    eventData.url = null // URL could change depending on testing environment, so null

    return eventData
  })

  beforeEach(() => {
    sessionStorage.clear()
    fn.mockClear()
  })

  test('Satchel: Test set() custom event', () => {
    const expectedReturn = {
      action: 'set',
      key: 'stcl.pocket.taco',
      newValue: JSON.stringify({
        data: 'a tasty treat',
        expiry: null,
        _creation: null,
        _updated: null
      }),
      oldValue: null,
      otherTab: false,
      storageArea: 'SessionStorage',
      url: null
    }
    window.addEventListener('Satchel', fn)
    new Satchel('taco', { data: 'a tasty treat' })
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveLastReturnedWith(expectedReturn)
    window.removeEventListener('Satchel', fn)
  })

  test('Satchel: Test bin() custom event', () => {
    const expectedReturn = {
      action: 'bin',
      key: 'stcl.pocket.taco',
      newValue: null,
      oldValue: JSON.stringify({
        data: 'a tasty treat',
        expiry: null,
        _creation: null,
        _updated: null
      }),
      otherTab: false,
      storageArea: 'SessionStorage',
      url: null
    }
    const mySatchel = new Satchel('taco', { data: 'a tasty treat' })
    window.addEventListener('Satchel', fn)
    mySatchel.bin()
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveLastReturnedWith(expectedReturn)
    window.removeEventListener('Satchel', fn)
  })
})
