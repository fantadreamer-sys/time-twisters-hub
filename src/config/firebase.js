import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';

export const VAPID_PUBLIC_KEY =
  'BHbOMrUno4hm2StFyk_YqaX3vFZ3-Wscqq3_NM5TorVZ2s9fOYJQY5qZ0BRi80fH8rR-VmYc3kYIugJRUCJ1hNM';

const fallbackConfig = {
  apiKey: 'AIzaSyClVRlN20aWQgv3iTpSNC8lQwWKsQj7dUk',
  authDomain: 'time-twisters-hub.firebaseapp.com',
  projectId: 'time-twisters-hub',
  storageBucket: 'time-twisters-hub.firebasestorage.app',
  messagingSenderId: '417256274811',
  appId: '1:417256274811:web:7cf92c0f940ddf5e849bde'
};

const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY || fallbackConfig.apiKey,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || fallbackConfig.authDomain,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || fallbackConfig.projectId,
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || fallbackConfig.storageBucket,
        messagingSenderId:
          import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || fallbackConfig.messagingSenderId,
        appId: import.meta.env.VITE_FIREBASE_APP_ID || fallbackConfig.appId
      };

export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const appId = typeof __app_id !== 'undefined' ? __app_id : 'time-twisters-hub';
export const COLL_PREFIX = 'tt_';

export async function getMessagingInstance() {
  if (typeof window === 'undefined') return null;
  const supported = await isSupported().catch(() => false);
  if (!supported) return null;
  return getMessaging(app);
}

function getDeviceId() {
  if (typeof window === 'undefined') return 'unknown-device';
  let devId = localStorage.getItem('tt_device_id');
  if (!devId) {
    devId = `dev_${Math.random().toString(36).slice(2, 11)}_${Date.now().toString(36)}`;
    localStorage.setItem('tt_device_id', devId);
  }
  return devId;
}

export async function registerPushTokenForMember(memberId) {
  if (!memberId || typeof window === 'undefined') {
    return { ok: false, reason: 'missing_context' };
  }
  if (!('Notification' in window)) {
    return { ok: false, reason: 'unsupported' };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { ok: false, reason: permission };
  }

  const messaging = await getMessagingInstance();
  if (!messaging || !('serviceWorker' in navigator)) {
    return { ok: false, reason: 'messaging_unsupported' };
  }

  const swReg = await navigator.serviceWorker.ready;
  const token = await getToken(messaging, {
    vapidKey: VAPID_PUBLIC_KEY,
    serviceWorkerRegistration: swReg
  });

  if (!token) {
    return { ok: false, reason: 'no_token' };
  }

  const deviceId = getDeviceId();
  const docId = `${memberId}_${deviceId}`;

  await setDoc(
    doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}push_tokens`, docId),
    {
      memberId,
      deviceId,
      token,
      userAgent: navigator.userAgent || '',
      updatedAt: new Date().toISOString()
    },
    { merge: true }
  );

  return { ok: true, token };
}