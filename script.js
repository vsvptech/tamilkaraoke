// ==================== COMPLETE FIXED SCRIPT.JS WITH BACKGROUND AUDIO ====================

// DOM Elements
const themeToggle = document.getElementById('themeToggle');
const lyricsBtn = document.getElementById('lyricsBtn');
const lyricsModal = document.getElementById('lyricsModal');
const closeLyrics = document.getElementById('closeLyrics');
const mobileSearchToggle = document.getElementById('mobileSearchToggle');
const mobileSearchContainer = document.getElementById('mobileSearchContainer');
const songListContainer = document.getElementById('songListContainer');
const carouselContainer = document.getElementById('carouselContainer');
const currentTimeEl = document.getElementById('currentTime');
const totalTimeEl = document.getElementById('totalTime');
const progressBar = document.getElementById('progressBar');
const progress = document.getElementById('progress');
const audioLoading = document.getElementById('audioLoading');
const songTitleDisplay = document.getElementById('songTitleDisplay');
const songArtistDisplay = document.getElementById('songArtistDisplay');
const lyricsPlayerTitle = document.getElementById('lyricsPlayerTitle');
const lyricsText = document.getElementById('lyricsText');

// NEW: Lyrics header elements
const lyricsSongTitle = document.getElementById('lyricsSongTitle');
const lyricsSongArtist = document.getElementById('lyricsSongArtist');

// Audio player element
const audioPlayer = document.getElementById('audioPlayer');

// Mobile player elements
const mobileSongTitle = document.getElementById('mobileSongTitle');
const mobileSongArtist = document.getElementById('mobileSongArtist');
const mobilePlayBtn = document.getElementById('mobilePlayBtn');
const mobilePrevBtn = document.getElementById('mobilePrevBtn');
const mobileNextBtn = document.getElementById('mobileNextBtn');
const mobilePlayIcon = mobilePlayBtn.querySelector('i');

// Mobile progress elements
const mobileCurrentTime = document.getElementById('mobileCurrentTime');
const mobileTotalTime = document.getElementById('mobileTotalTime');
const mobileProgressBar = document.getElementById('mobileProgressBar');
const mobileProgress = document.getElementById('mobileProgress');
const mobileProgressContainer = document.querySelector('.mobile-progress-container');

// Lyrics player elements
const lyricsCurrentTime = document.getElementById('lyricsCurrentTime');
const lyricsTotalTime = document.getElementById('lyricsTotalTime');
const lyricsProgressBar = document.getElementById('lyricsProgressBar');
const lyricsProgress = document.getElementById('lyricsProgress');
const lyricsPlayBtn = document.getElementById('lyricsPlayBtn');
const lyricsPrevBtn = document.getElementById('lyricsPrevBtn');
const lyricsNextBtn = document.getElementById('lyricsNextBtn');
const lyricsPlayIcon = lyricsPlayBtn.querySelector('i');

// Lyrics poster (movie/song image)
const lyricsPoster = document.getElementById('lyricsPoster');

function updateLyricsPoster(song) {
    if (!lyricsPoster) return;
    lyricsPoster.src = (song && song.image) ? song.image : 'images/defaultphoto.jpg';
}

// Auto-scroll lyrics with playback and show which song is playing
// Timed lyrics: lines written as [mm:ss.xx] text (LRC style)
let timedLyrics = [];
const LRC_LINE_RE = /^\s*\[(\d{1,2}):(\d{2}(?:\.\d+)?)\]\s?(.*)$/;

function renderLyrics(raw) {
    const parsed = [];
    raw.split(/\r?\n/).forEach(row => {
        const m = row.match(LRC_LINE_RE);
        if (m) parsed.push({ time: parseInt(m[1], 10) * 60 + parseFloat(m[2]), text: m[3] });
    });
    timedLyrics = [];
    if (parsed.length === 0) {
        lyricsText.textContent = raw.trim(); // plain lyrics, no timing
        return;
    }
    parsed.sort((a, b) => a.time - b.time);
    lyricsText.textContent = '';
    parsed.forEach(line => {
        const el = document.createElement('div');
        el.className = 'lyric-line';
        el.textContent = line.text || '\u00A0';
        el.addEventListener('click', () => {
            if (audioPlayer.duration && isFinite(audioPlayer.duration)) audioPlayer.currentTime = line.time;
        });
        lyricsText.appendChild(el);
        timedLyrics.push({ time: line.time, el });
    });
}

// Highlight the line being sung (timed lyrics only). No automatic scrolling.
function syncLyricsHighlight() {
    if (!timedLyrics.length) return;
    const t = audioPlayer.currentTime;
    let idx = -1;
    for (let i = 0; i < timedLyrics.length; i++) {
        if (timedLyrics[i].time <= t + 0.1) idx = i; else break;
    }
    timedLyrics.forEach((l, i) => {
        l.el.classList.toggle('lyric-active', i === idx);
        l.el.classList.toggle('lyric-past', i < idx);
    });
}

// Lyrics smooth auto-scroll (toggled by the 'Lyrics scrolling' button)
const lyricsScrollBtns = document.querySelectorAll('.lyrics-scroll-btn');
let lyricsAutoScroll = false;
let lyricsScrollPos = 0;
let lyricsLastSet = 0;
let lyricsLastTs = 0;

let lyricsRafId = null;

function lyricsScrollFrame(ts) {
    lyricsRafId = null;
    if (!lyricsAutoScroll) return;
    lyricsRafId = requestAnimationFrame(lyricsScrollFrame);
    const dt = lyricsLastTs ? (ts - lyricsLastTs) / 1000 : 0;
    lyricsLastTs = ts;
    const box = document.querySelector('.lyrics-content');
    if (!box || !lyricsModal.classList.contains('active') || audioPlayer.paused || dt <= 0 || dt > 0.5) return;
    const max = box.scrollHeight - box.clientHeight;
    if (max <= 0) return;
    // If the user scrolled by hand, continue from where they stopped
    if (Math.abs(box.scrollTop - lyricsLastSet) > 2) lyricsScrollPos = box.scrollTop;
    // Constant speed set by the user (px per second)
    lyricsScrollPos = Math.min(max, lyricsScrollPos + lyricsSpeed * dt);
    box.style.scrollBehavior = 'auto';
    box.scrollTop = lyricsScrollPos;
    lyricsLastSet = box.scrollTop;
}

function startLyricsScroll() {
    if (!lyricsRafId) lyricsRafId = requestAnimationFrame(lyricsScrollFrame);
}

// Scroll speed controls (px per second)
let lyricsSpeed = 10;
const LYRICS_SPEED_MIN = 10;
const LYRICS_SPEED_MAX = 200;
const LYRICS_SPEED_STEP = 10;
const lyricsSpeedBtns = document.querySelectorAll('.lyrics-speed-btn');
const lyricsSpeedLabels = document.querySelectorAll('.lyrics-speed-value');

function updateLyricsSpeedLabels() {
    lyricsSpeedLabels.forEach(l => l.textContent = lyricsSpeed + ' px/s');
}

lyricsSpeedBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const dir = parseInt(btn.dataset.dir, 10);
        lyricsSpeed = Math.min(LYRICS_SPEED_MAX, Math.max(LYRICS_SPEED_MIN, lyricsSpeed + dir * LYRICS_SPEED_STEP));
        updateLyricsSpeedLabels();
    });
});

updateLyricsSpeedLabels();

lyricsScrollBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        lyricsAutoScroll = !lyricsAutoScroll;
        lyricsScrollBtns.forEach(b => {
            b.innerHTML = lyricsAutoScroll ? '<i class="fas fa-pause"></i> Scroll' : '<i class="fas fa-play"></i> Scroll';
            b.title = lyricsAutoScroll ? 'Pause scrolling' : 'Start scrolling';
            b.classList.toggle('on', lyricsAutoScroll);
        });
        if (lyricsAutoScroll) {
            const box = document.querySelector('.lyrics-content');
            lyricsScrollPos = box ? box.scrollTop : 0;
            lyricsLastTs = 0;
            startLyricsScroll();
        }
    });
});

function updateLyricsPlayingState() {
    lyricsModal.classList.toggle('is-playing', !audioPlayer.paused && !audioPlayer.ended);
}

// Auto-scroll removed: user scrolls the lyrics manually
audioPlayer.addEventListener('timeupdate', syncLyricsHighlight);
audioPlayer.addEventListener('play', updateLyricsPlayingState);
audioPlayer.addEventListener('playing', updateLyricsPlayingState);
audioPlayer.addEventListener('pause', updateLyricsPlayingState);
audioPlayer.addEventListener('ended', updateLyricsPlayingState);

// Search elements
const searchInput = document.querySelector('.search-input');
const mobileSearchInput = document.querySelector('.mobile-search-input');
const searchClear = document.getElementById('searchClear');
const mobileSearchClear = document.getElementById('mobileSearchClear');

// Menu elements
const menuBtn = document.getElementById('menuBtn');
const closeBtn = document.getElementById('closeBtn');
const sidebar = document.getElementById('sidebar');

// Auto Play Toggle Button
const autoPlayToggleBtn = document.getElementById('autoPlayToggleBtn');

// Progress container element for scroll detection
const progressContainer = document.querySelector('.progress-container');

// Player Header Title
const playerTitle = document.querySelector('.player-title');

// Music Director elements
let musicDirectorModal = document.getElementById('musicDirectorModal');
let closeMusicDirector = document.getElementById('closeMusicDirector');
let musicDirectorList = document.getElementById('musicDirectorList');

// State variables
let isPlaying = false;
let currentSongIndex = 0;
let isDarkMode = false;
let isMobileSearchOpen = false;
let updateInterval;
let currentLyrics = "";
let swiper = null;
let currentFilterType = "list"; // Start with "list" active
let filteredSongs = [];
let isAutoPlayEnabled = false;
let hasSelectedSong = false; // true only when a song has been chosen

// Only these versions enable the bottom play button
const AUDIO_TYPES = ["male", "female", "duet", "song"];

// true only when the user presses pause (not the browser / sleep)
let userRequestedPause = false;
// true from the moment Play is pressed until the user pauses or the song ends
let playbackWanted = false;

// Music Director variables
let currentMusicDirector = null;
let musicDirectorSongs = [];
// Text typed in the Music Director search box (modal and desktop dropdown share it)
let musicDirectorQuery = '';

// Store the LAST CLICKED song ID
let lastClickedSongId = null;
let lastClickedTrackId = null;

// User interaction tracking
let hasUserInteracted = false;

// Track audio loading state
let isAudioLoading = false;

// Incremented on every loadSong() call; older loads are ignored when they finish
let loadRequestId = 0;

// Favorite songs storage
let favoriteSongs = JSON.parse(localStorage.getItem('favoriteSongs')) || [];

// Flag to prevent UI flickering
let isUIBusy = false;
let uiUpdateTimeout = null;

// Track last active song across filter changes
let lastActiveSongId = null;
let lastActiveSongType = null;

// Song list visibility state
let isSongListVisible = true;

// Search state - IMPORTANT: These control search behavior
let currentSearchTerm = "";
let isSearchActive = false; // Track if search is active
let searchResults = []; // Store search results separately

// Store original filtered songs before search
let originalFilteredSongsBeforeSearch = [];

// Background Audio Variables
let wakeLock = null;
let backgroundAudioInterval = null;
let isBackgroundMode = false;
let audioContext = null;

// Music directors list
const musicDirectors = [
    "A R Rahman",
    "Anirudh Ravichander",
    "Bharani",
    "Bharathwaj",
    "Deva",
    "Devi Sri Prasad",
    "Devendran",
    "D Imman",
    "Dhibu Ninan Thomas",
    "G V Prakash Kumar",
    "Gangai Amaran",
    "Harris Jayaraj",
    "Hiphop Tamizha",
    "Ilaiyaraaja",
    "James Vasanthan",
    "Jassie Gift",
    "Krishna Kumar",
    "M S Viswanathan",
    "Nivas K Prasanna",
    "N R Raghunanthan",
    "R P Patnaik",
    "S A Rajkumar",
    "Santhosh Narayanan",
    "Shyam",
    "Sirpy",
    "T Rajendar",
    "Vidyasagar",
    "Vijay Antony",
    "Yuvan Shankar Raja"
];

// Photo for each music director, stored in the musicdirector/ folder of the repository
const MUSIC_DIRECTOR_FOLDER = 'musicdirector/';
const musicDirectorImages = {
    "A R Rahman": "arrahman.jpg",
    "Anirudh Ravichander": "anirudh.jpg",
    "Bharani": "bharani.jpg",
    "Bharathwaj": "bharadwaj.jpg",
    "Deva": "deva.jpg",
    "Devi Sri Prasad": "deviprasad.jpg",
    "Devendran": "devendran.jpg",
    "D Imman": "imman.jpg",
    "Dhibu Ninan Thomas": "dhibu.jpg",
    "G V Prakash Kumar": "gvprakash.jpg",
    "Gangai Amaran": "gangai.jpg",
    "Harris Jayaraj": "harris.jpg",
    "Hiphop Tamizha": "hiphop.jpg",
    "Ilaiyaraaja": "ilaiyaraaja.jpg",
    "James Vasanthan": "james.jpg",
    "Jassie Gift": "jassie.jpg",
    "Krishna Kumar": "krishna.jpg",
    "M S Viswanathan": "msv.jpg",
    "Nivas K Prasanna": "nivas.jpg",
    "N R Raghunanthan": "nrraghu.jpg",
    "R P Patnaik": "rppatnaik.jpg",
    "S A Rajkumar": "sarajkumar.jpg",
    "Santhosh Narayanan": "santhoshnarayanan.jpg",
    "Shyam": "shyam.jpg",
    "Sirpy": "sirpy.jpg",
    "T Rajendar": "trajendar.jpg",
    "Vidyasagar": "vidyasagar.jpg",
    "Vijay Antony": "vijayantony.jpg",
    "Yuvan Shankar Raja": "yuvan.jpg"
};

// ==================== BACKGROUND AUDIO SOLUTION ====================

// Initialize enhanced background audio
function initBackgroundAudio() {
    console.log("🎵 Initializing enhanced background audio for mobile...");
    
    // Detect mobile device
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile) {
        console.log("📱 Mobile device detected - applying mobile fixes");
        setupMobileBackgroundAudio();
    } else {
        console.log("💻 Desktop device - applying standard fixes");
        setupDesktopBackgroundAudio();
    }
    
    // Setup wake lock to prevent sleep
    setupWakeLock();
    
    // Setup silent audio to keep context alive
    setupSilentAudio();
    
    // Setup visibility change handling
    setupVisibilityHandling();
}

// Setup mobile-specific background audio
function setupMobileBackgroundAudio() {
    console.log("📱 Setting up mobile background audio...");
    
    // Create audio context on first interaction (required for iOS)
    const initAudioContext = () => {
        if (!audioContext) {
            try {
                audioContext = new (window.AudioContext || window.webkitAudioContext)();
                console.log("✅ AudioContext created");
                
                // Create silent oscillator to keep context alive
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                // Set gain to 0 (silent)
                gainNode.gain.setValueAtTime(0, audioContext.currentTime);
                
                // Start oscillator (silent but keeps context alive)
                oscillator.start();
                
                console.log("🔇 Silent oscillator started");
            } catch (error) {
                console.error("❌ AudioContext creation failed:", error);
            }
        }
    };
    
    // Initialize on first user interaction
    const handleFirstInteraction = () => {
        initAudioContext();
        document.removeEventListener('click', handleFirstInteraction);
        document.removeEventListener('touchstart', handleFirstInteraction);
    };
    
    document.addEventListener('click', handleFirstInteraction, { once: true });
    document.addEventListener('touchstart', handleFirstInteraction, { once: true });
    
    // Android-specific aggressive background maintenance
    if (/Android/i.test(navigator.userAgent)) {
        console.log("🤖 Android device - applying aggressive background checks");
        
        // Start background audio maintenance interval
        startBackgroundAudioMaintenance();
    }
}

// Setup desktop background audio
function setupDesktopBackgroundAudio() {
    console.log("💻 Setting up desktop background audio...");
    
    // Simpler handling for desktop
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && isPlaying && audioPlayer.paused) {
            console.log("🔄 Desktop: Page visible, resuming audio");
            setTimeout(() => {
                audioPlayer.play().catch(e => {
                    console.log("Desktop resume error:", e);
                });
            }, 300);
        }
    });
}

// Setup wake lock to prevent device sleep
function setupWakeLock() {
    if ('wakeLock' in navigator) {
        console.log("🔒 Wake Lock API available");
        
        const requestWakeLock = async () => {
            try {
                if (!wakeLock) {
                    wakeLock = await navigator.wakeLock.request('screen');
                    console.log('✅ Wake Lock acquired');
                    
                    wakeLock.addEventListener('release', () => {
                        console.log('⚠️ Wake Lock released');
                        wakeLock = null;
                    });
                }
            } catch (err) {
                console.log('❌ Wake Lock error:', err.message);
            }
        };
        
        const releaseWakeLock = () => {
            if (wakeLock) {
                wakeLock.release();
                wakeLock = null;
                console.log('✅ Wake Lock released');
            }
        };
        
        // Request wake lock when playing
        window.requestWakeLockOnPlay = requestWakeLock;
        
        // Release when paused
        window.releaseWakeLockOnPause = releaseWakeLock;
        
        // Re-request when visibility changes
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && isPlaying && !wakeLock) {
                setTimeout(requestWakeLock, 1000);
            }
        });
    } else {
        console.log("⚠️ Wake Lock API not supported");
    }
}

// Setup silent audio to keep audio context alive
function setupSilentAudio() {
    try {
        // Create silent audio element
        const silentAudio = document.createElement('audio');
        silentAudio.id = 'silentAudio';
        silentAudio.src = getSilentWavUrl();
        silentAudio.loop = true;
        silentAudio.volume = 0;
        silentAudio.muted = true;
        silentAudio.style.display = 'none';
        
        // Add to body
        document.body.appendChild(silentAudio);
        
        // Start playing silent audio
        silentAudio.play().catch(e => console.log('Silent audio play error:', e));
        
        console.log('🔇 Silent audio setup complete');
        
        // Store reference
        window._silentAudio = silentAudio;
    } catch (error) {
        console.log('❌ Silent audio setup failed:', error);
    }
}

