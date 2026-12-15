/* ! @preserve @bnjmnrsh/satchel v0.4.0 | (c) 2026 bnjmnrsh | ISC | https://github.com/bnjmnrsh/satchel */
/**
 * What can be stored: a number, string, plain object or null.
 *
 * @typedef {Record<string, unknown>|string|number|null} CargoData
 */

/**
 * The values to save. Either can be left out.
 *
 * @typedef {object} Cargo
 * @property {CargoData} [data] The data to be saved
 * @property {number|null} [expiry] Expiry timestamp (ms), or null to never expire
 */

/**
 * An entry as it is kept in Storage.
 *
 * @typedef {object} Entry
 * @property {CargoData} data The stored data
 * @property {number|null} expiry Expiry timestamp (ms), or null if it never expires
 * @property {number} _creation When it was first saved (ms timestamp)
 * @property {number} [_updated] When it was last saved (ms timestamp). Missing if saved before version 0.4.0
 */

/**
 * Age and freshness of an entry.
 *
 * @typedef {object} Age
 * @property {number} age Milliseconds since the entry was last saved
 * @property {number} creation When it was first saved (ms timestamp)
 * @property {number} updated When it was last saved (ms timestamp)
 * @property {number|null} expiry Expiry timestamp (ms), or null if it never expires
 * @property {boolean} fresh Whether the entry is fresh
 */

/**
 * The `detail` of a Satchel event.
 *
 * @typedef {object} EventDetail
 * @property {string|null} key Name of the Storage key being modified
 * @property {string|null} newValue The updated value of the Storage key
 * @property {string|null} oldValue The old value of the Storage key
 * @property {string|null} storageArea The type of Storage: 'LocalStorage' or 'SessionStorage'
 * @property {string|null} action What happened to the key: 'set' or 'bin'
 * @property {boolean} otherTab Whether the change was made in another tab
 * @property {string} url The URL of the document that made the change
 */

/**
 * A utility for managing the freshness of namespaced sessionStorage and localStorage entries.
 */
class Satchel {
  /** @type {string|undefined} */
  static _stcl
  /**
   * Passed by getSatchel() in place of a cargo, to leave the stored entry as it is
   *
   * @type {Cargo}
   */
  static #KEEP = {}
  #pocketKey
  #store
  #settings

  /**
   * @class Satchel
   * @classdesc Create a new Satchel instance
   * @param {string} key Storage key
   * @param {Cargo} [cargo={}] The cargo payload to be saved to Storage
   * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
   * @param {string} [pocket='pocket'] Namespace for Storage keys, default is 'pocket'
   */
  constructor(key, cargo = {}, local = false, pocket = 'pocket') {
    this.#store = local ? window.localStorage : window.sessionStorage;
    if (!key) {
      throw new TypeError('Satchel: a "key" is required.')
    }
    if (typeof key !== 'string') {
      throw new TypeError('Satchel: "key" must be a string.')
    }
    if (!Satchel.#isObject(cargo)) {
      throw new TypeError('Satchel: {cargo} must be an object.')
    }
    if (typeof local !== 'boolean') {
      throw new TypeError('Satchel: "local" must be a boolean.')
    }
    if (typeof pocket !== 'string') {
      throw new TypeError('Satchel: "pocket" must be a string.')
    }

    this.#pocketKey = `${Satchel.stcl}.${pocket}.${key}`;
    if (cargo === Satchel.#KEEP) return

    this.#settings = { data: undefined, expiry: undefined };

    cargo = { ...this.#settings, ...cargo };

    // Set the cargo to Storage
    this.set(cargo);
  }

  /**
   * Setter for Satchel.stcl; must be a string.
   *
   * @param {string} prefix The prefix for Storage keys
   * @static
   * @memberof Satchel
   */
  static set stcl(prefix) {
    if (typeof prefix !== 'string') {
      throw new TypeError('Satchel.stcl must be a string.')
    }
    this._stcl = prefix;
  }

  /**
   * Getter for the Satchel.stcl property.
   * Returns the prefix for the current Satchel instance, defaulting to 'stcl'.
   *
   * @returns {string} The prefix
   * @static
   * @memberof Satchel
   */
  static get stcl() {
    return this._stcl ? this._stcl : 'stcl'
  }

  /**
   * Returns an object of age and freshness related data.
   *
   * @returns {Age|null} An age object representing the age of the current Store key.
   */
  age() {
    const store = Satchel.#parse(this.#store.getItem(this.#pocketKey));
    if (!store) return null
    // Entries from before version 0.4.0 only know when they were first saved
    const updated = store._updated ?? store._creation;
    return {
      age: Date.now() - updated,
      creation: store._creation,
      updated,
      expiry: store.expiry ?? null,
      fresh: this.isFresh() === true
    }
  }

  /**
   * Remove the current namespaced key from the store.
   *
   * @returns {boolean|null} Returns true on success, or null if no record is found.
   */
  bin() {
    const item = this.#store.getItem(this.#pocketKey);
    if (!item) return null
    this.#store.removeItem(this.#pocketKey);
    Satchel.#emit({
      key: this.#pocketKey,
      oldValue: item,
      storageArea: Satchel.#storageAreaString(this.#store),
      action: 'bin'
    });
    return true
  }

