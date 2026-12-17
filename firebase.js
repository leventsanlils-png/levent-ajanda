import config from './firebase-config.js';
const ADMIN = 'leventsanli.ls@gmail.com';
const V = 'https://www.gstatic.com/firebasejs/10.14.1/';

async function start() {
  if (!config) { $('sync').textContent = 'Firebase henüz bağlanmadı.'; msg(''); return; }
  const [app, auth, store] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(`${V}firebase-${n}.js`)));
  const fb = app.initializeApp(config);
  const a = auth.getAuth(fb);
  // Çevrimdışıyken de çalışır; bağlantı gelince kendiliğinden gönderir.
  const db = store.initializeFirestore(fb, { localCache: store.persistentLocalCache({ tabManager: store.persistentMultipleTabManager() }) });
  fs = store;
  let stop = null, denied = false;
  $('login').onclick = () => auth.signInWithPopup(a, new auth.GoogleAuthProvider()).catch(e => ($('sync').textContent = 'Giriş yapılamadı: ' + e.code));
  $('logout').onclick = () => auth.signOut(a);
  auth.onAuthStateChanged(a, user => {
    if (user && user.email !== ADMIN) { denied = true; auth.signOut(a); return; }
    if (stop) stop();
    stop = null; col = null; ready = false; items = new Map(); render();
    $('login').hidden = !!user; $('logout').hidden = !user;
    $('gate').hidden = !!user; document.body.classList.toggle('locked', !user);
    if (!user) { $('sync').textContent = denied ? 'Bu uygulamayı yalnızca yönetici kullanabilir.' : 'Giriş yapılmadı'; denied = false; msg(''); return; }
    col = store.collection(db, 'users', user.uid, 'items');
    stop = store.onSnapshot(col, { includeMetadataChanges: true }, snap => {
      items = new Map(snap.docs.map(d => [d.id, d.data()]));
      ready = true;
      $('sync').textContent = snap.metadata.hasPendingWrites ? '● Kaydediliyor… (çevrimdışıysanız bağlanınca gider)'
        : snap.metadata.fromCache ? '● Çevrimdışı' : '● Canlı · kaydedildi';
      render();
    }, e => {
      $('sync').textContent = 'Erişim yok';
      msg(e.code === 'permission-denied' ? 'Bu hesabın erişim izni yok.' : 'Kayıtlar okunamadı: ' + e.code);
    });
    msg('');
  });
}
start().catch(e => { console.error(e); $('sync').textContent = 'Firebase yüklenemedi. Bağlantıyı kontrol edin.'; });