// Setup visibility change handling
function setupVisibilityHandling() {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            console.log("📱 Page went to background/sleep");
            isBackgroundMode = true;
            
            // Try to keep audio playing
            if (isPlaying && audioPlayer.paused) {
                console.log("⚠️ Audio paused in background, attempting resume...");
                
                // Multiple attempts to resume
                const tryResume = (attempt = 1) => {
                    if (attempt > 3) return;
                    
                    setTimeout(() => {
                        audioPlayer.play().then(() => {
                            console.log(`✅ Audio resumed in background (attempt ${attempt})`);
                        }).catch(e => {
                            console.log(`❌ Resume attempt ${attempt} failed:`, e);
                            tryResume(attempt + 1);
                        });
                    }, 300 * attempt);
                };
                
                tryResume();
            }
        } else {
            console.log("📱 Page returned to foreground");
            isBackgroundMode = false;
            
            // Resume audio if it should be playing
            if (isPlaying && audioPlayer.paused) {
                console.log("🔄 Resuming audio after foreground return");
                
                setTimeout(() => {
                    audioPlayer.play().catch(e => {
                        console.log("Foreground resume failed:", e);
                    });
                }, 500);
            }
        }
    });
}

// Start background audio maintenance
function startBackgroundAudioMaintenance() {
    // Clear existing interval
    if (backgroundAudioInterval) {
        clearInterval(backgroundAudioInterval);
    }
    
    // Start new interval (every 5 seconds for Android)
    backgroundAudioInterval = setInterval(() => {
        if (document.hidden && isPlaying && audioPlayer.paused) {
            console.log("🔧 Background check: Audio stopped, attempting resume...");
            
            audioPlayer.play().catch(e => {
                console.log("Background resume error:", e);
                
                // Try reloading the audio
                if (songs[currentSongIndex]) {
                    const song = songs[currentSongIndex];
                    const currentType = song.currentType || currentFilterType;
                    const audioPath = getAudioForType(song, currentType);
                    
                    if (audioPath) {
                        // Reload audio source
                        audioPlayer.src = audioPath;
                        audioPlayer.load();
                        
                        setTimeout(() => {
                            audioPlayer.play().catch(e2 => {
                                console.log("Reloaded audio play failed:", e2);
                            });
                        }, 500);
                    }
                }
            });
        }
    }, 5000); // Check every 5 seconds
}

// Enhanced play audio function
function playAudio() {
    if (!audioPlayer.src || audioPlayer.src === "") {
        console.log("No audio source, loading song...");
        loadSong(currentSongIndex, true);
        return;
    }
    
    if (audioPlayer.error) {
        console.log("Audio player error, reloading song...");
        showNotification("Audio error - trying to reload...", 2000);
        loadSong(currentSongIndex, true);
        return;
    }
    
    // Request wake lock if available
    if (window.requestWakeLockOnPlay) {
        window.requestWakeLockOnPlay();
    }
    
    // Enhanced play with better error handling
    const playPromise = audioPlayer.play();
    
    if (playPromise !== undefined) {
        playPromise.then(() => {
            userRequestedPause = false; // playing again, so later pauses are not user-requested
            playbackWanted = true;
            startSilentKeepAlive();
            console.log("✅ Audio playback started");
            isPlaying = true;
            updatePlayButtons();
            startProgressUpdate();
            
            // Start background maintenance if on Android
            if (/Android/i.test(navigator.userAgent)) {
                startBackgroundAudioMaintenance();
            }
            
        }).catch(error => {
            console.error("❌ Playback error:", error);
            
            if (error.name === 'NotAllowedError') {
                console.log("User interaction required");
                showNotification("Click play button again to start", 3000);
                
                // Add click handler for retry
                const retryHandler = () => {
                    if (!isPlaying) {
                        playAudio();
                    }
                };
                
                // Try again on next click
                document.addEventListener('click', retryHandler, { once: true });
                
            } else if (error.name === 'AbortError') {
                console.log("Playback aborted");
            } else {
                showNotification(`Playback error: ${error.message}`, 3000);
            }
            
            isPlaying = false;
            updatePlayButtons();
        });
    }
}

// Enhanced pause audio function
function pauseAudio() {
    userRequestedPause = true; // explicit pause (user or code)
    playbackWanted = false;
    audioPlayer.pause();
    stopSilentKeepAlive();
    isPlaying = false;
    updatePlayButtons();
    stopProgressUpdate();

    // Release wake lock if available
    if (window.releaseWakeLockOnPause) {
        window.releaseWakeLockOnPause();
    }
}

// Keeps asking the browser to resume while the user still wants playback (screen off / background).
// Gives up only after a long time, so a song keeps going until its end.
function scheduleBackgroundResume(attempt) {
    if (attempt > 120 || userRequestedPause || !playbackWanted || !audioPlayer.src) return;

    setTimeout(() => {
        if (userRequestedPause || !playbackWanted || !audioPlayer.paused || audioPlayer.ended) return;

        audioPlayer.play()
            .then(() => {
                isPlaying = true;
                updatePlayButtons();
                console.log(`✅ Resumed after background pause (attempt ${attempt})`);
            })
            .catch(() => scheduleBackgroundResume(attempt + 1));
    }, 1000 * Math.min(attempt, 5));
}

// A real one-second silent WAV, generated in memory (used to keep the page's audio session alive)
function getSilentWavUrl() {
    const sampleRate = 8000;
    const samples = sampleRate;
    const buffer = new ArrayBuffer(44 + samples);
    const view = new DataView(buffer);
    const writeStr = (offset, s) => {
        for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
    };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + samples, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);          // PCM
    view.setUint16(22, 1, true);          // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate, true); // byte rate (8-bit mono)
    view.setUint16(32, 1, true);          // block align
    view.setUint16(34, 8, true);          // bits per sample
    writeStr(36, "data");
    view.setUint32(40, samples, true);
    for (let i = 0; i < samples; i++) view.setUint8(44 + i, 128); // 8-bit silence
    return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

let silentKeepAliveAudio = null;

// Plays silent audio alongside the song so the browser keeps the page's audio session during sleep
function startSilentKeepAlive() {
    try {
        if (!silentKeepAliveAudio) {
            silentKeepAliveAudio = new Audio(getSilentWavUrl());
            silentKeepAliveAudio.loop = true;
        }
        silentKeepAliveAudio.play().catch(() => {});
    } catch (e) {
        console.log("Keep-alive audio failed:", e);
    }
}

function stopSilentKeepAlive() {
    if (silentKeepAliveAudio) silentKeepAliveAudio.pause();
}

// Reconnect the stream at the current position (used when the network drops during sleep)
function reconnectAtCurrentPosition() {
    const resumeAt = audioPlayer.currentTime || 0;
    const src = audioPlayer.src;
    audioPlayer.onloadeddata = null;
    audioPlayer.oncanplay = () => {
        audioPlayer.oncanplay = null;
        try { audioPlayer.currentTime = resumeAt; } catch (e) {}
        audioPlayer.play()
            .then(() => { isPlaying = true; updatePlayButtons(); })
            .catch(() => {});
    };
    audioPlayer.src = src;
    audioPlayer.load();
}

// Watches the song while the user wants it playing and recovers it if sleep or the network stopped it
let playbackWatchdog = null;
function startPlaybackWatchdog() {
    if (playbackWatchdog) return;
    let lastTime = -1;
    let lastMoveAt = Date.now();
    
    playbackWatchdog = setInterval(() => {
        if (!playbackWanted || userRequestedPause || !audioPlayer.src || audioPlayer.ended) {
            lastTime = audioPlayer.currentTime;
            lastMoveAt = Date.now();
            return;
        }
        
        // Browser paused it in the background: ask it to continue
        if (audioPlayer.paused) {
            audioPlayer.play()
                .then(() => { isPlaying = true; updatePlayButtons(); })
                .catch(() => {});
            return;
        }
        
        // Still "playing" but the position has stopped moving: the stream stalled
        if (audioPlayer.currentTime !== lastTime) {
            lastTime = audioPlayer.currentTime;
            lastMoveAt = Date.now();
            return;
        }
        if (Date.now() - lastMoveAt > 15000 && navigator.onLine) {
            console.log("Playback stalled, reconnecting at", audioPlayer.currentTime);
            lastMoveAt = Date.now();
            reconnectAtCurrentPosition();
        }
    }, 3000);
}

// Lock-screen / notification controls
function setupMediaSession() {
    if (!('mediaSession' in navigator)) return;

    navigator.mediaSession.setActionHandler('play', () => {
        userRequestedPause = false;
        playAudio();
    });
    navigator.mediaSession.setActionHandler('pause', () => pauseAudio());
    navigator.mediaSession.setActionHandler('nexttrack', () => playNextSong());
    navigator.mediaSession.setActionHandler('previoustrack', () => playPrevSong());
}

// Show current song on the lock screen / notification
function updateMediaSessionInfo() {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;

    navigator.mediaSession.metadata = new MediaMetadata({
        title: songTitleDisplay.textContent || 'Tamil Karaoke',
        artist: songArtistDisplay.textContent || ''
    });
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
}

// Save playback state before page unload
function savePlaybackState() {
    if (isPlaying) {
        localStorage.setItem('wasPlaying', 'true');
        localStorage.setItem('currentSongIndex', currentSongIndex.toString());
        localStorage.setItem('currentTime', audioPlayer.currentTime.toString());
        console.log("💾 Saved playback state");
    } else {
        localStorage.removeItem('wasPlaying');
    }
}

// Restore playback state on load
function restorePlaybackState() {
    const wasPlaying = localStorage.getItem('wasPlaying');
    
    if (wasPlaying === 'true') {
        const savedIndex = parseInt(localStorage.getItem('currentSongIndex') || '0');
        const savedTime = parseFloat(localStorage.getItem('currentTime') || '0');
        
        if (savedIndex >= 0 && savedIndex < songs.length) {
            setTimeout(() => {
                setActiveSong(savedIndex);
                audioPlayer.currentTime = savedTime;
                
                if (isAutoPlayEnabled) {
                    setTimeout(() => {
                        playAudio();
                    }, 1000);
                }
                
                console.log("🔄 Restored playback from sleep mode");
            }, 1500);
        }
    }
}

// ==================== NETWORK ERROR MODAL ====================

// Create network error modal
function createNetworkErrorModal() {
    const networkErrorModalHTML = `
        <div class="network-error-modal" id="networkErrorModal">
            <div class="network-error-container">
                <div class="network-error-icon">
                    <img src="images/nowifi.png" alt="No Internet" width="64" height="64" />
                </div>
                <h2 class="network-error-title">No Internet Connection</h2>
                <p class="network-error-message">Please check your internet connection</p>
                <button class="network-error-btn" id="retryNetworkBtn">
                    <i class="fas fa-rotate-right"></i> Try Again
                </button>
                <p class="network-error-note">
                    You need an active internet connection to load songs and lyrics
                </p>
            </div>
        </div>
    `;
    
    // Add to body
    document.body.insertAdjacentHTML('beforeend', networkErrorModalHTML);
}

// Show network error modal
function showNetworkErrorModal() {
    // Only show the 'No Internet' screen when the phone is really offline.
    // Audio/media errors during sleep are not internet problems.
    if (navigator.onLine) {
        return;
    }
    const networkErrorModal = document.getElementById('networkErrorModal');
    if (networkErrorModal) {
        networkErrorModal.classList.add('active');
    }
}

// Hide network error modal
function hideNetworkErrorModal() {
    const networkErrorModal = document.getElementById('networkErrorModal');
    if (networkErrorModal) {
        networkErrorModal.classList.remove('active');
    }
}

// Setup network retry button
function setupNetworkRetryButton() {
    const retryNetworkBtn = document.getElementById('retryNetworkBtn');
    if (retryNetworkBtn) {
        retryNetworkBtn.addEventListener('click', () => {
            if (navigator.onLine) {
                hideNetworkErrorModal();
                showNotification("Internet connection restored", 2000);
                
                // Reload the current song if needed
                if (songs[currentSongIndex]) {
                    const song = songs[currentSongIndex];
                    if (song.currentType) {
                        loadSong(currentSongIndex, isAutoPlayEnabled && isPlaying);
                    }
                }
            } else {
                showNotification("Still no internet connection", 2000);
            }
        });
    }
}

// ==================== MUSIC DIRECTOR MODAL ====================

// Create music director modal if not exists
function createMusicDirectorModal() {
    const musicDirectorModalHTML = `
        <div class="music-director-modal" id="musicDirectorModal">
            <div class="music-director-container">
                <div class="music-director-header">
                    <i class="fas fa-drum music-director-icon"></i>
                    <h3 class="music-director-title">Music Directors</h3>
                    <button class="close-music-director" id="closeMusicDirector">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="music-director-list" id="musicDirectorList">
                    <!-- Music directors will be populated here -->
                </div>
            </div>
        </div>
    `;
    
    // Add to body
    document.body.insertAdjacentHTML('beforeend', musicDirectorModalHTML);
    
    // Re-assign elements
    musicDirectorModal = document.getElementById('musicDirectorModal');
    closeMusicDirector = document.getElementById('closeMusicDirector');
    musicDirectorList = document.getElementById('musicDirectorList');
}

// Open music director modal
function openMusicDirectorModal() {
    if (!musicDirectorModal) {
        createMusicDirectorModal();
        setupMusicDirectorEvents();
    }
    musicDirectorModal.classList.add('active');
    renderMusicDirectorList();
}

// Close music director modal
function closeMusicDirectorModal() {
    if (musicDirectorModal) {
        musicDirectorModal.classList.remove('active');
        setMusicDirectorQuery('');
    }
}

// Two-letter initials, shown when a director's photo is not available
function getMusicDirectorInitials(name) {
    return name.split(' ').filter(Boolean).slice(0, 2).map(word => word[0].toUpperCase()).join('');
}

// Search box with icon and X, placed above the Music Director list
function buildMusicDirectorSearch() {
    const wrap = document.createElement('div');
    wrap.className = 'music-director-search';
    wrap.innerHTML = `
        <i class="fas fa-search music-director-search-icon"></i>
        <input type="text" class="music-director-search-input" placeholder="Search music director..." autocomplete="off">
        <button type="button" class="music-director-search-clear" aria-label="Clear search">
            <i class="fas fa-times"></i>
        </button>
    `;
    const input = wrap.querySelector('.music-director-search-input');
    input.value = musicDirectorQuery;
    wrap.classList.toggle('has-value', musicDirectorQuery.length > 0);

    input.addEventListener('input', () => setMusicDirectorQuery(input.value));
    wrap.querySelector('.music-director-search-clear').addEventListener('click', () => {
        setMusicDirectorQuery('');
        input.focus();
    });
    return wrap;
}

// Keep every search box in sync and re-render the directors for the new text
function setMusicDirectorQuery(value) {
    musicDirectorQuery = value;
    document.querySelectorAll('.music-director-search').forEach(wrap => {
        const input = wrap.querySelector('.music-director-search-input');
        if (input.value !== value) input.value = value;
        wrap.classList.toggle('has-value', value.length > 0);
    });

    const savedList = musicDirectorList;
    if (savedList) renderMusicDirectorList();

    const dropdownList = document.getElementById('desktopMusicList');
    if (dropdownList) {
        musicDirectorList = dropdownList;
        renderMusicDirectorList();
        musicDirectorList = savedList;
    }
}

// Render music director list: round photo with border, name and number of songs
function renderMusicDirectorList() {
    if (!musicDirectorList) return;
    
    musicDirectorList.innerHTML = '';
    
    const query = musicDirectorQuery.trim().toLowerCase();
    const visibleDirectors = musicDirectors
        .map((director, index) => ({ director, index }))
        .filter(({ director }) => !query || director.toLowerCase().includes(query));

    if (visibleDirectors.length === 0) {
        musicDirectorList.innerHTML = '<div class="music-director-empty">No music director found</div>';
        return;
    }

    visibleDirectors.forEach(({ director, index }) => {
        const songCount = songs.filter(song => song.music === director).length;
        const photo = musicDirectorImages[director];
        
        const directorItem = document.createElement('div');
        directorItem.className = `music-director-item ${currentMusicDirector === director ? 'active' : ''}`;
        directorItem.dataset.director = director;
        directorItem.style.setProperty('--director-hue', ((index * 137.508) % 360).toFixed(1));
        
        directorItem.innerHTML = `
            <div class="music-director-avatar">
                <span class="music-director-initials">${getMusicDirectorInitials(director)}</span>
                ${photo ? `<img src="${MUSIC_DIRECTOR_FOLDER}${photo}" alt="${director}" loading="lazy" onerror="this.remove()">` : ''}
            </div>
            <div class="music-director-info">
                <div class="music-director-name">${director}</div>
                <div class="music-director-count">${songCount} ${songCount === 1 ? 'song' : 'songs'}</div>
            </div>
            <i class="fas fa-chevron-right music-director-arrow"></i>
        `;
        
        directorItem.addEventListener('click', () => {
            markUserInteraction();
            selectMusicDirector(director);
        });
        
        musicDirectorList.appendChild(directorItem);
    });
}

// Select music director
function selectMusicDirector(director) {
    currentMusicDirector = director;
    musicDirectorSongs = songs.filter(song => 
        song.music && song.music.toLowerCase() === director.toLowerCase()
    );
    
    // Apply music director filter
    applyMusicDirectorFilter();
    
    // Close modal
    closeMusicDirectorModal();
    
    // Show notification
    showNotification(`${director} songs loaded`, 2000);
}

