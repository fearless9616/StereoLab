import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const firestoreDatabaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-e9b9e02a-2a08-428c-be8f-c73c0faebede';
export const db = getFirestore(app, firestoreDatabaseId);
export const auth = getAuth(app);

// Standard Firebase Auth Google Sign-In only (openid, email, profile — no Drive/Workspace scopes)
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

// Run startup connectivity probe once in browser environments
if (typeof window !== 'undefined') {
  void testFirestoreConnection();
}

export function subscribeAuthState(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, (user) => {
    callback(user);
  });
}

async function fetchApproximateLocation(): Promise<{ city: string; country: string }> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://ipwho.is/', { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return { city: 'Unknown', country: 'Unknown' };
    const data = await res.json();
    return {
      city: typeof data.city === 'string' && data.city ? data.city.slice(0, 120) : 'Unknown',
      country:
        typeof data.country === 'string' && data.country
          ? data.country.slice(0, 120)
          : 'Unknown',
    };
  } catch {
    return { city: 'Unknown', country: 'Unknown' };
  }
}

async function recordLoginAnalytics(user: User): Promise<void> {
  if (!user.email || !user.emailVerified) return;
  const location = await fetchApproximateLocation();
  const safeId = `login_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const path = `login_logs/${safeId}`;
  const ua = (typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown').slice(
    0,
    512,
  );

  try {
    await setDoc(doc(db, 'login_logs', safeId), {
      uid: user.uid.slice(0, 128),
      email: user.email.slice(0, 254),
      loginTime: serverTimestamp(),
      userAgent: ua || 'Unknown',
      city: location.city,
      country: location.country,
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, path);
    } catch {
      // Structured diagnostics already emitted to console
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, provider);
  // Fire-and-forget login analytics log to Firestore login_logs collection
  void recordLoginAnalytics(result.user);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}
