/* ! @preserve @bnjmnrsh/satchel v0.3.0 | (c) 2026 bnjmnrsh | ISC | https://github.com/bnjmnrsh/satchel */
/**
 * Tools for managing Satchel pockets.
 */

/**
 * Emit custom event for Satchel pocket operations.
 *
 * @param {object} [detail={}] Event details
 * @property {string|null} detail.pocket Name of the Storage pocket being cleaned
 * @property {number|null} detail.startingPocketKeys The number of keys in the pocket before emptyPocket or tidyPocket
 * @property {number|null} detail.remainingPocketKeys The number of keys in the pocket after emptyPocket or tidyPocket
 * @property {number|null} detail.remainingKeysInStore The total number of keys remaining in the store
 * @property {string} detail.storageArea The type of Storage object
 * @property {boolean} detail.otherTab Always false: other tabs see a "bin" event for each key instead
 * @property {string} detail.url The URL of the document whose key changed
 * @property {string} detail.action The name of the Satchel function emitting the event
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
 * Removes all expired items from a given 'pocket' namespace.
 *
 * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
 * @param {string} [pocket='pocket'] Namespace prefix, default 'pocket'
 * @param {string} [stcl='stcl'] Satchel prefix, default 'stcl'
 * @returns {number[]|null} Tuple of [remainingPocketKeys, remainingKeysInStore], or null if no items were found.
 */
function tidyPocket(local = false, pocket = 'pocket', stcl = 'stcl') {
  const store = local ? window.localStorage : window.sessionStorage;
  const pocketKeys = getAllPocketKeys(local, pocket, stcl);
  if (!pocketKeys.length) return null

  pocketKeys.forEach((key) => {
    let item;
    try {
      item = JSON.parse(store.getItem(key));
    } catch {
      return // Not written by Satchel, so leave it alone
    }
    if (item?.expiry == null || item.expiry - Date.now() > 0) return
    store.removeItem(key);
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
