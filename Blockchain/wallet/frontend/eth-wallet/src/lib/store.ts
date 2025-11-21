// src/lib/store.ts
import { set, get, del } from 'idb-keyval';

const KEY_PREFIX = 'keystore:';

export async function saveKeystore(id: string, json: string) {
  await set(KEY_PREFIX + id, json);
}

export async function loadKeystore(id: string) {
  return await get<string>(KEY_PREFIX + id);
}

export async function removeKeystore(id: string) {
  await del(KEY_PREFIX + id);
}
