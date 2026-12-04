import { createClient } from '@supabase/supabase-js';

/** Sunucu tarafında herkese açık veriyi okumak için (anon anahtar, RLS geçerli) */
export function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY tanımlı olmalı.');
  return createClient(url, key, { auth: { persistSession: false } });
}
