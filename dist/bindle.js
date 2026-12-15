/* ! @preserve @bnjmnrsh/satchel v0.4.0 | (c) 2026 bnjmnrsh | ISC | https://github.com/bnjmnrsh/satchel */
/**
 * Tools for managing Satchel pockets.
 */

/**
 * The `detail` of a Satchel event about a whole pocket.
 *
 * @typedef {object} PocketEventDetail
 * @property {string|null} pocket Name of the Storage pocket being cleaned
 * @property {number|null} startingPocketKeys The number of keys in the pocket before emptyPocket or tidyPocket
 * @property {number|null} remainingPocketKeys The number of keys in the pocket after emptyPocket or tidyPocket
 * @property {number|null} remainingKeysInStore The total number of keys remaining in the store
 * @property {string|null} storageArea The type of Storage: 'LocalStorage' or 'SessionStorage'
 * @property {boolean} otherTab Always false: other tabs see a "bin" event for each key instead
 * @property {string} url The URL of the document whose key changed
 * @property {string|null} action The name of the function emitting the event
 */

/**
 * Emit custom event for Satchel pocket operations.
 *
 * @param {Partial<PocketEventDetail>} [detail={}] Event details
 * @returns {boolean} Whether the event was not cancelled
 */
function emitPocket(detail = {}) {
  const required = {
    action: null,
    pocket: null,
    remainingPocketKeys: null,
    startingPocketKeys: null,
    remainingKeysInStore: null,
    storageArea: null,
    otherTab: false
  };
  detail = { ...required, ...detail };
  detail.url = window.location.href;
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
 * @param {Storage} store Storage object
 * @returns {string} The Storage type as a string: 'LocalStorage' or 'SessionStorage'
 */
function storageAreaString(store) {
  return store === window.localStorage ? 'LocalStorage' : 'SessionStorage'
}

/**
 * Returns an array of keys for a 'pocket' namespace.
 *
 * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
 * @param {string} [pocket='pocket'] Namespace prefix, default 'pocket'
 * @param {string} [stcl='stcl'] Satchel prefix, default 'stcl'
 * @returns {string[]} Array of Storage keys for the current pocket.
 */
function getAllPocketKeys(local = false, pocket = 'pocket', stcl = 'stcl') {
  const store = local ? window.localStorage : window.sessionStorage;
  const prefix = `${stcl}.${pocket}.`;

  return Object.keys(store).filter((key) => key.startsWith(prefix))
}

/**
 * Removes all expired items from a given 'pocket' namespace. If `before` is given,
 * removes the items last saved before then instead, whether or not they have expired.
 *
 * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
 * @param {string} [pocket='pocket'] Namespace prefix, default 'pocket'
 * @param {string} [stcl='stcl'] Satchel prefix, default 'stcl'
 * @param {number} [before] Timestamp (ms), such as Date.now() minus a week
 * @returns {number[]|null} Tuple of [remainingPocketKeys, remainingKeysInStore], or null if no items were found.
 */
function tidyPocket(
  local = false,
  pocket = 'pocket',
  stcl = 'stcl',
  before = undefined
) {
  if (
    before !== undefined &&
    (typeof before !== 'number' || Number.isNaN(before))
  ) {
    throw new TypeError('tidyPocket(): "before" must be a number.')
  }
  const store = local ? window.localStorage : window.sessionStorage;
  const pocketKeys = getAllPocketKeys(local, pocket, stcl);
  if (!pocketKeys.length) return null

  pocketKeys.forEach((key) => {
    let item;
    try {
      item = JSON.parse(store.getItem(key) ?? 'null');
    } catch {
      return // Not written by Satchel, so leave it alone
    }
    const isDue =
      before === undefined
        ? item?.expiry != null && item.expiry - Date.now() <= 0
        : (item?._updated ?? item?._creation) < before;
    if (isDue) store.removeItem(key);
  });

  const remainingPocketKeys = getAllPocketKeys(local, pocket, stcl);

  emitPocket({
    action: 'tidyPocket',
    pocket,
    remainingPocketKeys: remainingPocketKeys.length,
    remainingKeysInStore: store.length,
    startingPocketKeys: pocketKeys.length,
    storageArea: storageAreaString(store)
  });
  return [remainingPocketKeys.length, store.length]
}

/**
 * Clears all items regardless of freshness from a given 'pocket' namespace.
 *
 * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
 * @param {string} [pocket='pocket'] Namespace prefix, default 'pocket'
 * @param {string} [stcl='stcl'] Satchel prefix, default 'stcl'
 * @returns {number[]|null} The number of pocket-keys remaining in store, which if successful should be [0, store.length].
 */
function emptyPocket(local = false, pocket = 'pocket', stcl = 'stcl') {
  const store = local ? window.localStorage : window.sessionStorage;
  const pocketKeys = getAllPocketKeys(local, pocket, stcl);
  if (!pocketKeys.length) return null

  pocketKeys.forEach((key) => {
    store.removeItem(key);
  });

  const remainingPocketKeys = getAllPocketKeys(local, pocket, stcl);

  emitPocket({
    action: 'emptyPocket',
    pocket,
    remainingPocketKeys: remainingPocketKeys.length,
    remainingKeysInStore: store.length,
    startingPocketKeys: pocketKeys.length,
    storageArea: storageAreaString(store)
  });
  return [remainingPocketKeys.length, store.length]
}

export { emptyPocket, getAllPocketKeys, tidyPocket };
//# sourceMappingURL=bindle.js.map
