/* ============================================
   AMS Scanner PWA — Production Application Logic
   ============================================ */

// ---- CONSTANTS ----
const DB_NAME = 'ams-scanner';
const DB_VERSION = 2;
const RESULT_DISPLAY_MS = 3000;
const SCAN_COOLDOWN_MS = 2000;
const IDLE_TIMEOUT_MS = 30000;

// ---- STATE ----
let config = null;        // { webhookUrl, apiKey, deviceName, pinHash }
let db = null;            // IndexedDB instance
let scanner = null;       // Html5Qrcode instance
let lastScanTime = 0;
let todayStats = { total: 0, present: 0, late: 0 };
let resultTimeout = null;
let idleTimeout = null;
let wakeLock = null;
let clockInterval = null;
let pinBuffer = '';       // For PIN modal keypad
let audioCtx = null;


// ============================================
// INIT — Boot Flow
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
    await initDB();
    config = await getConfig();

    if (config && config.webhookUrl && config.apiKey) {
        // Config exists → go straight to scanner
        showScanner();
    } else {
        // First launch → show setup
        showSetup();
    }

    // Network listeners
    window.addEventListener('online', onNetworkChange);
    window.addEventListener('offline', onNetworkChange);

    // Prevent accidental navigation
    window.addEventListener('beforeunload', (e) => {
        e.preventDefault();
        e.returnValue = '';
    });

    // Request fullscreen on first user interaction
    document.addEventListener('click', requestFullscreen, { once: true });
    document.addEventListener('touchstart', requestFullscreen, { once: true });
});


// ============================================
// IndexedDB
// ============================================
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (e) => {
            const database = e.target.result;

            if (!database.objectStoreNames.contains('config')) {
                database.createObjectStore('config', { keyPath: 'key' });
            }
            if (!database.objectStoreNames.contains('students')) {
                const store = database.createObjectStore('students', { keyPath: 'student_id' });
                store.createIndex('name', 'name', { unique: false });
                store.createIndex('class', 'class', { unique: false });
            }
            if (!database.objectStoreNames.contains('scanQueue')) {
                database.createObjectStore('scanQueue', { keyPath: 'id', autoIncrement: true });
            }
            if (!database.objectStoreNames.contains('todayScans')) {
                database.createObjectStore('todayScans', { keyPath: 'student_id' });
            }
        };

        request.onsuccess = (e) => { db = e.target.result; resolve(); };
        request.onerror = (e) => { console.error('IndexedDB error:', e); reject(e); };
    });
}

// Generic IndexedDB helpers
function dbPut(store, data) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).put(data);
        tx.oncomplete = () => resolve();
        tx.onerror = (e) => reject(e);
    });
}

function dbGet(store, key) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = (e) => reject(e);
    });
}

function dbGetAll(store) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = (e) => reject(e);
    });
}

function dbDelete(store, key) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = (e) => reject(e);
    });
}

function dbClear(store) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readwrite');
        tx.objectStore(store).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = (e) => reject(e);
    });
}

function dbCount(store) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).count();
        req.onsuccess = () => resolve(req.result);
        req.onerror = (e) => reject(e);
    });
}


// ============================================
// CONFIG & PIN
// ============================================
async function getConfig() {
    const cfg = await dbGet('config', 'app');
    return cfg ? cfg.value : null;
}

async function saveConfig(webhookUrl, apiKey, deviceName, pinHash) {
    const value = { webhookUrl, apiKey, deviceName, pinHash };
    await dbPut('config', { key: 'app', value });
    config = value;
}

