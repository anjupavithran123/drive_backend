import { createClient } from "@supabase/supabase-js";
import fetch from "node-fetch";

export const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { persistSession: false },
    global: {
      fetch: (url, options) =>
        fetch(url, { ...options, timeout: 30000 }),
    },
  }
);
