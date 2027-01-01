/* ============================================================
   رسايل الفروع
   فرع يرن على فرع، وبعد الرد بيتكلموا برسايل صوتية ومكتوبة.
   فانيلا JS بدون أي مكتبات — كل حاجة في ملف واحد.

   الأقسام:
   1) البيانات والحفظ
   2) أدوات صغيرة (وقت، أسماء، حالات)
   3) الصوت: نغمة الرنين، التسجيل، تشغيل الرسايل
   4) الشاشات (HTML كـ strings)
   5) الرسم والراوت
   6) الأحداث
   ============================================================ */

/* ---------- 1) البيانات ---------- */

const BRANCHES = [
    { id: 'africa', name: 'أفريقيا' },
    { id: 'zamalek', name: 'الزمالك' },
    { id: 'geish', name: 'كابيتانو الجيش' },
    { id: 'sayad', name: 'كابيتانو الصياد' },
    { id: 'faco', name: 'فاكو' },
];

const STORAGE_KEY = 'branch-voice.v1';

const state = loadState();

function nowIso() {
    return new Date().toISOString();
}

function minutesAgo(minutes) {
    return new Date(Date.now() - minutes * 60000).toISOString();
}

function newId(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}

/** بيانات بداية عشان التطبيق يبقى شغال من أول ما يفتح. */
function seedState() {
    function message(fromBranchId, seconds, minutes) {
        return {
            id: newId('m'),
            kind: 'voice',
            fromBranchId: fromBranchId,
            durationMs: seconds * 1000,
            at: minutesAgo(minutes),
            hasAudio: false,
        };
    }

    function text(fromBranchId, body, minutes) {
        return {
            id: newId('m'),
            kind: 'text',
            text: body,
            fromBranchId: fromBranchId,
            at: minutesAgo(minutes),
        };
    }

    return {
        version: 1,
        currentBranchId: null,
        conversations: [
            {
                id: 'c-zamalek',
                branches: ['africa', 'zamalek'],
                ringingFrom: null,
                status: 'answered',
                startedAt: minutesAgo(42),
                updatedAt: minutesAgo(18),
                messages: [
                    message('zamalek', 5, 1520),
                    message('zamalek', 6, 40),
                    text('zamalek', 'تمام، شكرًا.', 36),
                    message('africa', 4, 32),
                    text('africa', 'هبعتلك التفاصيل بعد شوية.', 28),
                    message('zamalek', 9, 18),
                ],
            },
            {
                id: 'c-faco',
                branches: ['africa', 'faco'],
                ringingFrom: null,
                status: 'answered',
                startedAt: minutesAgo(66),
                updatedAt: minutesAgo(65),
                messages: [message('faco', 5, 65)],
            },
            {
                id: 'c-geish',
                branches: ['africa', 'geish'],
                ringingFrom: null,
                status: 'declined',
                startedAt: minutesAgo(120),
                updatedAt: minutesAgo(120),
                messages: [],
            },
            {
                id: 'c-sayad',
                branches: ['zamalek', 'sayad'],
                ringingFrom: null,
                status: 'answered',
                startedAt: minutesAgo(26),
                updatedAt: minutesAgo(25),
                messages: [message('zamalek', 7, 25)],
            },
        ],
    };
}

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.version === 1 && Array.isArray(parsed.conversations)) return parsed;
        }
    } catch (error) {
        /* التخزين مقفول — نكمل في الذاكرة بس */
    }
    return seedState();
}

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
        /* التخزين مقفول — البيانات تفضل في الذاكرة */
    }
}

/* ---------- 2) أدوات ---------- */

const app = document.getElementById('app');

