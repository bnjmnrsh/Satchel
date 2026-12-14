import { Satchel } from '../src/Satchel'
import { emptyPocket, tidyPocket } from '../src/bindle'
import { expect, jest, test, describe, beforeEach } from '@jest/globals'

describe('Satchel: testing custom events coming from bindle.', () => {
  const fn = jest.fn((e) => {
    const eventData = { ...e.detail }

    // We nuke the _creation timestamps so we can run deterministic tests
    if (eventData.newValue) {
      const newValue = JSON.parse(eventData.newValue)
      newValue._creation = null
      eventData.newValue = JSON.stringify(newValue)
    }

    if (eventData.oldValue) {
      const oldValue = JSON.parse(eventData.oldValue)
      oldValue._creation = null
      eventData.oldValue = JSON.stringify(oldValue)
    }

    eventData.url = null // URL could change depending on testing environment, so null

    return eventData
  })

  beforeEach(() => {
    sessionStorage.clear()
    fn.mockClear()
  })

  test('Satchel: Test tidyPocket() custom event', () => {
    const expectedReturn = {
      action: 'tidyPocket',
      pocket: 'pocket',
      remainingPocketKeys: 1,
      startingPocketKeys: 2,
      remainingKeysInStore: 1,
      otherTab: false,
      storageArea: 'SessionStorage',
      url: null
    }
    new Satchel('taco', { data: 'a tasty treat', expiry: null })
    new Satchel('old-taco', {
      data: 'a sad mushy plate',
      expiry: Date.now() - 50000
    })

    window.addEventListener('Satchel', fn)
    tidyPocket()
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveLastReturnedWith(expectedReturn)
    window.removeEventListener('Satchel', fn)
  })

  test('Satchel: Test emptyPocket() custom event', () => {
    const expectedReturn = {
      action: 'emptyPocket',
      pocket: 'pocket',
      remainingPocketKeys: 0,
      startingPocketKeys: 2,
      remainingKeysInStore: 1,
      otherTab: false,
      storageArea: 'SessionStorage',
      url: null
    }
    // set items
    new Satchel('taco', { data: 'a tasty treat', expiry: null })
    new Satchel('old-taco', {
      data: 'a sad mushy plate',
      expiry: Date.now() - 50000
    })
    // set non-Satchel item
    sessionStorage.setItem('test', null)

    window.addEventListener('Satchel', fn)
    emptyPocket()
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveLastReturnedWith(expectedReturn)
    window.removeEventListener('Satchel', fn)
  })
})
