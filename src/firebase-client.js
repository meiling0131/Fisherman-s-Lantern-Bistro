import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  collection,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

export function buildFirestoreErrorInfo(error, operationType, path) {
  const u = auth.currentUser;
  return {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId ?? null,
          email: p.email ?? null,
        })) || [],
    },
  };
}

export function handleFirestoreError(error, operationType, path) {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  const wrapped = new Error(JSON.stringify(errInfo));
  if (error && typeof error === 'object' && 'code' in error) {
    wrapped.code = error.code;
  }
  throw wrapped;
}

function isPermissionError(error) {
  const code = error && error.code ? String(error.code) : '';
  const msg = error && error.message ? String(error.message) : '';
  return code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
}

function normalizeUrlForAuth() {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

function isEmbedded() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function sanitizeStr(val, maxLen, fallback = '') {
  const s = typeof val === 'string' ? val.trim() : fallback;
  return s.slice(0, maxLen);
}

function sanitizeNonNegInt(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.floor(n);
}

function sanitizeStats(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    day: Math.max(1, sanitizeNonNegInt(s.day, 1)),
    level: Math.max(1, sanitizeNonNegInt(s.level, 1)),
    coins: sanitizeNonNegInt(s.coins, 0),
    totalEarned: sanitizeNonNegInt(s.totalEarned, 0),
    served: sanitizeNonNegInt(s.served, 0),
    stars: Math.min(5, Math.max(1, sanitizeNonNegInt(s.stars, 1))),
    recipesCount: sanitizeNonNegInt(s.recipesCount, 0),
    catsCount: sanitizeNonNegInt(s.catsCount, 0),
    branchesCount: sanitizeNonNegInt(s.branchesCount, 0),
  };
}

function toUserSummary(u) {
  if (!u) return null;
  return {
    uid: u.uid,
    displayName: u.displayName || '',
    email: u.email || '',
    emailVerified: !!u.emailVerified,
    photoURL: u.photoURL || '',
  };
}

function mapFirestoreErrorCode(err) {
  const raw = err && err.code ? String(err.code) : '';
  if (raw === 'permission-denied') return 'not_granted';
  if (raw === 'invalid-argument') return 'invalid_argument';
  if (raw === 'resource-exhausted') return 'resource_exhausted';
  if (raw === 'unauthenticated') return 'revoked';
  return raw || 'unavailable';
}

function toTimestampMs(val) {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val.toMillis === 'function') return val.toMillis();
  if (typeof val.seconds === 'number') return val.seconds * 1000;
  return 0;
}

function formatProfileDoc(data, fallbackUser) {
  const d = data || {};
  return {
    uid: d.uid || fallbackUser?.uid || '',
    displayName: d.displayName || fallbackUser?.displayName || '小馆掌柜',
    bistroName: d.bistroName || '渔火小馆',
    bio: typeof d.bio === 'string' ? d.bio : '',
    email: d.email || fallbackUser?.email || '',
    photoURL: d.photoURL || fallbackUser?.photoURL || '',
    createdAtMs: toTimestampMs(d.createdAt),
    updatedAtMs: toTimestampMs(d.updatedAt),
    lastLoginAtMs: toTimestampMs(d.lastLoginAt),
    stats: d.stats ? sanitizeStats(d.stats) : null,
  };
}

const VALID_SLOTS = new Set(['slot1', 'slot2', 'slot3']);

