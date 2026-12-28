import { auth } from '../firebase';

export interface SessionInitResult {
  resolved: boolean;
  authenticated: boolean;
  uid: string | null;
  emailVerified: boolean;
}

export async function resolveAuthSession(timeoutMs = 5000): Promise<SessionInitResult> {
  if (typeof window === 'undefined') {
    return { resolved: true, authenticated: false, uid: null, emailVerified: false };
  }

  try {
    await Promise.race([
      auth.authStateReady(),
      new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
    ]);

    const current = auth.currentUser;
    if (!current) {
      return {
        resolved: true,
        authenticated: false,
        uid: null,
        emailVerified: false,
      };
    }

    return {
      resolved: true,
      authenticated: true,
      uid: current.uid,
      emailVerified: Boolean(current.emailVerified),
    };
  } catch {
    return {
      resolved: true,
      authenticated: false,
      uid: null,
      emailVerified: false,
    };
  }
}
