// Negm Digital — public site configuration.
// Fill these two values after creating the free Supabase project (see SETUP.md).
// The anon/publishable key is safe in the browser ONLY because Row Level
// Security is enabled on every table. NEVER put the service_role key here.
window.ND_CONFIG = {
  SUPABASE_URL: "",        // e.g. "https://abcdefgh.supabase.co"
  SUPABASE_ANON_KEY: "",   // publishable / anon key from Supabase project settings
  SUPPORT_EMAIL: "anegm7013@gmail.com",
  REPLY_SLA: "24 ساعة عمل"
};
window.ND_BACKEND_READY = Boolean(window.ND_CONFIG.SUPABASE_URL && window.ND_CONFIG.SUPABASE_ANON_KEY);
