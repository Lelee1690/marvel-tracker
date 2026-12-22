/*************************************************************************
 * 1. STATO APPLICAZIONE & PREFERENZE VISIVE LOCALI
 *************************************************************************/
const APP_VERSION = window.APP_VERSION || 'dev';
const UI_PREFS_STORAGE_KEY = 'marvel_multiverse_ui_prefs_v1';

const SECURITY_QUESTIONS = [
    { id: 1, text: 'Qual è il nome del tuo primo animale domestico?' },
    { id: 2, text: 'Qual è la tua città di nascita?' },
    { id: 3, text: 'Qual è il tuo supereroe Marvel preferito?' }
];

let authState = {
    user: null,
    username: '',
    mode: 'login',       // 'login' | 'register'
    view: 'standard',    // 'standard' | 'recovery'
    recoveryStep: 1,     // 1 | 2
    recoveryUsername: '',
    recoveryQuestionId: null,
    busy: false
};

let userState = {
    watched: {},         // { [id]: true }      -> Supabase user_progress
    ratings: {},         // { [id]: 1..5 }      -> Supabase user_progress
    notes: {},           // { [id]: "string" }  -> Supabase user_progress
    collapsed: {}        // { [sectionId]: true } -> localStorage (solo UI)
};

let uiState = {
    viewMode: 'category',   // 'category' | 'timeline' | 'release'
    search: '',
    format: 'all',          // 'all' | 'M' | 'S' | 'SP' | 'A'
    status: 'all',          // 'all' | 'watched' | 'unwatched'
    doomsdayOnly: false,
    expandedItems: {},      // { [id]: true }
    pendingConfirm: null    // 'reset-progress' | 'delete-account' | null
};

const noteSaveTimers = new Map();

function loadVisualPrefs() {
    try {
        const raw = localStorage.getItem(UI_PREFS_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            userState.collapsed = parsed.collapsed || {};
            return;
        }
        // Migrazione silenziosa del solo stato "collapsed" da eventuale vecchio storage
        if (typeof STORAGE_KEY !== 'undefined') {
            const legacyRaw = localStorage.getItem(STORAGE_KEY);
            if (legacyRaw) {
                const legacy = JSON.parse(legacyRaw);
                userState.collapsed = legacy.collapsed || {};
                saveVisualPrefs();
            }
        }
    } catch (e) {
        userState.collapsed = {};
    }
}

function saveVisualPrefs() {
    try {
        localStorage.setItem(
            UI_PREFS_STORAGE_KEY,
            JSON.stringify({ collapsed: userState.collapsed })
        );
    } catch (e) {
        // Ignora errori localStorage
    }
}

function resetInMemoryProgress() {
    cancelPendingNoteSaves();
    userState.watched = {};
    userState.ratings = {};
    userState.notes = {};
    uiState.expandedItems = {};
}

/*************************************************************************
 * 2. GENERAZIONE ICONA PWA & MANIFEST DINAMICO
 *************************************************************************/
function drawPwaIcon(size) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Sfondo radiale cosmico scuro
    const bgGrad = ctx.createRadialGradient(size * 0.5, size * 0.35, size * 0.08, size * 0.5, size * 0.5, size * 0.72);
    bgGrad.addColorStop(0, '#1e1638');
    bgGrad.addColorStop(0.55, '#0f1222');
    bgGrad.addColorStop(1, '#0b0c14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Bagliore multiversale morbido
    const glow = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.1, size * 0.5, size * 0.5, size * 0.45);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    glow.addColorStop(0.6, 'rgba(226, 54, 54, 0.14)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Anello portale multiversale sfumato rosso -> ciano -> viola
    const ringGrad = ctx.createLinearGradient(size * 0.15, size * 0.15, size * 0.85, size * 0.85);
    ringGrad.addColorStop(0, '#E23636');
    ringGrad.addColorStop(0.5, '#38BDF8');
    ringGrad.addColorStop(1, '#C084FC');

    ctx.save();
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.38, 0, Math.PI * 2);
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = size * 0.042;
    ctx.shadowColor = 'rgba(56, 189, 248, 0.65)';
    ctx.shadowBlur = size * 0.06;
    ctx.stroke();
    ctx.restore();

    // Grande "M" geometrica audace al centro
    ctx.save();
    const mGrad = ctx.createLinearGradient(size * 0.25, size * 0.28, size * 0.75, size * 0.75);
    mGrad.addColorStop(0, '#ffffff');
    mGrad.addColorStop(0.5, '#f8fafc');
    mGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = mGrad;
    ctx.shadowColor = 'rgba(226, 54, 54, 0.55)';
    ctx.shadowBlur = size * 0.05;

    const left = size * 0.27;
    const right = size * 0.73;
    const top = size * 0.30;
    const bottom = size * 0.70;
    const thick = size * 0.095;
    const midX = size * 0.5;
    const midY = size * 0.54;

    ctx.beginPath();
    ctx.moveTo(left, bottom);
    ctx.lineTo(left, top);
    ctx.lineTo(left + thick, top);
    ctx.lineTo(midX, midY - thick * 0.45);
    ctx.lineTo(right - thick, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, bottom);
    ctx.lineTo(right - thick, bottom);
    ctx.lineTo(right - thick, top + thick * 1.45);
    ctx.lineTo(midX, midY + thick * 0.65);
    ctx.lineTo(left + thick, top + thick * 1.45);
    ctx.lineTo(left + thick, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    return canvas.toDataURL('image/png');
}

function initPwaAssets() {
    try {
        const icon512 = drawPwaIcon(512);
        const icon180 = drawPwaIcon(180);

        const appleLink = document.getElementById('appleTouchIcon');
        const pngLink = document.getElementById('pngIcon');
        if (appleLink) appleLink.href = icon180;
        if (pngLink) pngLink.href = icon512;

        const manifestObj = {
            name: 'Marvel Multiverse Tracker',
            short_name: 'Marvel Tracker',
            description: 'La checklist completa del Multiverso Marvel aggiornata al 2026.',
            start_url: './',
            display: 'standalone',
            background_color: '#0b0c14',
            theme_color: '#0b0c14',
            icons: [
                { src: icon180, sizes: '180x180', type: 'image/png' },
                { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
            ]
        };
        const blob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
        const manifestUrl = URL.createObjectURL(blob);
        const manifestLink = document.getElementById('pwaManifest');
        if (manifestLink) manifestLink.href = manifestUrl;
    } catch (e) {
        // Fallback silenzioso su SVG inline
    }
}

/*************************************************************************
 * 3. SUPABASE AUTH & SINCRONIZZAZIONE DATABASE
 *************************************************************************/
function usernameToSyntheticEmail(username) {
    const bytes = new TextEncoder().encode(username);
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    return `${hex}@marveltracker.local`;
}

function getSecurityQuestionText(questionId) {
    const numId = Number(questionId);
    const found = SECURITY_QUESTIONS.find(q => q.id === numId);
    return found ? found.text : null;
}

function populateSecurityQuestionSelects() {
    document.querySelectorAll('[data-security-question-select]').forEach(select => {
        select.innerHTML = '';
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Seleziona una domanda...';
        placeholder.disabled = true;
        placeholder.selected = true;
        select.appendChild(placeholder);

        for (const q of SECURITY_QUESTIONS) {
            const opt = document.createElement('option');
            opt.value = String(q.id);
            opt.textContent = q.text;
            select.appendChild(opt);
        }
    });
}

function setPasswordVisibility(inputId, visible) {
    const input = document.getElementById(inputId);
    const btn = document.querySelector(`[data-toggle-password="${inputId}"]`);
    if (!input) return;

    input.type = visible ? 'text' : 'password';
    if (btn) {
        btn.setAttribute('aria-pressed', visible ? 'true' : 'false');
        btn.setAttribute('aria-label', visible ? 'Nascondi password' : 'Mostra password');
        const eyeOpen = btn.querySelector('.icon-eye');
        const eyeOff = btn.querySelector('.icon-eye-off');
        if (eyeOpen) eyeOpen.classList.toggle('hidden', visible);
        if (eyeOff) eyeOff.classList.toggle('hidden', !visible);
    }
}

function initPasswordToggles() {
    document.querySelectorAll('.password-toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.togglePassword;
            const input = document.getElementById(targetId);
            if (!input) return;
            const show = input.type === 'password';
            setPasswordVisibility(targetId, show);
        });
    });
}

