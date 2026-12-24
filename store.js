// Storage and sign-in for Day bucket. Rows live in the "taskstreak" Supabase project,
// in bucket_days and bucket_settings, and row level security limits each person to their own.
// The key below is the publishable one: it is meant to be public and grants nothing by itself.
{
const sb = supabase.createClient('https://ygzzhwzrxmqwshxmzyhu.supabase.co', 'sb_publishable_nzAeOmsZh58jLVAtkvSD4g_jfHT1EmF', {
  // Own key, because TaskStreak is served from the same origin and uses the same project.
  auth: { storageKey: 'day-bucket-auth' },
});
const ok = r => { if (r.error) throw r.error; return r.data; };
let writes = 0;

// Runs a read now and again whenever the page comes back into view, so phone and laptop agree.
function live(read, cb, bad) {
  const run = async first => {
    const before = writes;
    try { const v = await read(); if (before === writes) cb(v); else if (first) run(true); }
    catch (e) { if (first) bad?.(e); }
  };
  run(true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) run(false); });
}
async function put(table, row, key) {
  writes++;
  try { ok(await sb.from(table).upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: key })); }
  finally { writes++; }
}
const doc = (exists, data, id) => ({ id, exists, data: () => data, metadata: { fromCache: false } });

const makeStore = uid => {
  const settings = f => ({
    async get() {
      const r = ok(await sb.from('bucket_settings').select(f).maybeSingle());
      return doc(!!r?.[f], f === 'acts' ? { list: r?.acts } : { items: r?.ideal });
    },
    set: d => put('bucket_settings', { user_id: uid, [f]: f === 'acts' ? d.list : d.items }, 'user_id'),
    onSnapshot(cb, bad) { live(() => this.get(), cb, bad); },
  });
  return {
    doc(path) {
      const [kind, id] = path.split('/');
      if (kind === 'meta') return settings(id);
      return {
        async get() { const r = ok(await sb.from('bucket_days').select('blocks').eq('day', id).maybeSingle()); return doc(!!r, r, id); },
        set: d => put('bucket_days', { user_id: uid, day: id, blocks: d.blocks }, 'user_id,day'),
      };
    },
    days: (cb, bad) => live(async () => {
      const rows = ok(await sb.from('bucket_days').select('day,blocks').order('day', { ascending: false }).limit(400));
      return { docs: rows.map(r => doc(true, r, r.day)), metadata: { fromCache: false } };
    }, cb, bad),
  };
};

// Resolves once someone is signed in; shows the sign-in form until then.
window.openStore = async () => {
  const $ = i => document.getElementById(i);
  $('signout').onclick = async () => { await sb.auth.signOut({ scope: 'local' }); location.reload(); };
  const show = inside => { $('login').hidden = inside; $('app').hidden = !inside; document.querySelector('nav').hidden = !inside; };
  let { data: { session } } = await sb.auth.getSession();
  if (!session) {
    show(false);
    session = await new Promise(done => {
      $('login').onsubmit = async e => {
        e.preventDefault();
        const b = $('signin'); b.disabled = true; $('loginerr').textContent = '';
        const { data, error } = await sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
        b.disabled = false;
        if (error) { $('loginerr').textContent = error.code === 'invalid_credentials' ? 'That email and password do not match.' : 'Could not sign in: ' + error.message; return; }
        $('password').value = ''; done(data.session);
      };
    });
  }
  show(true);
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') location.reload(); });
  return makeStore(session.user.id);
};
}
