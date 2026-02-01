/**
 * BXV Website - Countdown Timer System
 * Version: 3.0
 * Author: BXV Team
 */

// ==================== COUNTDOWN CONFIG ====================
const COUNTDOWN_CONFIG = {
    updateInterval: 1000, // Update every second
    animationSpeed: 300,
    enableSounds: true,
    defaultDuration: 24 * 60 * 60 * 1000, // 24 hours
    maxDuration: 365 * 24 * 60 * 60 * 1000, // 1 year
    minDuration: 60 * 1000, // 1 minute
    theme: 'dark',
    formats: {
        full: 'DD:HH:MM:SS',
        standard: 'HH:MM:SS',
        short: 'MM:SS',
        verbose: 'Days: {d}, Hours: {h}, Minutes: {m}, Seconds: {s}',
        compact: '{d}d {h}h {m}m {s}s'
    }
};

// ==================== GLOBAL VARIABLES ====================
let activeCountdowns = [];
let countdownInterval = null;
let soundEnabled = COUNTDOWN_CONFIG.enableSounds;
let countdownInitialized = false;

// Sound elements
let tickSound = null;
let alarmSound = null;
let completeSound = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    if (!countdownInitialized) {
        initCountdownSystem();
        countdownInitialized = true;
    }
});

/**
 * Initialize the countdown system
 */
function initCountdownSystem() {
    // Initialize sounds
    initSounds();
    
    // Load saved countdowns
    loadSavedCountdowns();
    
    // Initialize UI components
    initCountdownUI();
    
    // Initialize event listeners
    initCountdownEventListeners();
    
    // Start the update interval
    startCountdownInterval();
    
    console.log('Countdown System Initialized');
}

/**
 * Initialize sound effects
 */
function initSounds() {
    if (!soundEnabled) return;
    
    try {
        // Create audio context
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
            // Create tick sound (short beep)
            tickSound = createBeepSound(800, 0.1, 0.1);
            
            // Create alarm sound (siren)
            alarmSound = createSirenSound();
            
            // Create complete sound (success chime)
            completeSound = createChimeSound();
        }
    } catch (error) {
        console.log('Audio initialization failed:', error);
        soundEnabled = false;
    }
}

/**
 * Create a beep sound
 * @param {number} frequency - Sound frequency
 * @param {number} duration - Sound duration in seconds
 * @param {number} volume - Sound volume (0-1)
 * @returns {Object} Sound object
 */
function createBeepSound(frequency, duration, volume) {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
        
        return { audioContext, oscillator, gainNode };
    } catch (error) {
        console.log('Beep sound creation failed:', error);
        return null;
    }
}

/**
 * Create siren sound
 * @returns {Object} Siren sound object
 */
function createSirenSound() {
    // Simple implementation - in production use pre-recorded sound
    return {
        play: function() {
            if (soundEnabled) {
                // Create emergency siren-like sound
                try {
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    const oscillator = audioContext.createOscillator();
                    const gainNode = audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(audioContext.destination);
                    
                    oscillator.type = 'sawtooth';
                    gainNode.gain.value = 0.3;
                    
                    // Siren effect
                    let time = audioContext.currentTime;
                    oscillator.frequency.setValueAtTime(800, time);
                    oscillator.frequency.exponentialRampToValueAtTime(1600, time + 0.5);
                    oscillator.frequency.exponentialRampToValueAtTime(800, time + 1);
                    oscillator.frequency.exponentialRampToValueAtTime(1600, time + 1.5);
                    
                    oscillator.start(time);
                    oscillator.stop(time + 2);
                } catch (error) {
                    console.log('Siren sound failed:', error);
                }
            }
        }
    };
}

/**
 * Create chime sound
 * @returns {Object} Chime sound object
 */
function createChimeSound() {
    return {
        play: function() {
            if (soundEnabled) {
                // Create success chime
                try {
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    
                    // Play multiple tones for a chime effect
                    playTone(audioContext, 523.25, 0.2, 0.2); // C5
                    setTimeout(() => playTone(audioContext, 659.25, 0.2, 0.2), 200); // E5
                    setTimeout(() => playTone(audioContext, 783.99, 0.3, 0.2), 400); // G5
                } catch (error) {
                    console.log('Chime sound failed:', error);
                }
            }
        }
    };
}

/**
 * Play a single tone
 * @param {AudioContext} audioContext - Audio context
 * @param {number} frequency - Tone frequency
 * @param {number} duration - Duration in seconds
 * @param {number} volume - Volume (0-1)
 */
