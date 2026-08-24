import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class QuillStorageService {

  private DB_NAME = 'quill-db';
  private STORE = 'descriptions';

  private openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {

      const request = indexedDB.open(this.DB_NAME, 1);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(this.STORE)) {
          db.createObjectStore(this.STORE, { keyPath: 'ticketId' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);

    });
  }

  async save(ticketId: number, delta: any) {

    const db = await this.openDB();

    const tx = db.transaction(this.STORE, 'readwrite');

    tx.objectStore(this.STORE).put({
      ticketId: ticketId,
      description: delta,
      updatedAt: Date.now()
    });

  }

  async load(ticketId: number) {

    const db = await this.openDB();

    const tx = db.transaction(this.STORE, 'readonly');

    const req = tx.objectStore(this.STORE).get(ticketId);

    return new Promise(resolve => {
      req.onsuccess = () => resolve(req.result);
    });

  }

}