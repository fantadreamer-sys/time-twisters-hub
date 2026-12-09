import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

function initAdmin() {
  if (getApps().length > 0) return;

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) {
    throw new Error('Variabile d’ambiente FIREBASE_SERVICE_ACCOUNT non impostata');
  }

  const serviceAccount = typeof raw === 'string' ? JSON.parse(raw) : raw;
  initializeApp({
    credential: cert(serviceAccount)
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    initAdmin();
    const db = getFirestore();
    const messaging = getMessaging();

    const {
      title,
      body,
      targetTab = 'home',
      excludeMember = '',
      appId = 'default-app-id',
      collPrefix = 'tt_'
    } = req.body || {};

    if (!title || !body) {
      return res.status(400).json({ error: 'title e body sono obbligatori' });
    }

    const tokensColPath = `artifacts/${appId}/public/data/${collPrefix}push_tokens`;
    const snap = await db.collection(tokensColPath).get();

    const targetDocs = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() || {};
      if (!data.token) return;
      if (excludeMember && data.memberId === excludeMember) return;
      targetDocs.push({ ref: docSnap.ref, token: data.token });
    });

    if (targetDocs.length === 0) {
      return res.status(200).json({ sent: 0, message: 'Nessun token destinatario trovato' });
    }

    const tokens = targetDocs.map((d) => d.token);

    const response = await messaging.sendEachForMulticast({
      tokens,
      notification: {
        title,
        body
      },
      data: {
        targetTab: String(targetTab || 'home'),
        title: String(title),
        body: String(body)
      },
      webpush: {
        notification: {
          title,
          body,
          icon: '/logo.png',
          badge: '/logo.png'
        },
        fcmOptions: {
          link: `/?tab=${encodeURIComponent(targetTab || 'home')}`
        }
      }
    });

    // Rimuove eventuali token scaduti o revocati
    const cleanupPromises = [];
    response.responses.forEach((r, idx) => {
      if (!r.success) {
        const code = r.error?.code || '';
        if (
          code === 'messaging/registration-token-not-registered' ||
          code === 'messaging/invalid-registration-token'
        ) {
          cleanupPromises.push(targetDocs[idx].ref.delete());
        }
      }
    });
    if (cleanupPromises.length > 0) {
      await Promise.allSettled(cleanupPromises);
    }

    return res.status(200).json({
      sent: response.successCount,
      failed: response.failureCount
    });
  } catch (err) {
    console.error('send-push error:', err);
    return res.status(500).json({ error: err.message || 'Errore invio push' });
  }
}