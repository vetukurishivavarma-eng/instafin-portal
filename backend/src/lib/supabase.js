import { createClient } from '@supabase/supabase-js';
import { createPgClient } from './pgClient.js';

const supabaseUrl = 'https://sknevfqnfmwjbimdzpjf.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseServiceKey) {
  console.warn('SUPABASE_SERVICE_ROLE_KEY not set - using anon key (limited permissions)');
}

// 2026-11-04: Supabase restricted the project over the storage quota; tables moved to Neon.
// With DATABASE_URL set the same `supabase.from(...)` calls run on that Postgres instead.
export const supabase = process.env.DATABASE_URL ? createPgClient(process.env.DATABASE_URL) : createClient(supabaseUrl, supabaseServiceKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNrbmV2ZnFuZm13amJpbWR6cGpmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg3NjEzMTMsImV4cCI6MjA5NDMzNzMxM30.JDRbqHbVWJem_pWsnoN8u0-Ecv7i3ri7SMpkN5o1-Vc');

export default supabase;