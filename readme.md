[![GitHub package.json version](https://img.shields.io/github/package-json/v/bnjmnrsh/Satchel)](https://github.com/bnjmnrsh/Satchel)
[![GitHub license](https://img.shields.io/github/license/bnjmnrsh/Satchel)](https://github.com/bnjmnrsh/Satchel/blob/main/LICENSE)
[![GitHub file size in bytes](https://img.shields.io/github/size/bnjmnrsh/Satchel/dist/Satchel.min.js)](https://raw.githubusercontent.com/bnjmnrsh/Satchel/main/dist/Satchel.min.js)
[![GitHub last commit](https://img.shields.io/github/last-commit/bnjmnrsh/Satchel/main)](https://github.com/bnjmnrsh/Satchel/)
[![GitHub issues](https://img.shields.io/github/issues/bnjmnrsh/Satchel)](https://github.com/bnjmnrsh/Satchel/issues)
![GitHub Workflow Status](https://img.shields.io/github/actions/workflow/status/bnjmnrsh/Satchel/github-actions.yml)
![Branches](./badges/coverage-branches.svg)
![Functions](./badges/coverage-functions.svg)
![Lines](./badges/coverage-lines.svg)
![Statements](./badges/coverage-statements.svg)
![Jest coverage](./badges/coverage-jest%20coverage.svg)

# Satchel

**A sessionStorage & localStorage utility with namespaced entries and extra Freshness.**

Browsers can store data with `localStorage` and `sessionStorage`, but they can't
tell you whether that data is still fresh. Satchel gives each entry an expiry time,
keeps related entries together, and tells your page when one changes.

## Table of Contents

- [When to use it](#when-to-use-it-)
- [Example](#example-)
- [Satchel and Bindle](#satchel-and-bindle-)
- [Installation](#installation-)
- [How to use](#how-to-use-)
- [Choosing sessionStorage or localStorage](#choosing-sessionstorage-or-localstorage-)
- [Pockets & Namespaces](#pockets--namespaces-)
- [Satchel Freshness](#satchel-freshness-)
- [Satchel Events](#satchel-events-)
- [Satchel Instance Methods](#satchel-instance-methods-)
- [Satchel Static Methods](#satchel-static-methods-)
- [Optional imports in bindle.js](#optional-imports-in-bindlejs-)
- [Types](#types-)
- [License & Copyright](#license-isc-)

---
## When to use it [↑](#table-of-contents)

- **To avoid repeating requests.** Save an API response, and only ask again once
  it has expired.
- **To have something to show when a request fails.** Expired entries stay until
  you remove them, so you can still use one if the visitor is offline.
- **To remember something for a while**, such as hiding a notice for a week.
- **To keep a page up to date.** Satchel emits an event when an entry changes,
  and can report changes made in other tabs.

[Signal-v-Noise](https://bnjmnrsh-projs.github.io/signal-v-noise/) is a New York Times demo news
reader. Most services limit the number of requests a caller can make and the NYT is no exception. Satchel stores each news endpoint for five minutes. If a later request fails, the reader shows the stored copy instead, and if a user is offline, it can still show previously loaded content.

Satchel is not meant to store anything private, as any script on the page can read it. It's also not meant to store anything important or long term, as browsers and visitors can clear it at any time.

---
## Example [↑](#table-of-contents)

```javascript
import { Satchel } from '@bnjmnrsh/satchel'

const fiveMinutes = 5 * 60 * 1000

async function getNews(section) {
  // Look in localStorage (true), in a pocket called 'news'
  const saved = Satchel.getSatchel(section, true, 'news')
  if (saved?.isFresh()) return saved.get().data.stories

  try {
    const response = await fetch(`/api/news/${section}`)
    if (!response.ok) throw new Error(`The news API returned ${response.status}`)
    const stories = await response.json()
    const expiry = Date.now() + fiveMinutes
    Satchel.setKey(section, { data: { stories }, expiry }, true, 'news')
    return stories
  } catch (error) {
    // An old copy is better than nothing
    if (saved) return saved.get(true).data.stories
    throw error
  }
}
```

---
## Satchel and Bindle [↑](#table-of-contents)

Every entry belongs to a **pocket**, which is a named group such as `news`.
Satchel works with one entry at a time. Bindle works with a whole pocket.

| To | Use |
| --- | --- |
| Save, read or remove an entry | Satchel |
| Check whether an entry has expired | Satchel |
| Hear about changes | Satchel |
| List the entries in a pocket | Bindle: `getAllPocketKeys()` |
| Remove the expired ones, or those older than a given date | Bindle: `tidyPocket()` |
| Remove all of them, such as when someone logs out | Bindle: `emptyPocket()` |

Satchel never removes expired entries by itself, so use `tidyPocket()` if they
would otherwise build up. To keep old copies to fall back on, [give it a
date](#tidypocket----arraynull), and it only removes those last saved before then.

Bindle comes with Satchel but is imported separately, so you can leave it out if
you don't need it.

---
## Installation [↑](#table-of-contents)

Use `npm` to install Satchel from GitHub targeting a specific tag; drop everything after the hash if you just want the latest version.

```bash
npm i https://github.com/bnjmnrsh/Satchel#0.4.0
```

TypeScript types are included: see [Types](#types-).

---
## How to use [↑](#table-of-contents)

```javascript
import { Satchel } from '@bnjmnrsh/satchel'

const twoHours = 7200 * 1000 // milliseconds
const taco = new Satchel('taco', { data: 'a tasty treat', expiry: Date.now() + twoHours }, false, 'pocket')

console.log(taco.isFresh())
// true

console.log(taco.get())
// returns { data: 'a tasty treat', expiry: 1666020818656, _creation: 1666013618656, _updated: 1666013618656 }
```

`Satchel` can be passed the following parameters during instantiation:

```javascript
Satchel(
  key: string, // required
  cargo: object { data: number|string|object|null, expiry: number|null },
  localStore: boolean, // defaults to false for sessionStorage
  pocket: string // optional namespace, defaults to 'pocket'
)
```
At a minimum, `Satchel` requires a `key` to instantiate. During setup, if not provided any further values, `Satchel` will create a `sessionStorage` (default) or `localStorage` entry with a string representation of a default `cargo` object:
```javascript
{ data: null, expiry: null, _creation: number, _updated: number }
```

`Satchel`'s cargo object contains four properties:
  - `data`: can be a number, string, or serializable object †. Arrays need to go inside an object, such as `{ items: [] }`
  - `expiry`: an optional number, representing a future UNIX timestamp in milliseconds
  - `_creation`: a UNIX timestamp in milliseconds for when the entry was first saved (cannot be modified directly) ††
  - `_updated`: a UNIX timestamp in milliseconds for when it was last saved (cannot be modified directly) ††

`Satchel` throws a `TypeError` if the `key` is missing or any of these values is the wrong type.

Both the `data` and `expiry` properties default to `null`. You can update and retrieve these values using [`.set()`](#set---satchel-object) and [`.get()`](#get---objectfalsenull)††.

```javascript
const taco = new Satchel('taco')
console.log(taco.get())
// { data: null, expiry: null, _creation: 1666884532131, _updated: 1666884532131 }

taco.set({ data: 'a tasty treat' })
console.log(taco.get())
// { data: 'a tasty treat', expiry: null, _creation: 1666884532131, _updated: 1666884537204 }
```

> † ⚠️ NOTE: `localStorage` and `sessionStorage` can only hold string values. Any data passed to `Satchel.set()` is run through [`JSON.stringify()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify#description), which has inherent limitations affecting deeply nested objects, circular references, and [very large numbers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt).

> †† ☝️ NOTE: `Satchel` records these times itself. Saving to an existing key changes `_updated` but not `_creation`, unless you remove the key with [`.bin()`](#bin---booleannull) first.

See also [`Satchel.setKey()`](#satchelsetkey----undefined).

---
## Choosing sessionStorage or localStorage [↑](#table-of-contents)

`Satchel` uses `sessionStorage` by default. You can specify `localStorage` by passing `true` as a third parameter during instantiation:

```javascript
const localTaco = new Satchel('localTaco', { data: 'a yummy treat' }, true)
```

---
## Pockets & Namespaces [↑](#table-of-contents)
`Satchel` scopes all of its entries using a 'pocket' namespace, which can be modified as needed as the fourth parameter during instantiation:

```javascript
// default 'pocket' namespace
const taco1 = new Satchel('taco', { data: 'a yummy treat' }, false)
console.log(taco1.getKey())
// stcl.pocket.taco <- default 'stcl.pocket' namespace

const taco2 = new Satchel('taco', { data: 'a yummy treat' }, false, 'tacoTruck')
console.log(taco2.getKey())
// stcl.tacoTruck.taco <-- custom 'stcl.tacoTruck' pocket namespace
```

The `stcl` prefix of the storage key may be customized prior to instantiation by setting the `Satchel.stcl` property:

```javascript
Satchel.stcl = 'restaurant'
const taco = new Satchel('taco', { data: 'a yummy treat' }, false)
console.log(taco.getKey()) // restaurant.pocket.taco <-- prefixed namespace
```

`Satchel.stcl` is both a `getter` and `setter`, so it can be used to retrieve the value if required. This can be useful when working with the optional functions found in [bindle.js](#optional-imports-in-bindlejs-).

---
## Satchel Freshness [↑](#table-of-contents)
Satchel provides several methods to manage key freshness. By default, [`.get()`](#get---objectfalsenull) will only return values that are fresh by testing freshness with [`.isFresh()`](#isfresh---booleannull) internally. This behavior can be overridden by passing `.get(true)`, which will return values from the store regardless of freshness.

The [`.age()`](#age---objectnull) helper method returns an object of age-related values for a given store key. The returned object includes the properties `age` (milliseconds), which is the time since the entry was last saved, and the UNIX timestamps (milliseconds) `creation` and `updated`, for when it was first and last saved. It also includes an `expiry` property and a `fresh` boolean property indicating the record's current freshness state.

See also the optional import [`tidyPocket()`](#tidypocket----arraynull), which removes any stale or old records from a given 'pocket' in a store.

---
## Satchel Events [↑](#table-of-contents)

Satchel's [`set()`](#set---satchel-object) and [`bin()`](#bin---booleannull) methods emit `Satchel` custom events which largely mirror the properties of the [StorageEvent API](https://developer.mozilla.org/en-US/docs/Web/API/StorageEvent), albeit nested within the `e.detail` CustomEvent property. By default, `Satchel` events are limited to the current browser tab. To also hear about changes made in other tabs, see [Events from other tabs](#events-from-other-tabs-).

Basic Usage:
```javascript
const fn = function (e) {
  if (e.type !== 'Satchel') return
  console.log(e.detail)
}

window.addEventListener('Satchel', fn)

new Satchel('taco', { data: 'a tasty treat' })
```
The event emitted by the above code could look something like this:

```javascript
// e.detail
{
  action: 'set',
  key: 'stcl.pocket.taco',
  newValue: '{"data":"a tasty treat","expiry":null,"_creation":1666013618656,"_updated":1666013618656}',
  oldValue: null,
  otherTab: false, // true if the change was made in another tab
  storageArea: 'SessionStorage',
  url: 'http://localhost:8080' // window.location.href
}
```

The `action` property indicates the `Satchel` method that fired the event.

Additionally, the optional imports [`tidyPocket()`](#tidypocket----arraynull) and [`emptyPocket()`](#emptypocket----arraynull) emit events with details related to these operations. See [bindle.js](#optional-imports-in-bindlejs-) for details.

### Events from other tabs [↑](#table-of-contents)

Pages on the same origin share `localStorage`, so another tab can change an entry that your page is using. Call `Satchel.watchTabs()` once to receive those changes as `Satchel` events too:

```javascript
const stop = Satchel.watchTabs()

window.addEventListener('Satchel', (e) => {
  if (e.detail.otherTab) {
    console.log(`${e.detail.url} changed ${e.detail.key}`)
  }
})

stop() // stop watching
```

These events have the same properties as any other `set` or `bin` event, with `otherTab: true` and the `url` of the page that made the change.

- Only entries saved by `Satchel` under the current `Satchel.stcl` prefix are reported.
- Saving the same data again is reported too, as its `_updated` time is new.
- `tidyPocket()` and `emptyPocket()` arrive as a `bin` event for each entry they remove.
- `localStorage.clear()` is not reported.
- `sessionStorage` is not shared between tabs.

> ⚠️ NOTE: If your listener saves to `Satchel`, check `e.detail.otherTab` first. Otherwise two open tabs can keep triggering each other.

---
## Satchel Instance Methods [↑](#table-of-contents)
To work with stored data, `Satchel` provides the following instance methods.

---
#### `.age() -> object|null`

Returns an object of age-related values, or `null` if the key is not found in the store.

```javascript
{
  age: 704915, // number, milliseconds since the entry was last saved
  creation: 1666013618656, // UNIX timestamp (ms) for when it was first saved
  updated: 1666013620112, // UNIX timestamp (ms) for when it was last saved
  expiry: 1666013623656, // UNIX timestamp (ms) for when this key expires
  fresh: false // boolean indicating whether the current key is fresh
}
```

Every save counts, including one that only changes the expiry. Opening an entry with `new Satchel(key)` doesn't. Entries saved before version 0.4.0 don't have an `_updated` time, so until they are next saved, `age` and `updated` use the time they were first saved.

Usage: `console.log(taco.age())`

---
#### `.bin() -> boolean|null`

Removes the key associated with the current `Satchel` instance from storage. Returns `true` if the key was removed and `null` if the key for the current instance could not be found in the store.

Usage: `console.log(taco.bin()) // true`

##### [`CustomEvent`](#satchel-events-):
A successful `bin()` operation emits the following event:

```javascript
// e.detail
{
  action: 'bin',
  key: 'stcl.pocket.taco',
  newValue: null,
  oldValue: '{"data":"a tasty treat","expiry":null,"_creation":1666013618656,"_updated":1666013618656}',
  otherTab: false,
  storageArea: 'SessionStorage',
  url: String(window.location.href)
}
```

---
#### `.get() -> object|false|null`

If the stored entry is 'fresh', `.get()` returns the stored key object containing the properties:
- `data` (number|string|object|null)
- `expiry` (number in milliseconds, or null)
- `_creation` and `_updated` (UNIX timestamps in milliseconds)

If the entry is not 'fresh', `.get()` returns `false`.

The method accepts an optional boolean `.get(true)`, which forces it to return a stored entry regardless of whether the entry is 'fresh' or not.
If an entry cannot be found for the current key instance (for example, as the result of a previous `.bin()` operation), `.get()` returns `null`.

Usage:
```javascript
const taco = new Satchel('taco')
console.log(taco.get()) // { data: null, expiry: null, _creation: 1666884532131, _updated: 1666884532131 }
```

---
#### `.set() -> Satchel object`

Accepts a `cargo` object with either or both of two optional properties:
- `data` (number|string|object|null) Objects passed to `data` will be passed through `JSON.stringify()`.† Arrays need to go inside an object.
- `expiry` (number|null) Represents a future UNIX timestamp in milliseconds until the current entry expires.

As of version 0.2.3, `cargo.data` and `cargo.expiry` can be set independently.

Usage:
```javascript
const _24h = 86400 * 1000
const taco = new Satchel('taco', { data: 'a tasty treat' })
taco.set({ expiry: Date.now() + _24h })
```

> † ⚠️ NOTE: `localStorage` and `sessionStorage` can only hold string values. Any data passed to `Satchel.set()` is run through [`JSON.stringify()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify#description), which has inherent limitations affecting deeply nested objects, circular references, and [very large numbers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt).

##### [`CustomEvent`](#satchel-events-):
```javascript
// e.detail
{
  action: 'set',
  key: 'stcl.pocket.taco',
  newValue: '{"data":"a great snack","expiry":null,"_creation":1666013618656,"_updated":1666013685920}',
  oldValue: '{"data":"a tasty treat","expiry":null,"_creation":1666013618656,"_updated":1666013618656}',
  otherTab: false,
  storageArea: 'SessionStorage',
  url: 'http://localhost:8080'
}
```
---
#### `.isFresh() -> boolean|null`

Returns a `boolean` indicating the freshness of the current key in storage, or `null` if the key could not be found.

Usage:
```javascript
console.log(taco.isFresh()) // true
```
---
#### `.getKey() -> string`

Returns a dot-separated string representing the key of the current Satchel instance, including prefix and 'pocket' namespaces. Note that `getKey()` returns the key value as stored on the current `Satchel` instance, and is _not_ proof that the key currently exists in storage.
The default instance namespace is `stcl`, and the default "pocket" namespace is `pocket`.

See notes on [Pockets & Namespaces](#pockets--namespaces-).

Usage:
```javascript
const taco = new Satchel('taco')
console.log(taco.getKey()) // "stcl.pocket.taco"
```

---
## Satchel Static Methods [↑](#table-of-contents)
These are called on `Satchel` itself, rather than on an instance.

---

### `Satchel.getSatchel() --> Satchel|null`
`Satchel.getSatchel(key, local = false, pocket = 'pocket')`

Returns a `Satchel` instance if the key is found in storage, or `null` if not found. Accepts a `string` for the `key` (required), a `boolean` for the storage area, and a `string` for the `pocket` namespace (optional). Default is `false` for `sessionStorage`, `true` for `localStorage`.

This only reads: unlike `new Satchel()`, it never creates or changes an entry, and no event is emitted. Expired entries are found too, so check [`.isFresh()`](#isfresh---booleannull) if that matters.

Usage:
```javascript
const taco = Satchel.getSatchel('taco', true, 'myPocket')
if (taco?.isFresh()) console.log(taco.get().data)
```

---

### `Satchel.setKey() --> undefined`
`Satchel.setKey(key, cargo = {}, local = false, pocket = 'pocket')`

For when you want to use `Satchel` for its side effects only and don't need an instance returned. This is a thin wrapper around `new Satchel()`. If the key already exists it is updated, and anything missing from `cargo` keeps its stored value. See [How to use](#how-to-use-) for a full list of options.

Usage:
```javascript
Satchel.setKey('taco', { data: 'a tasty treat' }, true, 'myPocket')
```

---

### `Satchel.watchTabs() --> Function`

Emits `Satchel` events for changes made in other tabs. Returns a function that stops watching. Calling it more than once has no extra effect. See [Events from other tabs](#events-from-other-tabs-).

Usage: `const stop = Satchel.watchTabs()`

---

### `Satchel.stcl`

The prefix at the start of every storage key, which is `'stcl'` by default. This is a property rather than a method: read it, or set it to a `string` before creating any entries. Entries saved under another prefix won't be found. Anything other than a string throws a `TypeError`. See [Pockets & Namespaces](#pockets--namespaces-).

Usage: `Satchel.stcl = 'restaurant'`

---
## Optional imports in bindle.js [↑](#table-of-contents)

`Satchel` comes with `bindle.js`, which adds optional methods to help manage pocket namespaces.

```javascript
import { getAllPocketKeys, tidyPocket, emptyPocket } from '@bnjmnrsh/satchel/dist/bindle'
```
### `getAllPocketKeys() --> Array`
`getAllPocketKeys(local = false, pocket = 'pocket', stcl = 'stcl')`

Returns an array of all 'pocket' namespace keys regardless of freshness. Accepts a boolean for the storage area (defaulting to `false` for `sessionStorage`, `true` for `localStorage`), a string for the 'pocket' to look for (default is `'pocket'`), and an optional `stcl` string if a custom prefix has been set on `Satchel.stcl`.

Usage:

```javascript
console.log(getAllPocketKeys(false)) // ['stcl.pocket.taco', ...]

// With a custom prefix:
Satchel.stcl = 'tacoTruck'
console.log(getAllPocketKeys(false, 'pocket', Satchel.stcl)) // ['tacoTruck.pocket.taco', ...]
```
### `tidyPocket() --> Array|null`
`tidyPocket(local = false, pocket = 'pocket', stcl = 'stcl', before)`

Removes expired items from a pocket. Accepts a `boolean` for the storage area (defaulting to `false` for `sessionStorage`, `true` for `localStorage`), a string for the 'pocket' namespace (default is `'pocket'`), and an optional `stcl` `string` if a namespace prefix has been set on `Satchel.stcl`.

Returns an array containing the number of items remaining in the pocket and the total number of items remaining in the store regardless of namespace. If no items are found for a given 'pocket', `null` is returned.

Usage:
```javascript
tidyPocket(true, 'myPocket') // example return [2, 5]
```

To clear out old entries instead, pass a UNIX timestamp in milliseconds as `before`. This removes the entries last saved before then, whether or not they have expired, and keeps the rest:

```javascript
const oneWeek = 7 * 24 * 60 * 60 * 1000
tidyPocket(true, 'myPocket', 'stcl', Date.now() - oneWeek)
```

This lets you keep recently expired entries to fall back on, and clear out those that never expire. It throws a `TypeError` if `before` is not a number.

### `emptyPocket() --> Array|null`
`emptyPocket(local = false, pocket = 'pocket', stcl = 'stcl')`

Completely empties a store of all keys within a given 'pocket' namespace, regardless of freshness. Accepts a `boolean` for the storage area (defaulting to `false` for `sessionStorage`, `true` for `localStorage`), a string for the 'pocket' namespace (default is `'pocket'`), and an optional `stcl` `string` if a namespace prefix has been set on `Satchel.stcl`.

Returns an array containing the number of items remaining in the pocket (which for `emptyPocket()` should always be `0`) and the total number of items remaining in the store regardless of namespace. If no items are found for a given 'pocket', `null` is returned.

Usage:
```javascript
// Local Store
emptyPocket(true) // example return [0, 5]
```

---
## Types [↑](#table-of-contents)

`Satchel` is written in JavaScript, and comes with types for TypeScript. Editors such as VS Code also use them to suggest options in plain JavaScript.

```typescript
import { Satchel, type Cargo, type EventDetail } from '@bnjmnrsh/satchel'

const cargo: Cargo = { data: { filling: 'beans' }, expiry: Date.now() + 5000 }
const taco = new Satchel('taco', cargo)

const entry = taco.get() // Entry | false | null
if (entry) {
  // Satchel doesn't know what you stored, so tell TypeScript
  const data = entry.data as { filling: string }
  console.log(data.filling)
}

window.addEventListener('Satchel', (e) => {
  const { action, key } = (e as CustomEvent<EventDetail>).detail
  console.log(action, key)
})
```

To have mistakes reported in a JavaScript file too, add `// @ts-check` at the top. You can then use the types in comments:

```javascript
// @ts-check
import { Satchel } from '@bnjmnrsh/satchel'

/** @type {import('@bnjmnrsh/satchel').Cargo} */
const cargo = { data: 'a tasty treat' }
Satchel.setKey('taco', cargo)
```

| Type | What it describes |
| --- | --- |
| `Cargo` | What you pass to `new Satchel()`, `.set()` and `Satchel.setKey()`: `data` and `expiry`, both optional |
| `CargoData` | What `data` can be: a number, string, object or `null` |
| `Entry` | What [`.get()`](#get---objectfalsenull) returns for a stored entry |
| `Age` | What [`.age()`](#age---objectnull) returns |
| `EventDetail` | The `e.detail` of [events](#satchel-events-) with the action `set` or `bin` |
| `PocketEventDetail` | The `e.detail` of events with the action `tidyPocket` or `emptyPocket`. Import this one from `@bnjmnrsh/satchel/dist/bindle` |

---
## LICENSE [ISC](./LICENSE) [↑](#table-of-contents)
Copyright (c) 2022 Benjamin O. Rush ([bnjmnrsh](https://github.com/bnjmnrsh)).