function esc(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function mmss(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
}

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function dayKey(iso) {
    const date = new Date(iso);
    return date.getFullYear() + '-' + date.getMonth() + '-' + date.getDate();
}

/** «النهاردة · الخميس 31 ديسمبر» / «أمس · …» / «الخميس 25 ديسمبر». */
function dayLabel(iso) {
    const date = new Date(iso);
    const now = new Date();
    const midnight = function (value) {
        return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
    };
    const diffDays = Math.round((midnight(now) - midnight(date)) / 86400000);
    const weekday = AR_DAYS[date.getDay()];
    let rest = date.getDate() + ' ' + AR_MONTHS[date.getMonth()];
    if (date.getFullYear() !== now.getFullYear()) rest += ' ' + date.getFullYear();
    if (diffDays === 0) return 'النهاردة · ' + weekday + ' ' + rest;
    if (diffDays === 1) return 'أمس · ' + weekday + ' ' + rest;
    return weekday + ' ' + rest;
}

function clockTime(iso) {
    const date = new Date(iso);
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const shown = hours % 12 === 0 ? 12 : hours % 12;
    return shown + ':' + (minutes < 10 ? '0' : '') + minutes + (hours < 12 ? ' ص' : ' م');
}

function plural(count, one, two, few, many) {
    if (count === 1) return one;
    if (count === 2) return two;
    if (count >= 3 && count <= 10) return count + ' ' + few;
    return count + ' ' + many;
}

function timeAgo(iso) {
    const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutes < 1) return 'الآن';
    if (minutes < 60) return 'قبل ' + plural(minutes, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة');
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return 'قبل ' + plural(hours, 'ساعة', 'ساعتين', 'ساعات', 'ساعة');
    const days = Math.floor(hours / 24);
    return 'قبل ' + plural(days, 'يوم', 'يومين', 'أيام', 'يوم');
}

function branchName(branchId) {
    const branch = BRANCHES.find(function (item) {
        return item.id === branchId;
    });
    return branch ? branch.name : '';
}

function initial(name) {
    let text = String(name || '؟').trim();
    if (text.length > 3 && text.slice(0, 2) === 'ال') text = text.slice(2);
    return esc(text.charAt(0));
}

function conversationById(id) {
    return state.conversations.find(function (conversation) {
        return conversation.id === id;
    });
}

function conversationWith(aId, bId) {
    return state.conversations.find(function (conversation) {
        return conversation.branches.indexOf(aId) !== -1 && conversation.branches.indexOf(bId) !== -1;
    });
}

function otherBranch(conversation, myBranchId) {
    return conversation.branches[0] === myBranchId ? conversation.branches[1] : conversation.branches[0];
}

function conversationsFor(branchId) {
    return state.conversations
        .filter(function (conversation) {
            return conversation.branches.indexOf(branchId) !== -1;
        })
        .sort(function (a, b) {
            return b.updatedAt.localeCompare(a.updatedAt);
        });
}

function statusOf(conversation, myBranchId) {
    if (conversation.status === 'ringing') {
        return conversation.ringingFrom === myBranchId ? 'ringing' : 'incoming';
    }
    return conversation.status;
}

function statusLabel(conversation, myBranchId) {
    const status = statusOf(conversation, myBranchId);
    if (status === 'ringing') return 'بترن';
    if (status === 'incoming') return 'بتكلمك';
    if (status === 'declined') return 'مرفوضة';
    if (conversation.messages.length) {
        return conversation.messages.length + ' ' + (conversation.messages.length === 1 ? 'رسالة' : 'رسايل');
    }
    return 'ردت';
}

/* ---------- 3) الصوت ---------- */

/* نغمة الرنين: Web Audio، من غير أي ملف صوت. */
let audioContext = null;
let ringTimer = null;

function unlockAudio() {
    if (!audioContext) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (Ctor) audioContext = new Ctor();
    }
    if (audioContext && audioContext.state === 'suspended') audioContext.resume();
}

/* الجرس عالي: طبقتين لكل نغمة (triangle + sine) على أعلى مستوى آمن. */
function ringBeep() {
    if (!audioContext) return;
    const start = audioContext.currentTime;
    const master = audioContext.createGain();
    master.gain.value = 1;
    master.connect(audioContext.destination);
    [880, 660].forEach(function (frequency, index) {
        [
            ['triangle', 0.55],
            ['sine', 0.35],
        ].forEach(function (layer) {
            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();
            oscillator.type = layer[0];
            oscillator.frequency.value = frequency;
            const at = start + index * 0.42;
            gain.gain.setValueAtTime(0, at);
            gain.gain.linearRampToValueAtTime(layer[1], at + 0.02);
            gain.gain.setValueAtTime(layer[1], at + 0.3);
            gain.gain.linearRampToValueAtTime(0, at + 0.36);
            oscillator.connect(gain);
            gain.connect(master);
            oscillator.start(at);
            oscillator.stop(at + 0.38);
        });
    });
    buzz([420, 160, 420]);
}

/* اهتزاز الموبايل مع الرنة عشان الجرس ما يتوهش في دوشة المحل. */
function buzz(pattern) {
    if (!navigator.vibrate) return;
    try {
        navigator.vibrate(pattern);
    } catch (error) {
        /* الاهتزاز مش متاح */
    }
}

function startRingtone() {
    if (ringTimer) return;
    unlockAudio();
    ringBeep();
    ringTimer = setInterval(ringBeep, 1800);
}

function stopRingtone() {
    if (ringTimer) {
        clearInterval(ringTimer);
        ringTimer = null;
    }
    buzz(0);
}