const LanternCloud = {
  config: {
    projectId: firebaseConfig.projectId,
    databaseId: firebaseConfig.firestoreDatabaseId,
  },

  isEmbedded,
  getStandaloneUrl: normalizeUrlForAuth,

  getUser() {
    return toUserSummary(auth.currentUser);
  },

  onAuthChange(callback) {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        getDocFromServer(userRef).catch((err) => {
          const msg = err && err.message ? String(err.message) : '';
          if (msg.includes('the client is offline')) {
            console.warn(
              'Firestore connectivity check failed: the client is offline. Verify Firebase configuration and network connectivity.'
            );
          }
        });
      }
      callback(toUserSummary(user));
    });
  },

  async signIn(opts = {}) {
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return null;
    }
    const provider = new GoogleAuthProvider();
    if (opts && opts.selectAccount) {
      provider.setCustomParameters({ prompt: 'select_account' });
    }
    const cred = await signInWithPopup(auth, provider);
    return toUserSummary(cred.user);
  },

  async signOut() {
    await firebaseSignOut(auth);
  },

  getSaveRef(uid) {
    const path = `users/${uid}/saves/main`;
    const ref = doc(db, 'users', uid, 'saves', 'main');
    return {
      onSnapshot(next, errorCb) {
        // 来源变了也报：头一回登录碰上网慢，会先拿缓存说「没有」；后来连上了、云里确实没有，不加这个就不再报，一直同步不了
        return onSnapshot(
          ref,
          { includeMetadataChanges: true },
          (snap) => {
            next({
              id: snap.id,
              exists: snap.exists(),
              data: () => snap.data(),
              metadata: {
                fromCache: !!(snap.metadata && snap.metadata.fromCache),
                hasPendingWrites: !!(snap.metadata && snap.metadata.hasPendingWrites),
              },
            });
          },
          (err) => {
            if (isPermissionError(err)) {
              const info = buildFirestoreErrorInfo(err, OperationType.GET, path);
              console.error('Firestore Error: ', JSON.stringify(info));
            }
            if (errorCb) {
              errorCb({ code: mapFirestoreErrorCode(err), message: err?.message || String(err) });
            }
          }
        );
      },
      /**
       * 写之前先看一眼云里现在这份，may(它) 说不能盖就不写，报 conflict。
       * 不用 setDoc：断着网它会先攒着，连上了直接盖上去，别处这阵子玩的就没了。
       */
      async set(body, may) {
        const payload = {
          v: Math.max(1, sanitizeNonNegInt(body.v, 1)),
          device: sanitizeStr(body.device, 64, 'unknown'),
          savedAt: sanitizeNonNegInt(body.savedAt, Date.now()),
          day: Math.max(1, sanitizeNonNegInt(body.day, 1)),
          coins: sanitizeNonNegInt(body.coins, 0),
          level: Math.max(1, sanitizeNonNegInt(body.level, 1)),
          blob: typeof body.blob === 'string' ? body.blob : '',
          updatedAt: serverTimestamp(),
        };
        if (payload.blob.length > 900000) {
          const e = new Error('Save payload exceeds 900KB limit');
          e.code = 'quota_exceeded';
          throw e;
        }
        try {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(ref);
            const now = snap.exists() ? snap.data() : null;
            if (!may(now)) throw Object.assign(new Error('Cloud save has unseen progress'), { code: 'conflict', doc: now });
            tx.set(ref, payload);
          });
        } catch (err) {
          if (err && err.code === 'conflict') throw err;
          if (isPermissionError(err)) {
            const info = buildFirestoreErrorInfo(err, OperationType.WRITE, path);
            console.error('Firestore Error: ', JSON.stringify(info));
          }
          const wrapped = new Error(err?.message || String(err));
          wrapped.code = mapFirestoreErrorCode(err);
          throw wrapped;
        }
      },
    };
  },

  async ensureProfile(user) {
    if (!user || !user.uid) return null;
    const path = `users/${user.uid}`;
    const ref = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(ref);
      const email = sanitizeStr(user.email || '', 320);
      const photoURL = sanitizeStr(user.photoURL || '', 2048);
      if (!snap.exists()) {
        const defaultName = sanitizeStr(user.displayName || '', 40) || '小馆掌柜';
        const initial = {
          uid: user.uid,
          displayName: defaultName,
          bistroName: '渔火小馆',
          bio: '',
          email,
          photoURL,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        };
        await setDoc(ref, initial);
        const created = await getDoc(ref);
        return formatProfileDoc(created.exists() ? created.data() : initial, user);
      }
      const existing = snap.data();
      const patch = {
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (email && existing.email !== email) patch.email = email;
      if (photoURL && existing.photoURL !== photoURL) patch.photoURL = photoURL;
      await updateDoc(ref, patch);
      return formatProfileDoc(Object.assign({}, existing, patch), user);
    } catch (err) {
      if (isPermissionError(err)) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
      throw err;
    }
  },

  subscribeProfile(uid, onData, onError) {
    const path = `users/${uid}`;
    const ref = doc(db, 'users', uid);
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          onData(formatProfileDoc(snap.data(), auth.currentUser));
        }
      },
      (err) => {
        if (isPermissionError(err)) {
          const info = buildFirestoreErrorInfo(err, OperationType.GET, path);
          console.error('Firestore Error: ', JSON.stringify(info));
        }
        if (onError) onError(err);
      }
    );
  },

  async updateProfile(uid, fields) {
    const path = `users/${uid}`;
    const ref = doc(db, 'users', uid);
    const displayName = sanitizeStr(fields.displayName, 40);
    const bistroName = sanitizeStr(fields.bistroName, 40);
    const bio = sanitizeStr(fields.bio, 140);
    if (!displayName) throw new Error('掌柜昵称不能为空');
    if (!bistroName) throw new Error('小馆招牌名不能为空');
    try {
      await updateDoc(ref, {
        displayName,
        bistroName,
        bio,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (isPermissionError(err)) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
      throw err;
    }
  },

  async syncStats(uid, rawStats) {
    const path = `users/${uid}`;
    const ref = doc(db, 'users', uid);
    const stats = sanitizeStats(rawStats);
    try {
      await updateDoc(ref, {
        stats,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (isPermissionError(err)) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
      throw err;
    }
  },

  async listSlots(uid) {
    const path = `users/${uid}/slots`;
    const col = collection(db, 'users', uid, 'slots');
    try {
      const snap = await getDocs(col);
      const out = {};
      snap.forEach((docSnap) => {
        if (!VALID_SLOTS.has(docSnap.id)) return;
        const d = docSnap.data();
        out[docSnap.id] = {
          slotId: docSnap.id,
          label: d.label || docSnap.id,
          v: d.v || 1,
          savedAt: d.savedAt || toTimestampMs(d.updatedAt),
          day: d.day || 1,
          coins: d.coins || 0,
          level: d.level || 1,
          stars: d.stars || 1,
          bistroName: d.bistroName || '渔火小馆',
          blob: d.blob || '',
          updatedAtMs: toTimestampMs(d.updatedAt) || d.savedAt || 0,
        };
      });
      return out;
    } catch (err) {
      if (isPermissionError(err)) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
      throw err;
    }
  },

  async saveSlot(uid, slotId, payload) {
    if (!VALID_SLOTS.has(slotId)) throw new Error('无效的云存档槽位');
    const path = `users/${uid}/slots/${slotId}`;
    const ref = doc(db, 'users', uid, 'slots', slotId);
    const blob = typeof payload.blob === 'string' ? payload.blob : '';
    if (!blob || blob.length > 900000) throw new Error('存档体积超出限制');
    const docBody = {
      slotId,
      label: sanitizeStr(payload.label, 40) || `存档槽 ${slotId.slice(-1)}`,
      v: Math.max(1, sanitizeNonNegInt(payload.v, 1)),
      savedAt: sanitizeNonNegInt(payload.savedAt, Date.now()),
      day: Math.max(1, sanitizeNonNegInt(payload.day, 1)),
      coins: sanitizeNonNegInt(payload.coins, 0),
      level: Math.max(1, sanitizeNonNegInt(payload.level, 1)),
      stars: Math.min(5, Math.max(1, sanitizeNonNegInt(payload.stars, 1))),
      bistroName: sanitizeStr(payload.bistroName, 40) || '渔火小馆',
      blob,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(ref, docBody);
      return Object.assign({}, docBody, { updatedAtMs: Date.now() });
    } catch (err) {
      if (isPermissionError(err)) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
      throw err;
    }
  },

  async deleteSlot(uid, slotId) {
    if (!VALID_SLOTS.has(slotId)) throw new Error('无效的云存档槽位');
    const path = `users/${uid}/slots/${slotId}`;
    const ref = doc(db, 'users', uid, 'slots', slotId);
    try {
      await deleteDoc(ref);
    } catch (err) {
      if (isPermissionError(err)) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
      throw err;
    }
  },
};

window.LanternCloud = LanternCloud;
window.dispatchEvent(new Event('lantern-cloud-ready'));