async function hashPin(pin) {
    const encoder = new TextEncoder();
    const data = encoder.encode(pin + 'ams-salt-2026');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function maskApiKey(key) {
    if (!key || key.length < 8) return '••••••••';
    return '••••••••' + key.slice(-4);
}

function maskUrl(url) {
    if (!url) return '—';
    try {
        const u = new URL(url);
        return u.hostname;
    } catch {
        return url.slice(0, 30) + '...';
    }
}


// ============================================
// SETUP SCREEN (First Launch Only)
// ============================================
function showSetup() {
    document.getElementById('setup-screen').classList.remove('hidden');
    document.getElementById('scanner-screen').classList.add('hidden');

    // API key toggle visibility
    const apikeyInput = document.getElementById('setup-apikey');
    document.getElementById('toggle-apikey').addEventListener('click', () => {
        apikeyInput.type = apikeyInput.type === 'password' ? 'text' : 'password';
    });

    // PIN digit auto-advance
    setupPinInputs(document.getElementById('setup-pin-row'));

    // Form submit
    document.getElementById('setup-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const errorEl = document.getElementById('setup-error');
        errorEl.classList.add('hidden');

        const url = document.getElementById('setup-webhook').value.trim();
        const key = document.getElementById('setup-apikey').value.trim();
        const name = document.getElementById('setup-device').value.trim();

        // Collect PIN digits
        const pinDigits = document.querySelectorAll('#setup-pin-row .pin-digit');
        const pin = Array.from(pinDigits).map(d => d.value).join('');

        if (pin.length !== 4) {
            errorEl.textContent = 'Please enter a 4-digit PIN';
            errorEl.classList.remove('hidden');
            return;
        }

        if (!url || !key || !name) return;

        // Show loading
        const btn = document.getElementById('setup-submit');
        btn.querySelector('.btn-text').textContent = 'Activating...';
        btn.querySelector('.btn-loader').classList.remove('hidden');
        btn.disabled = true;

        try {
            const pinHash = await hashPin(pin);
            await saveConfig(url, key, name, pinHash);
            showScanner();
        } catch (err) {
            errorEl.textContent = 'Setup failed. Please try again.';
            errorEl.classList.remove('hidden');
            btn.querySelector('.btn-text').textContent = 'Activate Scanner';
            btn.querySelector('.btn-loader').classList.add('hidden');
            btn.disabled = false;
        }
    });
}

function setupPinInputs(container) {
    const inputs = container.querySelectorAll('.pin-digit');
    inputs.forEach((input, i) => {
        input.addEventListener('input', () => {
            input.value = input.value.replace(/[^0-9]/g, '').slice(-1);
            if (input.value && i < inputs.length - 1) {
                inputs[i + 1].focus();
            }
        });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !input.value && i > 0) {
                inputs[i - 1].focus();
            }
        });
        input.addEventListener('focus', () => input.select());
    });
}


// ============================================
// SCANNER SCREEN (Main Kiosk Interface)
// ============================================
async function showScanner() {
    document.getElementById('setup-screen').classList.add('hidden');
    document.getElementById('scanner-screen').classList.remove('hidden');
    document.getElementById('device-label').textContent = config.deviceName;

    onNetworkChange();
    await updateStats();
    await updateQueueCount();
    await clearStaleScans();
    startCamera();
    startClock();
    requestWakeLock();
    resetIdleTimer();
    syncQueue();

    // Event listeners
    document.getElementById('manual-btn').addEventListener('click', openManualSearch);
    document.getElementById('close-modal').addEventListener('click', closeManualSearch);
    document.getElementById('manual-search').addEventListener('input', onManualSearch);
    document.getElementById('manual-backdrop').addEventListener('click', closeManualSearch);
    document.getElementById('lock-btn').addEventListener('click', openPinModal);
    document.getElementById('close-settings').addEventListener('click', closeSettings);
    document.getElementById('settings-backdrop').addEventListener('click', closeSettings);
    document.getElementById('sync-students-btn').addEventListener('click', refreshStudentCache);
    document.getElementById('force-sync-btn').addEventListener('click', syncQueue);
    document.getElementById('reset-btn').addEventListener('click', resetDevice);

    // PIN keypad
    initPinKeypad();

    // Refresh student cache if empty
    const studentCount = await dbCount('students');
    if (studentCount === 0 && navigator.onLine) {
        refreshStudentCache();
    }
}


// ============================================
// CAMERA / QR SCANNING
// ============================================
function startCamera() {
    scanner = new Html5Qrcode('qr-reader');

    const scanConfig = {
        fps: 10,
        qrbox: { width: 240, height: 240 },
        aspectRatio: 1.0,
        showTorchButtonIfSupported: false,
        disableFlip: false,
    };

    scanner.start(
        { facingMode: 'environment' },
        scanConfig,
        onScanSuccess,
        () => { } // Ignore scan failures
    ).catch(err => {
        console.error('Camera error:', err);
        showToast('⚠️ Camera access denied — check permissions');
    });
}

async function onScanSuccess(decodedText) {
    const now = Date.now();
    if (now - lastScanTime < SCAN_COOLDOWN_MS) return;
    lastScanTime = now;

    const studentId = decodedText.trim();
    if (!studentId) return;

    // Haptic + reset idle
    if (navigator.vibrate) navigator.vibrate(100);
    resetIdleTimer();
    hideIdle();

    await processScan(studentId);
}


