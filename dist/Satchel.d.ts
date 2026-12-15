/**
 * What can be stored: a number, string, plain object or null.
 */
export type CargoData = Record<string, unknown> | string | number | null;
/**
 * The values to save. Either can be left out.
 */
export type Cargo = {
    /**
     * The data to be saved
     */
    data?: CargoData | undefined;
    /**
     * Expiry timestamp (ms), or null to never expire
     */
    expiry?: number | null | undefined;
};
/**
 * An entry as it is kept in Storage.
 */
export type Entry = {
    /**
     * The stored data
     */
    data: CargoData;
    /**
     * Expiry timestamp (ms), or null if it never expires
     */
    expiry: number | null;
    /**
     * When it was first saved (ms timestamp)
     */
    _creation: number;
    /**
     * When it was last saved (ms timestamp). Missing if saved before version 0.4.0
     */
    _updated?: number | undefined;
};
/**
 * Age and freshness of an entry.
 */
export type Age = {
    /**
     * Milliseconds since the entry was last saved
     */
    age: number;
    /**
     * When it was first saved (ms timestamp)
     */
    creation: number;
    /**
     * When it was last saved (ms timestamp)
     */
    updated: number;
    /**
     * Expiry timestamp (ms), or null if it never expires
     */
    expiry: number | null;
    /**
     * Whether the entry is fresh
     */
    fresh: boolean;
};
/**
 * The `detail` of a Satchel event.
 */
export type EventDetail = {
    /**
     * Name of the Storage key being modified
     */
    key: string | null;
    /**
     * The updated value of the Storage key
     */
    newValue: string | null;
    /**
     * The old value of the Storage key
     */
    oldValue: string | null;
    /**
     * The type of Storage: 'LocalStorage' or 'SessionStorage'
     */
    storageArea: string | null;
    /**
     * What happened to the key: 'set' or 'bin'
     */
    action: string | null;
    /**
     * Whether the change was made in another tab
     */
    otherTab: boolean;
    /**
     * The URL of the document that made the change
     */
    url: string;
};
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
export class Satchel {
    /** @type {string|undefined} */
    static _stcl: string | undefined;
    /**
     * Passed by getSatchel() in place of a cargo, to leave the stored entry as it is
     *
     * @type {Cargo}
     */
    static #KEEP: Cargo;
    /**
     * Setter for Satchel.stcl; must be a string.
     *
     * @param {string} prefix The prefix for Storage keys
     * @static
     * @memberof Satchel
     */
    static set stcl(prefix: string);
    /**
     * Getter for the Satchel.stcl property.
     * Returns the prefix for the current Satchel instance, defaulting to 'stcl'.
     *
     * @returns {string} The prefix
     * @static
     * @memberof Satchel
     */
    static get stcl(): string;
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
    static #emit(detail?: Partial<EventDetail>, url?: string): boolean;
    /**
     * Get the Storage type as a string: 'LocalStorage' or 'SessionStorage'.
     *
     * @param {Storage|null} store Storage object
     * @returns {string} The Storage type as a string: 'LocalStorage' or 'SessionStorage'
     */
    static #storageAreaString(store: Storage | null): string;
    /**
     * Test if a value is a plain object.
     *
     * @param {unknown} value The value to be checked
     * @returns {boolean} Whether it is a plain object
     */
    static #isObject(value: unknown): boolean;
    /**
     * Parse a stored entry.
     *
     * @param {string|null} item The stored string
     * @returns {Entry|null} The entry, or null if it is missing or is not one of Satchel's
     */
    static #parse(item: string | null): Entry | null;
    /**
     * Returns an instance of Satchel associated with the given key, store, and pocket, or null if none is found.
     * This only reads: it does not change the stored entry or emit an event.
     *
     * @param {string} key Key for the stored item
     * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
     * @param {string} [pocket='pocket'] Namespace prefix, default 'pocket'
     * @returns {Satchel|null} New Satchel instance or null
     */
    static getSatchel(key: string, local?: boolean, pocket?: string): Satchel | null;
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
    static setKey(key: string, cargo?: Cargo, local?: boolean, pocket?: string): undefined;
    /**
     * Emit Satchel events for changes that other tabs make to Satchel entries.
     * Calling it more than once has no extra effect.
     *
     * @returns {function(): void} Call this to stop watching
     */
    static watchTabs(): () => void;
    /**
     * Re-emit a browser storage event as a Satchel event. Browsers only fire
     * these in the pages that did not make the change.
     *
     * @param {StorageEvent} e The storage event
     */
    static #onStorage({ key, newValue, oldValue, storageArea, url }: StorageEvent): void;
    /**
     * @class Satchel
     * @classdesc Create a new Satchel instance
     * @param {string} key Storage key
     * @param {Cargo} [cargo={}] The cargo payload to be saved to Storage
     * @param {boolean} [local=false] Specify sessionStorage (default) or localStorage
     * @param {string} [pocket='pocket'] Namespace for Storage keys, default is 'pocket'
     */
    constructor(key: string, cargo?: Cargo, local?: boolean, pocket?: string);
    /**
     * Returns an object of age and freshness related data.
     *
     * @returns {Age|null} An age object representing the age of the current Store key.
     */
    age(): Age | null;
    /**
     * Remove the current namespaced key from the store.
     *
     * @returns {boolean|null} Returns true on success, or null if no record is found.
     */
    bin(): boolean | null;
    /**
     * Get the data for the current Storage key.
     *
     * @param {boolean} [getStale=false] Flag to return stale entries regardless of freshness
     * @returns {Entry|false|null} The stored entry, false if stale, or null if not found.
     */
    get(getStale?: boolean): Entry | false | null;
    /**
     * Sets the cargo object for a given key and namespace.
     *
     * @param {Cargo} [cargo={}] The values to save; any left out keep their stored value
     * @returns {Satchel} This instance
     */
    set({ data, expiry }?: Cargo): Satchel;
    /**
     * Check if the current item is fresh.
     *
     * @returns {boolean|null} true if the item has not expired, false if expired, or null if the record doesn't exist.
     */
    isFresh(): boolean | null;
    /**
     * Returns the current namespaced Store key (stcl.pocket.key), prefixed with Satchel.stcl.
     * Note that this is the internal reference to the key, not proof the key has been set in Storage.
     *
     * @returns {string} The key for the current pocket entry
     */
    getKey(): string;
    #private;
}
