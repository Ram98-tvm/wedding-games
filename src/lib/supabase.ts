import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local. Restart the dev server after adding them.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/** Generates a compact, low-density QR pass code like "VIG:7392:K4" */
export function generatePassCode(phoneLast4: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excludes ambiguous 0/O/1/I
  const rand1 = chars[Math.floor(Math.random() * chars.length)];
  const rand2 = chars[Math.floor(Math.random() * chars.length)];
  return `VIG:${phoneLast4}:${rand1}${rand2}`;
}