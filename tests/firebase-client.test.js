'use strict';
// 主进度那份云端文档（src/firebase-client.js 里的 getSaveRef）：怎么听、怎么写。Firebase 换成几行假的，不联网。
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const code = readFileSync(join(__dirname, '../src/firebase-client.js'), 'utf8')
  .replace(/import firebaseConfig from .*;/, 'const firebaseConfig = {};')
  .replace(/import \{([^}]+)\} from '[^']+';/g, (_, names) => `const {${names.replace(/ as /g, ': ')}} = SDK;`)
  .replace(/^export /gm, '');

/** 云里存着 doc。offline 是断着网；返回交给游戏的那份引用，和里头发生过什么。 */
function open(doc, { offline, code: fails } = {}) {
  const box = { doc, wrote: [], opts: null, next: null };
  const fail = (c) => Object.assign(new Error(c), { code: c });
  const SDK = {
    initializeApp: () => ({}), getFirestore: () => ({}), getAuth: () => ({ currentUser: null }), GoogleAuthProvider: class {}, signInWithPopup() {}, signOut() {}, onAuthStateChanged() {},
    doc: (db, ...path) => path.join('/'), collection() {}, getDoc() {}, getDocFromServer() {}, getDocs() {}, updateDoc() {}, deleteDoc() {},
    setDoc: async (ref, data) => { box.wrote.push([ref, data]); }, serverTimestamp: () => '现在',
    onSnapshot: (ref, ...rest) => { box.opts = typeof rest[0] === 'object' ? rest.shift() : {}; box.next = rest[0]; return () => {}; },
    runTransaction: async (db, fn) => {
      if (offline) throw fail('unavailable');
      const queue = [], out = await fn({ get: async () => ({ exists: () => !!box.doc, data: () => box.doc }), set: (ref, data) => queue.push([ref, data]) });
      if (fails) throw fail(fails);
      box.wrote.push(...queue);
      return out;
    },
  };
  const window = { dispatchEvent() {}, location: { href: 'https://x/' } }, quiet = Object.assign({}, console, { error() {} });
  new Function('SDK', 'window', 'Event', 'console', code)(SDK, window, class {}, quiet);
  return Object.assign(box, { ref: window.LanternCloud.getSaveRef('u1') });
}
const body = { v: 1, device: 'dev-A', savedAt: 9, day: 36, coins: 100, level: 6, blob: '{}' };

test('来源变了也要报一声：头一回登录碰上网慢，先拿缓存回了话，后来连上了、云里确实是空的，不报就一直等下去', () => {
  const box = open(null);
  box.ref.onSnapshot(() => {}, () => {});
  assert.equal(box.opts.includeMetadataChanges, true);
});

test('写以前先看一眼：能盖就写，写的是整份；不能盖就不写，把云里那份带回来', async () => {
  const seen = open({ savedAt: 5 }), asked = [];
  await seen.ref.set(body, (doc) => { asked.push(doc); return true; });
  assert.deepEqual(asked, [{ savedAt: 5 }]);
  assert.deepEqual(seen.wrote, [['users/u1/saves/main', Object.assign({ updatedAt: '现在' }, body)]]);
  const empty = open(null);
  await empty.ref.set(body, (doc) => doc === null);
  assert.equal(empty.wrote.length, 1, '云里还空着，交给它看的是 null');
  const other = open({ savedAt: 77, day: 50 });
  await assert.rejects(other.ref.set(body, () => false), (e) => e.code === 'conflict' && e.doc.day === 50);
  assert.deepEqual(other.wrote, []);
});

test('断着网：当场说没连上，不攒着等连上了再盖上去', async () => {
  const box = open({ savedAt: 5 }, { offline: true });
  await assert.rejects(box.ref.set(body, () => true), (e) => e.code === 'unavailable');
  assert.deepEqual(box.wrote, []);
});

test('规则不让写、额度用完：换成游戏认得的说法', async () => {
  for (const [code, said] of [['permission-denied', 'not_granted'], ['resource-exhausted', 'resource_exhausted'], ['unauthenticated', 'revoked']]) {
    await assert.rejects(open(null, { code }).ref.set(body, () => true), (e) => e.code === said);
  }
});