function playTone(audioContext, frequency, duration, volume) {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

// ==================== UI FUNCTIONS ====================

/**
 * Initialize countdown UI components
 */
function initCountdownUI() {
    // Create countdown container if it doesn't exist
    if (!document.getElementById('countdownContainer')) {
        createCountdownContainer();
    }
    
    // Initialize theme
    applyCountdownTheme(COUNTDOWN_CONFIG.theme);
    
    // Update display
    updateCountdownDisplay();
}

/**
 * Create countdown container
 */
function createCountdownContainer() {
    const containerHTML = `
        <div id="countdownContainer" class="countdown-container">
            <!-- Countdown Header -->
            <div class="countdown-header">
                <h2><i class="fas fa-clock"></i> Countdown Timers</h2>
                <div class="countdown-controls">
                    <button class="btn btn-sm" id="addCountdownBtn">
                        <i class="fas fa-plus"></i> New Timer
                    </button>
                    <button class="btn btn-sm" id="toggleSoundsBtn">
                        <i class="fas fa-volume-up"></i> Sounds
                    </button>
                </div>
            </div>
            
            <!-- Active Countdowns -->
            <div class="countdown-grid" id="countdownGrid">
                <!-- Countdowns will be added here -->
            </div>
            
            <!-- No Countdowns Message -->
            <div class="no-countdowns" id="noCountdownsMessage">
                <i class="fas fa-clock"></i>
                <h3>No Active Timers</h3>
                <p>Create your first countdown timer to get started</p>
                <button class="btn btn-primary" id="createFirstCountdownBtn">
                    <i class="fas fa-plus"></i> Create First Timer
                </button>
            </div>
            
            <!-- Countdown Creation Modal -->
            <div class="countdown-modal" id="countdownModal">
                <div class="modal-overlay"></div>
                <div class="modal-content">
                    <div class="modal-header">
                        <h3><i class="fas fa-plus-circle"></i> Create New Countdown</h3>
                        <button class="modal-close" id="closeModalBtn">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <form id="countdownForm">
                            <div class="form-group">
                                <label for="countdownTitle">
                                    <i class="fas fa-heading"></i> Title
                                </label>
                                <input type="text" id="countdownTitle" 
                                       class="form-control" 
                                       placeholder="e.g., Product Launch, Special Offer"
                                       required
                                       maxlength="50">
                                <div class="char-counter">
                                    <span id="titleCharCount">0</span>/50
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label for="countdownDescription">
                                    <i class="fas fa-align-left"></i> Description (Optional)
                                </label>
                                <textarea id="countdownDescription" 
                                          class="form-control" 
                                          placeholder="Add a description for this countdown..."
                                          rows="3"
                                          maxlength="200"></textarea>
                                <div class="char-counter">
                                    <span id="descCharCount">0</span>/200
                                </div>
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="countdownDate">
                                        <i class="fas fa-calendar-alt"></i> Target Date
                                    </label>
                                    <input type="date" id="countdownDate" 
                                           class="form-control"
                                           required>
                                </div>
                                
                                <div class="form-group">
                                    <label for="countdownTime">
                                        <i class="fas fa-clock"></i> Target Time
                                    </label>
                                    <input type="time" id="countdownTime" 
                                           class="form-control"
                                           required>
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label for="countdownDuration">
                                    <i class="fas fa-hourglass-half"></i> Or Set Duration
                                </label>
                                <div class="duration-inputs">
                                    <div class="duration-input">
                                        <input type="number" id="durationDays" 
                                               class="form-control" 
                                               min="0" 
                                               max="365"
                                               placeholder="Days">
                                        <label>Days</label>
                                    </div>
                                    <div class="duration-input">
                                        <input type="number" id="durationHours" 
                                               class="form-control" 
                                               min="0" 
                                               max="23"
                                               placeholder="Hours">
                                        <label>Hours</label>
                                    </div>
                                    <div class="duration-input">
                                        <input type="number" id="durationMinutes" 
                                               class="form-control" 
                                               min="0" 
                                               max="59"
                                               placeholder="Minutes">
                                        <label>Minutes</label>
                                    </div>
                                    <div class="duration-input">
                                        <input type="number" id="durationSeconds" 
                                               class="form-control" 
                                               min="0" 
                                               max="59"
                                               placeholder="Seconds">
                                        <label>Seconds</label>
                                    </div>
                                </div>
                                <p class="help-text">Leave at 0 to use date/time instead</p>
                            </div>
                            
                            <div class="form-group">
                                <label for="countdownTheme">
                                    <i class="fas fa-palette"></i> Theme
                                </label>
                                <select id="countdownTheme" class="form-control">
                                    <option value="dark">Dark</option>
                                    <option value="light">Light</option>
                                    <option value="primary">Primary</option>
                                    <option value="success">Success</option>
                                    <option value="warning">Warning</option>
                                    <option value="danger">Danger</option>
                                    <option value="gradient">Gradient</option>
                                    <option value="neon">Neon</option>
                                </select>
                            </div>
                            
                            <div class="form-group">
                                <label for="countdownFormat">
                                    <i class="fas fa-text-width"></i> Display Format
                                </label>
                                <select id="countdownFormat" class="form-control">
                                    <option value="full">DD:HH:MM:SS</option>
                                    <option value="standard" selected>HH:MM:SS</option>
                                    <option value="short">MM:SS</option>
                                    <option value="verbose">Days, Hours, Minutes, Seconds</option>
                                    <option value="compact">Xd Xh Xm Xs</option>
                                </select>
                            </div>
                            
                            <div class="form-group">
                                <label for="countdownAction">
                                    <i class="fas fa-bolt"></i> Action on Complete
                                </label>
                                <select id="countdownAction" class="form-control">
                                    <option value="none">Do Nothing</option>
                                    <option value="redirect">Redirect to URL</option>
                                    <option value="reload">Reload Page</option>
                                    <option value="showMessage">Show Message</option>
                                    <option value="playSound">Play Sound</option>
                                    <option value="restart">Restart Timer</option>
                                </select>
                                <div id="actionOptions" style="display: none;">
                                    <input type="text" id="redirectUrl" 
                                           class="form-control mt-2" 
                                           placeholder="https://example.com"
                                           style="display: none;">
                                    <input type="text" id="completeMessage" 
                                           class="form-control mt-2" 
                                           placeholder="Countdown complete!"
                                           style="display: none;">
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label class="checkbox-label">
                                    <input type="checkbox" id="autoStart" checked>
                                    <span>Start timer immediately</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="showProgress" checked>
                                    <span>Show progress bar</span>
                                </label>
                                <label class="checkbox-label">
                                    <input type="checkbox" id="enableNotifications">
                                    <span>Enable browser notifications</span>
                                </label>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" id="cancelCountdownBtn">
                            Cancel
                        </button>
                        <button type="button" class="btn btn-primary" id="createCountdownBtn">
                            <i class="fas fa-play"></i> Create & Start
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Add to body or specific container
    const mainContainer = document.querySelector('.container, main, .content') || document.body;
    mainContainer.insertAdjacentHTML('beforeend', containerHTML);
    
    // Set default date/time
    setDefaultDateTime();
}

/**
 * Set default date/time in form
 */
function setDefaultDateTime() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Format date as YYYY-MM-DD
    const dateStr = tomorrow.toISOString().split('T')[0];
    
    // Format time as HH:MM (next hour)
    const nextHour = (now.getHours() + 1) % 24;
    const timeStr = `${nextHour.toString().padStart(2, '0')}:00`;
    
    document.getElementById('countdownDate').value = dateStr;
    document.getElementById('countdownTime').value = timeStr;
}

/**
 * Apply countdown theme
 * @param {string} theme - Theme name
 */
function applyCountdownTheme(theme) {
    document.body.setAttribute('data-countdown-theme', theme);
    COUNTDOWN_CONFIG.theme = theme;
}

// ==================== EVENT LISTENERS ====================

/**
 * Initialize event listeners
 */
function initCountdownEventListeners() {
    // Add countdown button
    const addBtn = document.getElementById('addCountdownBtn');
    if (addBtn) {
        addBtn.addEventListener('click', showCountdownModal);
    }
    
    // Create first countdown button
    const createFirstBtn = document.getElementById('createFirstCountdownBtn');
    if (createFirstBtn) {
        createFirstBtn.addEventListener('click', showCountdownModal);
    }
    
    // Toggle sounds button
    const toggleSoundsBtn = document.getElementById('toggleSoundsBtn');
    if (toggleSoundsBtn) {
        toggleSoundsBtn.addEventListener('click', toggleSounds);
    }
    
    // Modal buttons
    const closeModalBtn = document.getElementById('closeModalBtn');
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', hideCountdownModal);
    }
    
    const cancelBtn = document.getElementById('cancelCountdownBtn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', hideCountdownModal);
    }
    
    const createBtn = document.getElementById('createCountdownBtn');
    if (createBtn) {
        createBtn.addEventListener('click', createNewCountdown);
    }
    
    // Form input listeners
    const titleInput = document.getElementById('countdownTitle');
    if (titleInput) {
        titleInput.addEventListener('input', function() {
            updateCharCount('titleCharCount', this.value.length, 50);
        });
    }
    
    const descInput = document.getElementById('countdownDescription');
    if (descInput) {
        descInput.addEventListener('input', function() {
            updateCharCount('descCharCount', this.value.length, 200);
        });
    }
    
    // Action selector
    const actionSelect = document.getElementById('countdownAction');
    if (actionSelect) {
        actionSelect.addEventListener('change', updateActionOptions);
    }
    
    // Date/time vs duration toggle
    const dateInput = document.getElementById('countdownDate');
    const timeInput = document.getElementById('countdownTime');
    const durationInputs = ['durationDays', 'durationHours', 'durationMinutes', 'durationSeconds'];
    
    if (dateInput && timeInput) {
        dateInput.addEventListener('change', clearDurationInputs);
        timeInput.addEventListener('change', clearDurationInputs);
    }
    
    durationInputs.forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('input', function() {
                if (parseInt(this.value) > 0) {
                    clearDateTimeInputs();
                }
            });
        }
    });
    
    // Modal overlay click
    const modalOverlay = document.querySelector('.modal-overlay');
    if (modalOverlay) {
        modalOverlay.addEventListener('click', hideCountdownModal);
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Escape to close modal
        if (e.key === 'Escape') {
            hideCountdownModal();
        }
        
        // Ctrl/Cmd + N to create new countdown
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            showCountdownModal();
        }
        
        // Space to pause/resume selected countdown
        if (e.key === ' ' && !e.target.matches('input, textarea, select')) {
            e.preventDefault();
            const activeCountdown = document.querySelector('.countdown-card.active');
            if (activeCountdown) {
                const countdownId = activeCountdown.dataset.id;
                toggleCountdownPause(countdownId);
            }
        }
    });
}

/**
 * Update character count display
 * @param {string} elementId - Element ID
 * @param {number} count - Current character count
 * @param {number} max - Maximum characters
 */
function updateCharCount(elementId, count, max) {
    const counter = document.getElementById(elementId);
    if (counter) {
        counter.textContent = count;
        counter.parentElement.className = `char-counter ${count >= max ? 'error' : ''}`;
    }
}

/**
 * Update action options based on selection
 */
function updateActionOptions() {
    const action = document.getElementById('countdownAction').value;
    const actionOptions = document.getElementById('actionOptions');
    const redirectUrl = document.getElementById('redirectUrl');
    const completeMessage = document.getElementById('completeMessage');
    
    if (!actionOptions || !redirectUrl || !completeMessage) return;
    
    // Hide all options first
    redirectUrl.style.display = 'none';
    completeMessage.style.display = 'none';
    actionOptions.style.display = 'none';
    
    // Show relevant option
    switch(action) {
        case 'redirect':
            actionOptions.style.display = 'block';
            redirectUrl.style.display = 'block';
            break;
        case 'showMessage':
            actionOptions.style.display = 'block';
            completeMessage.style.display = 'block';
            break;
    }
}

/**
 * Clear duration inputs
 */
function clearDurationInputs() {
    ['durationDays', 'durationHours', 'durationMinutes', 'durationSeconds'].forEach(id => {
        const input = document.getElementById(id);
        if (input) input.value = '';
    });
}

/**
 * Clear date/time inputs
 */
function clearDateTimeInputs() {
    const dateInput = document.getElementById('countdownDate');
    const timeInput = document.getElementById('countdownTime');
    
    if (dateInput) dateInput.value = '';
    if (timeInput) timeInput.value = '';
}

/**
 * Toggle sounds on/off
 */
function toggleSounds() {
    soundEnabled = !soundEnabled;
    const toggleBtn = document.getElementById('toggleSoundsBtn');
    
    if (toggleBtn) {
        if (soundEnabled) {
            toggleBtn.innerHTML = '<i class="fas fa-volume-up"></i> Sounds On';
            toggleBtn.classList.remove('btn-secondary');
            toggleBtn.classList.add('btn-success');
            
            // Play test sound
            if (tickSound) {
                try {
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    playTone(audioContext, 800, 0.1, 0.1);
                } catch (error) {
                    console.log('Test sound failed:', error);
                }
            }
        } else {
            toggleBtn.innerHTML = '<i class="fas fa-volume-mute"></i> Sounds Off';
            toggleBtn.classList.remove('btn-success');
            toggleBtn.classList.add('btn-secondary');
        }
    }
    
    // Save preference
    localStorage.setItem('countdownSoundsEnabled', soundEnabled.toString());
    
    // Show notification
    showCountdownNotification(
        soundEnabled ? 'Sounds enabled' : 'Sounds disabled',
        soundEnabled ? 'success' : 'info'
    );
}

// ==================== COUNTDOWN FUNCTIONS ====================

/**
 * Show countdown creation modal
 */
function showCountdownModal() {
    const modal = document.getElementById('countdownModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        // Focus on title input
        setTimeout(() => {
            const titleInput = document.getElementById('countdownTitle');
            if (titleInput) titleInput.focus();
        }, 100);
    }
}

/**
 * Hide countdown modal
 */
function hideCountdownModal() {
    const modal = document.getElementById('countdownModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        
        // Reset form
        const form = document.getElementById('countdownForm');
        if (form) form.reset();
        setDefaultDateTime();
    }
}

/**
 * Create new countdown
 */
function createNewCountdown() {
    // Validate form
    if (!validateCountdownForm()) {
        return;
    }
    
    // Get form values
    const title = document.getElementById('countdownTitle').value.trim();
    const description = document.getElementById('countdownDescription').value.trim();
    const theme = document.getElementById('countdownTheme').value;
    const format = document.getElementById('countdownFormat').value;
    const action = document.getElementById('countdownAction').value;
    const autoStart = document.getElementById('autoStart').checked;
    const showProgress = document.getElementById('showProgress').checked;
    const enableNotifications = document.getElementById('enableNotifications').checked;
    
    // Calculate target time
    let targetTime;
    
    // Check if duration is set
    const days = parseInt(document.getElementById('durationDays').value) || 0;
    const hours = parseInt(document.getElementById('durationHours').value) || 0;
    const minutes = parseInt(document.getElementById('durationMinutes').value) || 0;
    const seconds = parseInt(document.getElementById('durationSeconds').value) || 0;
    
    if (days > 0 || hours > 0 || minutes > 0 || seconds > 0) {
        // Use duration
        const duration = (days * 24 * 60 * 60 * 1000) +
                         (hours * 60 * 60 * 1000) +
                         (minutes * 60 * 1000) +
                         (seconds * 1000);
        
        // Validate duration
        if (duration < COUNTDOWN_CONFIG.minDuration) {
            showCountdownError(`Duration must be at least ${COUNTDOWN_CONFIG.minDuration / 60000} minutes`);
            return;
        }
        
        if (duration > COUNTDOWN_CONFIG.maxDuration) {
            showCountdownError(`Duration cannot exceed ${COUNTDOWN_CONFIG.maxDuration / (24 * 60 * 60 * 1000)} days`);
            return;
        }
        
        targetTime = Date.now() + duration;
    } else {
        // Use date/time
        const dateStr = document.getElementById('countdownDate').value;
        const timeStr = document.getElementById('countdownTime').value;
        
        if (!dateStr || !timeStr) {
            showCountdownError('Please set either a target date/time or duration');
            return;
        }
        
        targetTime = new Date(`${dateStr}T${timeStr}`).getTime();
        
        // Validate target time
        if (targetTime <= Date.now()) {
            showCountdownError('Target time must be in the future');
            return;
        }
    }
    
    // Get action details
    let actionDetails = {};
    switch(action) {
        case 'redirect':
            const url = document.getElementById('redirectUrl').value.trim();
            if (!url) {
                showCountdownError('Please enter a redirect URL');
                return;
            }
            actionDetails = { type: 'redirect', url: url };
            break;
        case 'showMessage':
            const message = document.getElementById('completeMessage').value.trim();
            actionDetails = { type: 'message', message: message || 'Countdown complete!' };
            break;
        default:
            actionDetails = { type: action };
    }
    
    // Create countdown object
    const countdownId = 'countdown_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    const countdown = {
        id: countdownId,
        title: title,
        description: description,
        targetTime: targetTime,
        theme: theme,
        format: format,
        action: actionDetails,
        showProgress: showProgress,
        notifications: enableNotifications,
        createdAt: Date.now(),
        isPaused: !autoStart,
        pausedTime: autoStart ? null : Date.now(),
        totalDuration: targetTime - Date.now(),
        completed: false
    };
    
    // Add to active countdowns
    activeCountdowns.push(countdown);
    
    // Save to localStorage
    saveCountdowns();
    
    // Create UI element
    createCountdownElement(countdown);
    
    // Hide modal
    hideCountdownModal();
    
    // Hide "no countdowns" message
    hideNoCountdownsMessage();
    
    // Show success notification
    showCountdownNotification(`Countdown "${title}" created!`, 'success');
    
    // Play creation sound
    if (soundEnabled && tickSound) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            playTone(audioContext, 1200, 0.2, 0.2);
        } catch (error) {
            console.log('Creation sound failed:', error);
        }
    }
}

/**
 * Validate countdown form
 * @returns {boolean} True if valid
 */
function validateCountdownForm() {
    const title = document.getElementById('countdownTitle').value.trim();
    
    if (!title) {
        showCountdownError('Please enter a title for the countdown');
        return false;
    }
    
    if (title.length > 50) {
        showCountdownError('Title cannot exceed 50 characters');
        return false;
    }
    
    const description = document.getElementById('countdownDescription').value.trim();
    if (description.length > 200) {
        showCountdownError('Description cannot exceed 200 characters');
        return false;
    }
    
    return true;
}

/**
 * Create countdown UI element
 * @param {Object} countdown - Countdown object
 */
function createCountdownElement(countdown) {
    const countdownGrid = document.getElementById('countdownGrid');
    if (!countdownGrid) return;
    
    const timeLeft = countdown.targetTime - Date.now();
    const formattedTime = formatTime(timeLeft, countdown.format);
    const progress = calculateProgress(countdown);
    
    const countdownHTML = `
        <div class="countdown-card ${countdown.theme} ${countdown.isPaused ? 'paused' : 'active'}" 
             data-id="${countdown.id}">
            <div class="countdown-card-header">
                <div class="countdown-title">
                    <h3>${escapeHTML(countdown.title)}</h3>
                    ${countdown.description ? `<p class="countdown-desc">${escapeHTML(countdown.description)}</p>` : ''}
                </div>
                <div class="countdown-card-actions">
                    <button class="btn-icon ${countdown.isPaused ? 'btn-success' : 'btn-warning'}" 
                            onclick="toggleCountdownPause('${countdown.id}')"
                            title="${countdown.isPaused ? 'Start' : 'Pause'}">
                        <i class="fas ${countdown.isPaused ? 'fa-play' : 'fa-pause'}"></i>
                    </button>
                    <button class="btn-icon btn-info" 
                            onclick="editCountdown('${countdown.id}')"
                            title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon btn-danger" 
                            onclick="deleteCountdown('${countdown.id}')"
                            title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            
            <div class="countdown-timer">
                <div class="time-display ${countdown.format}">
                    ${generateTimeDisplay(formattedTime, countdown.format)}
                </div>
                ${countdown.showProgress ? `
                    <div class="countdown-progress">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progress}%"></div>
                        </div>
                        <div class="progress-text">${progress.toFixed(1)}% complete</div>
                    </div>
                ` : ''}
            </div>
            
            <div class="countdown-card-footer">
                <div class="countdown-info">
                    <span class="info-item">
                        <i class="fas fa-bullseye"></i>
                        ${formatDate(countdown.targetTime)}
                    </span>
                    <span class="info-item">
                        <i class="fas ${countdown.isPaused ? 'fa-pause-circle' : 'fa-play-circle'}"></i>
                        ${countdown.isPaused ? 'Paused' : 'Running'}
                    </span>
                </div>
                <div class="countdown-stats">
                    <span class="stat-item">
                        <i class="fas fa-history"></i>
                        <span id="timeLeft_${countdown.id}">${formatTimeRemaining(timeLeft)}</span>
                    </span>
                </div>
            </div>
            
            ${countdown.completed ? `
                <div class="countdown-complete-overlay">
                    <div class="complete-content">
                        <i class="fas fa-check-circle"></i>
                        <h3>Complete!</h3>
                        <p>Countdown finished</p>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
    
    countdownGrid.insertAdjacentHTML('beforeend', countdownHTML);
}

/**
 * Generate time display HTML
 * @param {Object} timeObj - Time object
 * @param {string} format - Display format
 * @returns {string} HTML string
 */
function generateTimeDisplay(timeObj, format) {
    switch(format) {
        case 'full':
            return `
                <div class="time-unit days">
                    <span class="time-value">${timeObj.days.toString().padStart(2, '0')}</span>
                    <span class="time-label">Days</span>
                </div>
                <div class="time-separator">:</div>
                <div class="time-unit hours">
                    <span class="time-value">${timeObj.hours.toString().padStart(2, '0')}</span>
                    <span class="time-label">Hours</span>
                </div>
                <div class="time-separator">:</div>
                <div class="time-unit minutes">
                    <span class="time-value">${timeObj.minutes.toString().padStart(2, '0')}</span>
                    <span class="time-label">Minutes</span>
                </div>
                <div class="time-separator">:</div>
                <div class="time-unit seconds">
                    <span class="time-value">${timeObj.seconds.toString().padStart(2, '0')}</span>
                    <span class="time-label">Seconds</span>
                </div>
            `;
        
        case 'standard':
            return `
                <div class="time-unit hours">
                    <span class="time-value">${timeObj.hours.toString().padStart(2, '0')}</span>
                    <span class="time-label">Hours</span>
                </div>
                <div class="time-separator">:</div>
                <div class="time-unit minutes">
                    <span class="time-value">${timeObj.minutes.toString().padStart(2, '0')}</span>
                    <span class="time-label">Minutes</span>
                </div>
                <div class="time-separator">:</div>
                <div class="time-unit seconds">
                    <span class="time-value">${timeObj.seconds.toString().padStart(2, '0')}</span>
                    <span class="time-label">Seconds</span>
                </div>
            `;
        
        case 'short':
            return `
                <div class="time-unit minutes">
                    <span class="time-value">${timeObj.minutes.toString().padStart(2, '0')}</span>
                    <span class="time-label">Minutes</span>
                </div>
                <div class="time-separator">:</div>
                <div class="time-unit seconds">
                    <span class="time-value">${timeObj.seconds.toString().padStart(2, '0')}</span>
                    <span class="time-label">Seconds</span>
                </div>
            `;
        
        case 'verbose':
            return `
                <div class="time-text">
                    Days: <strong>${timeObj.days}</strong>, 
                    Hours: <strong>${timeObj.hours}</strong>, 
                    Minutes: <strong>${timeObj.minutes}</strong>, 
                    Seconds: <strong>${timeObj.seconds}</strong>
                </div>
            `;
        
        case 'compact':
            return `
                <div class="time-compact">
                    ${timeObj.days > 0 ? `<span class="time-part">${timeObj.days}d</span>` : ''}
                    ${timeObj.hours > 0 || timeObj.days > 0 ? `<span class="time-part">${timeObj.hours}h</span>` : ''}
                    <span class="time-part">${timeObj.minutes}m</span>
                    <span class="time-part">${timeObj.seconds}s</span>
                </div>
            `;
        
        default:
            return `
                <div class="time-unit hours">
                    <span class="time-value">${timeObj.hours.toString().padStart(2, '0')}</span>
                    <span class="time-label">Hours</span>
                </div>
                <div class="time-separator">:</div>
                <div class="time-unit minutes">
                    <span class="time-value">${timeObj.minutes.toString().padStart(2, '0')}</span>
                    <span class="time-label">Minutes</span>
                </div>
                <div class="time-separator">:</div>
                <div class="time-unit seconds">
                    <span class="time-value">${timeObj.seconds.toString().padStart(2, '0')}</span>
                    <span class="time-label">Seconds</span>
                </div>
            `;
    }
}

/**
 * Start countdown update interval
 */
function startCountdownInterval() {
    if (countdownInterval) {
        clearInterval(countdownInterval);
    }
    
    countdownInterval = setInterval(updateAllCountdowns, COUNTDOWN_CONFIG.updateInterval);
}

/**
 * Update all active countdowns
 */
function updateAllCountdowns() {
    const now = Date.now();
    
    activeCountdowns.forEach((countdown, index) => {
        if (countdown.completed || countdown.isPaused) return;
        
        const timeLeft = countdown.targetTime - now;
        
        if (timeLeft <= 0) {
            // Countdown completed
            completeCountdown(countdown.id);
        } else {
            // Update display
            updateCountdownDisplay(countdown.id, timeLeft);
            
            // Play tick sound for last 10 seconds
            if (soundEnabled && timeLeft <= 10000 && timeLeft > 0) {
                playTickSound(timeLeft);
            }
        }
    });
    
    // Update global display
    updateCountdownDisplay();
}

/**
 * Update specific countdown display
 * @param {string} countdownId - Countdown ID
 * @param {number} timeLeft - Time left in milliseconds
 */
function updateCountdownDisplay(countdownId, timeLeft) {
    if (!countdownId) {
        // Update global display (if any)
        return;
    }
    
    const countdown = activeCountdowns.find(c => c.id === countdownId);
    if (!countdown) return;
    
    // Format time
    const formattedTime = formatTime(timeLeft, countdown.format);
    const progress = calculateProgress(countdown);
    
    // Update time display
    const timeDisplay = document.querySelector(`[data-id="${countdownId}"] .time-display`);
    if (timeDisplay) {
        timeDisplay.innerHTML = generateTimeDisplay(formattedTime, countdown.format);
    }
    
    // Update progress bar
    if (countdown.showProgress) {
        const progressFill = document.querySelector(`[data-id="${countdownId}"] .progress-fill`);
        const progressText = document.querySelector(`[data-id="${countdownId}"] .progress-text`);
        
        if (progressFill) {
            progressFill.style.width = `${progress}%`;
        }
        
        if (progressText) {
            progressText.textContent = `${progress.toFixed(1)}% complete`;
        }
    }
    
    // Update time remaining text
    const timeLeftElement = document.getElementById(`timeLeft_${countdownId}`);
    if (timeLeftElement) {
        timeLeftElement.textContent = formatTimeRemaining(timeLeft);
    }
    
    // Update card class based on time
    const card = document.querySelector(`[data-id="${countdownId}"]`);
    if (card) {
        card.classList.remove('warning', 'danger', 'urgent');
        
        if (timeLeft <= 60000) { // 1 minute
            card.classList.add('urgent');
        } else if (timeLeft <= 300000) { // 5 minutes
            card.classList.add('danger');
        } else if (timeLeft <= 1800000) { // 30 minutes
            card.classList.add('warning');
        }
    }
}

/**
 * Format time for display
 * @param {number} milliseconds - Time in milliseconds
 * @param {string} format - Display format
 * @returns {Object} Formatted time object
 */
function formatTime(milliseconds, format) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const totalMinutes = Math.floor(totalSeconds / 60);
    const totalHours = Math.floor(totalMinutes / 60);
    const totalDays = Math.floor(totalHours / 24);
    
    const seconds = totalSeconds % 60;
    const minutes = totalMinutes % 60;
    const hours = totalHours % 24;
    const days = totalDays;
    
    return { days, hours, minutes, seconds, totalSeconds };
}

/**
 * Format time remaining text
 * @param {number} milliseconds - Time in milliseconds
 * @returns {string} Formatted time string
 */
function formatTimeRemaining(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const totalMinutes = Math.floor(totalSeconds / 60);
    const totalHours = Math.floor(totalMinutes / 60);
    const totalDays = Math.floor(totalHours / 24);
    
    if (totalDays > 0) {
        return `${totalDays} day${totalDays !== 1 ? 's' : ''} remaining`;
    } else if (totalHours > 0) {
        return `${totalHours} hour${totalHours !== 1 ? 's' : ''} remaining`;
    } else if (totalMinutes > 0) {
        return `${totalMinutes} minute${totalMinutes !== 1 ? 's' : ''} remaining`;
    } else {
        return `${totalSeconds} second${totalSeconds !== 1 ? 's' : ''} remaining`;
    }
}

/**
 * Calculate progress percentage
 * @param {Object} countdown - Countdown object
 * @returns {number} Progress percentage
 */
function calculateProgress(countdown) {
    if (!countdown.totalDuration || countdown.totalDuration <= 0) return 0;
    
    const elapsed = countdown.targetTime - Date.now();
    const progress = ((countdown.totalDuration - elapsed) / countdown.totalDuration) * 100;
    
    return Math.min(100, Math.max(0, progress));
}

/**
 * Play tick sound
 * @param {number} timeLeft - Time left in milliseconds
 */
function playTickSound(timeLeft) {
    if (!soundEnabled || !tickSound) return;
    
    // Only play on whole seconds
    const secondsLeft = Math.floor(timeLeft / 1000);
    if (timeLeft % 1000 < COUNTDOWN_CONFIG.updateInterval) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Increase frequency as time runs out
            const frequency = 800 + (10 - Math.min(10, secondsLeft)) * 100;
            playTone(audioContext, frequency, 0.05, 0.1);
        } catch (error) {
            console.log('Tick sound failed:', error);
        }
    }
}

/**
 * Toggle countdown pause state
 * @param {string} countdownId - Countdown ID
 */
function toggleCountdownPause(countdownId) {
    const countdownIndex = activeCountdowns.findIndex(c => c.id === countdownId);
    if (countdownIndex === -1) return;
    
    const countdown = activeCountdowns[countdownIndex];
    const card = document.querySelector(`[data-id="${countdownId}"]`);
    
    if (countdown.isPaused) {
        // Resume countdown
        const pausedDuration = Date.now() - countdown.pausedTime;
        countdown.targetTime += pausedDuration;
        countdown.isPaused = false;
        countdown.pausedTime = null;
        
        if (card) {
            card.classList.remove('paused');
            card.classList.add('active');
            
            // Update button
            const pauseBtn = card.querySelector('.btn-icon.btn-warning, .btn-icon.btn-success');
            if (pauseBtn) {
                pauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
                pauseBtn.classList.remove('btn-success');
                pauseBtn.classList.add('btn-warning');
                pauseBtn.title = 'Pause';
            }
            
            // Update status
            const statusIcon = card.querySelector('.fa-play-circle, .fa-pause-circle');
            if (statusIcon) {
                statusIcon.className = 'fas fa-play-circle';
                statusIcon.parentElement.textContent = 'Running';
            }
        }
        
        showCountdownNotification(`Countdown "${countdown.title}" resumed`, 'success');
    } else {
        // Pause countdown
        countdown.isPaused = true;
        countdown.pausedTime = Date.now();
        
        if (card) {
            card.classList.remove('active');
            card.classList.add('paused');
            
            // Update button
            const pauseBtn = card.querySelector('.btn-icon.btn-warning, .btn-icon.btn-success');
            if (pauseBtn) {
                pauseBtn.innerHTML = '<i class="fas fa-play"></i>';
                pauseBtn.classList.remove('btn-warning');
                pauseBtn.classList.add('btn-success');
                pauseBtn.title = 'Start';
            }
            
            // Update status
            const statusIcon = card.querySelector('.fa-play-circle, .fa-pause-circle');
            if (statusIcon) {
                statusIcon.className = 'fas fa-pause-circle';
                statusIcon.parentElement.textContent = 'Paused';
            }
        }
        
        showCountdownNotification(`Countdown "${countdown.title}" paused`, 'warning');
    }
    
    // Save changes
    saveCountdowns();
    
    // Play sound
    if (soundEnabled) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            playTone(audioContext, countdown.isPaused ? 600 : 1200, 0.2, 0.2);
        } catch (error) {
            console.log('Pause/resume sound failed:', error);
        }
    }
}

/**
 * Edit countdown
 * @param {string} countdownId - Countdown ID
 */
function editCountdown(countdownId) {
    const countdown = activeCountdowns.find(c => c.id === countdownId);
    if (!countdown) return;
    
    // For now, just show edit notification
    // In a full implementation, you would show an edit modal
    showCountdownNotification(`Editing "${countdown.title}"`, 'info');
    
    // Play edit sound
    if (soundEnabled) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            playTone(audioContext, 1000, 0.3, 0.2);
        } catch (error) {
            console.log('Edit sound failed:', error);
        }
    }
}

/**
 * Delete countdown
 * @param {string} countdownId - Countdown ID
 */
function deleteCountdown(countdownId) {
    if (!confirm('Are you sure you want to delete this countdown?')) {
        return;
    }
    
    const countdownIndex = activeCountdowns.findIndex(c => c.id === countdownId);
    if (countdownIndex === -1) return;
    
    const countdown = activeCountdowns[countdownIndex];
    
    // Remove from array
    activeCountdowns.splice(countdownIndex, 1);
    
    // Remove from UI
    const card = document.querySelector(`[data-id="${countdownId}"]`);
    if (card) {
        card.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            if (card.parentNode) {
                card.parentNode.removeChild(card);
            }
        }, 300);
    }
    
    // Save changes
    saveCountdowns();
    
    // Show notification
    showCountdownNotification(`Countdown "${countdown.title}" deleted`, 'info');
    
    // Show "no countdowns" message if empty
    if (activeCountdowns.length === 0) {
        showNoCountdownsMessage();
    }
    
    // Play delete sound
    if (soundEnabled) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            playTone(audioContext, 400, 0.3, 0.2);
        } catch (error) {
            console.log('Delete sound failed:', error);
        }
    }
}

/**
 * Complete countdown
 * @param {string} countdownId - Countdown ID
 */
function completeCountdown(countdownId) {
    const countdownIndex = activeCountdowns.findIndex(c => c.id === countdownId);
    if (countdownIndex === -1) return;
    
    const countdown = activeCountdowns[countdownIndex];
    countdown.completed = true;
    countdown.completedAt = Date.now();
    
    // Update UI
    const card = document.querySelector(`[data-id="${countdownId}"]`);
    if (card) {
        card.classList.add('completed');
        
        // Add completion overlay
        const overlayHTML = `
            <div class="countdown-complete-overlay">
                <div class="complete-content">
                    <i class="fas fa-check-circle"></i>
                    <h3>Complete!</h3>
                    <p>Countdown finished at ${formatDate(Date.now())}</p>
                    <div class="complete-actions">
                        <button class="btn btn-sm" onclick="restartCountdown('${countdownId}')">
                            <i class="fas fa-redo"></i> Restart
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteCountdown('${countdownId}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        card.insertAdjacentHTML('beforeend', overlayHTML);
        
        // Flash animation
        card.style.animation = 'flash 1s ease 3';
    }
    
    // Play completion sound
    if (soundEnabled) {
        if (completeSound && completeSound.play) {
            completeSound.play();
        } else {
            try {
                const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                playTone(audioContext, 523.25, 0.2, 0.2); // C5
                setTimeout(() => playTone(audioContext, 659.25, 0.2, 0.2), 200); // E5
                setTimeout(() => playTone(audioContext, 783.99, 0.3, 0.2), 400); // G5
            } catch (error) {
                console.log('Completion sound failed:', error);
            }
        }
    }
    
    // Show browser notification
    if (countdown.notifications && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('Countdown Complete!', {
            body: `"${countdown.title}" has finished`,
            icon: '/favicon.ico',
            tag: countdownId
        });
    }
    
    // Handle completion action
    handleCompletionAction(countdown);
    
    // Save changes
    saveCountdowns();
    
    // Show notification
    showCountdownNotification(`Countdown "${countdown.title}" completed!`, 'success');
}

/**
 * Handle completion action
 * @param {Object} countdown - Countdown object
 */
function handleCompletionAction(countdown) {
    if (!countdown.action) return;
    
    switch(countdown.action.type) {
        case 'redirect':
            setTimeout(() => {
                window.location.href = countdown.action.url;
            }, 2000);
            break;
            
        case 'reload':
            setTimeout(() => {
                window.location.reload();
            }, 2000);
            break;
            
        case 'message':
            alert(countdown.action.message);
            break;
            
        case 'playSound':
            if (soundEnabled && alarmSound && alarmSound.play) {
                alarmSound.play();
            }
            break;
            
        case 'restart':
            setTimeout(() => {
                restartCountdown(countdown.id);
            }, 2000);
            break;
    }
}

/**
 * Restart countdown
 * @param {string} countdownId - Countdown ID
 */
function restartCountdown(countdownId) {
    const countdownIndex = activeCountdowns.findIndex(c => c.id === countdownId);
    if (countdownIndex === -1) return;
    
    const countdown = activeCountdowns[countdownIndex];
    
    // Reset countdown
    countdown.targetTime = Date.now() + countdown.totalDuration;
    countdown.completed = false;
    countdown.isPaused = false;
    countdown.pausedTime = null;
    delete countdown.completedAt;
    
    // Update UI
    const card = document.querySelector(`[data-id="${countdownId}"]`);
    if (card) {
        card.classList.remove('completed');
        
        // Remove completion overlay
        const overlay = card.querySelector('.countdown-complete-overlay');
        if (overlay) {
            overlay.remove();
        }
        
        // Reset animation
        card.style.animation = '';
        
        // Update button
        const pauseBtn = card.querySelector('.btn-icon.btn-warning, .btn-icon.btn-success');
        if (pauseBtn) {
            pauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
            pauseBtn.classList.remove('btn-success');
            pauseBtn.classList.add('btn-warning');
            pauseBtn.title = 'Pause';
        }
        
        // Update status
        const statusIcon = card.querySelector('.fa-play-circle, .fa-pause-circle');
        if (statusIcon) {
            statusIcon.className = 'fas fa-play-circle';
            statusIcon.parentElement.textContent = 'Running';
        }
    }
    
    // Save changes
    saveCountdowns();
    
    // Show notification
    showCountdownNotification(`Countdown "${countdown.title}" restarted`, 'success');
    
    // Play restart sound
    if (soundEnabled) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            playTone(audioContext, 1200, 0.3, 0.2);
        } catch (error) {
            console.log('Restart sound failed:', error);
        }
    }
}

