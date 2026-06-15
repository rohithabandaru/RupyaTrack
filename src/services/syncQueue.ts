import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from './firebase';
import { doc, setDoc, updateDoc } from 'firebase/firestore';

/**
 * Shape of queued actions for offline sync.
 */
export type QueueAction =
  | { type: 'setCategoryBudget'; uid: string; category: string; amount: number }
  | { type: 'editTransaction'; uid: string; transaction: any }
  // Future action types can be added here
  ;

const QUEUE_KEY = '@expense_tracker:sync_queue';

/**
 * Enqueue a new action for later processing.
 */
export async function enqueue(action: QueueAction): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(QUEUE_KEY);
    const queue: QueueAction[] = stored ? JSON.parse(stored) : [];
    queue.push(action);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
    // Optionally trigger processing immediately (e.g., when online)
    processQueue();
  } catch (e) {
    console.warn('Failed to enqueue sync action:', e);
  }
}

/**
 * Process the queued actions against Firestore.
 * Runs when connectivity is restored or on app start.
 */
export async function processQueue(): Promise<void> {
  if (!db) return; // No Firestore instance available
  try {
    const stored = await AsyncStorage.getItem(QUEUE_KEY);
    if (!stored) return;
    const queue: QueueAction[] = JSON.parse(stored);
    const remaining: QueueAction[] = [];
    for (const action of queue) {
      try {
        switch (action.type) {
          case 'setCategoryBudget': {
            const userDoc = doc(db, 'users', action.uid);
            const fieldPath = `budgets.${action.category}`;
            await updateDoc(userDoc, { [fieldPath]: action.amount });
            break;
          }
          case 'editTransaction': {
            const { uid, transaction } = action as any;
            const userDoc = doc(db, 'users', uid);
            // Assuming transaction subcollection under user document
            await setDoc(doc(userDoc, 'transactions', transaction.id), transaction, { merge: true });
            break;
          }
          default:
            console.warn('Unknown queued action type:', (action as any).type);
        }
      } catch (err) {
        console.warn('Failed to process queued action, will retry later:', err);
        remaining.push(action);
      }
    }
    if (remaining.length > 0) {
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    } else {
      await AsyncStorage.removeItem(QUEUE_KEY);
    }
  } catch (e) {
    console.warn('Error processing sync queue:', e);
  }
}

export const SyncQueue = { enqueue, processQueue };