/* مخزن مقاطع الصوت: في الذاكرة + IndexedDB عشان تفضل بعد إعادة التحميل. */
const Clips = (function () {
    let dbPromise = null;
    const cache = new Map();

    function open() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise(function (resolve) {
            try {
                const request = indexedDB.open('branch-voice', 1);
                request.onupgradeneeded = function () {
                    if (!request.result.objectStoreNames.contains('clips')) {
                        request.result.createObjectStore('clips');
                    }
                };
                request.onsuccess = function () {
                    resolve(request.result);
                };
                request.onerror = function () {
                    resolve(null);
                };
            } catch (error) {
                resolve(null);
            }
        });
        return dbPromise;
    }

    return {
        put: async function (id, blob) {
            cache.set(id, blob);
            const db = await open();
            if (!db) return;
            try {
                db.transaction('clips', 'readwrite').objectStore('clips').put(blob, id);
            } catch (error) {
                /* مش مشكلة: المقطع موجود في الذاكرة */
            }
        },
        get: async function (id) {
            if (cache.has(id)) return cache.get(id);
            const db = await open();
            if (!db) return null;
            return new Promise(function (resolve) {
                try {
                    const request = db.transaction('clips', 'readonly').objectStore('clips').get(id);
                    request.onsuccess = function () {
                        resolve(request.result || null);
                    };
                    request.onerror = function () {
                        resolve(null);
                    };
                } catch (error) {
                    resolve(null);
                }
            });
        },
        del: async function (id) {
            cache.delete(id);
            const db = await open();
            if (!db) return;
            try {
                db.transaction('clips', 'readwrite').objectStore('clips').delete(id);
            } catch (error) {
                /* المقطع اتشال من الذاكرة على الأقل */
            }
        },
    };
})();

/* التسجيل: MediaRecorder لو المتصفح سامح، وإلا تسجيل للعرض بس. */
let micBlocked = false;

async function createRecorder() {
    const media = navigator.mediaDevices;
    if (!media || typeof media.getUserMedia !== 'function' || typeof MediaRecorder === 'undefined') {
        micBlocked = true;
        return { stop: async function () { return { blob: null }; } };
    }
    try {
        const stream = await media.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        const chunks = [];
        recorder.ondataavailable = function (event) {
            if (event.data && event.data.size) chunks.push(event.data);
        };
        recorder.start();
        return {
            stop: function () {
                return new Promise(function (resolve) {
                    recorder.onstop = function () {
                        stream.getTracks().forEach(function (track) {
                            track.stop();
                        });
                        resolve({
                            blob: chunks.length ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }) : null,
                        });
                    };
                    try {
                        recorder.stop();
                    } catch (error) {
                        resolve({ blob: null });
                    }
                });
            },
        };
    } catch (error) {
        micBlocked = true;
        return { stop: async function () { return { blob: null }; } };
    }
}

let session = null;

function setRecordingUI(on) {
    const dock = document.querySelector('.dock');
    if (!dock) return;
    dock.classList.toggle('is-recording', on);
    const timer = dock.querySelector('.rec-timer');
    if (timer) {
        timer.hidden = !on;
        if (on) timer.textContent = '0:00';
    }
    const label = dock.querySelector('.dock-label');
    if (label) label.textContent = on ? 'سيب عشان تبعت' : 'اضغط واتكلم';
}

function startRecording(conversationId) {
    if (session) return;
    const startedAt = Date.now();
    session = { conversationId: conversationId, startedAt: startedAt, ready: createRecorder(), tick: null };
    session.tick = setInterval(function () {
        const timer = document.querySelector('.rec-timer');
        if (timer) timer.textContent = mmss(Date.now() - startedAt);
    }, 100);
    setRecordingUI(true);
}

async function stopRecording(shouldSend) {
    const current = session;
    if (!current) return;
    session = null;
    clearInterval(current.tick);
    setRecordingUI(false);
    const recorder = await current.ready;
    const result = await recorder.stop();
    const duration = Date.now() - current.startedAt;
    if (!shouldSend || duration < 500) return;
    await sendVoiceMessage(current.conversationId, duration, result ? result.blob : null);
}

async function sendVoiceMessage(conversationId, durationMs, blob) {
    const conversation = conversationById(conversationId);
    if (!conversation) return;
    const id = newId('m');
    conversation.messages.push({
        id: id,
        fromBranchId: state.currentBranchId,
        durationMs: Math.max(500, Math.round(durationMs)),
        at: nowIso(),
        hasAudio: !!blob,
    });
    conversation.updatedAt = nowIso();
    saveState();
    if (blob) await Clips.put(id, blob);
    render();
    const main = document.querySelector('.main');
    if (main) main.scrollTop = main.scrollHeight;
}

const imageUrls = new Map();

/** نصغّر الصور الكبيرة قبل الحفظ عشان المحادثة تفضل سريعة. */
async function shrinkImage(file) {
    try {
        const bitmap = await createImageBitmap(file);
        const max = 1280;
        const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
        if (scale === 1 && file.size < 700000) return file;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise(function (resolve) {
            canvas.toBlob(resolve, 'image/jpeg', 0.82);
        });
        return blob || file;
    } catch (error) {
        return file;
    }
}

