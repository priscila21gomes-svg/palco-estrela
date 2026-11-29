import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// null sem as variáveis de ambiente — o ranking cai para o localStorage
export const supabase = url && anonKey ? createClient(url, anonKey) : null;