function validateAuthInput(username, password, mode, inviteCode = '', securityQuestionId = '', securityAnswer = '') {
    if (!username || username.length < 2) {
        return 'Inserisci un username di almeno 2 caratteri.';
    }
    const byteLength = new TextEncoder().encode(username).length;
    if (byteLength > 32) {
        return 'L\'username è troppo lungo (massimo 30 caratteri).';
    }
    if (!password || password.length < 6) {
        return 'La password deve contenere almeno 6 caratteri.';
    }
    if (mode === 'register') {
        if (!inviteCode) {
            return 'Inserisci il codice invito per completare la registrazione.';
        }
        if (!getSecurityQuestionText(securityQuestionId)) {
            return 'Seleziona una domanda di sicurezza.';
        }
        const trimmedAnswer = securityAnswer.trim();
        if (!trimmedAnswer) {
            return 'Inserisci la risposta alla domanda di sicurezza.';
        }
        if (trimmedAnswer.length > 30) {
            return 'La risposta alla domanda di sicurezza può contenere al massimo 30 caratteri.';
        }
    }
    return null;
}

function mapSupabaseAuthError(error, mode) {
    if (!error) return 'Si è verificato un errore inatteso.';
    const msg = (error.message || '').toLowerCase();
    const code = (error.code || '').toLowerCase();

    if (
        msg.includes('codice invito non valido') ||
        (mode === 'register' &&
            (msg.includes('database error saving new user') || code === 'unexpected_failure'))
    ) {
        return 'Codice invito non valido.';
    }
    if (
        code === 'user_already_exists' ||
        code === 'email_exists' ||
        msg.includes('already registered') ||
        msg.includes('already exists')
    ) {
        return 'Questo username è già in uso. Scegline un altro oppure accedi.';
    }
    if (
        code === 'invalid_credentials' ||
        msg.includes('invalid login credentials')
    ) {
        return 'Username o password non corretti (ricorda che l\'username distingue maiuscole e minuscole).';
    }
    if (msg.includes('email not confirmed')) {
        return 'Account non confermato: disattiva "Confirm email" nelle impostazioni Auth di Supabase.';
    }
    if (msg.includes('password') && msg.includes('6')) {
        return 'La password deve contenere almeno 6 caratteri.';
    }
    if (msg.includes('rate limit') || code === 'over_request_rate_limit') {
        return 'Troppi tentativi ravvicinati. Attendi qualche istante e riprova.';
    }
    return mode === 'register'
        ? `Impossibile completare la registrazione: ${error.message}`
        : `Impossibile effettuare l'accesso: ${error.message}`;
}

function setAuthError(msg) {
    const box = document.getElementById('authErrorBox');
    if (!msg) {
        box.textContent = '';
        box.classList.add('hidden');
        return;
    }
    box.textContent = msg;
    box.classList.remove('hidden');
}

function setRecoveryError(msg) {
    const box = document.getElementById('recoveryErrorBox');
    if (!box) return;
    if (!msg) {
        box.textContent = '';
        box.classList.add('hidden');
        return;
    }
    box.textContent = msg;
    box.classList.remove('hidden');
}

function setRecoveryNotice(msg) {
    const box = document.getElementById('recoveryNoticeBox');
    if (!box) return;
    if (!msg) {
        box.textContent = '';
        box.classList.add('hidden');
        return;
    }
    box.textContent = msg;
    box.classList.remove('hidden');
}

function updateAuthUI() {
    const isRecovery = authState.view === 'recovery';
    const isRegister = authState.mode === 'register';

    const standardPanel = document.getElementById('authStandardPanel');
    const recoveryPanel = document.getElementById('recoveryPanel');
    if (standardPanel) standardPanel.classList.toggle('hidden', isRecovery);
    if (recoveryPanel) recoveryPanel.classList.toggle('hidden', !isRecovery);

    if (isRecovery) {
        const step1Form = document.getElementById('recoveryStep1Form');
        const step2Form = document.getElementById('recoveryStep2Form');
        const subtitle = document.getElementById('recoveryStepSubtitle');
        const usernameBadge = document.getElementById('recoveryUsernameBadge');
        const questionTextEl = document.getElementById('recoveryQuestionText');
        const btnStep1 = document.getElementById('btnRecoveryStep1Submit');
        const btnStep2 = document.getElementById('btnRecoveryStep2Submit');
        const isStep2 = authState.recoveryStep === 2;

        if (step1Form) step1Form.classList.toggle('hidden', isStep2);
        if (step2Form) step2Form.classList.toggle('hidden', !isStep2);
        if (subtitle) {
            subtitle.textContent = isStep2
                ? 'Rispondi alla domanda di sicurezza e imposta una nuova password.'
                : 'Inserisci il tuo username per continuare.';
        }
        if (usernameBadge) usernameBadge.textContent = authState.recoveryUsername;
        if (questionTextEl) {
            questionTextEl.textContent = getSecurityQuestionText(authState.recoveryQuestionId) || '';
        }

        if (btnStep1) {
            btnStep1.disabled = !supabaseClient || authState.busy;
            btnStep1.textContent = authState.busy && !isStep2 ? 'Verifica in corso...' : 'Continua';
        }
        if (btnStep2) {
            btnStep2.disabled = !supabaseClient || authState.busy;
            btnStep2.textContent = authState.busy && isStep2 ? 'Aggiornamento password...' : 'Reimposta password';
        }
        return;
    }

    document.querySelectorAll('.auth-tab-btn').forEach(btn => {
        const active = btn.dataset.authTab === authState.mode;
        btn.className = `auth-tab-btn py-2 rounded-lg text-xs font-bold transition ${
            active ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
        }`;
    });

    const submitBtn = document.getElementById('btnAuthSubmit');
    const passwordInput = document.getElementById('authPassword');
    const openRecoveryBtn = document.getElementById('btnOpenRecovery');
    const inviteCodeGroup = document.getElementById('authInviteCodeGroup');
    const inviteCodeInput = document.getElementById('authInviteCode');
    const securityGroup = document.getElementById('authSecurityQuestionGroup');
    const securitySelect = document.getElementById('authSecurityQuestion');
    const securityAnswer = document.getElementById('authSecurityAnswer');
    const configWarning = document.getElementById('authConfigWarning');

    passwordInput.autocomplete = isRegister ? 'new-password' : 'current-password';
    if (openRecoveryBtn) openRecoveryBtn.classList.toggle('hidden', isRegister);
    if (inviteCodeGroup) inviteCodeGroup.classList.toggle('hidden', !isRegister);
    if (inviteCodeInput) inviteCodeInput.required = isRegister;
    if (securityGroup) securityGroup.classList.toggle('hidden', !isRegister);
    if (securitySelect) securitySelect.required = isRegister;
    if (securityAnswer) securityAnswer.required = isRegister;

    if (!supabaseClient) {
        configWarning.classList.remove('hidden');
        submitBtn.disabled = true;
        submitBtn.textContent = isRegister ? 'Crea account' : 'Accedi';
        return;
    }

    configWarning.classList.add('hidden');
    submitBtn.disabled = authState.busy;
    if (authState.busy) {
        submitBtn.textContent = isRegister ? 'Creazione account...' : 'Accesso in corso...';
    } else {
        submitBtn.textContent = isRegister ? 'Crea account' : 'Accedi';
    }
}

