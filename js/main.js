/* ============================================================
   YAHYA GÜNSÜR MTAL - DİJİTAL PANO JAVASCRIPT
   Tam Ekran TV Yayını - Etkileşimsiz Otomatik Döngü
   ============================================================ */

'use strict';

/* ---- Yapılandırma ---- */
const CONFIG = {
    screenDuration:   15000,   // Her ekranda bekleme süresi (ms)
    transitionDur:    1200,    // Geçiş animasyon süresi (ms)
    tickerSpeed:      45,      // Ticker animasyon süresi (saniye)
    clockUpdate:      1000,    // Saat güncelleme periyodu (ms)
    progressUpdate:   50,      // Progress bar güncelleme (ms)
};

/* ---- Türkçe Tarih Sabitleri ---- */
const MONTHS_TR = [
    'Ocak','Şubat','Mart','Nisan','Mayıs','Haziran',
    'Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'
];
const DAYS_TR = [
    'Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'
];

/* ---- Durum Değişkenleri ---- */
let currentScreen   = 0;
let screenCount     = 0;
let progressTimer   = null;
let progressStart   = null;
let progressPaused  = false;
let animFrameId     = null;
let screenTimer     = null;
let clockInterval   = null;

/* ---- DOM Referansları ---- */
let screens         = [];
let dots            = [];
let progressBar     = null;
let clockElements   = {};

/* ============================================================
   BAŞLATMA
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    initElements();
    initClock();
    startScreenLoop();
    preventDefaultBehaviors();
    handleVisibility();
    printConsoleInfo();
});

/* ---- DOM Elementlerini al ---- */
function initElements() {
    screens     = Array.from(document.querySelectorAll('.screen'));
    dots        = Array.from(document.querySelectorAll('.indicator-dot'));
    progressBar = document.getElementById('progress-bar');
    screenCount = screens.length;

    /* Saat elementleri - tüm ekranlarda */
    for (let i = 1; i <= screenCount; i++) {
        const suffix = i === 1 ? '' : i.toString();
        clockElements[`clock${suffix}`] = document.getElementById(`clock${i === 1 ? '' : i}`);
        clockElements[`date${suffix}`]  = document.getElementById(`date${i === 1 ? '' : i}`);
    }

    /* Tüm ticker animasyonları aynı hıza ayarla */
    document.querySelectorAll('.ticker-content').forEach(el => {
        el.style.animationDuration = CONFIG.tickerSpeed + 's';
    });
}

/* ============================================================
   SAAT & TARİH
   ============================================================ */
function initClock() {
    updateClock();
    clockInterval = setInterval(updateClock, CONFIG.clockUpdate);
}

function updateClock() {
    const now  = new Date();
    const h    = String(now.getHours()).padStart(2, '0');
    const m    = String(now.getMinutes()).padStart(2, '0');
    const s    = String(now.getSeconds()).padStart(2, '0');
    const timeStr = `${h}:${m}:${s}`;

    const day  = DAYS_TR[now.getDay()];
    const d    = String(now.getDate()).padStart(2, '0');
    const mo   = MONTHS_TR[now.getMonth()];
    const y    = now.getFullYear();
    const dateStr = `${day}, ${d} ${mo} ${y}`;

    /* Tüm saat elementlerini güncelle */
    const clockIds = ['clock', 'clock2', 'clock3', 'clock4', 'clock5', 'clock6', 'clock7'];
    const dateIds  = ['date',  'date2',  'date3',  'date4',  'date5',  'date6',  'date7'];

    clockIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = timeStr;
    });

    dateIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = dateStr;
    });
}

/* ============================================================
   EKRAN DÖNGÜSÜ
   ============================================================ */
function startScreenLoop() {
    showScreen(currentScreen);
    startProgress();
}

function showScreen(index) {
    /* Önceki ekranı 'leaving' yap */
    screens.forEach((sc, i) => {
        if (i === index) return;
        sc.classList.remove('active', 'leaving');
        if (sc.getBoundingClientRect().width > 0 || sc.style.display !== 'none') {
            /* Dışarıda kalan aktif varsa leaving sınıfı ekle */
        }
    });

    /* Aktif ekranı göster */
    const prev = screens[currentScreen === 0 && index !== 0 ? index : currentScreen];
    screens.forEach((sc, i) => {
        sc.classList.remove('active');
        if (sc !== screens[index]) {
            sc.classList.add('leaving');
            setTimeout(() => sc.classList.remove('leaving'), CONFIG.transitionDur);
        }
    });

    screens[index].classList.add('active');
    screens[index].classList.remove('leaving');

    /* Gösterge noktaları */
    dots.forEach((d, i) => {
        d.classList.toggle('active', i === index);
    });

    currentScreen = index;
}

