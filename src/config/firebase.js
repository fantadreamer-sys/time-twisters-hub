import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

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
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || fallbackConfig.messagingSenderId,
        appId: import.meta.env.VITE_FIREBASE_APP_ID || fallbackConfig.appId
      };

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const appId = typeof __app_id !== 'undefined' ? __app_id : 'time-twisters-hub';
export const COLL_PREFIX = 'tt_';