async function sendImageMessage(conversationId, file) {
    if (!file || !/^image\//.test(file.type || '')) return;
    const conversation = conversationById(conversationId);
    if (!conversation) return;
    const blob = await shrinkImage(file);
    const id = newId('m');
    conversation.messages.push({
        id: id,
        kind: 'image',
        fromBranchId: state.currentBranchId,
        at: nowIso(),
    });
    conversation.updatedAt = nowIso();
    saveState();
    await Clips.put(id, blob);
    render();
    const main = document.querySelector('.main');
    if (main) main.scrollTop = main.scrollHeight;
}

/** بنجيب الصور المحفوظة من IndexedDB ونحطها في الفقاعات بعد الرسم. */
async function hydrateImages() {
    const nodes = Array.prototype.slice.call(document.querySelectorAll('img[data-img]'));
    for (const node of nodes) {
        const id = node.dataset.img;
        if (node.getAttribute('src')) continue;
        let url = imageUrls.get(id);
        if (!url) {
            const blob = await Clips.get(id);
            if (!blob) continue;
            url = URL.createObjectURL(blob);
            imageUrls.set(id, url);
        }
        const main = document.querySelector('.main');
        const atBottom = main ? main.scrollTop + main.clientHeight >= main.scrollHeight - 60 : false;
        node.addEventListener('load', function () {
            const scroller = document.querySelector('.main');
            if (scroller && atBottom) scroller.scrollTop = scroller.scrollHeight;
        });
        node.src = url;
    }
}

function deleteMessage(conversationId, messageId) {
    const conversation = conversationById(conversationId);
    if (!conversation) return;
    const index = conversation.messages.findIndex(function (message) {
        return message.id === messageId;
    });
    if (index === -1) return;
    conversation.messages.splice(index, 1);
    conversation.updatedAt = nowIso();
    saveState();
    Clips.del(messageId);
    const url = imageUrls.get(messageId);
    if (url) {
        URL.revokeObjectURL(url);
        imageUrls.delete(messageId);
    }
    closeSheet();
    render();
}

function openDeleteSheet(messageId) {
    closeSheet();
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap';
    wrap.innerHTML =
        '<div class="sheet-backdrop" data-action="close-sheet"></div>' +
        '<div class="sheet" role="dialog" aria-label="مسح الرسالة">' +
        '<p class="sheet-title">تمسح الرسالة دي؟</p>' +
        '<button class="sheet-danger" data-action="delete-msg" data-id="' + messageId + '">امسح الرسالة</button>' +
        '<button class="sheet-cancel" data-action="close-sheet">إلغاء</button>' +
        '</div>';
    document.body.appendChild(wrap);
}

function closeSheet() {
    Array.prototype.slice.call(document.querySelectorAll('.sheet-wrap')).forEach(function (node) {
        node.remove();
    });
}

function sendTextMessage(conversationId, rawText) {
    const body = String(rawText == null ? '' : rawText).trim();
    if (!body) return;
    const conversation = conversationById(conversationId);
    if (!conversation) return;
    conversation.messages.push({
        id: newId('m'),
        kind: 'text',
        text: body.slice(0, 1000),
        fromBranchId: state.currentBranchId,
        at: nowIso(),
    });
    conversation.updatedAt = nowIso();
    saveState();
    render();
    const input = document.querySelector('.composer-input');
    if (input) input.focus();
    const main = document.querySelector('.main');
    if (main) main.scrollTop = main.scrollHeight;
}

/* التشغيل */
let playback = null;

function paintProgress(messageId, progress) {
    const bubble = document.querySelector('.bubble[data-msg="' + messageId + '"]');
    if (!bubble) return;
    const bars = bubble.querySelectorAll('.wave .wbar');
    const upto = Math.round(progress * bars.length);
    bars.forEach(function (bar, index) {
        bar.classList.toggle('on', index < upto);
    });
}

function stopPlayback() {
    if (!playback) return;
    clearInterval(playback.timer);
    if (playback.audio) {
        try {
            playback.audio.pause();
        } catch (error) {
            /* متجاهل */
        }
    }
    if (playback.url) URL.revokeObjectURL(playback.url);
    paintProgress(playback.messageId, 0);
    playback = null;
}

async function togglePlay(messageId, durationMs) {
    if (playback && playback.messageId === messageId) {
        stopPlayback();
        return;
    }
    stopPlayback();
    const total = Math.max(500, durationMs || 1000);
    const startedAt = Date.now();
    let audio = null;
    let url = null;
    const blob = await Clips.get(messageId);
    if (blob) {
        url = URL.createObjectURL(blob);
        audio = new Audio(url);
        audio.play().catch(function () {
            /* المتصفح رفض التشغيل التلقائي */
        });
    }
    const timer = setInterval(function () {
        const progress = Math.min(1, (Date.now() - startedAt) / total);
        paintProgress(messageId, progress);
        if (progress >= 1) stopPlayback();
    }, 60);
    playback = { messageId: messageId, timer: timer, audio: audio, url: url };
    paintProgress(messageId, 0);
}

/* ---------- 4) الشاشات ---------- */

const ICON_PHONE =
    '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8c1.2 2.4 3.2 4.4 5.6 5.6l1.9-1.9c.3-.3.7-.4 1.1-.2 1.1.4 2.3.6 3.5.6.6 0 1.1.5 1.1 1.1v2.7c0 .6-.5 1.1-1.1 1.1C10.5 19.8 4.2 13.5 4.2 5.8c0-.6.5-1.1 1.1-1.1h2.7c.6 0 1.1.5 1.1 1.1 0 1.2.2 2.4.6 3.5.1.4 0 .8-.2 1.1l-1.9 1.9z"/></svg>';

const ICON_PHONE_DOWN =
    '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.7l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/></svg>';

const ICON_MIC =
    '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/><path d="M9 21h6"/></svg>';

const ICON_PLAY =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';

const ICON_SEND =
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg>';

const ICON_IMAGE =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.8" cy="10" r="1.5" fill="currentColor" stroke="none"/><path d="M4.6 17.4 9.6 12.7l3.2 3 2.6-2.4 4 4"/></svg>';

function screenWho() {
    return (
        '<div class="who">' +
        '<span class="brand">رسايل الفروع</span>' +
        '<h1>إنت مدير أنهي فرع؟</h1>' +
        '<p>اختار فرعك، وبعد كده دوس على أي فرع تاني عشان ترن عليه. أول ما يرد، الكلام بينكم بيبقى رسايل صوتية ومكتوبة.</p>' +
        '<div class="branch-list">' +
        BRANCHES.map(function (branch) {
            return (
                '<button class="branch-btn" data-action="choose" data-id="' + branch.id + '">' +
                '<span class="avatar">' + initial(branch.name) + '</span>' +
                '<span class="branch-text"><span class="branch-name">فرع ' + esc(branch.name) + '</span></span>' +
                '<span class="chev">‹</span>' +
                '</button>'
            );
        }).join('') +
        '</div>' +
        '</div>'
    );
}

function branchSubtitle(otherId) {
    const myBranchId = state.currentBranchId;
    const conversation = conversationWith(myBranchId, otherId);
    if (!conversation) return 'لسه مفيش كلام';
    if (conversation.status === 'ringing') {
        return conversation.ringingFrom === myBranchId ? 'بترن عليه دلوقتي' : 'بيرن عليك';
    }
    if (conversation.messages.length) return 'آخر رسالة ' + timeAgo(conversation.updatedAt);
    if (conversation.status === 'declined') return 'آخر مكالمة اتقفلت ' + timeAgo(conversation.updatedAt);
    return 'ردت ' + timeAgo(conversation.updatedAt);
}

function conversationSubtitle(conversation) {
    if (conversation.status === 'ringing') {
        return conversation.ringingFrom === state.currentBranchId ? 'بترن ومستنية رد' : 'مكالمة واردة';
    }
    if (conversation.messages.length) {
        const last = conversation.messages[conversation.messages.length - 1];
        return 'آخر رسالة ' + mmss(last.durationMs) + ' · ' + timeAgo(last.at);
    }
    if (conversation.status === 'declined') return 'المكالمة اتقفلت ' + timeAgo(conversation.updatedAt);
    return 'ردت ' + timeAgo(conversation.updatedAt);
}

function screenHome() {
    const myBranchId = state.currentBranchId;
    const others = BRANCHES.filter(function (branch) {
        return branch.id !== myBranchId;
    });
    const conversations = conversationsFor(myBranchId);

    return (
        '<header class="bar">' +
        '<div class="bar-title">رسايل الفروع</div>' +
        '<button class="chip" data-action="go" data-href="#/who">فرع ' + esc(branchName(myBranchId)) + ' · تغيير</button>' +
        '</header>' +
        '<main class="main">' +
        '<h2 class="section-title">ارن على فرع</h2>' +
        '<div class="branch-list">' +
        others
            .map(function (branch) {
                return (
                    '<button class="branch-btn" data-action="ring" data-id="' + branch.id + '">' +
                    '<span class="avatar">' + initial(branch.name) + '</span>' +
                    '<span class="branch-text"><span class="branch-name">فرع ' + esc(branch.name) + '</span>' +
                    '<span class="branch-sub">' + esc(branchSubtitle(branch.id)) + '</span></span>' +
                    '<span class="call-icon">' + ICON_PHONE + '</span>' +
                    '</button>'
                );
            })
            .join('') +
        '</div>' +
        '<h2 class="section-title">محادثاتك</h2>' +
        (conversations.length
            ? '<div class="conv-list">' +
              conversations
                  .map(function (conversation) {
                      const otherId = otherBranch(conversation, myBranchId);
                      return (
                          '<button class="conv-row" data-action="open" data-id="' + conversation.id + '">' +
                          '<span class="avatar sm">' + initial(branchName(otherId)) + '</span>' +
                          '<span class="conv-text"><span class="conv-name">فرع ' + esc(branchName(otherId)) + '</span>' +
                          '<span class="conv-sub">' + esc(conversationSubtitle(conversation)) + '</span></span>' +
                          '<span class="status ' + statusOf(conversation, myBranchId) + '">' +
                          esc(statusLabel(conversation, myBranchId)) +
                          '</span>' +
                          '</button>'
                      );
                  })
                  .join('') +
              '</div>'
            : '<p class="empty">لسه مفيش محادثات. دوس على فرع فوق وابدأ.</p>') +
        '</main>'
    );
}

function screenCall(conversation) {
    const myBranchId = state.currentBranchId;
    const callerId = conversation.ringingFrom;
    const calleeId = conversation.branches.find(function (branchId) {
        return branchId !== callerId;
    });
    const asCallee = callPerspective === 'callee';
    const shownBranchId = asCallee ? callerId : calleeId;
    const shownName = branchName(shownBranchId);

    /* كل شاشة بتتكلم عن نفسها بس — مفيش أي إشارة لشاشة الفرع التاني.
       اللي بيرن عليه مبيشوفش «مكالمة واردة» غير مرة واحدة (في سطر الحالة تحت الاسم). */
    const caption = asCallee ? '' : 'بترن من فرع ' + esc(branchName(callerId));

    const statusText = asCallee ? 'مكالمة واردة' : 'بيرن';
    const hint = asCallee
        ? 'فرع ' + esc(branchName(callerId)) + ' عايز يكلمك.'
        : 'مستني رد فرع ' + esc(shownName) + '.';

    /* شاشة اللي بيرن عليه: الزراير بس من غير كلام تحتها. */
    const actions = asCallee
        ? '<button class="call-action is-bare" data-action="answer" data-id="' + conversation.id + '" aria-label="رد">' +
          '<span class="round answer">' + ICON_PHONE + '</span></button>' +
          '<button class="call-action is-bare" data-action="decline" data-id="' + conversation.id + '" aria-label="رفض">' +
          '<span class="round decline">' + ICON_PHONE_DOWN + '</span></button>'
        : '<button class="call-action is-bare" data-action="decline" data-id="' + conversation.id + '" aria-label="إلغاء">' +
          '<span class="round decline">' + ICON_PHONE_DOWN + '</span></button>';

    return (
        '<div class="call">' +
        (caption ? '<span class="call-caption">' + caption + '</span>' : '') +
        '<div class="call-avatar is-ringing"><span class="avatar big">' + initial(shownName) + '</span></div>' +
        '<h2 class="call-name">فرع ' + esc(shownName) + '</h2>' +
        '<div class="call-status">' +
        esc(statusText) +
        '<span class="dots"><span></span><span></span><span></span></span>' +
        '</div>' +
        '<p class="call-hint">' + hint + '</p>' +
        '<div class="call-actions">' + actions + '</div>' +
        '</div>'
    );
}

function waveformBars(seed, count) {
    let hash = 0;
    for (let index = 0; index < seed.length; index += 1) {
        hash = (hash * 31 + seed.charCodeAt(index)) % 100000;
    }
    const bars = [];
    for (let index = 0; index < count; index += 1) {
        hash = (hash * 1103515245 + 12345) % 2147483648;
        bars.push(6 + (hash % 15));
    }
    return bars;
}

function bubbleHtml(message, myBranchId) {
    const mine = message.fromBranchId === myBranchId;
    const side = mine ? 'mine' : 'theirs';
    const meta = '<span class="bubble-meta">' + clockTime(message.at) + '</span>';

    if (message.kind === 'image') {
        return (
            '<div class="bubble img ' + side + '" data-msg="' + message.id + '">' +
            '<img class="bubble-img" data-img="' + message.id + '" alt="صورة" draggable="false" />' +
            meta +
            '</div>'
        );
    }

    if (message.kind === 'text') {
        return (
            '<div class="bubble txt ' + side + '" data-msg="' + message.id + '">' +
            '<span class="txt-body">' + esc(message.text) + '</span>' +
            meta +
            '</div>'
        );
    }

    const bars = waveformBars(message.id, 18);
    return (
        '<div class="bubble ' + side + '" data-msg="' + message.id + '">' +
        '<button class="play" data-action="play" data-id="' + message.id + '" data-dur="' + message.durationMs + '" aria-label="شغل الرسالة">' +
        ICON_PLAY +
        '</button>' +
        '<span class="wave">' +
        bars
            .map(function (height) {
                return '<span class="wbar" style="height:' + height + 'px"></span>';
            })
            .join('') +
        '</span>' +
        '<span class="dur">' + mmss(message.durationMs) + '</span>' +
        meta +
        '</div>'
    );
}

function screenChat(conversation) {
    const myBranchId = state.currentBranchId;
    const otherId = otherBranch(conversation, myBranchId);
    const otherName = branchName(otherId);
    const count = conversation.messages.length;
    const status = conversation.status === 'declined' ? 'المكالمة اتقفلت' : count ? 'متصلة · ' + (count === 1 ? 'رسالة واحدة' : count + ' رسايل') : 'متصلة';

    return (
        '<header class="bar chat-bar">' +
        '<button class="back" data-action="back" aria-label="رجوع">›</button>' +
        '<span class="avatar sm">' + initial(otherName) + '</span>' +
        '<div class="chat-title"><span class="name">فرع ' + esc(otherName) + '</span>' +
        '<span class="sub">' + esc(status) + '</span></div>' +
        '</header>' +
        '<main class="main">' +
        '<div class="msgs">' +
        (count
            ? (function () {
                  const rows = [];
                  let lastDay = null;
                  conversation.messages.forEach(function (message) {
                      const key = dayKey(message.at);
                      if (key !== lastDay) {
                          rows.push('<div class="day-sep"><span>' + esc(dayLabel(message.at)) + '</span></div>');
                          lastDay = key;
                      }
                      rows.push(bubbleHtml(message, myBranchId));
                  });
                  return rows.join('');
              })()
            : '<p class="empty">لسه مفيش رسايل. اكتب رسالة أو اضغط على الزرار واتكلم.</p>') +
        '</div>' +
        '</main>' +
        '<div class="dock">' +
        '<form class="composer" data-form="text" data-id="' + conversation.id + '">' +
        '<input class="composer-input" type="text" name="text" placeholder="اكتب رسالة…" autocomplete="off" enterkeyhint="send" aria-label="اكتب رسالة" />' +
        '<button class="img-btn" type="button" data-action="pick-image" aria-label="ابعت صورة">' +
        ICON_IMAGE +
        '</button>' +
        '<button class="send-btn" type="submit" aria-label="ابعت الرسالة">' +
        ICON_SEND +
        '</button>' +
        '<input class="file-input" type="file" accept="image/*" hidden />' +
        '</form>' +
        '<div class="voice-row">' +
        '<span class="rec-timer" hidden>0:00</span>' +
        '<button class="mic-btn" data-action="record" data-id="' + conversation.id + '" aria-label="اضغط واتكلم">' +
        ICON_MIC +
        '</button>' +
        '<span class="dock-label">اضغط واتكلم</span>' +
        '</div>' +
        (micBlocked ? '<p class="mic-note">الميكروفون مش متاح. اسمح للميكروفون من إعدادات المتصفح عشان التسجيل يشتغل.</p>' : '') +
        '</div>'
    );
}

/* ---------- 5) الرسم والراوت ---------- */

let callPerspective = 'caller'; /* caller | callee */
let autoSwitchConversationId = null;
let autoSwitchTimer = null;

function parseRoute() {
    const hash = (location.hash || '#/').replace(/^#/, '');
    const parts = hash.split('/').filter(Boolean);
    return { name: parts[0] || 'home', id: parts[1] };
}

/* ---------- رابط كل فرع ---------- */

/** بيقرا الفرع من الرابط (?branch=africa أو #/branch/africa). */
function branchFromUrl() {
    let id = '';
    try {
        id = new URLSearchParams(location.search).get('branch') || '';
    } catch (error) {
        id = '';
    }
    if (!id) {
        const m = (location.hash || '').match(/^#\/branch\/([a-zA-Z]+)/);
        if (m) id = m[1];
    }
    id = String(id).toLowerCase();
    return BRANCHES.some(function (b) { return b.id === id; }) ? id : null;
}

/** لو الرابط فيه فرع: نثبّته على الجهاز وننضّف الرابط. */
function applyBranchFromUrl() {
    const id = branchFromUrl();
    if (!id) return;
    const changed = state.currentBranchId !== id;
    state.currentBranchId = id;
    saveState();
    try {
        history.replaceState(null, '', location.pathname + '#/');
    } catch (error) {
        /* مش مشكلة — الرابط هيفضل زي ما هو */
    }
    if (changed) {
        showToast('إنت دلوقتي مدير فرع ' + branchName(id) + ' · تغيّره من زرار «تغيير» اللي فوق');
    }
}

function showToast(text) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 4200);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4900);
}