// Apply music director filter
function applyMusicDirectorFilter() {
    if (!currentMusicDirector) return;
    
    // Clear search when changing to music director
    clearSearch();
    
    // Filter songs by music director
    filteredSongs = musicDirectorSongs;
    
    // Update player title
    if (playerTitle) {
        playerTitle.textContent = currentMusicDirector;
    }
    
    // Update active filter button (none should be active for music director mode)
    document.querySelectorAll('.type-filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Re-render UI
    setTimeout(() => {
        renderSongList();
        renderCarousel();
        
        if (swiper) {
            swiper.destroy(true, true);
            initSwiper();
        }
        
        // Activate first song if available
        if (filteredSongs.length > 0) {
            const firstSong = filteredSongs[0];
            const originalIndex = songs.findIndex(s => s.id === firstSong.id);
            if (originalIndex >= 0) {
                setActiveSong(originalIndex);
            }
        } else {
            // No songs for this director
            pauseAudio();
            
            hasSelectedSong = false;
            updateMobilePlayState();
            songTitleDisplay.textContent = "No songs available";
            songArtistDisplay.textContent = "";
            mobileSongTitle.textContent = "No songs available";
            mobileSongArtist.textContent = "";
            lyricsPlayerTitle.textContent = "No songs available";
            
            // Update lyrics header
            lyricsSongTitle.textContent = "No songs available";
            lyricsSongArtist.textContent = "";
        }
        
        // Ensure single active song
        ensureSingleActiveSong();
        
    }, 50);
}

// Clear music director filter
function clearMusicDirectorFilter() {
    currentMusicDirector = null;
    musicDirectorSongs = [];
    
    // Revert to current filter type
    applyFilter(currentFilterType);
}

// ==================== HELPER FUNCTIONS ====================

// Get icon based on song type
function getSongTypeIcon(type) {
    switch(type) {
        case "male": return "fas fa-mars";
        case "female": return "fas fa-venus";
        case "duet": return "fas fa-venus-mars";
        case "song": return "fas fa-music";
        case "podcast": return "fas fa-podcast";
        case "favourite": return "fas fa-heart";
        case "list": return "fas fa-list";
        case "music": return "fas fa-drum";
        default: return "fas fa-music";
    }
}

// Get display title based on type
// The song name and the version suffix are separate spans, so a long name is shortened
// with "..." while "(Male)", "(Female)" etc. stays visible on the same line.
function getTitleForType(song, type, context = "default") {
    if (!song || !song.title) return "Unknown Song";
    
    const baseTitle = song.title.trim();
    
    // For carousel context, show plain title without version suffix
    if (context === "carousel") {
        return baseTitle;
    }
    
    const titleMain = `<span class="title-main">${baseTitle}</span>`;
    const suffixes = { male: "Male", female: "Female", duet: "Duet", song: "Song" };
    
    if (suffixes[type]) {
        return `${titleMain} <span class="version-suffix">(${suffixes[type]})</span>`;
    }
    
    // list, favourite, podcast, music: plain name, still wrapped so long names shorten with "..."
    return titleMain;
}

// Get display artist name based on type
function getArtistForType(song, type) {
    if (!song || !song.artist) return "Unknown Artist";
    
    // Return clean artist name without version suffix
    const artist = song.artist.trim();
    
    // Remove any version suffixes from artist name
    return artist
        .replace(/\(Male\)/gi, '')
        .replace(/\(Female\)/gi, '')
        .replace(/\(Duet\)/gi, '')
        .replace(/\(Original\)/gi, '')
        .replace(/\(Song\)/gi, '')
        .replace(/\(Podcast\)/gi, '')
        .trim();
}

// Get audio file path for specific type
function getAudioForType(song, type) {
    if (song.audio && song.audio[type]) {
        return song.audio[type];
    }
    return null;
}

// Audio versions a song really has, in priority order (male, female, duet, song)
function getAvailableAudioVersions(song) {
    if (!song || !song.availableTypes) return [];
    return AUDIO_TYPES.filter(type =>
        song.availableTypes.includes(type) && getAudioForType(song, type)
    );
}

// The version a song is set to when it is selected: its first available audio version
function getDefaultVersion(song) {
    const versions = getAvailableAudioVersions(song);
    return versions.length > 0 ? versions[0] : null;
}

// Filter songs - show songs that have the requested type
function filterSongsByType(type) {
    if (type === "favourite") {
        return songs.filter(song => favoriteSongs.includes(song.id));
    }
    if (type === "list") {
        // For "list" type, show all songs
        return songs;
    }
    if (type === "music") {
        // For "music" type, show all songs (handled separately by music director)
        return songs;
    }
    return songs.filter(song => song.availableTypes.includes(type));
}

// Count songs by type
function countSongsByType(type) {
    if (type === "favourite") {
        return favoriteSongs.length;
    }
    if (type === "list") {
        return songs.length;
    }
    if (type === "music") {
        return songs.length;
    }
    return songs.filter(song => song.availableTypes.includes(type)).length;
}

// Get display name for type
function getTypeDisplayName(type) {
    const names = {
        "list": "Song List",
        "male": "Solo Male",
        "female": "Solo Female", 
        "duet": "Duet",
        "song": "Song",
        "favourite": "Favourites",
        "podcast": "Lyrics",
        "music": "Music Directors",
        "about": "About",
        "developed": "Developed by Chillax Technologies"
    };
    return names[type] || type;
}

// Update sidebar with song counts - MODIFIED for small font counts
function updateSidebarWithCounts() {
    const menu = document.querySelector('.menu');
    if (!menu) return;
    
    menu.innerHTML = '';
    
    const menuItems = [
        { type: "music", icon: "fa-drum" },
        { type: "list", icon: "fa-list" },
        { type: "male", icon: "fa-mars" },
        { type: "female", icon: "fa-venus" },
        { type: "duet", icon: "fa-venus-mars" },
        { type: "song", icon: "fa-music" },
        { type: "favourite", icon: "fa-heart" },
        { type: "about", icon: "fa-info-circle" },
        { type: "developed", icon: "fa-code" }
    ];
    
    menuItems.forEach(item => {
        const li = document.createElement('li');
        li.dataset.type = item.type;
        
        if (item.type === currentFilterType) {
            li.classList.add('active');
        }
        
        if (item.type === "developed") {
            li.innerHTML = `
                <i class="fas ${item.icon}"></i>
                <span>${getTypeDisplayName(item.type)}</span>
            `;
        } else if (item.type === "about") {
            li.innerHTML = `
                <i class="fas ${item.icon}"></i>
                <span>${getTypeDisplayName(item.type)}</span>
            `;
        } else if (item.type === "music") {
            li.innerHTML = `
                <i class="fas ${item.icon}"></i>
                <span>${getTypeDisplayName(item.type)}</span>
            `;
        } else {
            const count = countSongsByType(item.type);
            li.innerHTML = `
                <i class="fas ${item.icon}"></i>
                <span>
                    ${getTypeDisplayName(item.type)} 
                    <span class="song-count">(${count})</span>
                </span>
            `;
        }
        
        menu.appendChild(li);
    });
    
    setupSidebarMenu();
}

// Update active filter button
function updateActiveFilterButton(activeType) {
    // Update control buttons in player header
    document.querySelectorAll('.type-filter-btn').forEach(btn => {
        if (btn.dataset.type === activeType) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Update menu items in sidebar
    document.querySelectorAll('.menu li[data-type]').forEach(item => {
        if (item.dataset.type === activeType) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
    
    // Update player title based on active type
    if (playerTitle) {
        if (currentMusicDirector) {
            playerTitle.textContent = currentMusicDirector;
        } else {
            playerTitle.textContent = getTypeDisplayName(activeType);
        }
    }
}

// Check if type is audio type
function isAudioType(type) {
    return type !== "podcast" && type !== "favourite" && type !== "list" && type !== "about" && type !== "music";
}

// Mark user interaction
function markUserInteraction() {
    if (!hasUserInteracted) {
        hasUserInteracted = true;
        console.log("👆 User interaction detected");
    }
}

// Toggle sidebar and update menu button icon
function toggleSidebar() {
    const isActive = sidebar.classList.toggle('active');
    
    if (isActive) {
        menuBtn.className = 'fas fa-times menu-btn';
        updateSidebarWithCounts();
    } else {
        menuBtn.className = 'fas fa-bars menu-btn';
    }
}

// Save favorites to localStorage
function saveFavorites() {
    localStorage.setItem('favoriteSongs', JSON.stringify(favoriteSongs));
}

// Setup Auto Play Toggle Button - FIXED FOR DEFAULT ACTIVE STATE
function setupAutoPlayToggle() {
    // Load saved preference or default to true (active)
    // One-time migration so every user starts with Auto Play OFF
    if (localStorage.getItem('autoPlayDefaultVersion') !== '2') {
        localStorage.setItem('autoPlayEnabled', 'false');
        localStorage.setItem('autoPlayDefaultVersion', '2');
    }
    const savedAutoPlay = localStorage.getItem('autoPlayEnabled');
    if (savedAutoPlay !== null) {
        isAutoPlayEnabled = savedAutoPlay === 'true';
    } else {
        // Default to OFF when no preference is saved
        isAutoPlayEnabled = false;
        localStorage.setItem('autoPlayEnabled', 'false');
    }
    
    updateAutoPlayToggleUI();
    
    // Add click event to toggle button
    if (autoPlayToggleBtn) {
        autoPlayToggleBtn.addEventListener('click', () => {
            markUserInteraction();
            isAutoPlayEnabled = !isAutoPlayEnabled;
            localStorage.setItem('autoPlayEnabled', isAutoPlayEnabled);
            updateAutoPlayToggleUI();
            
            const status = isAutoPlayEnabled ? 'ON' : 'OFF';
            showNotification(`Auto Play ${status}`, 2000);
        });
    }
}

// Update Auto Play toggle button UI
function updateAutoPlayToggleUI() {
    if (autoPlayToggleBtn) {
        if (isAutoPlayEnabled) {
            autoPlayToggleBtn.classList.add('active');
            autoPlayToggleBtn.innerHTML = '<i class="fas fa-play-circle"></i>';
            autoPlayToggleBtn.title = 'Auto Play: ON';
        } else {
            autoPlayToggleBtn.classList.remove('active');
            autoPlayToggleBtn.innerHTML = '<i class="fas fa-play-circle"></i>';
            autoPlayToggleBtn.title = 'Auto Play: OFF';
        }
    }
}

// Toggle favorite status for a song
function toggleFavorite(songId) {
    const index = favoriteSongs.indexOf(songId);
    
    if (index === -1) {
        favoriteSongs.push(songId);
        showNotification("Added to favorites", 2000);
    } else {
        favoriteSongs.splice(index, 1);
        showNotification("Removed from favorites", 2000);
    }
    
    saveFavorites();
    
    if (currentFilterType === "favourite") {
        applyFilter("favourite");
    }
    
    updateFavoriteButtonUI(songId);
    updateSidebarWithCounts();
    
    return index === -1;
}

// Update favorite button UI
function updateFavoriteButtonUI(songId) {
    const isFavorite = favoriteSongs.includes(songId);
    
    const favoriteMenu = document.querySelector('.menu li[data-type="favourite"]');
    if (favoriteMenu) {
        const icon = favoriteMenu.querySelector('i');
        icon.className = isFavorite ? 'fas fa-heart' : 'far fa-heart';
    }
    
    const favoriteControl = document.querySelector('.control-btn[data-type="favourite"]');
    if (favoriteControl) {
        const icon = favoriteControl.querySelector('i');
        icon.className = isFavorite ? 'fas fa-heart' : 'far fa-heart';
    }
    
    const songItem = document.querySelector(`.song-item[data-id="${songId}"]`);
    if (songItem) {
        const favoriteBtn = songItem.querySelector('.favorite-btn');
        if (favoriteBtn) {
            const icon = favoriteBtn.querySelector('i');
            icon.className = isFavorite ? 'fas fa-heart' : 'far fa-heart';
            favoriteBtn.classList.toggle('active', isFavorite);
        }
    }
}

// Show/hide search clear buttons based on input content
function updateSearchClearButtons() {
    if (searchInput && searchClear) {
        if (searchInput.value.trim().length > 0) {
            searchClear.classList.add('show');
        } else {
            searchClear.classList.remove('show');
        }
    }
    
    if (mobileSearchInput && mobileSearchClear) {
        if (mobileSearchInput.value.trim().length > 0) {
            mobileSearchClear.classList.add('show');
        } else {
            mobileSearchClear.classList.remove('show');
        }
    }
}

// Reset all active states
function resetAllActiveStates() {
    songs.forEach(song => {
        song.active = false;
    });
    
    document.querySelectorAll('.song-item').forEach(item => {
        item.classList.remove('active');
    });
    
    document.querySelectorAll('.swiper-slide').forEach(slide => {
        slide.classList.remove('active');
    });
}

// Update carousel active state
function updateCarouselActiveState() {
    // Update swiper slides
    document.querySelectorAll('.swiper-slide').forEach(slide => {
        const slideSongId = parseInt(slide.dataset.id);
        const currentSongId = songs[currentSongIndex]?.id;
        
        if (slideSongId === currentSongId) {
            slide.classList.add('active');
            
            // Update carousel info if needed
            const carouselTitle = slide.querySelector('.carousel-title');
            const carouselArtist = slide.querySelector('.carousel-artist');
            
            if (carouselTitle && carouselArtist && songs[currentSongIndex]) {
                const song = songs[currentSongIndex];
                const currentType = song.currentType || currentFilterType;
                const displayTitle = getTitleForType(song, currentType, "carousel");
                const cleanArtist = getArtistForType(song, currentType);
                
                carouselTitle.textContent = displayTitle;
                carouselArtist.textContent = cleanArtist;
            }
        } else {
            slide.classList.remove('active');
        }
    });
}

// ==================== FIXED: Set correct active state ====================
function setCorrectActiveState(songId, versionType) {
    console.log("Setting active state for:", songId, "type:", versionType, "Search mode:", isSearchActive);
    
    // First, update the songs array
    songs.forEach(song => {
        song.active = (song.id === songId);
        if (song.id === songId) {
            song.currentType = versionType;
        }
    });
    
    // Update ALL song items in DOM
    document.querySelectorAll('.song-item').forEach(item => {
        const itemSongId = parseInt(item.dataset.id);
        
        if (itemSongId === songId) {
            // This is the ACTIVE song
            item.classList.add('active');
            
            // Update all version buttons for this song
            item.querySelectorAll('.version-btn').forEach(btn => {
                const btnType = btn.dataset.type;
                const btnSongId = parseInt(btn.dataset.id);
                
                if (btnSongId === songId) {
                    if (btnType === versionType) {
                        btn.classList.add('active');
                    } else {
                        btn.classList.remove('active');
                    }
                }
            });
            
            // Update rotation for this active song
            const songItemArt = item.querySelector('.song-item-art');
            if (songItemArt) {
                if (isPlaying && versionType !== "podcast") {
                    songItemArt.classList.add('rotating');
                    songItemArt.classList.remove('selected');
                } else {
                    songItemArt.classList.add('selected');
                    songItemArt.classList.remove('rotating');
                }
            }
            
        } else {
            // This is NOT the active song
            item.classList.remove('active');
            
            // Deactivate all version buttons for inactive songs
            item.querySelectorAll('.version-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            
            // Remove rotation from inactive songs
            const songItemArt = item.querySelector('.song-item-art');
            if (songItemArt) {
                songItemArt.classList.remove('rotating', 'selected');
            }
        }
    });
    
    // Update swiper slides
    document.querySelectorAll('.swiper-slide').forEach(slide => {
        const slideSongId = parseInt(slide.dataset.id);
        if (slideSongId === songId) {
            slide.classList.add('active');
        } else {
            slide.classList.remove('active');
        }
    });
    
    updateCarouselVersionButtons();
}

// Update UI for selected song - ENHANCED
function updateSelectedSongUI(songId, versionType) {
    if (isUIBusy) return;
    
    isUIBusy = true;
    
    if (uiUpdateTimeout) {
        clearTimeout(uiUpdateTimeout);
        uiUpdateTimeout = null;
    }
    
    requestAnimationFrame(() => {
        try {
            // Update last active song info
            lastActiveSongId = songId;
            lastActiveSongType = versionType;
            
            // Update UI with correct active state
            setCorrectActiveState(songId, versionType);
            
            // Update swiper to show correct slide - FIX for search mode
            if (swiper) {
                let slideIndex = -1;
                
                if (isSearchActive && searchResults.length > 0) {
                    slideIndex = searchResults.findIndex(s => s.id === songId);
                    console.log("Search mode - slide index:", slideIndex);
                } else {
                    slideIndex = filteredSongs.findIndex(s => s.id === songId);
                }
                
                if (slideIndex >= 0) {
                    setTimeout(() => {
                        swiper.slideToLoop(slideIndex);
                    }, 10);
                }
            }
            
            // Update song info display
            const song = songs.find(s => s.id === songId);
            if (song) {
                const displayTitle = getTitleForType(song, versionType);
                const cleanArtist = getArtistForType(song, versionType);
                
                // FIX: Ensure ALL displays are updated consistently
                songTitleDisplay.innerHTML = displayTitle;
                songArtistDisplay.textContent = cleanArtist;
                mobileSongTitle.innerHTML = displayTitle;
                mobileSongArtist.textContent = cleanArtist;
                lyricsPlayerTitle.innerHTML = `${displayTitle} - ${cleanArtist}`;
                updateLyricsPoster(song);
                
                // Update lyrics header
                lyricsSongTitle.innerHTML = displayTitle;
                lyricsSongArtist.textContent = cleanArtist;
                
                console.log("UI updated for song:", displayTitle, "in search mode:", isSearchActive);
            }
            
        } catch (error) {
            console.error("Error in updateSelectedSongUI:", error);
        } finally {
            uiUpdateTimeout = setTimeout(() => {
                isUIBusy = false;
            }, 50);
        }
    });
}

// Ensure consistent active state across all songs
function ensureSingleActiveSong() {
    let activeCount = 0;
    let activeSongId = null;
    
    songs.forEach(song => {
        if (song.active) {
            activeCount++;
            activeSongId = song.id;
        }
    });
    
    // If more than one song is active or no song is active, fix it
    if (activeCount !== 1) {
        // Clear all active states
        songs.forEach(song => {
            song.active = false;
        });
        
        // If we have a last clicked song, make it active
        if (lastClickedSongId) {
            const songIndex = songs.findIndex(s => s.id === lastClickedSongId);
            if (songIndex >= 0) {
                songs[songIndex].active = true;
                currentSongIndex = songIndex;
            }
        }
        // Otherwise, make the current song index active
        else if (currentSongIndex >= 0 && currentSongIndex < songs.length) {
            songs[currentSongIndex].active = true;
        }
    }
}

// Check scroll position and show/hide mobile progress
function checkScrollForProgress() {
    if (!progressContainer || !mobileProgressContainer) return;
    
    const rect = progressContainer.getBoundingClientRect();
    const isVisible = rect.top >= 0 && rect.bottom <= window.innerHeight;
    
    // Show mobile progress when main progress is out of view
    if (!isVisible) {
        mobileProgressContainer.classList.add('show');
    } else {
        mobileProgressContainer.classList.remove('show');
    }
}

// ==================== NETWORK FUNCTIONS ====================

// Network status variables
let isOnline = navigator.onLine;
let networkNotificationShown = false;

// Check network status
function checkNetworkStatus() {
    const wasOnline = isOnline;
    isOnline = navigator.onLine;
    
    if (!isOnline && !networkNotificationShown) {
        showNetworkErrorModal();
        networkNotificationShown = true;
    } else if (isOnline && networkNotificationShown) {
        hideNetworkErrorModal();
        networkNotificationShown = false;
        showNotification("Network connection restored", 2000);
    }
    
    // If network came back online, reload current song
    if (isOnline && !wasOnline && songs[currentSongIndex]) {
        const song = songs[currentSongIndex];
        if (song.currentType) {
            setTimeout(() => {
                loadSong(currentSongIndex, isAutoPlayEnabled && isPlaying);
            }, 1000);
        }
    }
}

// ==================== ABOUT MODAL FUNCTIONS ====================

// Create About modal
function createAboutModal() {
    const aboutModalHTML = `
        <div class="about-modal" id="aboutModal">
            <div class="about-container">
                <div class="about-header">
                    <h2 class="about-title">About Chillax Tamil Karaoke</h2>
                    <button class="close-about" id="closeAbout">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="about-content">
                    <h3>Welcome to Chillax Tamil Karaoke!</h3>
                    <p>Your ultimate companion for Tamil karaoke and music enjoyment. Sing along with your favorite Tamil songs with high-quality karaoke tracks.</p>
                    
                    <h3>Features:</h3>
                    <ul>
                        <li>🎵 Extensive collection of Tamil karaoke songs</li>
                        <li>🎤 Multiple versions: Male, Female, Duet, Original</li>
                        <li>📱 Mobile-friendly responsive design</li>
                        <li>🌙 Dark/Light mode support</li>
                        <li>❤️ Add songs to favorites</li>
                        <li>📖 Lyrics display with sync</li>
                        <li>🔍 Easy search functionality</li>
                        <li>🎧 Background audio support</li>
                    </ul>
                    
                    <h3>How to Use:</h3>
                    <p>1. Browse songs by category or use search</p>
                    <p>2. Select a song to start playing</p>
                    <p>3. Switch between different versions</p>
                    <p>4. View lyrics in sync with music</p>
                    <p>5. Add your favorite songs to Favorites</p>
                    
                    <h3>Tips:</h3>
                    <p>• Use headphones for better karaoke experience</p>
                    <p>• Enable Auto Play for continuous playback</p>
                    <p>• Use Dark mode in low-light conditions</p>
                    
                    <div class="app-version">
                        <p>Version 3.0.0</p>
                        <p>© 2026 Chillax Technologies. All rights reserved.</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Add to body
    document.body.insertAdjacentHTML('beforeend', aboutModalHTML);
}

// ==================== SEARCH FUNCTIONS ====================

// Clear search completely
function clearSearch() {
    isSearchActive = false;
    currentSearchTerm = "";
    searchResults = [];
    originalFilteredSongsBeforeSearch = [];
    
    if (searchInput) searchInput.value = "";
    if (mobileSearchInput) mobileSearchInput.value = "";
    
    updateSearchClearButtons();
}

// Close mobile search when clicking outside
function closeMobileSearchOnOutsideClick(e) {
    // Don't close on scroll events (touchmove, wheel, etc.)
    if (e.type === 'touchmove' || e.type === 'wheel' || e.type === 'scroll') {
        return;
    }
    
    // If search is open and user clicks outside the search container
    if (isMobileSearchOpen && 
        !mobileSearchContainer.contains(e.target) && 
        !mobileSearchToggle.contains(e.target)) {
        
        // Check if the click is on a song item or version button
        const clickedSongItem = e.target.closest('.song-item');
        const clickedVersionBtn = e.target.closest('.version-btn');
        
        // If clicking on a song or version button, close search
        if (clickedSongItem || clickedVersionBtn) {
            closeMobileSearch();
        }
        // If clicking elsewhere (not on song list), close search
        else if (!songListContainer.contains(e.target)) {
            closeMobileSearch();
        }
    }
}

// Close mobile search when a song is selected
function closeMobileSearchOnSongSelect() {
    if (isMobileSearchOpen) {
        closeMobileSearch();
    }
}

// Open mobile search
function openMobileSearch() {
    isMobileSearchOpen = true;
    mobileSearchContainer.classList.add('active');
    
    // Focus on input
    setTimeout(() => {
        mobileSearchInput.focus();
        updateSearchClearButtons(); // Update clear button visibility
    }, 100);
    
    // Add click listener to document to close when clicking outside
    document.addEventListener('click', closeMobileSearchOnOutsideClick);
    document.addEventListener('touchstart', closeMobileSearchOnOutsideClick);
}

// Close mobile search - MODIFIED to keep search results
function closeMobileSearch() {
    isMobileSearchOpen = false;
    mobileSearchContainer.classList.remove('active');
    
    // DON'T clear search results when closing mobile search
    // Only hide the search input container
    
    // Remove click listeners
    document.removeEventListener('click', closeMobileSearchOnOutsideClick);
    document.removeEventListener('touchstart', closeMobileSearchOnOutsideClick);
}

// Toggle mobile search
function toggleMobileSearch() {
    markUserInteraction();
    
    if (isMobileSearchOpen) {
        closeMobileSearch();
    } else {
        openMobileSearch();
    }
}

// ==================== INITIALIZE APP ====================

// Initialize the app
function init() {
    console.log("=== INITIALIZING APP WITH ENHANCED BACKGROUND AUDIO ===");
    
    favoriteSongs = JSON.parse(localStorage.getItem('favoriteSongs')) || [];
    
    // 1. Initialize background audio FIRST
    initBackgroundAudio();
    
    // 2. Restore playback state if any
    restorePlaybackState();
    
    // 3. Create network error modal
    createNetworkErrorModal();
    setupNetworkRetryButton();
    
    // 4. Check network status on load
    if (!navigator.onLine) {
        setTimeout(() => {
            showNetworkErrorModal();
        }, 1000);
    }
    
    // 5. Initialize network monitoring
    checkNetworkStatus();
    window.addEventListener('online', checkNetworkStatus);
    window.addEventListener('offline', checkNetworkStatus);
    
    // 6. Create About modal
    createAboutModal();
    
    // 7. Create Music Director modal if not in HTML
    if (!musicDirectorModal) {
        createMusicDirectorModal();
    }
    
    // 8. Start with "list" filter active
    currentFilterType = "list";
    filteredSongs = filterSongsByType(currentFilterType);
    updateActiveFilterButton(currentFilterType);
    
    // 9. Initialize song properties dynamically
    songs.forEach(song => {
        // Set currentType to first available audio type (not podcast)
        if (!song.currentType) {
            const audioTypes = song.availableTypes.filter(type => 
                type !== "podcast" && getAudioForType(song, type)
            );
            song.currentType = audioTypes.length > 0 ? audioTypes[0] : "male";
        }
        
        // Initialize active state - ALL FALSE at start
        song.active = false;
        
        // Ensure music property exists (for backward compatibility)
        if (!song.music) {
            song.music = "Unknown";
        }
    });
    
    // 10. Render UI
    renderSongList();
    renderCarousel();
    initSwiper();
    
    // 11. Setup event listeners
    setupEventListeners();
    setupAudioEvents();
    setupSidebarMenu();
    setupAutoPlayToggle();
    setupMusicDirectorEvents();
    
    // 12. Setup list button handler
    const listButton = document.querySelector('[data-type="list"]');
    if (listButton) {
        const newListButton = listButton.cloneNode(true);
        listButton.parentNode.replaceChild(newListButton, listButton);
        
        // Add the correct event listener
        newListButton.addEventListener('click', (e) => {
            markUserInteraction();
            e.stopPropagation();
            applyFilter("list");
        });
        
        // Also add to type-filter-btn class if it has it
        const typeFilterListButtons = document.querySelectorAll('.type-filter-btn[data-type="list"]');
        typeFilterListButtons.forEach(btn => {
            if (btn !== newListButton) {
                const newBtn = btn.cloneNode(true);
                btn.parentNode.replaceChild(newBtn, btn);
                
                newBtn.addEventListener('click', (e) => {
                    markUserInteraction();
                    e.stopPropagation();
                    applyFilter("list");
                });
            }
        });
    }
    
    // 13. Add scroll listener for progress visibility
    let scrollTimeout;
    window.addEventListener('scroll', () => {
        if (scrollTimeout) {
            clearTimeout(scrollTimeout);
        }
        scrollTimeout = setTimeout(() => {
            checkScrollForProgress();
        }, 100);
    }, { passive: true });
    
    // 14. Update UI
    if (favoriteSongs.length > 0) {
        const firstFavoriteId = favoriteSongs[0];
        updateFavoriteButtonUI(firstFavoriteId);
    }
    
    updateSearchClearButtons();
    updateSidebarWithCounts();
    
    // 15. Show initial notification
    showNotification("Song List Loaded", 2000);
    
    // 16. Set default display text since no song is selected
    songTitleDisplay.textContent = "Select a song";
    songArtistDisplay.textContent = "";
    hasSelectedSong = false;
    updateMobilePlayState();
    mobileSongTitle.textContent = "Select a song";
    mobileSongArtist.textContent = "";
    lyricsPlayerTitle.textContent = "Select a song";
    
    // 17. Set default lyrics header
    lyricsSongTitle.textContent = "Select a song";
    lyricsSongArtist.textContent = "";
    
    // 18. Initial check
    setTimeout(() => {
        checkScrollForProgress();
    }, 500);
    
    // 19. Setup About modal event listeners
    const aboutModal = document.getElementById('aboutModal');
    const closeAbout = document.getElementById('closeAbout');
    
    if (closeAbout) {
        closeAbout.addEventListener('click', () => {
            aboutModal.classList.remove('active');
        });
    }
    
    if (aboutModal) {
        aboutModal.addEventListener('click', (e) => {
            if (e.target === aboutModal) {
                aboutModal.classList.remove('active');
            }
        });
    }
    
    // 20. Setup Music Director event listeners
    setupMusicDirectorEvents();
    
    // 21. Setup beforeunload to save playback state
    window.addEventListener('beforeunload', savePlaybackState);
    
    console.log("✅ App initialization complete");
}

// Initialize Swiper carousel
// True only while the carousel is being rebuilt (search typing, filter changes).
// Swiper emits slideChange during that rebuild, which must NOT play a song.
let suppressSlideChange = false;

function initSwiper() {
    suppressSlideChange = true;
    swiper = new Swiper('.swiper-container', {
        direction: 'horizontal',
        loop: true,
        slidesPerView: 1,
        spaceBetween: 0,
        speed: 500,
        navigation: {
            nextEl: '.swiper-button-next',
            prevEl: '.swiper-button-prev',
        },
        pagination: {
            el: '.swiper-pagination',
            clickable: true,
        },
        on: {
            slideChange: function() {
                if (suppressSlideChange) return;

                // Use the song ID stored on the slide the user is looking at.
                // (Index lookups broke during search, because the carousel shows
                // searchResults while filteredSongs is a different list.)
                const slideEl = this.slides[this.activeIndex];
                const songId = parseInt(slideEl && slideEl.dataset.id);
                if (isNaN(songId)) return;

                const originalIndex = songs.findIndex(s => s.id === songId);
                if (originalIndex >= 0 && originalIndex !== currentSongIndex) {
                    setActiveSong(originalIndex, false); // swiping never starts playback
                }
            }
        }
    });

    // Allow user swipes/taps again once Swiper has finished its reset
    setTimeout(() => { suppressSlideChange = false; }, 600);
}

// Render carousel
function renderCarousel() {
    carouselContainer.innerHTML = '';
    
    // Apply search filter if active
    let songsToRender = filteredSongs;
    if (isSearchActive && currentSearchTerm && searchResults.length > 0) {
        // If we have search results, use them
        songsToRender = searchResults;
    } else if (isSearchActive && currentSearchTerm) {
        // Otherwise filter the current filteredSongs
        const searchLower = currentSearchTerm.toLowerCase();
        songsToRender = songsToRender.filter(song => 
            song.title.toLowerCase().includes(searchLower) ||
            song.artist.toLowerCase().includes(searchLower)
        );
    }
    
    songsToRender.forEach((song, index) => {
        const slide = document.createElement('div');
        const isActive = songs.find(s => s.id === song.id)?.active || false;
        slide.className = `swiper-slide ${isActive ? 'active' : ''}`;
        slide.dataset.index = index;
        slide.dataset.id = song.id;
        
        const currentType = song.currentType || currentFilterType;
        
        // Use plain title for carousel (no version suffix)
        const displayTitle = getTitleForType(song, currentType, "carousel");
        const cleanArtist = getArtistForType(song, currentType);
        
        slide.innerHTML = `
            <div class="carousel-slide">
                <img src="${song.image}" alt="${song.title}" onerror="this.src='images/defaultphoto.jpg'">
                <div class="carousel-info">
                    <h4 class="carousel-title">${displayTitle}</h4>
                    <p class="carousel-artist">${cleanArtist}</p>
                    ${buildCarouselVersionBar(song)}
                </div>
            </div>
        `;
        
        slide.addEventListener('click', () => {
            markUserInteraction();
            
            // Close mobile search when a song is selected
            closeMobileSearchOnSongSelect();
            
            lastClickedSongId = song.id;
            lastClickedTrackId = song.trackId;
            lastActiveSongId = song.id;
            lastActiveSongType = currentType;
            
            // FIX: Find the correct index in the ORIGINAL songs array
            const originalIndex = songs.findIndex(s => s.id === song.id);
            if (originalIndex >= 0) {
                setActiveSong(originalIndex, false);
            }
        });
        
        carouselContainer.appendChild(slide);
    });
}

// ==================== CAROUSEL VERSION BUTTONS ====================
// The same version icons as the song list, shown at the bottom of every carousel slide
function buildCarouselVersionBar(song) {
    const iconFor = { male: "fas fa-mars", female: "fas fa-venus", duet: "fas fa-venus-mars", song: "fas fa-music" };
    const titleFor = { male: "Male Version", female: "Female Version", duet: "Duet Version", song: "Original Version" };
    
    let html = "";
    getAvailableAudioVersions(song).forEach(type => {
        html += `<button class="carousel-version-btn" data-id="${song.id}" data-type="${type}" title="${titleFor[type]}">
                        <i class="${iconFor[type]}"></i>
                    </button>`;
    });
    
    if (song.availableTypes.includes("podcast") && song.lyrics && song.lyrics.trim() !== "") {
        html += `<button class="carousel-version-btn" data-id="${song.id}" data-type="podcast" title="Show Lyrics">
                        <i class="fas fa-podcast"></i>
                    </button>`;
    }
    
    const isFavorite = favoriteSongs.includes(song.id);
    html += `<button class="carousel-version-btn" data-id="${song.id}" data-type="favourite" title="${isFavorite ? "Remove from Favorites" : "Add to Favorites"}">
                        <i class="${isFavorite ? "fas" : "far"} fa-heart"></i>
                    </button>`;
    
    return `<div class="carousel-versions">${html}</div>`;
}

// Highlight the version that is playing and the heart state, in every carousel slide
function updateCarouselVersionButtons() {
    document.querySelectorAll(".carousel-version-btn").forEach(btn => {
        const songId = parseInt(btn.dataset.id);
        const type = btn.dataset.type;
        
        if (type === "favourite") {
            const fav = favoriteSongs.includes(songId);
            btn.classList.toggle("active", fav);
            const icon = btn.querySelector("i");
            if (icon) icon.className = `${fav ? "fas" : "far"} fa-heart`;
            return;
        }
        
        const song = songs.find(s => s.id === songId);
        btn.classList.toggle("active", !!song && song.active && song.currentType === type);
    });
}

// A version button on a carousel slide: select that version, do not start playback
function handleCarouselVersionClick(songId, versionType) {
    markUserInteraction();
    
    if (versionType === "favourite") {
        toggleFavorite(songId);
        updateCarouselVersionButtons();
        return;
    }
    
    const songIndex = songs.findIndex(s => s.id === songId);
    if (songIndex < 0) return;
    const song = songs[songIndex];
    
    if (versionType === "podcast") {
        const displayTitle = getTitleForType(song, song.currentType);
        const cleanArtist = getArtistForType(song, song.currentType);
        loadLyrics(song.lyrics, displayTitle, cleanArtist);
        lyricsModal.classList.add("active");
        return;
    }
    
    lastClickedSongId = songId;
    lastActiveSongId = songId;
    lastActiveSongType = versionType;
    currentSongIndex = songIndex;
    
    song.currentType = versionType;
    setPlayButtonForType(versionType);
    setCorrectActiveState(songId, versionType);
    loadSong(songIndex, false);
    updateCarouselVersionButtons();
}

// ==================== FIXED: Create Song Item ====================
function createSongItem(song, index) {
    const isActive = songs.find(s => s.id === song.id)?.active || false;
    const currentType = song.currentType || song.availableTypes[0];
    const isFavorite = favoriteSongs.includes(song.id);
    
    const songItem = document.createElement('div');
    songItem.className = `song-item ${isActive ? 'active' : ''}`;
    songItem.dataset.id = song.id;
    songItem.dataset.index = index;
    
    let versionSelector = '';
    
    // Define the EXACT ORDER of buttons you want
    const buttonOrder = ["male", "female", "duet", "song", "podcast", "music-director-tag", "favourite"];
    
    // Check which buttons should actually be shown
    const hasMale = song.availableTypes.includes("male") && getAudioForType(song, "male");
    const hasFemale = song.availableTypes.includes("female") && getAudioForType(song, "female");
    const hasDuet = song.availableTypes.includes("duet") && getAudioForType(song, "duet");
    const hasSong = song.availableTypes.includes("song") && getAudioForType(song, "song");
    const hasPodcast = song.availableTypes.includes("podcast") && song.lyrics && song.lyrics.trim() !== '';
    const hasMusicDirector = song.music && song.music !== "Unknown";
    
    // Build buttons in the exact order you specified
    buttonOrder.forEach(type => {
        if (type === "male" && hasMale) {
            const isCurrent = (isActive && currentType === "male");
            versionSelector += `
                <button class="version-btn audio-btn ${isCurrent ? 'active' : ''}" 
                        data-id="${song.id}" 
                        data-type="male"
                        title="Male Version">
                    <i class="fas fa-mars"></i>
                </button>
            `;
        }
        else if (type === "female" && hasFemale) {
            const isCurrent = (isActive && currentType === "female");
            versionSelector += `
                <button class="version-btn audio-btn ${isCurrent ? 'active' : ''}" 
                        data-id="${song.id}" 
                        data-type="female"
                        title="Female Version">
                    <i class="fas fa-venus"></i>
                </button>
            `;
        }
        else if (type === "duet" && hasDuet) {
            const isCurrent = (isActive && currentType === "duet");
            versionSelector += `
                <button class="version-btn audio-btn ${isCurrent ? 'active' : ''}" 
                        data-id="${song.id}" 
                        data-type="duet"
                        title="Duet Version">
                    <i class="fas fa-venus-mars"></i>
                </button>
            `;
        }
        else if (type === "song" && hasSong) {
            const isCurrent = (isActive && currentType === "song");
            versionSelector += `
                <button class="version-btn audio-btn ${isCurrent ? 'active' : ''}" 
                        data-id="${song.id}" 
                        data-type="song"
                        title="Original Version">
                    <i class="fas fa-music"></i>
                </button>
            `;
        }
        else if (type === "podcast" && hasPodcast) {
            versionSelector += `
                <button class="version-btn lyrics-btn" 
                        data-id="${song.id}" 
                        data-type="podcast"
                        title="Show Lyrics">
                    <i class="fas fa-podcast"></i>
                </button>
            `;
        }
        else if (type === "music-director-tag" && hasMusicDirector) {
            versionSelector += `
                <span class="music-director-tag">${song.music}</span>
            `;
        }
        else if (type === "favourite") {
            // Show favorite button in ALL modes including search
            versionSelector += `
                <button class="version-btn favorite-btn ${isFavorite ? 'active' : ''}" 
                        data-id="${song.id}" 
                        data-type="favourite"
                        title="${isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}">
                    <i class="${isFavorite ? 'fas' : 'far'} fa-heart"></i>
                </button>
            `;
        }
    });
    
    // Determine which title and artist to show
    let displayTitle = '';
    let artistName = '';
    
    if (currentFilterType === "list" || currentMusicDirector || isSearchActive) {
        // In list mode, music director mode, or search mode: Show plain title and clean artist name
        displayTitle = `<span class="title-main">${song.title}</span>`;
        artistName = getArtistForType(song, currentType);
    } else {
        // In other modes: Show versioned title with HTML and clean artist name
        displayTitle = getTitleForType(song, currentType);
        artistName = getArtistForType(song, currentType);
    }
    
    // FIX FOR ISSUE 2: Show different icon based on current filter type
    let typeIconHtml = '';
    
    // When in list mode, show heart icon
    if (currentFilterType === "list" || currentFilterType === "favourite") {
        typeIconHtml = `<i class="${isFavorite ? 'fas' : 'far'} fa-heart" 
                           data-id="${song.id}"
                           title="${isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}"></i>`;
    } 
    // When in male mode, show male icon
    else if (currentFilterType === "male") {
        typeIconHtml = `<i class="fas fa-mars" 
                           data-id="${song.id}"
                           title="Male Version"></i>`;
    }
    // When in female mode, show female icon
    else if (currentFilterType === "female") {
        typeIconHtml = `<i class="fas fa-venus" 
                           data-id="${song.id}"
                           title="Female Version"></i>`;
    }
    // When in duet mode, show venus-mars icon
    else if (currentFilterType === "duet") {
        typeIconHtml = `<i class="fas fa-venus-mars" 
                           data-id="${song.id}"
                           title="Duet Version"></i>`;
    }
    // When in song (original) mode, show music icon
    else if (currentFilterType === "song") {
        typeIconHtml = `<i class="fas fa-music" 
                           data-id="${song.id}"
                           title="Original Version"></i>`;
    }
    // Default to heart icon for other modes
    else {
        typeIconHtml = `<i class="${isFavorite ? 'fas' : 'far'} fa-heart" 
                           data-id="${song.id}"
                           title="${isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}"></i>`;
    }
    
    songItem.innerHTML = `
        <div class="song-item-art">
            <img src="${song.image}" alt="${song.title}" onerror="this.src='images/defaultphoto.jpg'">
        </div>
        <div class="song-item-info">
            <h4 class="song-item-title">${displayTitle}</h4>
            <p class="song-item-artist">${artistName}</p>
            <div class="version-selector">
                ${versionSelector}
            </div>
        </div>
        <div class="song-item-type">
            ${typeIconHtml}
        </div>
    `;
    
    // Handle favorite button
    const favoriteBtn = songItem.querySelector('.favorite-btn');
    if (favoriteBtn) {
        favoriteBtn.addEventListener('click', (e) => {
            markUserInteraction();
            e.stopPropagation();
            const songId = parseInt(e.currentTarget.dataset.id);
            toggleFavorite(songId);
        });
    }
    
    // Handle heart icon in .song-item-type
    const typeIcon = songItem.querySelector('.song-item-type i');
    if (typeIcon) {
        typeIcon.addEventListener('click', (e) => {
            markUserInteraction();
            e.stopPropagation();
            const songId = parseInt(e.currentTarget.dataset.id);
            
            // If the icon is a heart (favorite), toggle favorite status
            if (e.currentTarget.classList.contains('fa-heart')) {
                const wasAdded = toggleFavorite(songId);
                
                // Update the icon immediately
                if (wasAdded) {
                    e.currentTarget.className = 'fas fa-heart';
                    e.currentTarget.title = 'Remove from Favorites';
                } else {
                    e.currentTarget.className = 'far fa-heart';
                    e.currentTarget.title = 'Add to Favorites';
                }
            }
        });
    }
    
    // Handle version buttons
    songItem.querySelectorAll('.version-btn.audio-btn, .version-btn.lyrics-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            markUserInteraction();
            e.stopPropagation();
            
            const songId = parseInt(btn.dataset.id);
            const versionType = btn.dataset.type;
            
            // FIX: Find the correct index in the ORIGINAL songs array
            const songIndex = songs.findIndex(s => s.id === songId);
            if (songIndex < 0) return;

            // Male/Female/Duet/Song -> enable play button; Lyrics -> disable
            setPlayButtonForType(versionType);
            
            console.log("Version button clicked - Song ID:", songId, "Version:", versionType, "Search active:", isSearchActive, "Mobile search open:", isMobileSearchOpen);
            
            lastClickedSongId = songId;
            lastActiveSongId = songId;
            lastActiveSongType = versionType;
            
            // If it's a lyrics button, open lyrics modal
            if (versionType === "podcast") {
                const song = songs[songIndex];
                const displayTitle = getTitleForType(song, song.currentType);
                const cleanArtist = getArtistForType(song, song.currentType);
                loadLyrics(song.lyrics, displayTitle, cleanArtist);
                lyricsModal.classList.add('active');
                
                // DON'T activate the song or change its currentType
                return;
            }
            
            // For audio versions only:
            songs.forEach(s => {
                s.active = false;
            });
            
            songs[songIndex].active = true;
            songs[songIndex].currentType = versionType;
            currentSongIndex = songIndex;
            
            // FIX: Update UI with correct active state BEFORE loading song
            setCorrectActiveState(songId, versionType);
            
            // FIX: Use the original songIndex
            loadSong(songIndex, false); // selecting a version never starts playback; Play does
            
            // When in search mode (mobile or desktop), DO NOT change the filter
            if (isSearchActive || isMobileSearchOpen) {
                console.log("Search active - keeping search results visible");
                
                // Just update the UI for the current search results WITHOUT changing filter
                setTimeout(() => {
                    // Update active state in current view
                    setCorrectActiveState(songId, versionType);
                    updateSongArtRotation();
                    
                    // Update swiper if exists
                    if (swiper && searchResults.length > 0) {
                        const searchResultIndex = searchResults.findIndex(s => s.id === songId);
                        if (searchResultIndex >= 0) {
                            setTimeout(() => {
                                swiper.slideToLoop(searchResultIndex);
                            }, 50);
                        }
                    }
                    
                    // Update song info in player
                    const song = songs[songIndex];
                    const displayTitle = getTitleForType(song, versionType);
                    const cleanArtist = getArtistForType(song, versionType);
                    
                    songTitleDisplay.innerHTML = displayTitle;
                    songArtistDisplay.textContent = cleanArtist;
                    mobileSongTitle.innerHTML = displayTitle;
                    mobileSongArtist.textContent = cleanArtist;
                    lyricsPlayerTitle.innerHTML = `${displayTitle} - ${cleanArtist}`;
                    updateLyricsPoster(song);
                    
                    // Update lyrics header
                    lyricsSongTitle.innerHTML = displayTitle;
                    lyricsSongArtist.textContent = cleanArtist;
                    
                    // IMPORTANT: Close mobile search after selecting a version
                    closeMobileSearch();
                    
                    // Re-render the search results to show updated active state
                    if (isSearchActive && searchResults.length > 0) {
                        renderSearchResults(searchResults);
                    }
                    
                }, 50);
            } 
            // Only change filter if NOT in search mode and NOT in list/favourite mode
            else if (!isSearchActive && currentFilterType !== "list" && currentFilterType !== "favourite" && versionType !== currentFilterType) {
                console.log("Not in search mode - changing filter to:", versionType);
                
                currentFilterType = versionType;
                filteredSongs = filterSongsByType(versionType);
                
                setTimeout(() => {
                    updateActiveFilterButton(versionType);
                    updateSidebarWithCounts();
                    
                    renderSongList();
                    renderCarousel();
                    
                    if (swiper) {
                        swiper.destroy(true, true);
                        initSwiper();
                    }
                    
                    setCorrectActiveState(songId, versionType);
                }, 50);
            }
        });
    });
    
    // Song item click handler
    songItem.addEventListener('click', (e) => {
        // Don't trigger if clicking on version buttons
        if (e.target.closest('.version-btn')) {
            return;
        }
        
        // Don't trigger if clicking on heart icon
        if (e.target.closest('.song-item-type i')) {
            return;
        }
        
        markUserInteraction();
        
        const songId = song.id;
        const currentType = song.currentType || song.availableTypes[0];
        
        console.log("Song item clicked - Search mode:", isSearchActive, "Song ID:", songId);
        
        lastClickedSongId = songId;
        lastActiveSongId = songId;
        lastActiveSongType = currentType;
        
        // FIX: Find the correct index in the ORIGINAL songs array
        const originalIndex = songs.findIndex(s => s.id === songId);
        if (originalIndex >= 0) {
            setActiveSong(originalIndex, false);
            
            // If in search mode, update the search results WITHOUT changing filter
            if (isSearchActive || isMobileSearchOpen) {
                console.log("Search active - updating UI for search results");
                
                setTimeout(() => {
                    // FIX: Force update of active state in search results
                    setCorrectActiveState(songId, currentType);
                    updateSongArtRotation();
                    
                    // Update swiper position
                    if (swiper && searchResults.length > 0) {
                        const searchResultIndex = searchResults.findIndex(s => s.id === songId);
                        if (searchResultIndex >= 0) {
                            setTimeout(() => {
                                swiper.slideToLoop(searchResultIndex);
                            }, 100);
                        }
                    }
                    
                    // Close mobile search after selecting a song
                    closeMobileSearch();
                    
                    // Re-render search results to show active state
                    if (isSearchActive && searchResults.length > 0) {
                        renderSearchResults(searchResults);
                    }
                }, 50);
            }
        }
    });
    
    return songItem;
}

// Render song list
function renderSongList() {
    songListContainer.innerHTML = '';
    
    // Apply search filter if active - use searchResults if available
    let songsToRender = filteredSongs;
    if (isSearchActive && currentSearchTerm && searchResults.length > 0) {
        // If we have search results, use them
        songsToRender = searchResults;
    } else if (isSearchActive && currentSearchTerm) {
        // Otherwise filter the current filteredSongs
        const searchLower = currentSearchTerm.toLowerCase();
        songsToRender = songsToRender.filter(song => 
            song.title.toLowerCase().includes(searchLower) ||
            song.artist.toLowerCase().includes(searchLower)
        );
    }
    
    if (songsToRender.length === 0 && currentFilterType === "favourite") {
        songListContainer.innerHTML = `
            <div class="no-songs-message" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                <i class="fas fa-heart" style="font-size: 48px; margin-bottom: 10px; color: #ff4757;"></i>
                <p>No favorite songs yet</p>
                <p style="font-size: 14px; margin-top: 10px;">Click the heart icon to add songs to favorites</p>
            </div>
        `;
        return;
    }
    
    if (songsToRender.length === 0 && currentMusicDirector) {
        songListContainer.innerHTML = `
            <div class="no-songs-message" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                <i class="fas fa-drum" style="font-size: 48px; margin-bottom: 10px; color: var(--primary-color);"></i>
                <p>No songs by ${currentMusicDirector}</p>
                <p style="font-size: 14px; margin-top: 10px;">Try another music director</p>
            </div>
        `;
        return;
    }
    
    if (songsToRender.length === 0) {
        songListContainer.innerHTML = `
            <div class="no-songs-message" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                <i class="${getSongTypeIcon(currentFilterType)}" style="font-size: 48px; margin-bottom: 10px;"></i>
                <p>No ${getTypeDisplayName(currentFilterType)} songs available</p>
                <p style="font-size: 14px; margin-top: 10px;">Try another version type</p>
            </div>
        `;
        return;
    }
    
    const fragment = document.createDocumentFragment();
    
    songsToRender.forEach((song, index) => {
        const songItem = createSongItem(song, index);
        fragment.appendChild(songItem);
    });
    
    songListContainer.appendChild(fragment);
    
    // FIX: Force update of active state after rendering
    if (lastActiveSongId) {
        const song = songs.find(s => s.id === lastActiveSongId);
        if (song && song.active) {
            setTimeout(() => {
                setCorrectActiveState(song.id, song.currentType);
                updateSongArtRotation();
            }, 100);
        }
    }
}

// ==================== FIXED: Load a song ====================
// ==================== LOADING POPUP ====================
let loadingPopupTimer = null;

function ensureLoadingPopup() {
    if (document.getElementById('loadingPopup')) return;

    const style = document.createElement('style');
    style.id = 'loadingPopupStyle';
    style.textContent = `
        .loading-popup {
            position: fixed;
            left: 50%;
            bottom: 150px;
            transform: translateX(-50%) translateY(20px);
            opacity: 0;
            pointer-events: none;
            transition: opacity .25s ease, transform .25s ease;
            z-index: 9999;
        }
        .loading-popup.active {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        .loading-popup-card {
            display: flex;
            align-items: center;
            gap: 14px;
            min-width: 220px;
            max-width: 86vw;
            padding: 14px 20px;
            border-radius: 16px;
            background: rgba(255, 255, 255, 0.96);
            color: #2a1b3d;
            box-shadow: 0 10px 30px rgba(74, 20, 140, 0.35);
            font-family: 'Poppins', sans-serif;
        }
        body.dark-mode .loading-popup-card {
            background: rgba(42, 27, 61, 0.96);
            color: #ffffff;
        }
        .loading-popup-spinner {
            flex-shrink: 0;
            width: 34px;
            height: 34px;
            border: 4px solid rgba(142, 36, 170, 0.22);
            border-top-color: #8e24aa;
            border-radius: 50%;
            animation: loadingPopupSpin .85s linear infinite;
        }
        .loading-popup-text { min-width: 0; }
        .loading-popup-title {
            font-size: 14px;
            font-weight: 600;
        }
        .loading-popup-sub {
            font-size: 12px;
            opacity: .75;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        @keyframes loadingPopupSpin {
            to { transform: rotate(360deg); }
        }
    `;
    document.head.appendChild(style);

    const el = document.createElement('div');
    el.id = 'loadingPopup';
    el.className = 'loading-popup';
    el.innerHTML = `
        <div class="loading-popup-card">
            <div class="loading-popup-spinner"></div>
            <div class="loading-popup-text">
                <div class="loading-popup-title">Loading song...</div>
                <div class="loading-popup-sub" id="loadingPopupSub"></div>
            </div>
        </div>
    `;
    document.body.appendChild(el);
}

function showLoadingPopup(subText) {
    ensureLoadingPopup();
    document.getElementById('loadingPopupSub').textContent = subText || '';
    document.getElementById('loadingPopup').classList.add('active');

    // Safety: never leave the popup stuck on screen
    clearTimeout(loadingPopupTimer);
    loadingPopupTimer = setTimeout(hideLoadingPopup, 20000);
}

function hideLoadingPopup() {
    clearTimeout(loadingPopupTimer);
    const el = document.getElementById('loadingPopup');
    if (el) el.classList.remove('active');
}

function loadSong(index, autoPlay = true) {
    // Every call gets a new id; only the latest request is allowed to update the UI
    const requestId = ++loadRequestId;
    
    console.log("loadSong called, index:", index, "Search active:", isSearchActive);
    
    // Check network before loading
    if (!isOnline) {
        showNetworkErrorModal();
        return;
    }
    
    audioLoading.classList.add('active');
    isAudioLoading = true;
    
    // FIX: Ensure currentSongIndex is updated
    currentSongIndex = index;
    const song = songs[index];
    
    // FIX: If song doesn't have currentType, set it
    if (!song.currentType) {
        const audioTypes = song.availableTypes.filter(type => 
            type !== "podcast" && getAudioForType(song, type)
        );
        song.currentType = audioTypes.length > 0 ? audioTypes[0] : "male";
    }
    
    const currentType = song.currentType;
    
    lastClickedSongId = song.id;
    lastActiveSongId = song.id;
    lastActiveSongType = currentType;
    
    // Set this song as active in the songs array
    songs.forEach((s, i) => {
        s.active = (i === index);
    });
    
    // FIX: Ensure correct active state is set - THIS IS CRITICAL
    setCorrectActiveState(song.id, currentType);
    
    // Get versioned title and clean artist
    const displayTitle = getTitleForType(song, currentType);
    const cleanArtist = getArtistForType(song, currentType);
    
    // Update all displays with innerHTML for version suffixes
    songTitleDisplay.innerHTML = displayTitle;
    songArtistDisplay.textContent = cleanArtist;
    mobileSongTitle.innerHTML = displayTitle;
    mobileSongArtist.textContent = cleanArtist;
    lyricsPlayerTitle.innerHTML = `${displayTitle} - ${cleanArtist}`;
    updateLyricsPoster(song);
    
    // Update lyrics header - IMPORTANT FOR LYRIC BUTTON
    lyricsSongTitle.innerHTML = displayTitle;
    lyricsSongArtist.textContent = cleanArtist;
    
    // Update lyrics for current song - FIX FOR LYRIC BUTTON ISSUE
    loadLyrics(song.lyrics, displayTitle, cleanArtist);
    
    if (swiper) {
        // Find the slide index in the current view (could be filtered or search results)
        let slideIndex = 0;
        if (isSearchActive) {
            slideIndex = searchResults.findIndex(s => s.id === song.id);
        } else {
            slideIndex = filteredSongs.findIndex(s => s.id === song.id);
        }
        
        if (slideIndex >= 0) {
            setTimeout(() => {
                swiper.slideToLoop(slideIndex);
            }, 10);
        }
    }
    
    if (isAudioType(currentType)) {
        const audioPath = getAudioForType(song, currentType);
        
        if (audioPath) {
            console.log("Loading audio from:", audioPath);
            showLoadingPopup(cleanArtist);
            
            // Stop current audio (a new song does not resume the old one)
            playbackWanted = false;
            audioPlayer.pause();
            audioPlayer.currentTime = 0;
            isPlaying = false;
            updatePlayButtons();
            
            // Reset progress
            progress.style.width = "0%";
            lyricsProgress.style.width = "0%";
            mobileProgress.style.width = "0%";
            currentTimeEl.textContent = "0:00";
            lyricsCurrentTime.textContent = "0:00";
            mobileCurrentTime.textContent = "0:00";
            
            // Clear any existing event listeners
            audioPlayer.oncanplay = null;
            audioPlayer.oncanplaythrough = null;
            audioPlayer.onerror = null;
            audioPlayer.onloadeddata = null;
            audioPlayer.onloadedmetadata = null;
            
            // Set up new audio source
            audioPlayer.src = audioPath;
            
            // Load the audio
            const playAudioAfterLoad = () => {
                if (requestId !== loadRequestId) return; // a newer song was requested
                hideLoadingPopup();
                console.log("Audio loaded successfully, readyState:", audioPlayer.readyState);
                audioLoading.classList.remove('active');
                audioLoading.textContent = "";
                isAudioLoading = false;
                
                let versionName = "";
                if (currentType === "male") versionName = "Male";
                else if (currentType === "female") versionName = "Female";
                else if (currentType === "duet") versionName = "Duet";
                else if (currentType === "song") versionName = "Original";
                else if (currentType === "favourite") versionName = "Favourite";
                else versionName = currentType.charAt(0).toUpperCase() + currentType.slice(1);
                
                // Don't show version loaded notification when in list mode or music director mode
                if (currentFilterType !== "list" && !currentMusicDirector) {
                    showNotification(`${versionName} version loaded`, 2000);
                }
                
                // Auto play if enabled
                const shouldAutoPlay = autoPlay && isAutoPlayEnabled;
                if (shouldAutoPlay) {
                    console.log("Auto-playing audio...");
                    setTimeout(() => {
                        playAudio();
                    }, 300);
                }
            };
            
            // Handle successful load
            audioPlayer.onloadeddata = playAudioAfterLoad;
            audioPlayer.oncanplay = playAudioAfterLoad;
            
            // Handle errors
            audioPlayer.onerror = (e) => {
                if (requestId !== loadRequestId) return; // stale load, ignore

                console.error("Audio loading error:", e, audioPlayer.error);


                // Network drop while playing (common in sleep mode): reconnect and resume
                if (navigator.onLine && audioPlayer.error && audioPlayer.error.code === 2 && playbackWanted && mediaRecoveryCount < 60) {
                    mediaRecoveryCount++;
                    const resumeAt = audioPlayer.currentTime || 0;
                    const resumeSrc = audioPlayer.src;
                    console.log("Network drop during playback, reconnecting at", resumeAt);
                    setTimeout(() => {
                        audioPlayer.onloadeddata = null;
                        audioPlayer.oncanplay = () => {
                            audioPlayer.oncanplay = null;
                            try { audioPlayer.currentTime = resumeAt; } catch (err) {}
                            audioPlayer.play().catch(err => console.log("Resume play failed:", err));
                        };
                        audioPlayer.src = resumeSrc;
                        audioPlayer.load();
                    }, 1000);
                    return;
                }
                
                let versionName = "";
                if (currentType === "male") versionName = "Male";
                else if (currentType === "female") versionName = "Female";
                else if (currentType === "duet") versionName = "Duet";
                else if (currentType === "song") versionName = "Original";
                else if (currentType === "favourite") versionName = "Favourite";
                else versionName = currentType.charAt(0).toUpperCase() + currentType.slice(1);
                
                let errorMessage = `Cannot load ${versionName} version`;
                
                if (audioPlayer.error) {
                    switch(audioPlayer.error.code) {
                        case 1:
                            errorMessage = "Audio aborted (user cancelled)";
                            break;
                        case 2:
                            errorMessage = `Network error loading ${versionName} version`;
                            break;
                        case 3:
                            errorMessage = `Decoding error in ${versionName} audio`;
                            break;
                        case 4:
                            errorMessage = `${versionName} version not supported`;
                            break;
                        default:
                            errorMessage = `Error code ${audioPlayer.error.code}: ${audioPlayer.error.message}`;
                    }
                }
                
                // Check if it's a network error
                if (errorMessage.includes("Network") || errorMessage.includes("network")) {
                    showNetworkErrorModal();
                }
                
                hideLoadingPopup();
                audioLoading.textContent = errorMessage;
                audioPlayer.src = "";
                isPlaying = false;
                updatePlayButtons();
                isAudioLoading = false;
                
                setTimeout(() => {
                    audioLoading.classList.remove('active');
                    audioLoading.textContent = "";
                }, 3000);
                
                showNotification(errorMessage, 3000);
            };
            
            // Load the audio
            audioPlayer.load();
            
        } else {
            // No audio available
            let versionName = "";
            if (currentType === "male") versionName = "Male";
            else if (currentType === "female") versionName = "Female";
            else if (currentType === "duet") versionName = "Duet";
            else if (currentType === "song") versionName = "Original";
            else if (currentType === "favourite") versionName = "Favourite";
            else versionName = currentType.charAt(0).toUpperCase() + currentType.slice(1);
            
            hideLoadingPopup();
            audioLoading.textContent = `${versionName} version not available`;
            audioPlayer.src = "";
            isPlaying = false;
            updatePlayButtons();
            isAudioLoading = false;
            
            setTimeout(() => {
                audioLoading.classList.remove('active');
                audioLoading.textContent = "";
            }, 2000);
            
            showNotification(`${versionName} version not available`, 2000);
        }
    } else {
        // Non-audio type (lyrics, favorites)
        let loadingText = "";
        if (currentType === "favourite") {
            loadingText = "Favorite song";
            showNotification("Favourite version loaded", 2000);
        } else {
            loadingText = "Showing lyrics only";
        }
        
        hideLoadingPopup();
        audioLoading.textContent = loadingText;
        audioPlayer.src = "";
        isPlaying = false;
        updatePlayButtons();
        isAudioLoading = false;
        
        setTimeout(() => {
            audioLoading.classList.remove('active');
            audioLoading.textContent = "";
        }, 1000);
    }
}

// ==================== FIXED: Set active song ====================
function setActiveSong(index, allowAutoPlay = true) {
    if (index < 0 || index >= songs.length) {
        console.error("Invalid index in setActiveSong:", index);
        return;
    }
    
    console.log("setActiveSong called with index:", index, "Song:", songs[index].title, "Search active:", isSearchActive);
    
    currentSongIndex = index;
    const song = songs[index];
    // Selecting a song always picks its first audio version (male > female > duet > song)
    const currentType = getDefaultVersion(song) || song.currentType || song.availableTypes[0];
    song.currentType = currentType;
    setPlayButtonForType(currentType);
    
    // Update last clicked IDs
    lastClickedSongId = songs[index].id;
    lastClickedTrackId = songs[index].trackId;
    lastActiveSongId = songs[index].id;
    lastActiveSongType = currentType;

    // Button enabling is handled by setPlayButtonForType()
    
    // First, deactivate ALL other songs
    songs.forEach((s, i) => {
        s.active = (i === index);
    });
    
    // Update UI with correct active state - IMPORTANT: Do this BEFORE loadSong
    setCorrectActiveState(song.id, currentType);
    
    // FIX: Ensure the song has the correct currentType
    if (song.currentType !== currentType) {
        song.currentType = currentType;
    }
    
    // Load the song with auto-play
    // Load the track; start playing only if allowed AND not in search mode.
    // Search selections wait for the user to press Play.
    loadSong(index, allowAutoPlay && isAutoPlayEnabled && !isSearchActive);
    
    // FIX: Update search results UI if in search mode
    if (isSearchActive && searchResults.length > 0) {
        console.log("Search is active, updating UI for search results");
        
        // Update the search results immediately
        setTimeout(() => {
            // FIX: Re-render search results with correct active state
            renderSearchResults(searchResults);
            updateSongArtRotation(); // Force update rotation
            
            // Also update carousel if in search mode
            if (swiper) {
                const searchResultIndex = searchResults.findIndex(s => s.id === song.id);
                if (searchResultIndex >= 0) {
                    setTimeout(() => {
                        swiper.slideToLoop(searchResultIndex);
                    }, 100);
                }
            }
        }, 100);
    }
}

// Load lyrics from file - FIXED: Properly load lyrics for current song
async function loadLyrics(lyricsFile, songTitle, songArtist) {
    try {
        // Set title and artist in lyrics header
        lyricsSongTitle.innerHTML = songTitle;
        lyricsSongArtist.textContent = songArtist;
        
        // Set loading text for lyrics content
        lyricsText.textContent = "Loading lyrics...";
        
        if (!lyricsFile || lyricsFile.trim() === '') {
            lyricsText.textContent = "No lyrics available for this song.";
            return;
        }
    
        // Check network before loading lyrics
        if (!isOnline) {
            showNetworkErrorModal();
            lyricsText.textContent = "No internet connection. Cannot load lyrics.";
            return;
        }
        
        const response = await fetch(lyricsFile);
        if (response.ok) {
            const lyricsContent = await response.text();
            // Only show the lyrics text, NOT the title and artist (they're in the header)
            renderLyrics(lyricsContent);
        } else {
            lyricsText.textContent = "Lyrics file not found.";
        }
    } catch (error) {
        // Check if it's a network error
        if (error.message.includes("network") || error.message.includes("Network")) {
            showNetworkErrorModal();
        }
        lyricsText.textContent = "Error loading lyrics.";
    }
}

// Helper function to get the correct active song
function getActiveSong() {
    // First, check if any song is marked as active in the songs array
    let activeSong = null;
    let activeIndex = -1;
    
    songs.forEach((song, index) => {
        if (song.active) {
            activeSong = song;
            activeIndex = index;
        }
    });
    
    // If no song is active, try to use currentSongIndex
    if (!activeSong && currentSongIndex >= 0 && currentSongIndex < songs.length) {
        activeSong = songs[currentSongIndex];
        activeIndex = currentSongIndex;
    }
    
    // If still no song, try lastActiveSongId
    if (!activeSong && lastActiveSongId) {
        const index = songs.findIndex(s => s.id === lastActiveSongId);
        if (index >= 0) {
            activeSong = songs[index];
            activeIndex = index;
        }
    }
    
    return { song: activeSong, index: activeIndex };
}

// Apply filter
function applyFilter(type) {
    console.log("applyFilter called - type:", type, "Search active:", isSearchActive);
    
    // Clear music director filter when switching to other filters
    if (type !== "music" && currentMusicDirector) {
        currentMusicDirector = null;
        musicDirectorSongs = [];
    }
    
    // Clear search when changing filter type
    clearSearch();
    
    // Check network if loading audio files
    if (type !== "list" && type !== "favourite" && type !== "about" && type !== "music" && !isOnline) {
        showNetworkErrorModal();
        return;
    }

    // Enable bottom play button only for male/female/duet/song
    // (Music Director button only opens the modal, so it must not change the play state)
    if (type !== "music") {
        setPlayButtonForType(type);
    }
    
    // Show appropriate notification based on filter type
    if (type === "male") {
        showNotification("Male version loaded", 2000);
    } else if (type === "female") {
        showNotification("Female version loaded", 2000);
    } else if (type === "duet") {
        showNotification("Duet version loaded", 2000);
    } else if (type === "song") {
        showNotification("Original version loaded", 2000);
    } else if (type === "favourite") {
        showNotification("Favourite version loaded", 2000);
    } else if (type === "podcast") {
        showNotification("Showing lyrics", 2000);
    } else if (type === "list") {
        showNotification("Song List Loaded", 2000);
    } else if (type === "music") {
        // Open music director modal - no notification here
        openMusicDirectorModal();
        return;
    }
    
    if (type === "podcast") {
        currentFilterType = "list";
        filteredSongs = songs.filter(song => song.availableTypes.includes("podcast"));
    } else if (type === "favourite") {
        currentFilterType = "favourite";
        filteredSongs = filterSongsByType("favourite");
    } else if (type === "about") {
        // These are handled separately in sidebar menu
        return;
    } else if (type === "music") {
        // Handled above
        return;
    } else {
        currentFilterType = type;
        filteredSongs = filterSongsByType(type);
    }
    
    updateActiveFilterButton(type);
    
    if (filteredSongs.length === 0) {
        let message = "";
        if (type === "favourite") {
            message = `
                <div class="no-songs-message" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    <i class="fas fa-heart" style="font-size: 48px; margin-bottom: 10px; color: #ff4757;"></i>
                    <p>No favorite songs yet</p>
                    <p style="font-size: 14px; margin-top: 10px;">Click the heart icon to add songs to favorites</p>
                </div>
            `;
        } else {
            message = `
                <div class="no-songs-message" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    <i class="${getSongTypeIcon(type)}" style="font-size: 48px; margin-bottom: 10px;"></i>
                    <p>No ${getTypeDisplayName(type)} songs available</p>
                    <p style="font-size: 14px; margin-top: 10px;">Try another version type</p>
                </div>
            `;
        }
        
        songListContainer.innerHTML = message;
        
        carouselContainer.innerHTML = '';
        pauseAudio();
        
        songTitleDisplay.textContent = "Select a song";
        songArtistDisplay.textContent = "";
        hasSelectedSong = false;
        updateMobilePlayState();
        mobileSongTitle.textContent = "Select a song";
        mobileSongArtist.textContent = "";
        lyricsPlayerTitle.textContent = "Select a song";
        
        // Update lyrics header
        lyricsSongTitle.textContent = "Select a song";
        lyricsSongArtist.textContent = "";
        
        return;
    }
    
    // Set current type for all songs in filtered list
    if (type !== "podcast" && type !== "favourite" && type !== "list" && type !== "music") {
        filteredSongs.forEach(song => {
            // Only set currentType if the song has this audio type
            if (song.availableTypes.includes(type) && getAudioForType(song, type)) {
                song.currentType = type;
            }
        });
    }
    
    // Re-render the UI
    setTimeout(() => {
        renderSongList();
        renderCarousel();
        
        if (swiper) {
            swiper.destroy(true, true);
            initSwiper();
        }
        
        // Find which song should be active
        let songToActivate = null;
        
        // Priority 1: Check if last active song exists in the new filtered list
        if (lastActiveSongId) {
            const lastSong = filteredSongs.find(song => song.id === lastActiveSongId);
            if (lastSong) {
                songToActivate = lastSong;
            }
        }
        
        // Priority 2: Check if last clicked song exists in the new filtered list
        if (!songToActivate && lastClickedSongId) {
            const lastSong = filteredSongs.find(song => song.id === lastClickedSongId);
            if (lastSong) {
                songToActivate = lastSong;
            }
        }
        
        // Priority 3: Check if current song exists in the new filtered list
        if (!songToActivate && songs[currentSongIndex]) {
            const currentSong = songs[currentSongIndex];
            const existsInFiltered = filteredSongs.find(song => song.id === currentSong.id);
            if (existsInFiltered) {
                songToActivate = existsInFiltered;
            }
        }
        
        // Priority 4: Use the first song in the filtered list
        if (!songToActivate && filteredSongs.length > 0) {
            songToActivate = filteredSongs[0];
        }
        
        // Activate the found song
        if (songToActivate) {
            const originalIndex = songs.findIndex(s => s.id === songToActivate.id);
            if (originalIndex >= 0) {
                currentSongIndex = originalIndex;
                
                // Update the song's current type to match the filter (only if it has this type)
                if (type !== "podcast" && type !== "favourite" && type !== "list" && type !== "music") {
                    if (songs[originalIndex].availableTypes.includes(type) && 
                        getAudioForType(songs[originalIndex], type)) {
                        songs[originalIndex].currentType = type;
                    }
                }
                
                // Set active state in songs array
                songs.forEach(song => {
                    song.active = (song.id === songToActivate.id);
                });
                
                // Update last active song info
                lastActiveSongId = songToActivate.id;
                lastActiveSongType = songs[originalIndex].currentType || type;
                
                // Update UI for the active song
                updateSelectedSongUI(songToActivate.id, songs[originalIndex].currentType || type);
                
                // When switching to "list" mode, don't auto-play the song
                if (type === "list") {
                    console.log("List mode - skipping audio load");
                    
                    const song = songs[originalIndex];
                    const displayTitle = getTitleForType(song, songs[originalIndex].currentType);
                    const cleanArtist = getArtistForType(song, songs[originalIndex].currentType);
                    
                    // Update all displays
                    songTitleDisplay.innerHTML = displayTitle;
                    songArtistDisplay.textContent = cleanArtist;
                    mobileSongTitle.innerHTML = displayTitle;
                    mobileSongArtist.textContent = cleanArtist;
                    lyricsPlayerTitle.innerHTML = `${displayTitle} - ${cleanArtist}`;
                    updateLyricsPoster(song);
                    
                    // Update lyrics header
                    lyricsSongTitle.innerHTML = displayTitle;
                    lyricsSongArtist.textContent = cleanArtist;
                    
                    loadLyrics(song.lyrics, displayTitle, cleanArtist);
                } else {
                    loadSong(originalIndex, isAutoPlayEnabled);
                }
                
                // Update swiper to show correct slide
                if (swiper) {
                    const filteredIndex = filteredSongs.findIndex(s => s.id === songToActivate.id);
                    if (filteredIndex >= 0) {
                        setTimeout(() => {
                            swiper.slideToLoop(filteredIndex);
                        }, 100);
                    }
                }
            }
        }
        
        // Ensure single active song
        ensureSingleActiveSong();
        
    }, 50);
    
    updateSidebarWithCounts();
}

// Toggle play/pause
function togglePlayPause() {
    markUserInteraction();
    
    if (!audioPlayer.src || audioPlayer.src === "") {
        loadSong(currentSongIndex, true);
        return;
    }
    
    if (audioPlayer.error) {
        loadSong(currentSongIndex, true);
        return;
    }
    
    if (isPlaying) {
        pauseAudio();
    } else {
        playAudio();
    }
}

// Enable the bottom play button only when a song is selected
function updateMobilePlayState() {
    if (mobilePlayBtn) {
        // Enabled when a song is selected OR audio is actually playing
        const audioActive = isPlaying || (!audioPlayer.paused && !audioPlayer.ended);
        mobilePlayBtn.disabled = !(hasSelectedSong || audioActive);
    }
}

// Enable the bottom play button only for male/female/duet/song versions
function setPlayButtonForType(type) {
    hasSelectedSong = AUDIO_TYPES.includes(type);
    updateMobilePlayState();
}

// Update play button icons and rotation
function updatePlayButtons() {
    if (isPlaying) {
        mobilePlayIcon.className = 'fas fa-pause';
        lyricsPlayIcon.className = 'fas fa-pause';
    } else {
        mobilePlayIcon.className = 'fas fa-play';
        lyricsPlayIcon.className = 'fas fa-play';
    }
    
    // Keep the bottom play button enabled while audio is playing
    updateMobilePlayState();

    // Update rotation animation for active song in song list
    updateSongArtRotation();
}

// Start updating progress
function startProgressUpdate() {
    stopProgressUpdate();
    updateProgress();
    updateInterval = setInterval(updateProgress, 1000);
}

// Stop updating progress
function stopProgressUpdate() {
    if (updateInterval) {
        clearInterval(updateInterval);
        updateInterval = null;
    }
}

// Update progress display
function updateProgress() {
    if (!isNaN(audioPlayer.duration) && isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
        const currentTime = audioPlayer.currentTime;
        const duration = audioPlayer.duration;
        
        currentTimeEl.textContent = formatTime(currentTime);
        lyricsCurrentTime.textContent = formatTime(currentTime);
        mobileCurrentTime.textContent = formatTime(currentTime);
        
        totalTimeEl.textContent = formatTime(duration);
        lyricsTotalTime.textContent = formatTime(duration);
        mobileTotalTime.textContent = formatTime(duration);
        
        const progressPercent = (currentTime / duration) * 100;
        
        progress.style.width = `${progressPercent}%`;
        lyricsProgress.style.width = `${progressPercent}%`;
        mobileProgress.style.width = `${progressPercent}%`;
        
        requestAnimationFrame(() => {
            progress.style.transform = `translateZ(0)`;
            lyricsProgress.style.transform = `translateZ(0)`;
            mobileProgress.style.transform = `translateZ(0)`;
        });
    } else {
        if (audioPlayer.readyState >= 1) {
            currentTimeEl.textContent = formatTime(audioPlayer.currentTime);
            lyricsCurrentTime.textContent = formatTime(audioPlayer.currentTime);
            mobileCurrentTime.textContent = formatTime(audioPlayer.currentTime);
        }
    }
}

// Format time as mm:ss
function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Play next song - FIXED for search context
function playNextSong() {
    markUserInteraction();
    
    // FIX: Get the correct song list based on search context
    let songsToUse = filteredSongs;
    
    if (isSearchActive && searchResults.length > 0) {
        songsToUse = searchResults;
        console.log("Search mode: Using search results for next song");
    }
    
    if (songsToUse.length > 0) {
        const currentSong = songs[currentSongIndex];
        const currentSongIndexInList = songsToUse.findIndex(s => s.id === currentSong.id);
        
        if (currentSongIndexInList >= 0) {
            const nextIndexInList = (currentSongIndexInList + 1) % songsToUse.length;
            const nextSong = songsToUse[nextIndexInList];
            const originalIndex = songs.findIndex(s => s.id === nextSong.id);
            
            if (originalIndex >= 0) {
                setActiveSong(originalIndex);
                
                // Update swiper position
                if (swiper) {
                    setTimeout(() => {
                        if (isSearchActive && searchResults.length > 0) {
                            swiper.slideToLoop(nextIndexInList);
                        } else {
                            const filteredIndex = filteredSongs.findIndex(s => s.id === nextSong.id);
                            if (filteredIndex >= 0) {
                                swiper.slideToLoop(filteredIndex);
                            }
                        }
                    }, 100);
                }
            }
        }
    }
}

// Play previous song - FIXED for search context
function playPrevSong() {
    markUserInteraction();
    
    // FIX: Get the correct song list based on search context
    let songsToUse = filteredSongs;
    
    if (isSearchActive && searchResults.length > 0) {
        songsToUse = searchResults;
        console.log("Search mode: Using search results for previous song");
    }
    
    if (songsToUse.length > 0) {
        const currentSong = songs[currentSongIndex];
        const currentSongIndexInList = songsToUse.findIndex(s => s.id === currentSong.id);
        
        if (currentSongIndexInList >= 0) {
            const prevIndexInList = (currentSongIndexInList - 1 + songsToUse.length) % songsToUse.length;
            const prevSong = songsToUse[prevIndexInList];
            const originalIndex = songs.findIndex(s => s.id === prevSong.id);
            
            if (originalIndex >= 0) {
                setActiveSong(originalIndex);
                
                // Update swiper position
                if (swiper) {
                    setTimeout(() => {
                        if (isSearchActive && searchResults.length > 0) {
                            swiper.slideToLoop(prevIndexInList);
                        } else {
                            const filteredIndex = filteredSongs.findIndex(s => s.id === prevSong.id);
                            if (filteredIndex >= 0) {
                                swiper.slideToLoop(filteredIndex);
                            }
                        }
                    }, 100);
                }
            }
        }
    }
}

// Show temporary notification
function showNotification(message, duration = 3000) {
    const existing = document.getElementById('audio-notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.id = 'audio-notification';
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--card-bg);
        color: var(--text-color);
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 1000;
        font-size: 14px;
        border-left: 4px solid var(--primary-color);
        animation: slideIn 0.3s ease;
        max-width: 300px;
        word-wrap: break-word;
    `;
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, duration);
}

// Set up audio event listeners
function setupAudioEvents() {
    audioPlayer.addEventListener('loadedmetadata', () => {
        if (!isNaN(audioPlayer.duration)) {
            totalTimeEl.textContent = formatTime(audioPlayer.duration);
            lyricsTotalTime.textContent = formatTime(audioPlayer.duration);
            mobileTotalTime.textContent = formatTime(audioPlayer.duration);
        }
    });
    
    audioPlayer.addEventListener('playing', () => {
        audioLoading.classList.remove('active');
        audioLoading.textContent = "";
        isPlaying = true;
        updateSongArtRotation();
        
        console.log("✅ Audio started playing");
        
        // Request wake lock when audio starts playing
        if (window.requestWakeLockOnPlay) {
            window.requestWakeLockOnPlay();
        }

        updateMediaSessionInfo();
    });
    
    audioPlayer.addEventListener('pause', () => {
        // A pause the browser did on its own (screen off / background), not the user
        const involuntary = !userRequestedPause && playbackWanted && !audioPlayer.ended;

        isPlaying = false;
        updateSongArtRotation();
        updatePlayButtons();
        console.log("⏸️ Audio paused");

        if ('mediaSession' in navigator) {
            navigator.mediaSession.playbackState = 'paused';
        }

        if (involuntary) {
            console.log("🔁 Involuntary pause, trying to resume");
            scheduleBackgroundResume(1);
        }

        // Release wake lock when audio pauses
        if (window.releaseWakeLockOnPause) {
            window.releaseWakeLockOnPause();
        }
    });
    
    audioPlayer.addEventListener('ended', () => {
        isPlaying = false;
        playbackWanted = false;
        updatePlayButtons();
        stopProgressUpdate();
        
        console.log("⏹️ Audio ended");
        
        if (isAutoPlayEnabled) {
            setTimeout(() => {
                // FIX: Get the correct song list based on search context
                let songsToUse = filteredSongs;
                
                if (isSearchActive && searchResults.length > 0) {
                    songsToUse = searchResults;
                    console.log("Using search results for next song");
                }
                
                if (songsToUse.length > 0) {
                    const currentSong = songs[currentSongIndex];
                    
                    // Find current song index in the correct list
                    let currentSongIndexInList = songsToUse.findIndex(s => s.id === currentSong.id);
                    
                    if (currentSongIndexInList >= 0) {
                        // Calculate next song index
                        const nextIndexInList = (currentSongIndexInList + 1) % songsToUse.length;
                        const nextSong = songsToUse[nextIndexInList];
                        
                        // Find original index
                        const originalIndex = songs.findIndex(s => s.id === nextSong.id);
                        
                        if (originalIndex >= 0) {
                            setActiveSong(originalIndex);
                            
                            // FIX: Update swiper for search results if needed
                            if (swiper) {
                                setTimeout(() => {
                                    if (isSearchActive && searchResults.length > 0) {
                                        swiper.slideToLoop(nextIndexInList);
                                    } else {
                                        // Use the filtered list index
                                        const filteredIndex = filteredSongs.findIndex(s => s.id === nextSong.id);
                                        if (filteredIndex >= 0) {
                                            swiper.slideToLoop(filteredIndex);
                                        }
                                    }
                                    
                                    // Update carousel
                                    updateCarouselActiveState();
                                }, 300);
                            }
                        }
                    }
                }
            }, 1000);
        }
    });
    
    audioPlayer.addEventListener('timeupdate', () => {
        if (isPlaying) {
            updateProgress();
        }
    });
    
    audioPlayer.addEventListener('error', (e) => {
        const currentSong = songs[currentSongIndex];
        const currentType = currentSong.currentType || currentFilterType;
        
        let versionName = "";
        if (currentType === "male") versionName = "Male";
        else if (currentType === "female") versionName = "Female";
        else if (currentType === "duet") versionName = "Duet";
        else if (currentType === "song") versionName = "Original";
        else if (currentType === "favourite") versionName = "Favourite";
        else versionName = currentType.charAt(0).toUpperCase() + currentType.slice(1);
        
        let errorMsg = `Error loading ${versionName} version`;
        if (audioPlayer.error) {
            switch(audioPlayer.error.code) {
                case 1: errorMsg = "Audio aborted"; break;
                case 2: errorMsg = "Network error"; break;
                case 3: errorMsg = "Decoding error"; break;
                case 4: errorMsg = "Format not supported"; break;
            }
        }
        
        if (errorMsg.includes("Network")) {
            showNetworkErrorModal();
        }
        
        audioLoading.textContent = errorMsg;
        isPlaying = false;
        updatePlayButtons();
        
        setTimeout(() => {
            audioLoading.classList.remove('active');
            audioLoading.textContent = "";
        }, 3000);
        
        showNotification(errorMsg, 3000);
    });
}

// Handle search function
function handleSearch(e) {
    markUserInteraction();
    const searchTerm = e.target.value.toLowerCase();
    currentSearchTerm = searchTerm;
    
    // Update search active state
    isSearchActive = searchTerm.length > 0;
    
    console.log("Search term:", searchTerm, "Search active:", isSearchActive, "Mobile search open:", isMobileSearchOpen);
    
    // Save original filtered songs before search
    if (isSearchActive && originalFilteredSongsBeforeSearch.length === 0) {
        originalFilteredSongsBeforeSearch = [...filteredSongs];
    }
    
    // If there's a search term, apply search filter
    if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        
        // Filter ALL SONGS for search, not just current filteredSongs
        searchResults = songs.filter(song => 
            song.title.toLowerCase().includes(searchLower) ||
            (song.artist && song.artist.toLowerCase().includes(searchLower))
        );
        
        console.log("Search results found:", searchResults.length);
        
        // Show search results in song list
        renderSearchResults(searchResults);
        
        // Update carousel with search results
        if (searchResults.length > 0) {
            renderCarouselForSearch(searchResults);
        } else {
            carouselContainer.innerHTML = `
                <div class="no-songs-message" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    <i class="fas fa-search" style="font-size: 48px; margin-bottom: 10px;"></i>
                    <p>No songs found for "${searchTerm}"</p>
                </div>
            `;
        }
        
        // Update notification
        if (searchResults.length > 0) {
            showNotification(`Found ${searchResults.length} songs`, 2000);
        }
        
        // Keep the current filter button active
        updateActiveFilterButton(currentFilterType);
    } else {
        // Clear search - restore original filter
        clearSearch();
        
        console.log("Search cleared, restoring original filter");
        
        // Restore original filtered songs
        renderSongList();
        renderCarousel();
        if (swiper) {
            swiper.destroy(true, true);
            initSwiper();
        }
        
        // Restore the active filter button
        updateActiveFilterButton(currentFilterType);
        
        // Close mobile search if it's open
        if (isMobileSearchOpen) {
            closeMobileSearch();
        }
    }
    
    // Update clear button visibility
    updateSearchClearButtons();
    
    // Force update of active state after search
    if (lastActiveSongId) {
        const song = songs.find(s => s.id === lastActiveSongId);
        if (song) {
            setTimeout(() => {
                setCorrectActiveState(song.id, song.currentType);
                updateSongArtRotation();
            }, 100);
        }
    }
}

// Update search display without clearing results
function updateSearchDisplay() {
    if (isSearchActive && searchResults.length > 0) {
        // Re-render search results to show updated active state
        renderSearchResults(searchResults);
        
        // Update carousel
        renderCarouselForSearch(searchResults);
        
        console.log("Updated search display with", searchResults.length, "results");
    }
}

// ==================== FIXED: Render search results ====================
function renderSearchResults(searchResults) {
    songListContainer.innerHTML = '';
    
    if (searchResults.length === 0) {
        songListContainer.innerHTML = `
            <div class="no-songs-message" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                <i class="fas fa-search" style="font-size: 48px; margin-bottom: 10px;"></i>
                <p>No songs found for "${currentSearchTerm}"</p>
            </div>
        `;
        return;
    }
    
    const fragment = document.createDocumentFragment();
    
    searchResults.forEach((song, index) => {
        const songItem = createSongItem(song, index);
        fragment.appendChild(songItem);
    });
    
    songListContainer.appendChild(fragment);
    
    // FIX: Force update of active state after rendering search results
    if (lastActiveSongId) {
        const activeSong = songs.find(s => s.id === lastActiveSongId);
        if (activeSong && activeSong.active) {
            setTimeout(() => {
                setCorrectActiveState(activeSong.id, activeSong.currentType);
                updateSongArtRotation();
            }, 100);
        }
    }
}

// Render carousel for search results
function renderCarouselForSearch(songsToShow) {
    carouselContainer.innerHTML = '';
    
    songsToShow.forEach((song, index) => {
        const slide = document.createElement('div');
        const isActive = songs.find(s => s.id === song.id)?.active || false;
        slide.className = `swiper-slide ${isActive ? 'active' : ''}`;
        slide.dataset.index = index;
        slide.dataset.id = song.id;
        
        const currentType = song.currentType || currentFilterType;
        const displayTitle = getTitleForType(song, currentType, "carousel");
        const cleanArtist = getArtistForType(song, currentType);
        
        slide.innerHTML = `
            <div class="carousel-slide">
                <img src="${song.image}" alt="${song.title}" onerror="this.src='images/defaultphoto.jpg'">
                <div class="carousel-info">
                    <h4 class="carousel-title">${displayTitle}</h4>
                    <p class="carousel-artist">${cleanArtist}</p>
                    ${buildCarouselVersionBar(song)}
                </div>
            </div>
        `;
        
        slide.addEventListener('click', () => {
            markUserInteraction();
            closeMobileSearchOnSongSelect();
            
            lastClickedSongId = song.id;
            lastClickedTrackId = song.trackId;
            lastActiveSongId = song.id;
            lastActiveSongType = currentType;
            
            // FIX: Find the correct index in the ORIGINAL songs array
            const originalIndex = songs.findIndex(s => s.id === song.id);
            if (originalIndex >= 0) {
                setActiveSong(originalIndex, false);
            }
        });
        
        carouselContainer.appendChild(slide);
    });
    
    // Reinitialize swiper with search results
    if (swiper) {
        swiper.destroy(true, true);
        initSwiper();
    }
}

// Setup sidebar menu
function setupSidebarMenu() {
    document.querySelectorAll('.menu li[data-type]').forEach(item => {
        item.addEventListener('click', async () => {
            markUserInteraction();
            const type = item.dataset.type;
            
            if (type === "podcast") {
                const currentSong = songs[currentSongIndex];
                const displayTitle = getTitleForType(currentSong, currentSong.currentType);
                const cleanArtist = getArtistForType(currentSong, currentSong.currentType);
                await loadLyrics(currentSong.lyrics, displayTitle, cleanArtist);
                lyricsModal.classList.add('active');
            } else if (type === "about") {
                // Show About modal
                const aboutModal = document.getElementById('aboutModal');
                if (aboutModal) {
                    aboutModal.classList.add('active');
                }
                toggleSidebar();
                return;
            } else if (type === "developed") {
                showNotification("Designed & Developed by Chillax Technologies", 3000);
                toggleSidebar();
                return;
            } else if (type === "settings") {
                showNotification("Settings will be available soon", 2000);
                toggleSidebar();
                return;
            } else {
                // Clear search when changing filter via sidebar
                clearSearch();
                applyFilter(type);
            }
            
            toggleSidebar();
        });
    });
}

// Setup music director events
function setupMusicDirectorEvents() {
    // Add click event to sidebar music item
    const sidebarMusicItem = document.querySelector('.menu li[data-type="music"]');
    if (sidebarMusicItem) {
        sidebarMusicItem.addEventListener('click', (e) => {
            markUserInteraction();
            e.stopPropagation();
            openMusicDirectorModal();
            toggleSidebar();
        });
    }
    
    // Add click event to player controls music button
    const playerMusicButton = document.querySelector('.control-btn[data-type="music"]');
    if (playerMusicButton) {
        playerMusicButton.addEventListener('click', (e) => {
            markUserInteraction();
            e.stopPropagation();
            openMusicDirectorModal();
        });
    }
    
    // Close music director modal
    if (closeMusicDirector) {
        closeMusicDirector.addEventListener('click', closeMusicDirectorModal);
    }
    
    // Close modal when clicking outside
    if (musicDirectorModal) {
        musicDirectorModal.addEventListener('click', (e) => {
            if (e.target === musicDirectorModal) {
                closeMusicDirectorModal();
            }
        });
    }
}

// Set up event listeners
function setupEventListeners() {
    // Logo text click handler to activate "list" filter
    const logoText = document.querySelector('.logo-text');
    if (logoText) {
        logoText.addEventListener('click', () => {
            markUserInteraction();
            
            console.log("Logo clicked - activating list filter");
            
            // Clear search when clicking logo
            clearSearch();
            
            // Close mobile search if open
            if (isMobileSearchOpen) {
                closeMobileSearch();
            }
            
            // Apply "list" filter
            applyFilter("list");
            
            // Show notification
            showNotification("Song List Loaded", 2000);
        });
    }

    themeToggle.addEventListener('click', () => {
        markUserInteraction();
        isDarkMode = !isDarkMode;
        document.body.classList.toggle('dark-mode', isDarkMode);
        document.body.classList.toggle('light-mode', !isDarkMode);
        
        const icon = themeToggle.querySelector('i');
        icon.className = isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
    });

    // Use the toggle function for mobile search
    mobileSearchToggle.addEventListener('click', toggleMobileSearch);

    // FIX: Lyrics button should show CURRENT song's lyrics
    lyricsBtn.addEventListener('click', async () => {
        markUserInteraction();
        
        console.log("Lyrics button clicked. Getting active song...");
        
        // Use helper function to get the correct active song
        const { song, index } = getActiveSong();
        
        if (song) {
            const currentType = song.currentType || "male";
            const displayTitle = getTitleForType(song, currentType);
            const cleanArtist = getArtistForType(song, currentType);
            
            console.log("Found active song:", displayTitle, "Index:", index);
            
            // CRITICAL FIX: Load lyrics for the correct song
            await loadLyrics(song.lyrics, displayTitle, cleanArtist);
            
            // Update currentSongIndex
            currentSongIndex = index;
            
            // Show the modal
            lyricsModal.classList.add('active');
        } else {
            showNotification("Please select a song first", 2000);
        }
    });

    closeLyrics.addEventListener('click', () => {
        lyricsModal.classList.remove('active');
    });

    // Progress bar click events
    progressBar.addEventListener('click', (e) => {
        markUserInteraction();
        if (!isNaN(audioPlayer.duration)) {
            const rect = progressBar.getBoundingClientRect();
            const percent = (e.clientX - rect.left) / rect.width;
            audioPlayer.currentTime = percent * audioPlayer.duration;
            updateProgress();
        }
    });

    lyricsProgressBar.addEventListener('click', (e) => {
        markUserInteraction();
        if (!isNaN(audioPlayer.duration)) {
            const rect = lyricsProgressBar.getBoundingClientRect();
            const percent = (e.clientX - rect.left) / rect.width;
            audioPlayer.currentTime = percent * audioPlayer.duration;
            updateProgress();
        }
    });

    mobileProgressBar.addEventListener('click', (e) => {
        markUserInteraction();
        if (!isNaN(audioPlayer.duration)) {
            const rect = mobileProgressBar.getBoundingClientRect();
            const percent = (e.clientX - rect.left) / rect.width;
            audioPlayer.currentTime = percent * audioPlayer.duration;
            updateProgress();
        }
    });

    // Playback control buttons
    mobilePlayBtn.addEventListener('click', togglePlayPause);
    
    // Version buttons on carousel slides (capture phase so the slide's own click does not fire)
    carouselContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.carousel-version-btn');
        if (!btn) return;
        e.stopPropagation();
        handleCarouselVersionClick(parseInt(btn.dataset.id), btn.dataset.type);
    }, true);
    mobilePrevBtn.addEventListener('click', playPrevSong);
    mobileNextBtn.addEventListener('click', playNextSong);

    lyricsPlayBtn.addEventListener('click', togglePlayPause);
    lyricsPrevBtn.addEventListener('click', playPrevSong);
    lyricsNextBtn.addEventListener('click', playNextSong);

    // Filter buttons in header - Clear search when changing filter
    document.querySelectorAll('.type-filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            markUserInteraction();
            const type = e.currentTarget.dataset.type;
            
            console.log("Filter button clicked - Type:", type, "Clearing search...");
            
            // Clear search when changing filter
            clearSearch();
            
            // Close mobile search if open
            if (isMobileSearchOpen) {
                closeMobileSearch();
            }
            
            applyFilter(type);
        });
    });

    // Search functionality
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            handleSearch(e);
        });
    }
    
    if (mobileSearchInput) {
        mobileSearchInput.addEventListener('input', (e) => {
            handleSearch(e);
        });
        
        // Close search when pressing Escape key
        mobileSearchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeMobileSearch();
            }
        });
    }
    
    if (searchClear) {
        searchClear.addEventListener('click', () => {
            searchInput.value = '';
            searchInput.focus();
            clearSearch();
            updateSearchClearButtons();
        });
    }
    
    if (mobileSearchClear) {
        mobileSearchClear.addEventListener('click', () => {
            mobileSearchInput.value = '';
            mobileSearchInput.focus();
            clearSearch();
            updateSearchClearButtons();
        });
    }
    
    // Menu functionality
    if (menuBtn) {
        menuBtn.addEventListener('click', (e) => {
            markUserInteraction();
            e.stopPropagation();
            toggleSidebar();
        });
    }
    
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            markUserInteraction();
            toggleSidebar();
        });
    }
    
    document.addEventListener('click', (e) => {
        if (sidebar.classList.contains('active') && 
            !sidebar.contains(e.target) && 
            e.target !== menuBtn) {
            toggleSidebar();
        }
    });
    
    document.addEventListener('click', markUserInteraction);
    
    // Add touch support for lyrics modal
    let touchStartY = 0;
    const lyricsHeader = document.querySelector('.lyrics-header');
    const lyricsSwipeIndicator = document.querySelector('.lyrics-swipe-indicator');
    
    [lyricsHeader, lyricsSwipeIndicator].forEach(element => {
        if (element) {
            element.addEventListener('touchstart', (e) => {
                markUserInteraction();
                touchStartY = e.touches[0].clientY;
            });
            
            element.addEventListener('touchmove', (e) => {
                const currentY = e.touches[0].clientY;
                const diff = currentY - touchStartY;
                
                if (diff > 50) {
                    lyricsModal.classList.remove('active');
                }
            });
        }
    });
    
    lyricsModal.addEventListener('touchstart', (e) => {
        if (e.target === lyricsModal) {
            markUserInteraction();
            touchStartY = e.touches[0].clientY;
        }
    });
    
    lyricsModal.addEventListener('touchmove', (e) => {
        if (e.target === lyricsModal) {
            const currentY = e.touches[0].clientY;
            const diff = currentY - touchStartY;
            
            if (diff > 50) {
                lyricsModal.classList.remove('active');
            }
        }
    });
    
    // Prevent touch/scroll from closing search
    songListContainer.addEventListener('touchstart', (e) => {
        // Mark that touch started in song list
        e.stopPropagation();
    }, { passive: true });
    
    songListContainer.addEventListener('touchmove', (e) => {
        // Prevent scroll from triggering close
        e.stopPropagation();
    }, { passive: true });
}