function nextScreen() {
    const next = (currentScreen + 1) % screenCount;
    showScreen(next);
    resetProgress();
    startProgress();
}

/* ============================================================
   İLERLEME ÇUBUĞU
   ============================================================ */
function startProgress() {
    cancelAnimationFrame(animFrameId);
    clearTimeout(screenTimer);

    progressStart = performance.now();

    function animate(now) {
        if (progressPaused) {
            animFrameId = requestAnimationFrame(animate);
            return;
        }

        const elapsed  = now - progressStart;
        const fraction = Math.min(elapsed / CONFIG.screenDuration, 1);
        const pct      = fraction * 100;

        if (progressBar) progressBar.style.width = pct + '%';

        if (fraction >= 1) {
            nextScreen();
            return;
        }

        animFrameId = requestAnimationFrame(animate);
    }

    animFrameId = requestAnimationFrame(animate);
}

function resetProgress() {
    cancelAnimationFrame(animFrameId);
    clearTimeout(screenTimer);
    if (progressBar) progressBar.style.width = '0%';
}

/* ============================================================
   SAYFA GÖRÜNÜRLÜĞܠYÖNETİMİ
   Tab değişiminde/odak kaybında döngüyü durdur
   ============================================================ */
function handleVisibility() {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            progressPaused = true;
        } else {
            /* Sayfa tekrar görünür olduğunda sıfırla */
            progressPaused = false;
            progressStart = performance.now() - (parseFloat(progressBar?.style.width || 0) / 100 * CONFIG.screenDuration);
        }
    });
}

/* ============================================================
   VARSAYILAN DAVRANIŞLARI ENGELLE
   TV ekranında scroll, context menu, seçim, vs.
   ============================================================ */
function preventDefaultBehaviors() {
    /* Bağlam menüsü */
    document.addEventListener('contextmenu', e => e.preventDefault());

    /* Kaydırma */
    document.addEventListener('wheel', e => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    document.addEventListener('keydown', e => {
        const blocked = ['Space', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight',
                         'PageDown', 'PageUp', 'Home', 'End', 'Tab'];
        if (blocked.includes(e.code)) e.preventDefault();

        /* Klavye kısayolları (debug/test için) */
        if (e.code === 'ArrowRight' || e.code === 'KeyN') nextScreen();
    });

    /* Metin seçimi */
    document.addEventListener('selectstart', e => e.preventDefault());

    /* Çift tık zoom */
    document.addEventListener('dblclick', e => e.preventDefault());
}

/* ============================================================
   TICKER YENİDEN BAŞLATMA (Uzun beklemelerde kayma oluşmaması için)
   ============================================================ */
function resetTickers() {
    document.querySelectorAll('.ticker-content').forEach(el => {
        el.style.animation = 'none';
        el.offsetHeight; /* reflow tetikle */
        el.style.animation = '';
        el.style.animationDuration = CONFIG.tickerSpeed + 's';
    });
}

/* Her saat başı ticker'ı resetle */
setInterval(() => {
    const now = new Date();
    if (now.getMinutes() === 0 && now.getSeconds() === 0) {
        resetTickers();
    }
}, 1000);

/* ============================================================
   GÖRÜNTÜ HATA YÖNETİMİ
   Yüklenemeyen görseller için fallback
   ============================================================ */
document.querySelectorAll('img').forEach(img => {
    img.addEventListener('error', function() {
        this.style.display = 'none';
        const parent = this.closest('.news-img-wrap, .gallery-item, .school-emblem');
        if (parent) parent.classList.add('no-img-bg');
    });
});

/* ============================================================
   OTOMATIK BAŞLATMA KONTROL
   Sayfa yüklendikten 500ms sonra döngüyü garantile
   ============================================================ */
setTimeout(() => {
    if (screens.length > 0 && !document.querySelector('.screen.active')) {
        showScreen(0);
        startProgress();
    }
}, 500);

/* ============================================================
   KONSOL BİLGİSİ (DOM yüklendikten sonra)
   ============================================================ */
function printConsoleInfo() {
    console.log('%c🏫 Yahya Günsür MTAL Dijital Pano', 'color: #f5c518; font-size: 18px; font-weight: bold;');
    console.log('%c📺 TV Modu: Etkileşimsiz Otomatik Döngü', 'color: #aaa; font-size: 12px;');
    console.log(`%c⏱ Ekran süresi: ${CONFIG.screenDuration / 1000} saniye | Toplam ekran: ${screenCount}`, 'color: #aaa; font-size: 12px;');
    console.log('%c🌐 yahyagunsur.meb.k12.tr', 'color: #64b5f6; font-size: 12px;');
}