// ============================================
// PROCESS SCAN
// ============================================
async function processScan(studentId) {
    if (navigator.onLine) {
        await processOnline(studentId);
    } else {
        await processOffline(studentId);
    }
}

async function processOnline(studentId) {
    try {
        const response = await fetch(config.webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.apiKey}`
            },
            body: JSON.stringify({
                student_id: studentId,
                device_id: config.deviceName,
                scanned_at: new Date().toISOString()
            })
        });

        if (response.status === 401) {
            playSound('error');
            flashScreen('error');
            showResult({
                icon: '🔒', name: 'Unauthorized', cls: '',
                status: 'error', statusText: 'INVALID KEY',
                message: 'API key rejected by server'
            });
            return;
        }

        const data = await response.json();

        if (data.status === 'success') {
            const isLate = data.attendance.status === 'late';
            playSound(isLate ? 'late' : 'success');
            flashScreen(isLate ? 'late' : 'success');
            showResult({
                icon: isLate ? '⏰' : '✅',
                name: data.student.name,
                cls: `Class ${data.student.class} • Roll ${data.student.roll_no}`,
                status: isLate ? 'late' : 'present',
                statusText: isLate ? 'LATE' : 'PRESENT',
                time: data.attendance.time,
                message: ''
            });
            cacheStudent(data.student);
            await dbPut('todayScans', { student_id: studentId, time: data.attendance.time });
            todayStats.total++;
            if (isLate) todayStats.late++; else todayStats.present++;
            updateStatsUI();

        } else if (data.status === 'already_marked') {
            playSound('info');
            flashScreen('info');
            showResult({
                icon: 'ℹ️',
                name: data.student?.name || studentId,
                cls: data.student ? `Class ${data.student.class}` : '',
                status: 'info', statusText: 'ALREADY MARKED',
                message: 'Attendance was already recorded today'
            });

        } else if (data.status === 'unknown_student') {
            playSound('error');
            flashScreen('error');
            showResult({
                icon: '❌', name: studentId, cls: '',
                status: 'error', statusText: 'NOT FOUND',
                message: 'This ID is not registered'
            });

        } else {
            playSound('error');
            flashScreen('error');
            showResult({
                icon: '⚠️', name: 'Server Error', cls: '',
                status: 'error', statusText: 'ERROR',
                message: data.message || 'Unexpected response'
            });
        }

    } catch (err) {
        console.error('Network error, queuing offline:', err);
        await processOffline(studentId);
    }
}

async function processOffline(studentId) {
    const alreadyScanned = await dbGet('todayScans', studentId);
    if (alreadyScanned) {
        const cached = await dbGet('students', studentId);
        playSound('info');
        flashScreen('info');
        showResult({
            icon: 'ℹ️',
            name: cached ? cached.name : studentId,
            cls: cached ? `Class ${cached.class}` : '',
            status: 'info', statusText: 'ALREADY MARKED',
            message: 'Already recorded today'
        });
        return;
    }

    const student = await dbGet('students', studentId);

    if (student) {
        await dbPut('scanQueue', {
            student_id: studentId,
            device_id: config.deviceName,
            scanned_at: new Date().toISOString()
        });
        await dbPut('todayScans', { student_id: studentId, time: formatTime(new Date()) });

        playSound('queued');
        flashScreen('info');
        showResult({
            icon: '📶',
            name: student.name,
            cls: `Class ${student.class} • Roll ${student.roll_no || '?'}`,
            status: 'info', statusText: 'QUEUED',
            time: formatTime(new Date()),
            message: 'Offline — will sync automatically'
        });

        todayStats.total++;
        todayStats.present++;
        updateStatsUI();
        await updateQueueCount();
    } else {
        playSound('error');
        flashScreen('error');
        showResult({
            icon: '⚠️', name: studentId, cls: '',
            status: 'error', statusText: 'CANNOT VERIFY',
            message: 'Offline & student not in local cache'
        });
    }
}


// ============================================
// QUEUE SYNC
// ============================================
async function syncQueue() {
    if (!navigator.onLine) return;

    const queue = await dbGetAll('scanQueue');
    if (queue.length === 0) return;

    let synced = 0;
    for (const scan of queue) {
        try {
            const response = await fetch(config.webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${config.apiKey}`
                },
                body: JSON.stringify({
                    student_id: scan.student_id,
                    device_id: scan.device_id,
                    scanned_at: scan.scanned_at
                })
            });

            if (response.ok) {
                await dbDelete('scanQueue', scan.id);
                synced++;
            }
        } catch (err) {
            console.error('Sync failed:', err);
            break;
        }
    }

    if (synced > 0) {
        showToast(`📤 Synced ${synced} queued scan${synced > 1 ? 's' : ''}`);
        await updateQueueCount();
    }
}


