import { Satchel } from '../src/Satchel'
import {
  expect,
  jest,
  test,
  describe,
  beforeEach,
  afterEach
} from '@jest/globals'

const KEY = 'stcl.pocket.taco'
const ENTRY = '{"data":"a tasty treat","expiry":null,"_creation":1666013618656}'
const NEW_ENTRY = '{"data":"stale","expiry":5,"_creation":1666013618656}'
const URL = 'http://localhost/other-tab'

/** Stand in for the event a browser fires when another tab changes storage. */
function otherTabChanges(init) {
  const event = new Event('storage')
  Object.assign(event, {
    key: KEY,
    newValue: null,
    oldValue: null,
    storageArea: window.localStorage,
    url: URL,
    ...init
  })
  window.dispatchEvent(event)
}

describe('Satchel: testing Satchel.watchTabs()', () => {
  const listener = jest.fn((e) => e.detail)
  let stop

  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    listener.mockClear()
    window.addEventListener('Satchel', listener)
    stop = Satchel.watchTabs()
  })

  afterEach(() => {
    stop()
    Satchel.stcl = 'stcl'
    window.removeEventListener('Satchel', listener)
  })

  test('emits a "set" event when another tab saves an entry', () => {
    otherTabChanges({ newValue: NEW_ENTRY, oldValue: ENTRY })

    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveLastReturnedWith({
      action: 'set',
      key: KEY,
      newValue: NEW_ENTRY,
      oldValue: ENTRY,
      otherTab: true,
      storageArea: 'LocalStorage',
      url: URL
    })
  })

  test('emits a "bin" event when another tab removes an entry', () => {
    otherTabChanges({ oldValue: ENTRY })

    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveLastReturnedWith({
      action: 'bin',
      key: KEY,
      newValue: null,
      oldValue: ENTRY,
      otherTab: true,
      storageArea: 'LocalStorage',
      url: URL
    })
  })

  test.each([
    ['another prefix', { key: 'other.pocket.taco', newValue: ENTRY }],
    ['a longer prefix', { key: 'stclx.pocket.taco', newValue: ENTRY }],
    ['a value that is not JSON', { newValue: 'not json' }],
    ['JSON that is not a Satchel entry', { newValue: '{"data":1}' }],
    ['localStorage.clear()', { key: null }]
  ])('ignores %s', (_, init) => {
    otherTabChanges(init)
    expect(listener).not.toHaveBeenCalled()
  })

  test('follows a custom Satchel.stcl', () => {
    Satchel.stcl = 'tacoTruck'
    otherTabChanges({ newValue: ENTRY })
    expect(listener).not.toHaveBeenCalled()

    otherTabChanges({ key: 'tacoTruck.pocket.taco', newValue: ENTRY })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  test('emits once per change, however many times it is called', () => {
    Satchel.watchTabs()
    otherTabChanges({ newValue: ENTRY })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  test('stops when the returned function is called', () => {
    stop()
    otherTabChanges({ newValue: ENTRY })
    expect(listener).not.toHaveBeenCalled()
  })

  test('changes made in this tab have otherTab: false', () => {
    const taco = new Satchel('taco', {}, true)
    expect(listener.mock.results.at(-1).value.otherTab).toBe(false)
    taco.bin()
    expect(listener.mock.results.at(-1).value.otherTab).toBe(false)
  })
})

test('Satchel does not reflect other tabs unless watchTabs() is called', () => {
  const listener = jest.fn()
  window.addEventListener('Satchel', listener)
  otherTabChanges({ newValue: ENTRY })
  window.removeEventListener('Satchel', listener)
  expect(listener).not.toHaveBeenCalled()
})
