import type { Color } from "chess.js";
import type { Grade } from "../chess/analysis";
import { replay, type Game } from "../chess/game";

export const gameLimit = 100;
export type Details = {
  color: Color;
  level: number;
  minutes: number;
  submittedPlies?: number[];
  intents?: import("../chess/intent").Choices;
  learnerMoves?: import("../chess/insights").LearnerMoves;
};
export type SavedGame = Details & {
  id: number;
  date: number;
  pgn: string;
  result: string;
  depth: number;
  grades: Grade[];
};

async function transaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open("mistichess", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("games", {
        keyPath: "id",
        autoIncrement: true,
      });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => resolve(open.result);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("games", mode);
      tx.onabort = () => reject(tx.error);
      const request = run(tx.objectStore("games"));
      tx.oncomplete = () => resolve(request.result);
    });
  } finally {
    db.close();
  }
}

export function saveGame(game: Game, details: Details, depth: number) {
  // The live board can omit the moves preceding the last irreversible move.
  const board = replay(game);
  const record = {
    ...details,
    date: Date.now(),
    pgn: board.pgn(),
    result: board.getHeaders().Result ?? "*",
    depth,
    grades: [],
  } satisfies Omit<SavedGame, "id">;
  return transaction("readwrite", (store) => {
    const add = store.add(record);
    const keys = store.getAllKeys();
    keys.onsuccess = () => {
      for (const key of keys.result.slice(0, -gameLimit)) store.delete(key);
    };
    return add;
  }).then((id) => {
    window.dispatchEvent(new Event("mistichess:history"));
    return id;
  });
}

export function saveGrades(id: IDBValidKey, depth: number, grades: Grade[]) {
  return transaction("readwrite", (store) => {
    const read: IDBRequest<SavedGame | undefined> = store.get(id);
    read.onsuccess = () => {
      // A late worker response must never undo Clear all or eviction.
      if (read.result) store.put({ ...read.result, depth, grades });
    };
    return read;
  });
}

export async function listGames() {
  const games = await transaction<SavedGame[]>("readonly", (store) =>
    store.getAll(),
  );
  return games.reverse();
}

export function clearGames() {
  return transaction("readwrite", (store) => store.clear()).then(() => {
    window.dispatchEvent(new Event("mistichess:history"));
  });
}
