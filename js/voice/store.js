// The parent's recordings, kept in this browser only.
const DB = 'rubik-voice', TABLE = 'recordings';
const result = request => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

export async function openStore() {
  const request = indexedDB.open(DB, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(TABLE);
  const db = await result(request);

  function write(change) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(TABLE, 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = tx.onerror = () => reject(tx.error);
      change(tx.objectStore(TABLE));
    });
  }
  // Sound is kept as raw bytes: Safari has lost stored Blobs in the past.
  const pack = async ({ blob, text }) => ({ data: await blob.arrayBuffer(), type: blob.type, text });
  const unpack = r => r && { blob: new Blob([r.data], { type: r.type }), text: r.text };

  return {
    get: async id => unpack(await result(db.transaction(TABLE).objectStore(TABLE).get(id))),
    async put(id, recording) {
      const packed = await pack(recording);
      await write(table => table.put(packed, id));
    },
    async all() {
      const table = db.transaction(TABLE).objectStore(TABLE);
      const [keys, values] = await Promise.all([result(table.getAllKeys()), result(table.getAll())]);
      return Object.fromEntries(keys.map((k, i) => [k, unpack(values[i])]));
    },
    async replaceAll(map) {
      const packed = await Promise.all(Object.entries(map).map(async ([id, r]) => [id, await pack(r)]));
      await write(table => { table.clear(); for (const [id, r] of packed) table.put(r, id); });
    },
  };
}