function openRecoveryView() {
    if (authState.busy) return;
    authState.view = 'recovery';
    authState.recoveryStep = 1;
    authState.recoveryUsername = '';
    authState.recoveryQuestionId = null;

    setAuthError('');
    setRecoveryError('');
    setRecoveryNotice('');

    const authUsernameInput = document.getElementById('authUsername');
    const recoveryUsernameInput = document.getElementById('recoveryUsername');
    const recoveryAnswerInput = document.getElementById('recoveryAnswer');
    const recoveryNewPasswordInput = document.getElementById('recoveryNewPassword');

    if (recoveryUsernameInput && authUsernameInput) {
        recoveryUsernameInput.value = authUsernameInput.value.trim();
    }
    if (recoveryAnswerInput) recoveryAnswerInput.value = '';
    if (recoveryNewPasswordInput) recoveryNewPasswordInput.value = '';
    setPasswordVisibility('authPassword', false);
    setPasswordVisibility('recoveryNewPassword', false);

    updateAuthUI();
    if (recoveryUsernameInput) recoveryUsernameInput.focus();
}

function closeRecoveryView({ prefillUsername = '' } = {}) {
    authState.view = 'standard';
    authState.mode = 'login';
    authState.recoveryStep = 1;
    authState.recoveryUsername = '';
    authState.recoveryQuestionId = null;

    setAuthError('');
    setRecoveryError('');
    setRecoveryNotice('');

    const recoveryAnswerInput = document.getElementById('recoveryAnswer');
    const recoveryNewPasswordInput = document.getElementById('recoveryNewPassword');
    if (recoveryAnswerInput) recoveryAnswerInput.value = '';
    if (recoveryNewPasswordInput) recoveryNewPasswordInput.value = '';
    setPasswordVisibility('recoveryNewPassword', false);
    setPasswordVisibility('authPassword', false);

    if (prefillUsername) {
        const authUsernameInput = document.getElementById('authUsername');
        const authPasswordInput = document.getElementById('authPassword');
        if (authUsernameInput) authUsernameInput.value = prefillUsername;
        if (authPasswordInput) authPasswordInput.value = '';
    }

    updateAuthUI();
}

function showLoadingView() {
    document.getElementById('authLoadingView').classList.remove('hidden');
    document.getElementById('authView').classList.add('hidden');
    document.getElementById('trackerShell').classList.add('hidden');
}

function showAuthView() {
    document.getElementById('authLoadingView').classList.add('hidden');
    document.getElementById('trackerShell').classList.add('hidden');
    document.getElementById('authView').classList.remove('hidden');
    updateAuthUI();
}

function showTrackerView() {
    document.getElementById('authLoadingView').classList.add('hidden');
    document.getElementById('authView').classList.add('hidden');
    document.getElementById('trackerShell').classList.remove('hidden');
}

function updateSettingsAccountDisplay() {
    const nameEl = document.getElementById('settingsUsername');
    const initEl = document.getElementById('settingsUserInitial');
    const displayName = authState.username || 'Utente';
    if (nameEl) nameEl.textContent = displayName;
    if (initEl) initEl.textContent = displayName.charAt(0).toUpperCase() || 'M';
}

async function enterAuthenticatedApp(user, knownUsername = null) {
    authState.user = user;
    resetInMemoryProgress();
    loadVisualPrefs();

    const [profileRes, progressRes] = await Promise.all([
        supabaseClient
            .from('profiles')
            .select('username')
            .eq('id', user.id)
            .maybeSingle(),
        supabaseClient
            .from('user_progress')
            .select('item_id, watched, rating, note')
            .eq('user_id', user.id)
    ]);

    if (profileRes.error) {
        console.error('Errore caricamento profilo:', profileRes.error);
    }

    const resolvedUsername =
        profileRes.data?.username ||
        knownUsername ||
        user.user_metadata?.username ||
        'Utente';
    authState.username = resolvedUsername;

    // Se il profilo non esiste ancora in tabella (es. account creato prima), prova a inserirlo
    if (!profileRes.data && !profileRes.error && resolvedUsername !== 'Utente') {
        await supabaseClient
            .from('profiles')
            .upsert({ id: user.id, username: resolvedUsername }, { onConflict: 'id' });
    }

    if (progressRes.error) {
        console.error('Errore caricamento progressi:', progressRes.error);
        showToast('Errore nel caricamento dei progressi dal database');
    } else if (Array.isArray(progressRes.data)) {
        for (const row of progressRes.data) {
            const id = String(row.item_id);
            if (row.watched) userState.watched[id] = true;
            if (Number(row.rating) > 0) userState.ratings[id] = Number(row.rating);
            if (row.note) userState.notes[id] = row.note;
        }
    }

    updateSettingsAccountDisplay();
    showTrackerView();
    render();
}

async function syncItemProgress(itemId) {
    if (!supabaseClient || !authState.user) return;
    const id = String(itemId);
    const watched = Boolean(userState.watched[id]);
    const rating = Number(userState.ratings[id]) || 0;
    const note = userState.notes[id] || '';

    if (!watched && rating === 0 && note.trim() === '') {
        const { error } = await supabaseClient
            .from('user_progress')
            .delete()
            .eq('user_id', authState.user.id)
            .eq('item_id', id);
        if (error) {
            console.error('Errore rimozione progresso:', error);
            showToast('Errore nel salvataggio su database');
        }
        return;
    }

    const { error } = await supabaseClient
        .from('user_progress')
        .upsert(
            {
                user_id: authState.user.id,
                item_id: id,
                watched,
                rating,
                note
            },
            { onConflict: 'user_id,item_id' }
        );

    if (error) {
        console.error('Errore salvataggio progresso:', error);
        showToast('Errore nel salvataggio su database');
    }
}

function scheduleNoteSync(itemId) {
    const id = String(itemId);
    if (noteSaveTimers.has(id)) {
        clearTimeout(noteSaveTimers.get(id));
    }
    const timer = setTimeout(() => {
        noteSaveTimers.delete(id);
        syncItemProgress(id);
    }, 500);
    noteSaveTimers.set(id, timer);
}

async function flushNoteSync(itemId) {
    const id = String(itemId);
    if (noteSaveTimers.has(id)) {
        clearTimeout(noteSaveTimers.get(id));
        noteSaveTimers.delete(id);
        await syncItemProgress(id);
    }
}

async function flushAllPendingNoteSaves() {
    const pendingIds = Array.from(noteSaveTimers.keys());
    for (const id of pendingIds) {
        clearTimeout(noteSaveTimers.get(id));
        noteSaveTimers.delete(id);
    }
    if (pendingIds.length > 0) {
        await Promise.all(pendingIds.map(id => syncItemProgress(id)));
    }
}

function cancelPendingNoteSaves() {
    for (const timer of noteSaveTimers.values()) {
        clearTimeout(timer);
    }
    noteSaveTimers.clear();
}

/*************************************************************************
 * 4. UTILITY & FORMATTING
 *************************************************************************/
function formatMinutes(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
}

function formatHoursShort(mins) {
    const h = Math.round(mins / 60);
    return `${h}h`;
}

function getSectionMeta(sectionId) {
    return SECTIONS.find(s => s.id === sectionId) || SECTIONS[0];
}

let toastTimer;
function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('opacity-0', 'translate-y-3', 'pointer-events-none');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        el.classList.add('opacity-0', 'translate-y-3', 'pointer-events-none');
    }, 2600);
}

/*************************************************************************
 * 5. CALCOLO STATISTICHE GLOBALI & FILTRAGGIO
 *************************************************************************/
