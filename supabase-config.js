/*************************************************************************
 * CONFIGURAZIONE SUPABASE
 * Inserisci qui i dati del tuo progetto Supabase (Settings -> API)
 *************************************************************************/
const SUPABASE_URL = 'https://osrdvpoacpoxtjacauec.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_8pBmvTlA6djq1kXiJd5gKw_YmIRQBIN';

function isSupabaseConfigured() {
    return (
        typeof SUPABASE_URL === 'string' &&
        /^https:\/\/[^/\s]+\.supabase\.co\/?$/.test(SUPABASE_URL.trim()) &&
        typeof SUPABASE_ANON_KEY === 'string' &&
        SUPABASE_ANON_KEY.trim().length > 20
    );
}

// Gestione dinamica storage sessione per la checkbox "Ricordami":
// - true  -> localStorage (sessione persistente sul dispositivo)
// - false -> sessionStorage (sessione valida solo fino alla chiusura del browser/scheda)
let authRememberMe = true;

function setAuthRememberMe(remember) {
    authRememberMe = Boolean(remember);
}

const authStorageAdapter = {
    getItem(key) {
        try {
            const fromSession = window.sessionStorage.getItem(key);
            if (fromSession !== null) {
                authRememberMe = false;
                return fromSession;
            }
            const fromLocal = window.localStorage.getItem(key);
            if (fromLocal !== null) {
                authRememberMe = true;
                return fromLocal;
            }
        } catch (e) {
            // Ignora errori storage in contesti ristretti
        }
        return null;
    },
    setItem(key, value) {
        try {
            if (authRememberMe) {
                window.localStorage.setItem(key, value);
                window.sessionStorage.removeItem(key);
            } else {
                window.sessionStorage.setItem(key, value);
                window.localStorage.removeItem(key);
            }
        } catch (e) {
            // Ignora errori storage in contesti ristretti
        }
    },
    removeItem(key) {
        try {
            window.localStorage.removeItem(key);
            window.sessionStorage.removeItem(key);
        } catch (e) {
            // Ignora errori storage in contesti ristretti
        }
    }
};

const supabaseClient =
    window.supabase && isSupabaseConfigured()
        ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
              auth: {
                  storage: authStorageAdapter,
                  persistSession: true,
                  autoRefreshToken: true,
                  detectSessionInUrl: false
              }
          })
        : null;