// ============================================
// STUDENT CACHE
// ============================================
async function cacheStudent(student) {
    await dbPut('students', {
        student_id: student.student_id || student.id,
        name: student.name,
        class: student.class,
        roll_no: student.roll_no,
        photo_url: student.photo_url || null
    });
}

async function refreshStudentCache() {
    if (!navigator.onLine) {
        showToast('⚠️ No internet — cannot refresh');
        return;
    }

    showToast('🔄 Refreshing student list...');

    try {
        const response = await fetch(config.webhookUrl.replace('ams-attendance', 'ams-students'), {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${config.apiKey}` }
        });

        if (!response.ok) throw new Error('Failed to fetch students');

        const students = await response.json();
        await dbClear('students');

        for (const student of students) {
            await cacheStudent(student);
        }

        showToast(`✅ Cached ${students.length} students`);

        // Update settings display if open
        const cachedEl = document.getElementById('info-cached');
        if (cachedEl) cachedEl.textContent = students.length;
    } catch (err) {
        console.error('Student refresh error:', err);
        showToast('❌ Failed to refresh student list');
    }
}


// ============================================
// STALE DATA CLEANUP
// ============================================
async function clearStaleScans() {
    const lastClear = await dbGet('config', 'lastClearDate');
    const today = new Date().toISOString().split('T')[0];

    if (!lastClear || lastClear.value !== today) {
        await dbClear('todayScans');
        todayStats = { total: 0, present: 0, late: 0 };
        await dbPut('config', { key: 'lastClearDate', value: today });
    }
}


// ============================================
// UI — Result Card
// ============================================
function showResult({ icon, name, cls, status, statusText, time, message }) {
    const card = document.getElementById('result-card');
    document.getElementById('result-icon').textContent = icon;
    document.getElementById('result-name').textContent = name;
    document.getElementById('result-class').textContent = cls || '';
    document.getElementById('result-time').textContent = time || '';
    document.getElementById('result-message').textContent = message || '';

    const statusEl = document.getElementById('result-status');
    statusEl.textContent = statusText;
    statusEl.className = 'result-status';
    if (status === 'present') statusEl.classList.add('badge-present');
    else if (status === 'late') statusEl.classList.add('badge-late');
    else if (status === 'error') statusEl.classList.add('badge-error');
    else statusEl.classList.add('badge-info');

    // Card glow color
    card.className = 'result-card';
    card.classList.add(`status-${status}`);

    card.classList.remove('hidden');
    requestAnimationFrame(() => card.classList.add('show'));

    if (resultTimeout) clearTimeout(resultTimeout);
    resultTimeout = setTimeout(() => {
        card.classList.remove('show');
        setTimeout(() => card.classList.add('hidden'), 450);
    }, RESULT_DISPLAY_MS);
}


// ============================================
// UI — Stats
// ============================================
function updateStatsUI() {
    document.getElementById('stat-today').textContent = todayStats.total;
    document.getElementById('stat-present').textContent = todayStats.present;
    document.getElementById('stat-late').textContent = todayStats.late;
}

async function updateStats() {
    const scans = await dbGetAll('todayScans');
    todayStats.total = scans.length;
    todayStats.present = scans.length;
    todayStats.late = 0;
    updateStatsUI();
}

async function updateQueueCount() {
    const count = await dbCount('scanQueue');
    document.getElementById('stat-queue').textContent = count;
    const infoQueued = document.getElementById('info-queued');
    if (infoQueued) infoQueued.textContent = count;
}


// ============================================
// UI — Network Status
// ============================================
function onNetworkChange() {
    const isOnline = navigator.onLine;
    const dot = document.getElementById('online-indicator');
    const text = document.getElementById('online-text');

    if (dot) dot.className = `status-dot ${isOnline ? 'online' : 'offline'}`;
    if (text) text.textContent = isOnline ? 'Online' : 'Offline';

    if (isOnline) syncQueue();
}


// ============================================
// UI — Toast
// ============================================
function showToast(message) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 350);
    }, 3000);
}


// ============================================
// UI — Screen Flash
// ============================================
function flashScreen(type) {
    // Remove existing if any (prevent stacking)
    const existing = document.querySelector('.scan-flash');
    if (existing) existing.remove();

    const flash = document.createElement('div');
    flash.className = `scan-flash flash-${type}`;
    document.body.appendChild(flash);

    // Remove after animation (matches CSS 2.5s + buffer)
    setTimeout(() => flash.remove(), 2600);
}


// ============================================
// LIVE CLOCK
// ============================================
function startClock() {
    updateClock();
    clockInterval = setInterval(updateClock, 1000);
}

function updateClock() {
    const el = document.getElementById('live-clock');
    if (el) {
        el.textContent = new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    }
}


// ============================================
// IDLE ANIMATION
// ============================================
function resetIdleTimer() {
    if (idleTimeout) clearTimeout(idleTimeout);
    idleTimeout = setTimeout(showIdle, IDLE_TIMEOUT_MS);
}

function showIdle() {
    const overlay = document.getElementById('idle-overlay');
    if (overlay) overlay.classList.add('show');
}

function hideIdle() {
    const overlay = document.getElementById('idle-overlay');
    if (overlay) overlay.classList.remove('show');
}


// ============================================
// WAKE LOCK (Screen stays on)
// ============================================
async function requestWakeLock() {
    if (!('wakeLock' in navigator)) return;

    try {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => {
            // Re-acquire if released (e.g. tab switch)
            setTimeout(requestWakeLock, 1000);
        });
    } catch (err) {
        console.log('Wake Lock not available:', err.message);
    }
}


// ============================================
// FULLSCREEN
// ============================================
async function requestFullscreen() {
    try {
        if (document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) {
            await document.documentElement.webkitRequestFullscreen();
        }
    } catch (err) {
        // Fullscreen not supported or denied — not critical
    }
}


// ============================================
// SOUND SYSTEM (Web Audio API)
// ============================================
function getAudioContext() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
}

function playSound(type) {
    try {
        const ctx = getAudioContext();

        switch (type) {
            case 'success':
                // Pleasant ascending ding: C5 → E5 → G5
                playTone(ctx, 523, 0, 0.12, 0.3);
                playTone(ctx, 659, 0.1, 0.12, 0.3);
                playTone(ctx, 784, 0.2, 0.15, 0.3);
                break;

            case 'late':
                // Two-note warning: D5 → A4
                playTone(ctx, 587, 0, 0.15, 0.25);
                playTone(ctx, 440, 0.15, 0.18, 0.25);
                break;

            case 'error':
                // Descending buzz: E4 → C4
                playTone(ctx, 330, 0, 0.2, 0.3, 'square');
                playTone(ctx, 262, 0.15, 0.25, 0.3, 'square');
                break;

            case 'info':
                // Single neutral tone: D5
                playTone(ctx, 587, 0, 0.15, 0.2);
                break;

            case 'queued':
                // Quick high beep
                playTone(ctx, 880, 0, 0.08, 0.2);
                playTone(ctx, 880, 0.12, 0.08, 0.15);
                break;
        }
    } catch (err) {
        // Audio not available — silent fail
    }
}

function playTone(ctx, freq, startTime, duration, volume = 0.3, waveType = 'sine') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + startTime);

    gain.gain.setValueAtTime(0, ctx.currentTime + startTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime + startTime);
    osc.stop(ctx.currentTime + startTime + duration + 0.05);
}


// ============================================
// PIN MODAL (Numeric Keypad)
// ============================================
function initPinKeypad() {
    const keypad = document.getElementById('pin-keypad');
    const backdrop = document.getElementById('pin-backdrop');

    keypad.addEventListener('click', (e) => {
        const btn = e.target.closest('.key-btn');
        if (!btn) return;

        const key = btn.dataset.key;

        if (key === 'cancel') {
            closePinModal();
            return;
        }

        if (key === 'back') {
            pinBuffer = pinBuffer.slice(0, -1);
            updatePinDots();
            return;
        }

        if (pinBuffer.length >= 4) return;

        pinBuffer += key;
        updatePinDots();

        // Haptic
        if (navigator.vibrate) navigator.vibrate(30);

        // Auto-submit when 4 digits entered
        if (pinBuffer.length === 4) {
            setTimeout(() => verifyPin(), 200);
        }
    });

    backdrop.addEventListener('click', closePinModal);
}

function openPinModal() {
    pinBuffer = '';
    updatePinDots();
    document.getElementById('pin-error').classList.add('hidden');
    document.getElementById('pin-modal').classList.remove('hidden');
}

function closePinModal() {
    document.getElementById('pin-modal').classList.add('hidden');
    pinBuffer = '';
    updatePinDots();
}

function updatePinDots() {
    const dots = document.querySelectorAll('#pin-dots .pin-dot');
    dots.forEach((dot, i) => {
        dot.classList.toggle('filled', i < pinBuffer.length);
    });
}

async function verifyPin() {
    const enteredHash = await hashPin(pinBuffer);

    if (enteredHash === config.pinHash) {
        // Correct
        closePinModal();
        openSettings();
    } else {
        // Wrong — shake + reset
        const dotsRow = document.getElementById('pin-dots');
        dotsRow.classList.add('shake');
        document.getElementById('pin-error').classList.remove('hidden');
        playSound('error');
        if (navigator.vibrate) navigator.vibrate([50, 50, 50]);

        setTimeout(() => {
            dotsRow.classList.remove('shake');
            pinBuffer = '';
            updatePinDots();
        }, 500);
    }
}


// ============================================
// SETTINGS (Behind PIN)
// ============================================
async function openSettings() {
    document.getElementById('settings-modal').classList.remove('hidden');
    document.getElementById('info-webhook').textContent = maskUrl(config.webhookUrl);
    document.getElementById('info-apikey').textContent = maskApiKey(config.apiKey);
    document.getElementById('info-device').textContent = config.deviceName;

    const studentCount = await dbCount('students');
    const queueCount = await dbCount('scanQueue');
    document.getElementById('info-cached').textContent = studentCount;
    document.getElementById('info-queued').textContent = queueCount;
}

function closeSettings() {
    document.getElementById('settings-modal').classList.add('hidden');
}

async function resetDevice() {
    if (!confirm('Reset this device? All settings and cached data will be erased.')) return;
    if (!confirm('Are you sure? This requires full re-setup.')) return;

    // Stop scanner
    if (scanner) {
        try { await scanner.stop(); } catch (e) { }
    }

    // Stop clock
    if (clockInterval) clearInterval(clockInterval);
    if (idleTimeout) clearTimeout(idleTimeout);

    // Release wake lock
    if (wakeLock) {
        try { wakeLock.release(); } catch (e) { }
    }

    // Clear all data
    await dbClear('config');
    await dbClear('students');
    await dbClear('scanQueue');
    await dbClear('todayScans');

    config = null;
    closeSettings();
    document.getElementById('scanner-screen').classList.add('hidden');

    // Reload to fresh state
    window.location.reload();
}


// ============================================
// MANUAL SEARCH
// ============================================
function openManualSearch() {
    document.getElementById('manual-modal').classList.remove('hidden');
    document.getElementById('manual-search').value = '';
    document.getElementById('search-results').innerHTML = '';
    setTimeout(() => document.getElementById('manual-search').focus(), 300);
}

function closeManualSearch() {
    document.getElementById('manual-modal').classList.add('hidden');
}

async function onManualSearch(e) {
    const query = e.target.value.trim().toLowerCase();
    const resultsDiv = document.getElementById('search-results');

    if (query.length < 2) {
        resultsDiv.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 20px; font-size: 13px;">Type at least 2 characters...</p>';
        return;
    }

    const students = await dbGetAll('students');
    const matches = students.filter(s =>
        s.name.toLowerCase().includes(query) ||
        s.student_id.toLowerCase().includes(query)
    ).slice(0, 10);

    if (matches.length === 0) {
        resultsDiv.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 20px; font-size: 13px;">No students found</p>';
        return;
    }

    resultsDiv.innerHTML = matches.map(s => `
        <div class="search-result-item" data-id="${s.student_id}">
            <div>
                <div class="search-result-name">${escapeHtml(s.name)}</div>
                <div class="search-result-meta">Class ${s.class} • Roll ${s.roll_no || '?'}</div>
            </div>
            <div class="search-result-id">${s.student_id}</div>
        </div>
    `).join('');

    resultsDiv.querySelectorAll('.search-result-item').forEach(item => {
        item.addEventListener('click', () => {
            const id = item.dataset.id;
            closeManualSearch();
            processScan(id);
        });
    });
}


// ============================================
// UTILITIES
// ============================================
function formatTime(date) {
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}


// ============================================
// SERVICE WORKER REGISTRATION
// ============================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('SW registered:', reg.scope))
            .catch(err => console.error('SW registration failed:', err));
    });
}