function updateGlobalStats() {
    const total = CATALOG.length;
    let watchedCount = 0;
    let totalMins = 0;
    let watchedMins = 0;

    for (const item of CATALOG) {
        totalMins += (Number(item.duration) || 0);
        if (userState.watched[item.id]) {
            watchedCount++;
            watchedMins += (Number(item.duration) || 0);
        }
    }

    const pct = total ? Math.round((watchedCount / total) * 100) : 0;
    document.getElementById('globalPercent').textContent = `${pct}%`;
    document.getElementById('globalWatchedCount').textContent = watchedCount;
    document.getElementById('globalTotalCount').textContent = total;
    document.getElementById('globalWatchedHours').textContent = formatHoursShort(watchedMins);
    document.getElementById('globalTotalHours').textContent = formatHoursShort(totalMins);
    document.getElementById('globalProgressBar').style.width = `${pct}%`;
}

function getFilteredItems() {
    const q = uiState.search.trim().toLowerCase();
    return CATALOG.filter(item => {
        if (uiState.doomsdayOnly && !item.isDoomsdayKey) return false;
        if (uiState.format !== 'all' && item.type !== uiState.format) return false;
        const isW = !!userState.watched[item.id];
        if (uiState.status === 'watched' && !isW) return false;
        if (uiState.status === 'unwatched' && isW) return false;

        if (q) {
            const hay = `${item.title} ${item.year} ${item.universe} ${item.timelineLabel} ${item.desc} ${item.subPhase || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });
}

/*************************************************************************
 * 6. RENDERING UI
 *************************************************************************/
function renderItemRow(item, accentColor) {
    const isWatched = !!userState.watched[item.id];
    const isExpanded = !!uiState.expandedItems[item.id];
    const rating = userState.ratings[item.id] || 0;
    const note = userState.notes[item.id] || '';
    const fmt = FORMAT_META[item.type] || FORMAT_META.M;
    const durText = item.episodes ? `${item.episodes} • ~${formatMinutes(item.duration)}` : formatMinutes(item.duration);

    const starsHtml = [1, 2, 3, 4, 5].map(n => `
    <button type="button" data-action="rate" data-id="${item.id}" data-star="${n}" class="star-btn text-lg leading-none ${n <= rating ? 'text-amber-400' : 'text-slate-600 hover:text-amber-300'}" aria-label="${n} stelle">★</button>
    `).join('');

    return `
    <div class="group rounded-xl transition-colors ${isWatched ? 'bg-white/[0.03]' : 'bg-white/[0.015] hover:bg-white/[0.04]'} border border-white/[0.06]" data-item-card="${item.id}">
        <div class="flex items-start sm:items-center gap-3 p-3">
        <!-- Checkbox -->
        <input
            type="checkbox"
            class="custom-check mt-0.5 sm:mt-0"
            style="--accent-color: ${accentColor}"
            data-action="toggle-watch"
            data-id="${item.id}"
            ${isWatched ? 'checked' : ''}
            aria-label="Segna ${item.title} come visto"
        />

        <!-- Main clickable info -->
        <div class="flex-1 min-w-0 cursor-pointer select-none" data-action="toggle-detail" data-id="${item.id}">
            <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-sm sm:text-[15px] font-semibold leading-snug ${isWatched ? 'line-through text-slate-400' : 'text-slate-100'}">
                ${item.title}
            </span>
            <span class="text-xs font-medium text-slate-400">(${item.year})</span>
            ${item.isDoomsdayKey ? `<span class="doomsday-badge px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide uppercase">🔥 Doomsday</span>` : ''}
            </div>

            <!-- Meta badges -->
            <div class="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${fmt.classes}">[${fmt.label}]</span>
            <span class="px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/5 text-slate-300 border border-white/10">${durText}</span>
            <span class="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-800/80 text-slate-300 border border-white/5">${item.universe || 'Multiverso'}</span>
            ${rating > 0 ? `<span class="text-[11px] font-bold text-amber-400 ml-0.5">★ ${rating}/5</span>` : ''}
            ${note ? `<span class="text-[10px] text-sky-400" title="Ha note personali">📝</span>` : ''}
            </div>
        </div>

        <!-- Expand chevron -->
        <button type="button" data-action="toggle-detail" data-id="${item.id}" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0" aria-label="Dettagli">
            <svg class="w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-sky-400' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
            </svg>
        </button>
        </div>

        <!-- Inline Detail Panel -->
        ${isExpanded ? `
        <div class="detail-panel px-3.5 pb-3.5 pt-2 border-t border-white/[0.06] bg-black/25 rounded-b-xl space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="text-slate-400">
                ⏳ Collocazione temporale: <strong class="text-slate-200">${item.timelineLabel || item.year}</strong>
            </span>
            <div class="flex items-center gap-1">
                <span class="text-slate-400 mr-1">Voto:</span>
                ${starsHtml}
            </div>
            </div>
            <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${item.desc || 'Nessuna sinossi inserita.'}</p>
            <div>
            <textarea
                rows="2"
                data-action="edit-note"
                data-id="${item.id}"
                placeholder="Aggiungi una nota personale (salvata automaticamente)..."
                class="w-full p-2.5 rounded-lg bg-slate-950/70 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-400/60 transition"
            >${note.replace(/</g, '&lt;')}</textarea>
            </div>
        </div>
        ` : ''}
    </div>
    `;
}

function renderCategoryView(items) {
    let html = '';
    for (const sec of SECTIONS) {
        const secItems = items.filter(i => i.section === sec.id);
        if (secItems.length === 0) continue;

        const allSecItems = CATALOG.filter(i => i.section === sec.id);
        const watchedInSec = allSecItems.filter(i => userState.watched[i.id]).length;
        const pct = Math.round((watchedInSec / allSecItems.length) * 100);
        const isCollapsed = !!userState.collapsed[sec.id];

        let bodyHtml = '';
        if (!isCollapsed) {
            let currentPhase = null;
            for (const item of secItems) {
                if (item.subPhase && item.subPhase !== currentPhase) {
                    currentPhase = item.subPhase;
                    bodyHtml += `
                    <div class="pt-3 pb-1 px-1 flex items-center gap-2">
                        <span class="text-[11px] font-extrabold uppercase tracking-widest" style="color: ${sec.color}">${currentPhase}</span>
                        <div class="h-px flex-1 bg-white/10"></div>
                    </div>
                    `;
                }
                bodyHtml += renderItemRow(item, sec.color);
            }
        }

        html += `
            <section class="glass-panel rounded-2xl overflow-hidden" style="border-top: 2px solid ${sec.color}">
            <button type="button" data-action="toggle-section" data-section="${sec.id}" class="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition">
                <div class="min-w-0">
                <div class="flex items-center gap-2">
                    <h2 class="font-display text-2xl sm:text-3xl tracking-wide text-white leading-none">${sec.title}</h2>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="background:${sec.badgeBg}; color:${sec.color}">
                    ${watchedInSec}/${allSecItems.length}
                    </span>
                </div>
                <p class="text-xs text-slate-400 mt-0.5">${sec.subtitle}</p>
                </div>
                <div class="flex items-center gap-3 shrink-0">
                <span class="text-xs font-bold text-slate-300 hidden sm:inline">${pct}%</span>
                <svg class="w-5 h-5 text-slate-400 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
                </svg>
                </div>
            </button>

            <!-- Section Progress Bar -->
            <div class="px-4 pb-3">
                <div class="w-full h-1.5 rounded-full bg-slate-800/80 overflow-hidden">
                <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%; background-color:${sec.color}"></div>
                </div>
            </div>

            ${!isCollapsed ? `<div class="px-3 pb-3 space-y-2">${bodyHtml}</div>` : ''}
            </section>
        `;
    }
    return html;
}

const TIMELINE_INDEX = new Map(TIMELINE_ORDER.map((id, index) => [String(id), index]));

function renderFlatSortedView(items, mode) {
    const sorted = [...items].sort((a, b) => {
        if (mode === 'timeline') {
            const idxA = TIMELINE_INDEX.has(String(a.id)) ? TIMELINE_INDEX.get(String(a.id)) : Infinity;
            const idxB = TIMELINE_INDEX.has(String(b.id)) ? TIMELINE_INDEX.get(String(b.id)) : Infinity;
            return idxA - idxB;
        }
        const dateA = a.releaseDate || '9999-99-99';
        const dateB = b.releaseDate || '9999-99-99';
        return dateA.localeCompare(dateB);
    });

    const title = mode === 'timeline' ? 'Ordine Cronologico (Timeline)' : 'Ordine di Uscita (1986 — 2027)';
    const sub = mode === 'timeline'
        ? 'Ordinato per epoca in-universe: prima la Sacra Linea Temporale MCU, poi gli universi paralleli.'
        : `Tutti i ${CATALOG.length} prodotti Marvel in ordine cronologico di distribuzione originale.`;

    const rows = sorted.map(item => {
        const sec = getSectionMeta(item.section);
        return renderItemRow(item, sec.color);
    }).join('');

    return `
    <section class="glass-panel rounded-2xl overflow-hidden border-t-2 border-sky-400">
        <div class="p-4 border-b border-white/10">
        <h2 class="font-display text-2xl sm:text-3xl tracking-wide text-white">${title}</h2>
        <p class="text-xs text-slate-400 mt-0.5">${sub} (${sorted.length} titoli mostrati)</p>
        </div>
        <div class="p-3 space-y-2">${rows}</div>
    </section>
    `;
}


function updateFilterUI() {
    document.querySelectorAll('.view-btn').forEach(btn => {
        const active = btn.dataset.view === uiState.viewMode;
        btn.className = `view-btn flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
            active ? 'bg-sky-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
        }`;
    });

    const ddBtn = document.getElementById('btnDoomsdayFilter');
    if (uiState.doomsdayOnly) {
        ddBtn.className = 'shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/25';
    } else {
        ddBtn.className = 'shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20';
    }

    document.querySelectorAll('.status-pill').forEach(btn => {
        const active = btn.dataset.status === uiState.status;
        btn.className = `status-pill shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
            active ? 'bg-white text-slate-950 border-white' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
        }`;
    });

    document.querySelectorAll('.format-pill').forEach(btn => {
        const active = btn.dataset.format === uiState.format;
        btn.className = `format-pill shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
            active ? 'bg-sky-400 text-slate-950 border-sky-400' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
        }`;
    });

    document.getElementById('clearSearchBtn').classList.toggle('hidden', !uiState.search);

    const allCollapsed = SECTIONS.every(s => userState.collapsed[s.id]);
    document.getElementById('labelExpandAll').textContent = allCollapsed ? 'Espandi' : 'Comprimi';
}

function render() {
    updateGlobalStats();
    updateFilterUI();

    const items = getFilteredItems();
    const container = document.getElementById('appContent');
    const empty = document.getElementById('emptyState');

    if (items.length === 0) {
        container.innerHTML = '';
        empty.classList.remove('hidden');
        return;
    }

    empty.classList.add('hidden');
    if (uiState.viewMode === 'category') {
        container.innerHTML = renderCategoryView(items);
    } else {
        container.innerHTML = renderFlatSortedView(items, uiState.viewMode);
    }
}

/*************************************************************************
 * 7. EVENT LISTENERS: AUTENTICAZIONE
 *************************************************************************/
document.querySelectorAll('.auth-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        if (authState.busy) return;
        authState.mode = btn.dataset.authTab;
        setAuthError('');
        setPasswordVisibility('authPassword', false);
        updateAuthUI();
    });
});

document.getElementById('btnOpenRecovery').addEventListener('click', () => {
    openRecoveryView();
});

document.getElementById('btnBackToLogin').addEventListener('click', () => {
    if (authState.busy) return;
    closeRecoveryView();
});

document.getElementById('btnRecoveryChangeUser').addEventListener('click', () => {
    if (authState.busy) return;
    authState.recoveryStep = 1;
    setRecoveryError('');
    setRecoveryNotice('');
    const recoveryAnswerInput = document.getElementById('recoveryAnswer');
    const recoveryNewPasswordInput = document.getElementById('recoveryNewPassword');
    if (recoveryAnswerInput) recoveryAnswerInput.value = '';
    if (recoveryNewPasswordInput) recoveryNewPasswordInput.value = '';
    setPasswordVisibility('recoveryNewPassword', false);
    updateAuthUI();
    const recoveryUsernameInput = document.getElementById('recoveryUsername');
    if (recoveryUsernameInput) recoveryUsernameInput.focus();
});

document.getElementById('recoveryStep1Form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!supabaseClient || authState.busy) return;

    const recoveryUsernameInput = document.getElementById('recoveryUsername');
    const username = recoveryUsernameInput.value.trim();

    if (!username || username.length < 2) {
        setRecoveryNotice('');
        setRecoveryError('Inserisci il tuo username (almeno 2 caratteri).');
        return;
    }

    setRecoveryError('');
    setRecoveryNotice('');
    authState.busy = true;
    updateAuthUI();

    try {
        const { data, error } = await supabaseClient.rpc('get_security_question_by_username', {
            p_username: username
        });

        if (error) {
            const msg = (error.message || '').toLowerCase();
            if (msg.includes('non trovato')) {
                setRecoveryError('Nessun account trovato con questo username (ricorda che distingue maiuscole e minuscole).');
            } else {
                setRecoveryError(error.message || 'Impossibile verificare l\'username.');
            }
            return;
        }

        if (data === null || data === undefined) {
            setRecoveryNotice('Questo account non ha ancora impostato una domanda di sicurezza. Accedi e configurala dalle Impostazioni.');
            return;
        }

        const questionText = getSecurityQuestionText(data);
        if (!questionText) {
            setRecoveryError('Domanda di sicurezza non riconosciuta. Contatta il supporto o reimpostala dalle Impostazioni.');
            return;
        }

        authState.recoveryUsername = username;
        authState.recoveryQuestionId = Number(data);
        authState.recoveryStep = 2;

        const recoveryAnswerInput = document.getElementById('recoveryAnswer');
        const recoveryNewPasswordInput = document.getElementById('recoveryNewPassword');
        if (recoveryAnswerInput) recoveryAnswerInput.value = '';
        if (recoveryNewPasswordInput) recoveryNewPasswordInput.value = '';
        setPasswordVisibility('recoveryNewPassword', false);

        updateAuthUI();
        if (recoveryAnswerInput) recoveryAnswerInput.focus();
    } catch (err) {
        console.error('Errore recupero domanda di sicurezza:', err);
        setRecoveryError('Errore di connessione. Riprova tra qualche secondo.');
    } finally {
        authState.busy = false;
        updateAuthUI();
    }
});

document.getElementById('recoveryStep2Form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!supabaseClient || authState.busy) return;

    const recoveryAnswerInput = document.getElementById('recoveryAnswer');
    const recoveryNewPasswordInput = document.getElementById('recoveryNewPassword');
    const answer = recoveryAnswerInput.value.trim();
    const newPassword = recoveryNewPasswordInput.value;

    if (!answer) {
        setRecoveryNotice('');
        setRecoveryError('Inserisci la risposta alla domanda di sicurezza.');
        return;
    }
    if (!newPassword || newPassword.length < 6) {
        setRecoveryNotice('');
        setRecoveryError('La nuova password deve contenere almeno 6 caratteri.');
        return;
    }

    setRecoveryError('');
    setRecoveryNotice('');
    authState.busy = true;
    updateAuthUI();

    try {
        const { error } = await supabaseClient.rpc('reset_password_with_security_answer', {
            p_username: authState.recoveryUsername,
            p_answer: answer,
            p_new_password: newPassword
        });

        if (error) {
            const msg = (error.message || '').toLowerCase();
            if (msg.includes('non corretta')) {
                setRecoveryError('Risposta alla domanda di sicurezza non corretta. Riprova.');
            } else if (msg.includes('non ha ancora impostato')) {
                setRecoveryNotice('Questo account non ha ancora impostato una domanda di sicurezza. Accedi e configurala dalle Impostazioni.');
            } else if (msg.includes('almeno 6')) {
                setRecoveryError('La nuova password deve contenere almeno 6 caratteri.');
            } else {
                setRecoveryError(error.message || 'Impossibile reimpostare la password.');
            }
            return;
        }

        const recoveredUsername = authState.recoveryUsername;
        closeRecoveryView({ prefillUsername: recoveredUsername });
        showToast('Password aggiornata con successo! Ora puoi accedere.');
        const authPasswordInput = document.getElementById('authPassword');
        if (authPasswordInput) authPasswordInput.focus();
    } catch (err) {
        console.error('Errore reset password:', err);
        setRecoveryError('Errore di connessione. Riprova tra qualche secondo.');
    } finally {
        authState.busy = false;
        updateAuthUI();
    }
});

document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!supabaseClient || authState.busy) return;

    const usernameInput = document.getElementById('authUsername');
    const passwordInput = document.getElementById('authPassword');
    const inviteCodeInput = document.getElementById('authInviteCode');
    const securityQuestionInput = document.getElementById('authSecurityQuestion');
    const securityAnswerInput = document.getElementById('authSecurityAnswer');
    const rememberInput = document.getElementById('authRememberMe');

    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    const inviteCode = inviteCodeInput ? inviteCodeInput.value.trim() : '';
    const securityQuestionId = securityQuestionInput ? securityQuestionInput.value : '';
    const securityAnswer = securityAnswerInput ? securityAnswerInput.value.trim() : '';
    const rememberMe = rememberInput.checked;

    const validationError = validateAuthInput(
        username,
        password,
        authState.mode,
        inviteCode,
        securityQuestionId,
        securityAnswer
    );
    if (validationError) {
        setAuthError(validationError);
        return;
    }

    setAuthError('');
    authState.busy = true;
    updateAuthUI();

    const syntheticEmail = usernameToSyntheticEmail(username);
    setAuthRememberMe(rememberMe);

    try {
        if (authState.mode === 'register') {
            const { data, error } = await supabaseClient.auth.signUp({
                email: syntheticEmail,
                password,
                options: {
                    data: { username, invite_code: inviteCode }
                }
            });

            if (error) {
                setAuthError(mapSupabaseAuthError(error, 'register'));
                return;
            }

            // Con protezione enumerazione attiva, un utente già esistente restituisce identities vuoto
            if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
                setAuthError('Questo username è già in uso. Scegline un altro oppure accedi.');
                return;
            }

            if (!data.session || !data.user) {
                setAuthError('Account creato, ma è attiva la conferma email su Supabase: disattiva "Confirm email" in Authentication → Providers → Email.');
                return;
            }

            const { error: profileError } = await supabaseClient
                .from('profiles')
                .insert({ id: data.user.id, username });

            if (profileError) {
                if (profileError.code === '23505') {
                    await supabaseClient.auth.signOut();
                    setAuthError('Questo username è già in uso. Scegline un altro oppure accedi.');
                    return;
                }
                console.error('Errore creazione profilo:', profileError);
            }

            const { error: securityError } = await supabaseClient.rpc('set_security_question', {
                p_question_id: Number(securityQuestionId),
                p_answer: securityAnswer
            });

            if (securityError) {
                console.error('Errore salvataggio domanda di sicurezza:', securityError);
            }

            passwordInput.value = '';
            setPasswordVisibility('authPassword', false);
            if (inviteCodeInput) inviteCodeInput.value = '';
            if (securityQuestionInput) securityQuestionInput.selectedIndex = 0;
            if (securityAnswerInput) securityAnswerInput.value = '';

            await enterAuthenticatedApp(data.user, username);
            if (securityError) {
                showToast(`Benvenuto, ${username}! Imposta la domanda di sicurezza dalle Impostazioni.`);
            } else {
                showToast(`Benvenuto, ${username}!`);
            }
        } else {
            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: syntheticEmail,
                password
            });

            if (error) {
                setAuthError(mapSupabaseAuthError(error, 'login'));
                return;
            }

            passwordInput.value = '';
            setPasswordVisibility('authPassword', false);
            await enterAuthenticatedApp(data.user, username);
            showToast(`Bentornato, ${authState.username}!`);
        }
    } catch (err) {
        console.error('Errore auth:', err);
        setAuthError('Errore di connessione. Riprova tra qualche secondo.');
    } finally {
        authState.busy = false;
        updateAuthUI();
    }
});

/*************************************************************************
 * 8. EVENT LISTENERS: CHECKLIST & FILTRI
 *************************************************************************/
document.getElementById('appContent').addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'toggle-section') {
        const secId = target.dataset.section;
        userState.collapsed[secId] = !userState.collapsed[secId];
        saveVisualPrefs();
        render();
    } else if (action === 'toggle-detail') {
        const id = target.dataset.id;
        uiState.expandedItems[id] = !uiState.expandedItems[id];
        render();
    } else if (action === 'rate') {
        const id = target.dataset.id;
        const star = Number(target.dataset.star);
        const nextRating = userState.ratings[id] === star ? 0 : star;
        if (nextRating === 0) {
            delete userState.ratings[id];
        } else {
            userState.ratings[id] = nextRating;
        }
        render();
        syncItemProgress(id);
    }
});

document.getElementById('appContent').addEventListener('change', (e) => {
    const target = e.target;
    if (target.dataset.action === 'toggle-watch') {
        const id = target.dataset.id;
        if (target.checked) {
            userState.watched[id] = true;
        } else {
            delete userState.watched[id];
        }
        render();
        syncItemProgress(id);
    }
});

document.getElementById('appContent').addEventListener('input', (e) => {
    const target = e.target;
    if (target.dataset.action === 'edit-note') {
        const id = target.dataset.id;
        if (target.value) {
            userState.notes[id] = target.value;
        } else {
            delete userState.notes[id];
        }
        scheduleNoteSync(id);
    }
});

document.getElementById('appContent').addEventListener('focusout', (e) => {
    const target = e.target;
    if (target.dataset && target.dataset.action === 'edit-note') {
        flushNoteSync(target.dataset.id);
    }
});

// Search
const searchInput = document.getElementById('searchInput');
searchInput.addEventListener('input', (e) => {
    uiState.search = e.target.value;
    render();
});
document.getElementById('clearSearchBtn').addEventListener('click', () => {
    uiState.search = '';
    searchInput.value = '';
    render();
});

// View mode buttons
document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        uiState.viewMode = btn.dataset.view;
        render();
    });
});

// Doomsday filter
document.getElementById('btnDoomsdayFilter').addEventListener('click', () => {
    uiState.doomsdayOnly = !uiState.doomsdayOnly;
    render();
});

// Status pills
document.querySelectorAll('.status-pill').forEach(btn => {
    btn.addEventListener('click', () => {
        uiState.status = btn.dataset.status;
        render();
    });
});

// Format pills
document.querySelectorAll('.format-pill').forEach(btn => {
    btn.addEventListener('click', () => {
        uiState.format = btn.dataset.format;
        render();
    });
});

// Reset filters
document.getElementById('btnResetFilters').addEventListener('click', () => {
    uiState.search = '';
    searchInput.value = '';
    uiState.format = 'all';
    uiState.status = 'all';
    uiState.doomsdayOnly = false;
    render();
});

// Expand / Collapse all
document.getElementById('btnToggleExpandAll').addEventListener('click', () => {
    const allCollapsed = SECTIONS.every(s => userState.collapsed[s.id]);
    SECTIONS.forEach(s => {
        if (allCollapsed) delete userState.collapsed[s.id];
        else userState.collapsed[s.id] = true;
    });
    saveVisualPrefs();
    render();
});

/*************************************************************************
 * 9. MODALE IMPOSTAZIONI (AZZERA PROGRESSI, ESCI, ELIMINA ACCOUNT)
 *************************************************************************/
const settingsModal = document.getElementById('settingsModal');
const settingsConfirmBox = document.getElementById('settingsConfirmBox');
const settingsConfirmMessage = document.getElementById('settingsConfirmMessage');
const btnSettingsConfirmYes = document.getElementById('btnSettingsConfirmYes');
const settingsSecurityPanel = document.getElementById('settingsSecurityQuestionPanel');
const settingsSecurityChevron = document.getElementById('settingsSecurityQuestionChevron');
const settingsSecurityStatus = document.getElementById('settingsSecurityQuestionStatus');
const settingsSecurityError = document.getElementById('settingsSecurityQuestionError');
const settingsSecuritySelect = document.getElementById('settingsSecurityQuestion');
const settingsSecurityAnswer = document.getElementById('settingsSecurityAnswer');
const btnSaveSecurityQuestion = document.getElementById('btnSaveSecurityQuestion');

function setSettingsSecurityError(msg) {
    if (!settingsSecurityError) return;
    if (!msg) {
        settingsSecurityError.textContent = '';
        settingsSecurityError.classList.add('hidden');
        return;
    }
    settingsSecurityError.textContent = msg;
    settingsSecurityError.classList.remove('hidden');
}

function setSettingsSecurityStatus(msg, tone = '') {
    if (!settingsSecurityStatus) return;
    if (!msg) {
        settingsSecurityStatus.textContent = '';
        settingsSecurityStatus.classList.add('hidden');
        return;
    }
    settingsSecurityStatus.textContent = msg;
    settingsSecurityStatus.className = `text-[11px] leading-relaxed ${
        tone === 'ok'
            ? 'text-emerald-300'
            : tone === 'warn'
                ? 'text-amber-300'
                : 'text-slate-400'
    }`;
    settingsSecurityStatus.classList.remove('hidden');
}

function collapseSettingsSecurityForm() {
    if (settingsSecurityPanel) settingsSecurityPanel.classList.add('hidden');
    if (settingsSecurityChevron) settingsSecurityChevron.classList.remove('rotate-180');
    if (settingsSecurityAnswer) settingsSecurityAnswer.value = '';
    setSettingsSecurityError('');
    setSettingsSecurityStatus('');
}

async function expandSettingsSecurityForm() {
    if (!settingsSecurityPanel) return;
    settingsConfirmBox.classList.add('hidden');
    uiState.pendingConfirm = null;

    settingsSecurityPanel.classList.remove('hidden');
    if (settingsSecurityChevron) settingsSecurityChevron.classList.add('rotate-180');
    if (settingsSecurityAnswer) settingsSecurityAnswer.value = '';
    setSettingsSecurityError('');
    setSettingsSecurityStatus('');

    if (!supabaseClient || !authState.username) return;
    try {
        const { data, error } = await supabaseClient.rpc('get_security_question_by_username', {
            p_username: authState.username
        });
        if (error || settingsSecurityPanel.classList.contains('hidden')) return;
        if (data !== null && data !== undefined && getSecurityQuestionText(data)) {
            if (settingsSecuritySelect) settingsSecuritySelect.value = String(data);
            setSettingsSecurityStatus('Domanda di sicurezza già configurata. Puoi cambiarla o aggiornarne la risposta qui sotto.', 'ok');
        } else {
            if (settingsSecuritySelect) settingsSecuritySelect.selectedIndex = 0;
            setSettingsSecurityStatus('Nessuna domanda di sicurezza impostata: configurala per poter recuperare la password.', 'warn');
        }
    } catch (err) {
        // Ignora errori silenziosi di pre-caricamento
    }
}

function closeSettingsModal() {
    settingsConfirmBox.classList.add('hidden');
    collapseSettingsSecurityForm();
    settingsModal.classList.add('hidden');
    uiState.pendingConfirm = null;
}

document.getElementById('btnOpenSettingsModal').addEventListener('click', () => {
    updateSettingsAccountDisplay();
    settingsConfirmBox.classList.add('hidden');
    collapseSettingsSecurityForm();
    uiState.pendingConfirm = null;
    settingsModal.classList.remove('hidden');
});

document.getElementById('btnToggleSecurityQuestionForm').addEventListener('click', () => {
    if (!settingsSecurityPanel) return;
    const isHidden = settingsSecurityPanel.classList.contains('hidden');
    if (isHidden) {
        expandSettingsSecurityForm();
    } else {
        collapseSettingsSecurityForm();
    }
});

document.getElementById('btnCancelSecurityQuestion').addEventListener('click', () => {
    collapseSettingsSecurityForm();
});

document.getElementById('settingsSecurityQuestionForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!supabaseClient || !authState.user) return;

    const questionId = settingsSecuritySelect ? settingsSecuritySelect.value : '';
    const answer = settingsSecurityAnswer ? settingsSecurityAnswer.value.trim() : '';

    if (!getSecurityQuestionText(questionId)) {
        setSettingsSecurityError('Seleziona una domanda di sicurezza.');
        return;
    }
    if (!answer) {
        setSettingsSecurityError('Inserisci la risposta alla domanda di sicurezza.');
        return;
    }
    if (answer.length > 30) {
        setSettingsSecurityError('La risposta può contenere al massimo 30 caratteri.');
        return;
    }

    setSettingsSecurityError('');
    btnSaveSecurityQuestion.disabled = true;
    btnSaveSecurityQuestion.textContent = 'Salvataggio...';

    try {
        const { error } = await supabaseClient.rpc('set_security_question', {
            p_question_id: Number(questionId),
            p_answer: answer
        });

        if (error) {
            console.error('Errore salvataggio domanda di sicurezza:', error);
            setSettingsSecurityError(error.message || 'Errore durante il salvataggio della domanda di sicurezza.');
            return;
        }

        collapseSettingsSecurityForm();
        showToast('Domanda di sicurezza salvata con successo!');
    } catch (err) {
        console.error('Errore salvataggio domanda di sicurezza:', err);
        setSettingsSecurityError('Errore di connessione. Riprova tra qualche secondo.');
    } finally {
        btnSaveSecurityQuestion.disabled = false;
        btnSaveSecurityQuestion.textContent = 'Salva domanda';
    }
});

document.getElementById('btnCloseSettingsModal').addEventListener('click', closeSettingsModal);

settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeSettingsModal();
});

// 1. Azzera progressi
document.getElementById('btnResetProgress').addEventListener('click', () => {
    collapseSettingsSecurityForm();
    uiState.pendingConfirm = 'reset-progress';
    settingsConfirmMessage.textContent = 'Sei sicuro di voler azzerare tutti i tuoi progressi? Tutti i titoli torneranno non visti e verranno eliminati anche voti e note.';
    btnSettingsConfirmYes.textContent = 'Sì, azzera progressi';
    settingsConfirmBox.classList.remove('hidden');
});

// 2. Esci
document.getElementById('btnLogout').addEventListener('click', async () => {
    if (!supabaseClient) return;
    await flushAllPendingNoteSaves();
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
        console.error('Errore logout:', error);
        showToast('Errore durante la disconnessione');
        return;
    }
    authState.user = null;
    authState.username = '';
    resetInMemoryProgress();
    closeSettingsModal();
    closeRecoveryView();
    showAuthView();
    showToast('Disconnessione effettuata.');
});

// 3. Elimina account
document.getElementById('btnDeleteAccount').addEventListener('click', () => {
    collapseSettingsSecurityForm();
    uiState.pendingConfirm = 'delete-account';
    settingsConfirmMessage.textContent = 'ATTENZIONE: stai per eliminare definitivamente il tuo account, il profilo e tutti i tuoi progressi dal database. Questa operazione non può essere annullata.';
    btnSettingsConfirmYes.textContent = 'Elimina account';
    settingsConfirmBox.classList.remove('hidden');
});

document.getElementById('btnSettingsConfirmNo').addEventListener('click', () => {
    settingsConfirmBox.classList.add('hidden');
    uiState.pendingConfirm = null;
});

btnSettingsConfirmYes.addEventListener('click', async () => {
    if (!supabaseClient || !authState.user || !uiState.pendingConfirm) return;
    const action = uiState.pendingConfirm;
    btnSettingsConfirmYes.disabled = true;

    try {
        if (action === 'reset-progress') {
            cancelPendingNoteSaves();
            const { error } = await supabaseClient
                .from('user_progress')
                .delete()
                .eq('user_id', authState.user.id);

            if (error) {
                console.error('Errore azzeramento progressi:', error);
                showToast('Errore durante l\'azzeramento dei progressi.');
                return;
            }

            resetInMemoryProgress();
            closeSettingsModal();
            render();
            showToast('Tutti i progressi sono stati azzerati!');
        } else if (action === 'delete-account') {
            cancelPendingNoteSaves();
            const { error } = await supabaseClient.rpc('delete_own_account');

            if (error) {
                console.error('Errore eliminazione account:', error);
                showToast('Errore durante l\'eliminazione dell\'account.');
                return;
            }

            // Pulisce la sessione locale anche se l'utente è già stato eliminato lato server
            try {
                await supabaseClient.auth.signOut();
            } catch (e) {
                // Ignora eventuale sessione già revocata
            }

            authState.user = null;
            authState.username = '';
            resetInMemoryProgress();
            closeSettingsModal();
            closeRecoveryView();
            showAuthView();
            showToast('Account eliminato definitivamente.');
        }
    } finally {
        btnSettingsConfirmYes.disabled = false;
    }
});

/*************************************************************************
 * 10. PATCH NOTES BADGE & MODALE
 *************************************************************************/
function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getPatchNotesList() {
    return typeof PATCH_NOTES !== 'undefined' && Array.isArray(PATCH_NOTES)
        ? PATCH_NOTES
        : [];
}

function renderPatchNotesModalContent() {
    const container = document.getElementById('patchNotesContent');
    if (!container) return;

    const notes = getPatchNotesList();
    if (notes.length === 0) {
        container.innerHTML = `
            <p class="text-xs text-slate-400 text-center py-6">Nessuna patch note disponibile al momento.</p>
        `;
        return;
    }

    const renderChangesList = (changes, isLatest) => {
        if (!Array.isArray(changes) || changes.length === 0) return '';
        const dotColor = isLatest ? 'bg-sky-400' : 'bg-slate-500';
        const textColor = isLatest ? 'text-slate-200' : 'text-slate-300';
        const itemsHtml = changes
            .map(item => `
                <li class="flex items-start gap-2.5 text-xs sm:text-[13px] ${textColor} leading-relaxed">
                    <span class="w-1.5 h-1.5 rounded-full ${dotColor} mt-1.5 shrink-0"></span>
                    <span>${escapeHtml(item)}</span>
                </li>
            `)
            .join('');
        return `<ul class="space-y-2">${itemsHtml}</ul>`;
    };

    const [latest, ...previous] = notes;

    let html = `
        <article class="p-4 rounded-xl bg-sky-500/10 border border-sky-400/30 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Ultima patch
                </span>
                ${latest.date ? `<span class="text-[11px] font-semibold text-slate-400">${escapeHtml(latest.date)}</span>` : ''}
            </div>
            <div class="space-y-1">
                <h3 class="font-display text-2xl sm:text-3xl tracking-wide text-white leading-none">${escapeHtml(latest.version)}</h3>
                ${latest.subtitle ? `<p class="text-xs text-slate-300 leading-relaxed">${escapeHtml(latest.subtitle)}</p>` : ''}
            </div>
            ${renderChangesList(latest.changes, true)}
        </article>
    `;

    if (previous.length > 0) {
        const previousHtml = previous
            .map(patch => `
                <article class="p-4 rounded-xl bg-slate-950/65 border border-white/10 space-y-2.5">
                    <div class="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 class="font-display text-xl tracking-wide text-slate-100 leading-none">${escapeHtml(patch.version)}</h4>
                        ${patch.date ? `<span class="text-[11px] font-medium text-slate-400">${escapeHtml(patch.date)}</span>` : ''}
                    </div>
                    ${patch.subtitle ? `<p class="text-xs text-slate-400 leading-relaxed">${escapeHtml(patch.subtitle)}</p>` : ''}
                    ${renderChangesList(patch.changes, false)}
                </article>
            `)
            .join('');

        html += `
            <div class="space-y-3 pt-1">
                <div class="flex items-center gap-2.5">
                    <span class="text-[11px] font-bold uppercase tracking-widest text-slate-400">Versioni precedenti</span>
                    <div class="h-px flex-1 bg-white/10"></div>
                </div>
                <div class="space-y-3">
                    ${previousHtml}
                </div>
            </div>
        `;
    }

    container.innerHTML = html;
}

function openPatchNotesModal() {
    const modal = document.getElementById('patchNotesModal');
    if (!modal) return;
    renderPatchNotesModalContent();
    modal.classList.remove('hidden');
}

function closePatchNotesModal() {
    const modal = document.getElementById('patchNotesModal');
    if (!modal) return;
    modal.classList.add('hidden');
}

function initPatchNotes() {
    const notes = getPatchNotesList();
    const latestBadgeText = notes[0]?.badgeText || notes[0]?.version || 'Patch Notes';

    document.querySelectorAll('[data-patch-badge-text]').forEach(el => {
        el.textContent = latestBadgeText;
    });

    document.querySelectorAll('[data-open-patch-notes]').forEach(btn => {
        btn.addEventListener('click', openPatchNotesModal);
    });

    const modal = document.getElementById('patchNotesModal');
    const closeBtn = document.getElementById('btnClosePatchNotesModal');

    if (closeBtn) {
        closeBtn.addEventListener('click', closePatchNotesModal);
    }
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closePatchNotesModal();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
            closePatchNotesModal();
        }
    });
}

/*************************************************************************
 * 11. AVVIO APPLICAZIONE & RIPRISTINO SESSIONE
 *************************************************************************/
function initAppVersion() {
    document.querySelectorAll('[data-app-version]').forEach(el => {
        el.textContent = `v${APP_VERSION}`;
    });
}

async function bootstrapApp() {
    initAppVersion();
    initPatchNotes();
    populateSecurityQuestionSelects();
    initPasswordToggles();
    initPwaAssets();
    loadVisualPrefs();

    if (!supabaseClient) {
        showAuthView();
        return;
    }

    showLoadingView();

    try {
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        if (error) {
            console.error('Errore recupero sessione:', error);
            showAuthView();
            return;
        }

        if (session && session.user) {
            await enterAuthenticatedApp(session.user);
        } else {
            showAuthView();
        }
    } catch (err) {
        console.error('Errore inizializzazione:', err);
        showAuthView();
    }
}

bootstrapApp();
