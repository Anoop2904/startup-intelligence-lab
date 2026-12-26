import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.types';

// The URL and publishable key are public client configuration, not secrets.
// Environment variables can override these defaults for another project.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://cxpmavjuqetrycdiskaj.supabase.co';
export const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_1mByj1gCyzs5ucEq5mq90Q_xO_HADo7';

export const supabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);
export const supabase = supabaseConfigured
  ? createClient<Database>(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;
