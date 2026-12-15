/**
 * The `detail` of a Satchel event about a whole pocket.
 */
export type PocketEventDetail = {
    /**
     * Name of the Storage pocket being cleaned
     */
    pocket: string | null;
    /**
     * The number of keys in the pocket before emptyPocket or tidyPocket
     */
    startingPocketKeys: number | null;
    /**
     * The number of keys in the pocket after emptyPocket or tidyPocket
     */
    remainingPocketKeys: number | null;
    /**
     * The total number of keys remaining in the store
     */
    remainingKeysInStore: number | null;
    /**
     * The type of Storage: 'LocalStorage' or 'SessionStorage'
     */
    storageArea: string | null;
    /**
     * Always false: other tabs see a "bin" event for each key instead
     */
    otherTab: boolean;
    /**
     * The URL of the document whose key changed
     */
    url: string;
    /**
     * The name of the function emitting the event
     */
    action: string | null;
};
/**
 * Clears all items regardless of freshness from a given 'pocket' namespace.
 *
 * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
 * @param {string} [pocket='pocket'] Namespace prefix, default 'pocket'
 * @param {string} [stcl='stcl'] Satchel prefix, default 'stcl'
 * @returns {number[]|null} The number of pocket-keys remaining in store, which if successful should be [0, store.length].
 */
export function emptyPocket(local?: boolean, pocket?: string, stcl?: string): number[] | null;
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
export function tidyPocket(local?: boolean, pocket?: string, stcl?: string, before?: number): number[] | null;
/**
 * Returns an array of keys for a 'pocket' namespace.
 *
 * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
 * @param {string} [pocket='pocket'] Namespace prefix, default 'pocket'
 * @param {string} [stcl='stcl'] Satchel prefix, default 'stcl'
 * @returns {string[]} Array of Storage keys for the current pocket.
 */
export function getAllPocketKeys(local?: boolean, pocket?: string, stcl?: string): string[];
