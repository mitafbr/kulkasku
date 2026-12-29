// Masuk memakai username. Email dicari di server dan tidak pernah dikirim balik
// sebelum kata sandinya terbukti benar, jadi username tidak bisa dipakai untuk
// mengintip email orang lain. Pesan "username tidak ada" dan "sandi salah" sama.
const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!;
const KUNCI_SERVER = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const KUNCI_ANON = Deno.env.get('SUPABASE_ANON_KEY')!;

const HEADER = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

const balas = (isi: unknown, status: number) => new Response(JSON.stringify(isi), { status, headers: HEADER });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: HEADER });
  if (req.method !== 'POST') return balas({ msg: 'Metode tidak didukung.' }, 405);

  let username: unknown, password: unknown;
  try {
    ({ username, password } = await req.json());
  } catch {
    return balas({ msg: 'Permintaan tidak valid.' }, 400);
  }
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password || username.length > 100) {
    return balas({ msg: 'Permintaan tidak valid.' }, 400);
  }

  const cari = await fetch(
    `${URL_SUPABASE}/rest/v1/profil?select=email&limit=1&username=eq.${encodeURIComponent(username.trim().toLowerCase())}`,
    { headers: { apikey: KUNCI_SERVER, Authorization: `Bearer ${KUNCI_SERVER}` } },
  );
  if (!cari.ok) return balas({ msg: 'Server sedang bermasalah. Coba lagi sebentar.' }, 502);
  const baris = await cari.json();

  // Tetap mencoba login walau username tidak ada, supaya waktu balasannya mirip.
  const email = baris[0]?.email ?? 'tidak-ada@kulkasku.invalid';
  const masuk = await fetch(`${URL_SUPABASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: KUNCI_ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return new Response(await masuk.text(), { status: masuk.status, headers: HEADER });
});
