// __tests__/authService.signIn.test.ts
// Tests for authService.signIn ensuring Firestore profile storage

import { authService } from '../src/services/firebase';
import { setDoc } from 'firebase/firestore';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { markEmailAsRegistered } from '../src/services/firebase';



jest.mock('../src/services/firebase', () => {
  const original = jest.requireActual('../src/services/firebase');
  return {
    ...original,
    // Override isFirebaseEnabled and db for test
    isFirebaseActive: () => true,
    // expose db as a dummy object
    __esModule: true,
    db: {},
    markEmailAsRegistered: jest.fn(),
  };
});

describe('authService.signIn', () => {
  beforeEach(() => {
    (setDoc as jest.Mock).mockClear();
    (signInWithEmailAndPassword as jest.Mock).mockClear();
    (markEmailAsRegistered as jest.Mock).mockClear();
  });

  it('stores user profile including photoURL in Firestore on successful sign‑in', async () => {
    const mockUser = {
      uid: 'uid123',
      email: 'test@example.com',
      displayName: 'Test User',
      photoURL: 'https://example.com/avatar.png',
    };
    (signInWithEmailAndPassword as jest.Mock).mockResolvedValue({ user: mockUser });

    const result = await authService.signIn('test@example.com', 'Password@123');

    expect(result.uid).toBe(mockUser.uid);
    expect(setDoc).toHaveBeenCalledWith(
      expect.anything(), // doc reference
      expect.objectContaining({
        uid: mockUser.uid,
        email: mockUser.email,
        displayName: mockUser.displayName,
        photoURL: mockUser.photoURL,
      }),
      { merge: true }
    );
  });
});