  /**
   * Get the data for the current Storage key.
   *
   * @param {boolean} [getStale=false] Flag to return stale entries regardless of freshness
   * @returns {Entry|false|null} The stored entry, false if stale, or null if not found.
   */
  get(getStale = false) {
    const store = Satchel.#parse(this.#store.getItem(this.#pocketKey));
    if (!store) return null
    return getStale || this.isFresh() ? store : false
  }

  /**
   * Sets the cargo object for a given key and namespace.
   *
   * @param {Cargo} [cargo={}] The values to save; any left out keep their stored value
   * @returns {Satchel} This instance
   */
  set({ data, expiry } = {}) {
    // Check if a key exists in store already
    const oldValue = this.#store.getItem(this.#pocketKey);
    const existing = Satchel.#parse(oldValue);
    const isChange = data !== undefined || expiry !== undefined;
    // Allow data and expiry to be set independently
    data = data === undefined ? (existing?.data ?? null) : data;
    expiry = expiry === undefined ? (existing?.expiry ?? null) : expiry;

    if (
      data !== null &&
      typeof data !== 'string' &&
      typeof data !== 'number' &&
      !Satchel.#isObject(data)
    ) {
      throw new TypeError(
        'Satchel.set({data}): must be either null or a number, string or object.'
      )
    }

    if (
      expiry !== null &&
      (typeof expiry !== 'number' || Number.isNaN(expiry))
    ) {
      throw new TypeError(
        'Satchel.set({expiry}): "expiry" must be null or a number.'
      )
    }
    if (data && Satchel.#isObject(data)) {
      try {
        JSON.parse(JSON.stringify(data));
      } catch (e) {
        throw new TypeError(`Satchel.set({data}): ${e}`, { cause: e })
      }
    }

    const now = Date.now();
    const temp = {};
    temp.data = data ?? null;
    temp.expiry = expiry ?? null;

    // Don't overwrite existing creation time
    temp._creation = existing?._creation || now;
    // Opening an entry without changing it, as new Satchel(key) does, isn't an update
    temp._updated =
      (!isChange && (existing?._updated ?? existing?._creation)) || now;
    // Set storage values
    this.#store.setItem(this.#pocketKey, JSON.stringify(temp));

    Satchel.#emit({
      key: this.#pocketKey,
      newValue: JSON.stringify(temp),
      oldValue,
      storageArea: Satchel.#storageAreaString(this.#store),
      action: 'set'
    });
    return this
  }

  /**
   * Check if the current item is fresh.
   *
   * @returns {boolean|null} true if the item has not expired, false if expired, or null if the record doesn't exist.
   */
  isFresh() {
    const store = Satchel.#parse(this.#store.getItem(this.#pocketKey));
    if (!store) return null
    return store.expiry == null ? true : store.expiry - Date.now() > 0
  }

  /**
   * Returns the current namespaced Store key (stcl.pocket.key), prefixed with Satchel.stcl.
   * Note that this is the internal reference to the key, not proof the key has been set in Storage.
   *
   * @returns {string} The key for the current pocket entry
   */
  getKey() {
    return this.#pocketKey
  }

  /**
   * Emulates the StorageEvent API, which may be preferable for some use cases.
   * https://developer.mozilla.org/en-US/docs/Web/API/StorageEvent
   *
   * Emit custom events for Satchel.
   *
   * @param {Partial<EventDetail>} [detail={}] Event details
   * @param {string} [url] The URL of the document that made the change, added as detail.url
   * @returns {boolean} Whether the event was not cancelled
   */
  static #emit(detail = {}, url = window.location.href) {
    const required = {
      key: null,
      newValue: null,
      oldValue: null,
      storageArea: null,
      action: null,
      otherTab: false
    };
    detail = { ...required, ...detail };
    detail.url = url;
    const event = new CustomEvent('Satchel', {
      bubbles: true,
      cancelable: true,
      detail
    });
    return document.dispatchEvent(event)
  }

  /**
   * Get the Storage type as a string: 'LocalStorage' or 'SessionStorage'.
   *
   * @param {Storage|null} store Storage object
   * @returns {string} The Storage type as a string: 'LocalStorage' or 'SessionStorage'
   */
  static #storageAreaString(store) {
    return store === window.localStorage ? 'LocalStorage' : 'SessionStorage'
  }

  /**
   * Test if a value is a plain object.
   *
   * @param {unknown} value The value to be checked
   * @returns {boolean} Whether it is a plain object
   */
  static #isObject(value) {
    return (
      typeof value === 'object' &&
      value !== null &&
      value.constructor === Object
    )
  }

  /**
   * Parse a stored entry.
   *
   * @param {string|null} item The stored string
   * @returns {Entry|null} The entry, or null if it is missing or is not one of Satchel's
   */
  static #parse(item) {
    if (!item) return null
    try {
      const entry = JSON.parse(item);
      return Satchel.#isObject(entry) ? entry : null
    } catch {
      return null
    }
  }

  /**
   * Returns an instance of Satchel associated with the given key, store, and pocket, or null if none is found.
   * This only reads: it does not change the stored entry or emit an event.
   *
   * @param {string} key Key for the stored item
   * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
   * @param {string} [pocket='pocket'] Namespace prefix, default 'pocket'
   * @returns {Satchel|null} New Satchel instance or null
   */
  static getSatchel(key, local = false, pocket = 'pocket') {
    if (!key) {
      throw new TypeError('Satchel.getSatchel(key): a "key" is required.')
    }
    if (typeof key !== 'string') {
      throw new TypeError('Satchel.getSatchel(key): "key" must be a string.')
    }
    if (typeof local !== 'boolean') {
      throw new TypeError(
        'Satchel.getSatchel(key, local): "local" must be a boolean.'
      )
    }
    if (typeof pocket !== 'string') {
      throw new TypeError(
        'Satchel.getSatchel(key, local, pocket): "pocket" must be a string.'
      )
    }

    const pocketKey = `${Satchel.stcl}.${pocket}.${key}`;
    const store = local ? window.localStorage : window.sessionStorage;
    if (!Satchel.#parse(store.getItem(pocketKey))) return null

    return new Satchel(key, Satchel.#KEEP, local, pocket)
  }

  /**
   * A static method for setting a Satchel key, without calling `new Satchel`.
   * Use when you want Satchel only for its side effects.
   *
   * @param {string} key Storage key
   * @param {Cargo} [cargo={}] The cargo payload to be saved to Storage
   * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
   * @param {string} [pocket='pocket'] Namespace for Storage keys, default is 'pocket'
   * @returns {undefined}
   */
  static setKey(key, cargo = {}, local = false, pocket = 'pocket') {
    new Satchel(key, cargo, local, pocket);
  }

  /**
   * Emit Satchel events for changes that other tabs make to Satchel entries.
   * Calling it more than once has no extra effect.
   *
   * @returns {function(): void} Call this to stop watching
   */
  static watchTabs() {
    window.addEventListener('storage', Satchel.#onStorage);
    return () => window.removeEventListener('storage', Satchel.#onStorage)
  }

  /**
   * Re-emit a browser storage event as a Satchel event. Browsers only fire
   * these in the pages that did not make the change.
   *
   * @param {StorageEvent} e The storage event
   */
  static #onStorage({ key, newValue, oldValue, storageArea, url }) {
    if (!key?.startsWith(`${Satchel.stcl}.`)) return

    const entry = Satchel.#parse(newValue ?? oldValue);
    if (!entry || !('_creation' in entry)) return

    Satchel.#emit(
      {
        key,
        newValue,
        oldValue,
        storageArea: Satchel.#storageAreaString(storageArea),
        action: newValue === null ? 'bin' : 'set',
        otherTab: true
      },
      url
    );
  }
}

export { Satchel };
//# sourceMappingURL=Satchel.js.map