// Update rotation animation for song art
function updateSongArtRotation() {
    document.querySelectorAll('.song-item').forEach(songItem => {
        const songId = parseInt(songItem.dataset.id);
        const songArt = songItem.querySelector('.song-item-art');
        
        if (!songArt) return;
        
        // Find the song in the songs array
        const song = songs.find(s => s.id === songId);
        
        if (song && song.active) {
            // This song is active
            if (isPlaying && song.currentType !== "podcast") {
                songArt.classList.add('rotating');
                songArt.classList.remove('selected');
            } else {
                songArt.classList.add('selected');
                songArt.classList.remove('rotating');
            }
        } else {
            // This song is not active
            songArt.classList.remove('rotating', 'selected');
        }
    });
}

// Initialize the app
// ================= SLEEP / BACKGROUND PLAYBACK =================
// Song keeps playing in sleep mode (Auto Play ON or OFF).
// Auto Play ON  -> next song starts when a song ends (handled by 'ended').
// Auto Play OFF -> song stops at the end (handled by 'ended').
let mediaRecoveryCount = 0;

// A song that plays successfully resets the recovery counter
audioPlayer.addEventListener('playing', () => {
    mediaRecoveryCount = 0;
});

// Refresh the real connection state when the phone wakes up
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        isOnline = navigator.onLine;
        if (isOnline) {
            hideNetworkErrorModal();
            networkNotificationShown = false;
        }
    }
});

