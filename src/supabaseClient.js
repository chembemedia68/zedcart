import { createClient } from "@supabase/supabase-js";

// Paste your Supabase Project URL below
const SUPABASE_URL = "https://fulwqbndzmkgsrkghpyh.supabase.co";

// Paste your Supabase Publishable / Public Key below
const SUPABASE_PUBLIC_KEY = "sb_publishable_Yjv4r2MYBIUSTfYAdKA4PA_DbT12Gc7";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY);