function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
}

function render() {
    const myBranchId = state.currentBranchId;

    if (!myBranchId || parseRoute().name === 'who') {
        stopRingtone();
        app.innerHTML = screenWho();
        return;
    }

    const route = parseRoute();

    if (route.name === 'call') {
        const conversation = conversationById(route.id);
        if (conversation && conversation.status === 'ringing') {
            app.innerHTML = screenCall(conversation);
            startRingtone();
            return;
        }
        stopRingtone();
        if (conversation) {
            location.replace('#/chat/' + conversation.id);
        } else {
            location.replace('#/');
        }
        return;
    }

    stopRingtone();

    if (route.name === 'chat') {
        const conversation = conversationById(route.id);
        if (conversation) {
            app.innerHTML = screenChat(conversation);
            const main = document.querySelector('.main');
            if (main) main.scrollTop = main.scrollHeight;
            hydrateImages();
            return;
        }
        location.replace('#/');
        return;
    }

    app.innerHTML = screenHome();
}

/* التحويل التلقائي اتشال: اللي بيرن ميشوفش زراير رد/رفض خالص.
   لو عايز يشوف شاشة الفرع التاني بيدوس على «شوف شاشة الفرع التاني». */

/* ---------- 6) الأحداث ---------- */

function ring(toBranchId) {
    unlockAudio();
    const myBranchId = state.currentBranchId;
    let conversation = conversationWith(myBranchId, toBranchId);

    if (conversation) {
        conversation.status = 'ringing';
        conversation.ringingFrom = myBranchId;
        conversation.startedAt = nowIso();
        conversation.updatedAt = nowIso();
    } else {
        conversation = {
            id: newId('c'),
            branches: [myBranchId, toBranchId],
            ringingFrom: myBranchId,
            status: 'ringing',
            startedAt: nowIso(),
            updatedAt: nowIso(),
            messages: [],
        };
        state.conversations.unshift(conversation);
    }

    saveState();
    callPerspective = 'caller';
    autoSwitchConversationId = conversation.id;
    go('#/call/' + conversation.id);
}