setupMediaSession();
startPlaybackWatchdog();

document.addEventListener('DOMContentLoaded', init);

/* ==================== 1) MOBILE TITLE: name up to 20 characters + " …", version on the same line ==================== */
const MOBILE_TITLE_MAX_CHARS = 20;

function setSongTitleDisplay(displayHtml) {
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const temp = document.createElement('div');
    temp.innerHTML = displayHtml;
    const nameEl = temp.querySelector('.title-main');
    const versionEl = temp.querySelector('.version-suffix');

    // Desktop, or nothing to shorten: show the title as it is
    if (!isMobile || !nameEl) {
        songTitleDisplay.innerHTML = displayHtml;
        return;
    }

    const fullName = nameEl.textContent.trim();
    const shortName = fullName.length > MOBILE_TITLE_MAX_CHARS
        ? fullName.slice(0, MOBILE_TITLE_MAX_CHARS).trimEnd() + ' …'
        : fullName;

    songTitleDisplay.textContent = '';

    const main = document.createElement('span');
    main.className = 'title-main';
    main.textContent = shortName;
    songTitleDisplay.appendChild(main);

    if (versionEl) {
        songTitleDisplay.appendChild(document.createTextNode(' '));
        const version = document.createElement('span');
        version.className = 'version-suffix';
        version.textContent = versionEl.textContent;
        songTitleDisplay.appendChild(version);
    }
}