// ==================== DATA PERSISTENCE ====================

/**
 * Save countdowns to localStorage
 */
function saveCountdowns() {
    try {
        localStorage.setItem('bxv_countdowns', JSON.stringify(activeCountdowns));
    } catch (error) {
        console.log('Failed to save countdowns:', error);
        showCountdownError('Failed to save countdowns to storage');
    }
}

/**
 * Load saved countdowns from localStorage
 */
function loadSavedCountdowns() {
    try {
        const saved = localStorage.getItem('bxv_countdowns');
        if (saved) {
            activeCountdowns = JSON.parse(saved);
            
            // Filter out completed countdowns older than 24 hours
            const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
            activeCountdowns = activeCountdowns.filter(countdown => {
                if (countdown.completed && countdown.completedAt < twentyFourHoursAgo) {
                    return false;
                }
                return true;
            });
            
            // Recreate UI elements
            activeCountdowns.forEach(countdown => {
                createCountdownElement(countdown);
            });
            
            // Hide "no countdowns" message if we have countdowns
            if (activeCountdowns.length > 0) {
                hideNoCountdownsMessage();
            }
        }
        
        // Load sound preference
        const soundsEnabled = localStorage.getItem('countdownSoundsEnabled');
        if (soundsEnabled !== null) {
            soundEnabled = soundsEnabled === 'true';
            
            // Update toggle button
            const toggleBtn = document.getElementById('toggleSoundsBtn');
            if (toggleBtn) {
                if (soundEnabled) {
                    toggleBtn.innerHTML = '<i class="fas fa-volume-up"></i> Sounds On';
                    toggleBtn.classList.add('btn-success');
                } else {
                    toggleBtn.innerHTML = '<i class="fas fa-volume-mute"></i> Sounds Off';
                    toggleBtn.classList.add('btn-secondary');
                }
            }
        }
    } catch (error) {
        console.log('Failed to load countdowns:', error);
        activeCountdowns = [];
    }
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Show countdown notification
 * @param {string} message - Notification message
 * @param {string} type - Notification type
 */
function showCountdownNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.countdown-notification');
    if (existing) {
        existing.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `countdown-notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="${getNotificationIcon(type)}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

/**
 * Show countdown error
 * @param {string} message - Error message
 */
function showCountdownError(message) {
    showCountdownNotification(message, 'error');
}

/**
 * Get notification icon
 * @param {string} type - Notification type
 * @returns {string} Icon class
 */
function getNotificationIcon(type) {
    const icons = {
        'success': 'fas fa-check-circle',
        'error': 'fas fa-exclamation-circle',
        'warning': 'fas fa-exclamation-triangle',
        'info': 'fas fa-info-circle'
    };
    
    return icons[type] || 'fas fa-info-circle';
}

/**
 * Hide "no countdowns" message
 */
function hideNoCountdownsMessage() {
    const message = document.getElementById('noCountdownsMessage');
    if (message) {
        message.style.display = 'none';
    }
}

/**
 * Show "no countdowns" message
 */
function showNoCountdownsMessage() {
    const message = document.getElementById('noCountdownsMessage');
    if (message) {
        message.style.display = 'block';
    }
}

/**
 * Format date for display
 * @param {number} timestamp - Timestamp
 * @returns {string} Formatted date
 */
function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

/**
 * Escape HTML special characters
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==================== PUBLIC API ====================

// Make functions available globally
window.toggleCountdownPause = toggleCountdownPause;
window.editCountdown = editCountdown;
window.deleteCountdown = deleteCountdown;
window.restartCountdown = restartCountdown;
window.showCountdownModal = showCountdownModal;
window.hideCountdownModal = hideCountdownModal;
window.createNewCountdown = createNewCountdown;
window.toggleSounds = toggleSounds;

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCountdownSystem);
} else {
    initCountdownSystem();
}

console.log('Countdown JS loaded successfully');