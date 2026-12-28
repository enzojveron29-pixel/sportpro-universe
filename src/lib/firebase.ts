import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

// Google Provider with Workspace Drive Scopes
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/drive.file');
googleProvider.addScope('https://www.googleapis.com/auth/drive.readonly');

// In-memory Drive OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedDriveAccessToken: string | null = null;
// In-memory server-signed Superadmin Bearer token (never stored in localStorage/sessionStorage)
let cachedSuperadminBearerToken: string | null = null;
// In-memory server-signed Member/Staff Bearer token (never stored in localStorage/sessionStorage)
let cachedMemberBearerToken: string | null = null;

export function getCachedDriveToken(): string | null {
  return cachedDriveAccessToken;
}

export function clearCachedDriveToken(): void {
  cachedDriveAccessToken = null;
}

export function getCachedSuperadminToken(): string | null {
  return cachedSuperadminBearerToken;
}

export function setCachedSuperadminToken(token: string | null): void {
  cachedSuperadminBearerToken = token;
}

export function clearCachedSuperadminToken(): void {
  cachedSuperadminBearerToken = null;
}

export function getCachedMemberToken(): string | null {
  return cachedMemberBearerToken;
}

export function setCachedMemberToken(token: string | null): void {
  cachedMemberBearerToken = token;
}

export function clearCachedMemberToken(): void {
  cachedMemberBearerToken = null;
}

export async function getAuthBearerToken(): Promise<string | null> {
  if (cachedSuperadminBearerToken) return cachedSuperadminBearerToken;
  if (cachedMemberBearerToken) return cachedMemberBearerToken;
  if (auth.currentUser) {
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }
  return null;
}

export async function applyFirebaseAuthPersistence(keepSignedIn: boolean): Promise<void> {
  try {
    await setPersistence(
      auth,
      keepSignedIn ? browserLocalPersistence : browserSessionPersistence
    );
  } catch {
    // Fallback cleanly if storage mode is restricted
  }
}

export async function signInWithGoogleWorkspace(keepSignedIn = false): Promise<{
  user: User;
  accessToken: string | null;
}> {
  await applyFirebaseAuthPersistence(keepSignedIn);
  const result = await signInWithPopup(auth, googleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (credential?.accessToken) {
    cachedDriveAccessToken = credential.accessToken;
  }
  return { user: result.user, accessToken: cachedDriveAccessToken };
}

export async function signInFirebaseEmail(
  email: string,
  password: string,
  keepSignedIn = false
): Promise<User> {
  await applyFirebaseAuthPersistence(keepSignedIn);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function registerFirebaseEmail(
  email: string,
  password: string,
  displayName: string
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName });
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Non-blocking verification mail
  }
  return cred.user;
}

export async function resetFirebasePassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export async function signOutFirebase(): Promise<void> {
  cachedDriveAccessToken = null;
  cachedSuperadminBearerToken = null;
  cachedMemberBearerToken = null;
  await signOut(auth);
}

export function subscribeAuthState(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedDriveAccessToken = null;
    }
    cb(user);
  });
}

// Startup Firestore connection check (browser runtime only)
export async function testConnection(): Promise<{ reachable: boolean; errorMessage?: string }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { reachable: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const code = (error as { code?: string })?.code ?? '';
    // permission-denied on /test/connection when unauthenticated proves Firestore server responded
    if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
      return { reachable: true };
    }
    if (msg.includes('the client is offline') || code === 'unavailable') {
      console.error('Firestore unreachable: check Firebase configuration.');
      return { reachable: false, errorMessage: msg };
    }
    return { reachable: false, errorMessage: msg };
  }
}
if (typeof window !== 'undefined') {
  void testConnection();
}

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
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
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
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