/* ==================== 3) PROGRESS BAR: tap or drag (touch and mouse) to move forward or back ==================== */
let isSeeking = false;

function setupSeekBar(bar) {
    let dragPercent = 0;

    const canSeek = () => isFinite(audioPlayer.duration) && audioPlayer.duration > 0;

    const percentFromEvent = (e) => {
        const rect = bar.getBoundingClientRect();
        if (!rect.width) return 0;
        return Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    };

    const showPercent = (percent) => {
        const width = (percent * 100) + '%';
        progress.style.width = width;
        lyricsProgress.style.width = width;
        mobileProgress.style.width = width;
    };

    const showTime = (seconds) => {
        const text = formatTime(seconds);
        currentTimeEl.textContent = text;
        lyricsCurrentTime.textContent = text;
        mobileCurrentTime.textContent = text;
    };

    bar.addEventListener('pointerdown', (e) => {
        if (!canSeek()) return;
        markUserInteraction();
        isSeeking = true;
        bar.classList.add('seeking');
        bar.setPointerCapture(e.pointerId);
        dragPercent = percentFromEvent(e);
        showPercent(dragPercent);
        showTime(dragPercent * audioPlayer.duration);
    });

    bar.addEventListener('pointermove', (e) => {
        if (!isSeeking) return;
        dragPercent = percentFromEvent(e);
        showPercent(dragPercent);
        showTime(dragPercent * audioPlayer.duration);
    });

    const finishSeek = () => {
        if (!isSeeking) return;
        isSeeking = false;
        bar.classList.remove('seeking');
        if (canSeek()) {
            audioPlayer.currentTime = dragPercent * audioPlayer.duration;
        }
        updateProgress();
    };

    bar.addEventListener('pointerup', finishSeek);
    bar.addEventListener('pointercancel', finishSeek);
}