function openConversation(conversationId) {
    const conversation = conversationById(conversationId);
    if (!conversation) return;
    if (conversation.status === 'ringing') {
        callPerspective = conversation.ringingFrom === state.currentBranchId ? 'caller' : 'callee';
        autoSwitchConversationId = null;
        go('#/call/' + conversation.id);
        return;
    }
    go('#/chat/' + conversation.id);
}

function answerCall(conversationId) {
    const conversation = conversationById(conversationId);
    if (!conversation) return;
    conversation.status = 'answered';
    conversation.ringingFrom = null;
    conversation.updatedAt = nowIso();
    saveState();
    stopRingtone();
    callPerspective = 'caller';
    autoSwitchConversationId = null;
    go('#/chat/' + conversation.id);
}

function declineCall(conversationId) {
    const conversation = conversationById(conversationId);
    if (!conversation) return;
    conversation.status = 'declined';
    conversation.ringingFrom = null;
    conversation.updatedAt = nowIso();
    saveState();
    stopRingtone();
    callPerspective = 'caller';
    autoSwitchConversationId = null;
    go('#/');
}

document.addEventListener('click', function (event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    const id = target.dataset.id;

    if (action === 'choose') {
        state.currentBranchId = id;
        saveState();
        callPerspective = 'caller';
        autoSwitchConversationId = null;
        go('#/');
    } else if (action === 'go') {
        go(target.dataset.href);
    } else if (action === 'ring') {
        ring(id);
    } else if (action === 'open') {
        openConversation(id);
    } else if (action === 'answer') {
        answerCall(id);
    } else if (action === 'decline') {
        declineCall(id);
    } else if (action === 'back') {
        go('#/');
    } else if (action === 'play') {
        togglePlay(id, Number(target.dataset.dur));
    } else if (action === 'pick-image') {
        const form = target.closest('.composer');
        const input = form ? form.querySelector('.file-input') : null;
        if (input) input.click();
    } else if (action === 'delete-msg') {
        deleteMessage(parseRoute().id, id);
    } else if (action === 'close-sheet') {
        closeSheet();
    }
});

