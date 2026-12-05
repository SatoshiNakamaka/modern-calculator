import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  createExpiryTimestamp,
  type CloudHistoryItem,
} from '../utils/historyRetention';

const MAX_HISTORY_ITEMS = 50;

export function subscribeToUserHistory(
  uid: string,
  onChange: (items: CloudHistoryItem[]) => void,
  onError?: (message: string) => void
): () => void {
  const historyRef = collection(db, 'users', uid, 'history');
  const historyQuery = query(historyRef, orderBy('timestamp', 'desc'));

  return onSnapshot(
    historyQuery,
    (snapshot) => {
      const now = Date.now();
      const activeItems: CloudHistoryItem[] = [];
      const expiredDocIds: string[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const timestamp =
          typeof data.timestamp === 'number' ? data.timestamp : 0;
        const expiresAt =
          typeof data.expiresAt === 'number'
            ? data.expiresAt
            : createExpiryTimestamp(timestamp);

        if (expiresAt <= now) {
          expiredDocIds.push(docSnap.id);
          return;
        }

        if (activeItems.length < MAX_HISTORY_ITEMS) {
          activeItems.push({
            id: docSnap.id,
            expression: String(data.expression ?? ''),
            result: String(data.result ?? ''),
            timestamp,
            expiresAt,
          });
        }
      });

      onChange(activeItems);

      for (const expiredId of expiredDocIds) {
        deleteDoc(doc(db, 'users', uid, 'history', expiredId)).catch(() => {
          // Ignore background cleanup failures
        });
      }
    },
    () => {
      onError?.('Unable to sync calculation history. Check your connection.');
    }
  );
}

export async function addUserHistoryItem(
  uid: string,
  expression: string,
  result: string
): Promise<void> {
  const now = Date.now();
  const historyRef = collection(db, 'users', uid, 'history');
  await addDoc(historyRef, {
    expression,
    result,
    timestamp: now,
    expiresAt: createExpiryTimestamp(now),
  });
}

export async function clearUserHistory(uid: string): Promise<void> {
  const historyRef = collection(db, 'users', uid, 'history');
  const snapshot = await getDocs(historyRef);
  await Promise.all(
    snapshot.docs.map((docSnap) =>
      deleteDoc(doc(db, 'users', uid, 'history', docSnap.id))
    )
  );
}