setupSeekBar(progressBar);
setupSeekBar(lyricsProgressBar);
setupSeekBar(mobileProgressBar);

/* ==================== LIST / GRID VIEW TOGGLE (mobile) ==================== */
const listViewBtn = document.getElementById('listViewBtn');
const gridViewBtn = document.getElementById('gridViewBtn');
let songViewMode = 'list';

function applySongViewMode(mode) {
    songViewMode = mode === 'grid' ? 'grid' : 'list';
    songListContainer.classList.toggle('view-list', songViewMode === 'list');
    songListContainer.classList.toggle('view-grid', songViewMode === 'grid');
    listViewBtn.classList.toggle('active', songViewMode === 'list');
    gridViewBtn.classList.toggle('active', songViewMode === 'grid');
    try {
        localStorage.setItem('songViewModeV2', songViewMode);
    } catch (e) {}
}

function setupViewToggle() {
    let saved = 'list';
    try {
        saved = localStorage.getItem('songViewModeV2') || 'list';
    } catch (e) {}
    listViewBtn.addEventListener('click', () => applySongViewMode('list'));
    gridViewBtn.addEventListener('click', () => applySongViewMode('grid'));
    applySongViewMode(saved);
}

setupViewToggle();

// ==================== DESKTOP: permanent side menu + Music Director dropdown ====================
(function setupDesktopMenu() {
    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    const isDesktopView = () => desktopQuery.matches;

    const sidebarEl = document.getElementById('sidebar');
    const musicItem = sidebarEl ? sidebarEl.querySelector('.menu li[data-type="music"]') : null;
    if (!sidebarEl || !musicItem) return;

    // Helper item placed directly under "Music Director" to hold the dropdown list
    const host = document.createElement('li');
    host.className = 'desktop-music-host';
    host.innerHTML = '<div class="desktop-music-list" id="desktopMusicList"></div>';
    musicItem.insertAdjacentElement('afterend', host);
    const desktopList = document.getElementById('desktopMusicList');
    desktopList.parentNode.insertBefore(buildMusicDirectorSearch(), desktopList);

    function closeDesktopMusic() {
        host.classList.remove('open');
        musicItem.classList.remove('open');
    }

    function openDesktopMusic() {
        // Reuse the existing renderer, pointing it at the dropdown list for this moment
        const savedList = musicDirectorList;
        musicDirectorList = desktopList;
        renderMusicDirectorList();
        musicDirectorList = savedList;

        host.classList.add('open');
        musicItem.classList.add('open');
    }

    // Capture phase on the sidebar: on desktop, handle the Music Director click here
    // so it toggles the dropdown instead of opening the mobile modal / closing the menu
    sidebarEl.addEventListener('click', (e) => {
        if (!isDesktopView()) return;

        const li = e.target.closest('.menu li[data-type]');
        if (!li) return;

        if (li === musicItem) {
            e.stopPropagation();
            markUserInteraction();
            if (host.classList.contains('open')) {
                closeDesktopMusic();
            } else {
                openDesktopMusic();
            }
        } else {
            // Any other menu item closes the dropdown
            closeDesktopMusic();
        }
    }, true);

    // Picking a director closes the dropdown (selection itself is handled by the existing code)
    desktopList.addEventListener('click', (e) => {
        if (e.target.closest('.music-director-item')) {
            closeDesktopMusic();
        }
    });
})();

// Search box above the Music Director list in the modal
(function setupMusicDirectorSearchBox() {
    const modalList = document.getElementById('musicDirectorList');
    const before = modalList && modalList.previousElementSibling;
    if (modalList && !(before && before.classList.contains('music-director-search'))) {
        modalList.parentNode.insertBefore(buildMusicDirectorSearch(), modalList);
    }
})();

document.getElementById("refreshBtn").addEventListener("click", function () {
    searchInput.value = "";
    mobileSearchInput.value = "";

    searchClear.style.display = "none";
    mobileSearchClear.style.display = "none";

    location.reload();
});