document.addEventListener('submit', function (event) {
    const form = event.target.closest('[data-form="text"]');
    if (!form) return;
    event.preventDefault();
    const input = form.querySelector('.composer-input');
    sendTextMessage(form.dataset.id, input ? input.value : '');
});

document.addEventListener('change', function (event) {
    const input = event.target.closest('.file-input');
    if (!input || !input.files || !input.files[0]) return;
    const form = input.closest('.composer');
    const file = input.files[0];
    input.value = '';
    if (form) sendImageMessage(form.dataset.id, file);
});

/* ضغط مطوّل على أي رسالة يفتح خيار المسح. */
let pressTimer = null;
let pressMessageId = null;
let pressStart = null;
let longPressed = false;

function resetPress() {
    if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
    }
    pressMessageId = null;
    pressStart = null;
    longPressed = false;
}

document.addEventListener('pointerdown', function (event) {
    const bubble = event.target.closest('.bubble');
    if (!bubble || event.target.closest('.play')) return;
    pressMessageId = bubble.dataset.msg;
    pressStart = { x: event.clientX, y: event.clientY };
    longPressed = false;
    pressTimer = setTimeout(function () {
        pressTimer = null;
        longPressed = true;
    }, 550);
});

document.addEventListener('pointermove', function (event) {
    if (!pressStart) return;
    if (Math.abs(event.clientX - pressStart.x) > 10 || Math.abs(event.clientY - pressStart.y) > 10) resetPress();
});

document.addEventListener('pointerup', function () {
    const messageId = pressMessageId;
    const shouldOpen = longPressed && !!messageId;
    resetPress();
    if (!shouldOpen) return;
    /* بنفتح الشيت بعد ما تنتهي الضغطة بجزء من الثانية عشان ما يتقفلش بالكليك نفسه. */
    setTimeout(function () {
        openDeleteSheet(messageId);
    }, 80);
});

document.addEventListener('pointercancel', resetPress);

document.addEventListener('pointerdown', function (event) {
    const mic = event.target.closest('[data-action="record"]');
    if (!mic) return;
    event.preventDefault();
    startRecording(mic.dataset.id);
});

document.addEventListener('pointerup', function () {
    if (session) stopRecording(true);
});

document.addEventListener('pointercancel', function () {
    if (session) stopRecording(false);
});

window.addEventListener('hashchange', function () {
    stopPlayback();
    closeSheet();
    applyBranchFromUrl();
    render();
});

window.addEventListener('beforeunload', function () {
    stopRingtone();
});

applyBranchFromUrl();
render();
