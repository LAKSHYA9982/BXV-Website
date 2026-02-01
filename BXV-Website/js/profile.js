/**
 * BXV Website - User Profile System
 * Version: 2.0
 * Author: BXV Team
 */

// ==================== PROFILE CONFIG ====================
const PROFILE_CONFIG = {
    maxAvatarSize: 5 * 1024 * 1024, // 5MB
    allowedAvatarTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    saveDelay: 1000, // Auto-save delay in ms
    maxBioLength: 500,
    maxUsernameLength: 30,
    sessionTimeout: 30 * 60 * 1000, // 30 minutes
    enableTwoFactor: false,
    enableEmailNotifications: true
};

// ==================== GLOBAL VARIABLES ====================
let currentUser = null;
let userProfile = null;
let isEditing = false;
let autoSaveTimeout = null;
let unsavedChanges = false;
let profileInitialized = false;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    if (!profileInitialized) {
        initProfileSystem();
        profileInitialized = true;
    }
});

/**
 * Initialize the profile system
 */
function initProfileSystem() {
    // Check if user is logged in
    if (!checkAuthentication()) {
        redirectToLogin();
        return;
    }

    // Load user data
    loadUserData();
    
    // Initialize UI components
    initProfileUI();
    
    // Load profile data
    loadProfileData();
    
    // Initialize event listeners
    initEventListeners();
    
    // Start session timer
    startSessionTimer();
    
    console.log('Profile System Initialized');
}

/**
 * Check if user is authenticated
 * @returns {boolean} True if authenticated
 */
function checkAuthentication() {
    const loggedIn = localStorage.getItem('loggedIn');
    const username = localStorage.getItem('username');
    
    return loggedIn === 'yes' && username;
}

/**
 * Redirect to login page
 */
function redirectToLogin() {
    window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname);
}

// ==================== USER DATA FUNCTIONS ====================

/**
 * Load user data from localStorage
 */
function loadUserData() {
    const username = localStorage.getItem('username');
    const userRole = localStorage.getItem('userRole') || 'user';
    
    // Try to get user from users database
    const users = JSON.parse(localStorage.getItem('bxv_users')) || [
        { username: "admin", password: "123", role: "admin", email: "admin@bxv.com" },
        { username: "user", password: "pass", role: "user", email: "user@example.com" }
    ];
    
    currentUser = users.find(u => u.username === username);
    
    if (!currentUser) {
        // Create default user object
        currentUser = {
            username: username,
            role: userRole,
            email: username + '@example.com',
            joinedDate: new Date().toISOString()
        };
    }
    
    // Update UI with username
    updateUsernameDisplay();
}

/**
 * Load profile data from localStorage
 */
function loadProfileData() {
    // Load profile from localStorage
    const savedProfile = JSON.parse(localStorage.getItem(`bxv_profile_${currentUser.username}`));
    
    if (savedProfile) {
        userProfile = savedProfile;
    } else {
        // Create default profile
        userProfile = createDefaultProfile();
        saveProfileData();
    }
    
    // Populate profile form
    populateProfileForm();
    
    // Update profile stats
    updateProfileStats();
    
    // Load recent activity
    loadRecentActivity();
    
    // Load orders
    loadUserOrders();
    
    // Load wishlist
    loadWishlist();
    
    // Load notifications
    loadUserNotifications();
}

/**
 * Create default profile
 * @returns {Object} Default profile object
 */
function createDefaultProfile() {
    return {
        personalInfo: {
            fullName: '',
            email: currentUser.email || '',
            phone: '',
            location: '',
            website: '',
            birthday: '',
            gender: 'prefer-not-to-say'
        },
        preferences: {
            theme: 'dark',
            language: 'en',
            currency: 'USD',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            emailNotifications: true,
            pushNotifications: true,
            twoFactorAuth: false,
            privacyMode: 'public'
        },
        security: {
            lastPasswordChange: null,
            lastLogin: new Date().toISOString(),
            loginHistory: [],
            trustedDevices: []
        },
        social: {
            discord: '',
            twitter: '',
            github: '',
            telegram: ''
        },
        bio: 'Welcome to my BXV profile!',
        avatar: null,
        coverImage: null,
        stats: {
            joinDate: new Date().toISOString(),
            totalOrders: 0,
            totalSpent: 0,
            memberLevel: 'Bronze',
            badges: ['new-member']
        },
        settings: {
            emailVerified: false,
            profileComplete: false,
            lastUpdated: new Date().toISOString()
        }
    };
}

/**
 * Save profile data to localStorage
 */
function saveProfileData() {
    if (!userProfile) return;
    
    // Update timestamp
    userProfile.settings.lastUpdated = new Date().toISOString();
    
    // Calculate profile completion
    userProfile.settings.profileComplete = calculateProfileCompletion();
    
    // Save to localStorage
    localStorage.setItem(`bxv_profile_${currentUser.username}`, JSON.stringify(userProfile));
    
    // Update UI
    updateProfileCompletion();
    
    // Dispatch event
    document.dispatchEvent(new CustomEvent('profileSaved', { detail: userProfile }));
    
    console.log('Profile saved');
}

/**
 * Auto-save profile data
 */
function autoSaveProfile() {
    if (autoSaveTimeout) {
        clearTimeout(autoSaveTimeout);
    }
    
    autoSaveTimeout = setTimeout(() => {
        if (unsavedChanges) {
            saveProfileData();
            unsavedChanges = false;
            showNotification('Profile saved automatically', 'success');
        }
    }, PROFILE_CONFIG.saveDelay);
}

// ==================== UI FUNCTIONS ====================

/**
 * Initialize profile UI components
 */
function initProfileUI() {
    // Set page title
    document.title = `${currentUser.username} - Profile | BXV`;
    
    // Initialize tabs
    initProfileTabs();
    
    // Initialize avatar upload
    initAvatarUpload();
    
    // Initialize theme selector
    initThemeSelector();
    
    // Initialize password strength meter
    initPasswordStrengthMeter();
    
    // Initialize security settings
    initSecuritySettings();
    
    // Initialize export functionality
    initExportFunctionality();
}

/**
 * Initialize profile tabs
 */
function initProfileTabs() {
    const tabButtons = document.querySelectorAll('.profile-tab-btn');
    const tabContents = document.querySelectorAll('.profile-tab-content');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            // Update active tab button
            tabButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            // Show corresponding tab content
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === tabId) {
                    content.classList.add('active');
                }
            });
            
            // Load tab-specific data
            loadTabData(tabId);
            
            // Track tab change
            trackProfileEvent('tab_change', tabId);
        });
    });
}

/**
 * Load data for specific tab
 * @param {string} tabId - Tab ID
 */
function loadTabData(tabId) {
    switch(tabId) {
        case 'overview':
            updateProfileStats();
            loadRecentActivity();
            break;
        case 'edit':
            populateProfileForm();
            break;
        case 'orders':
            loadUserOrders();
            break;
        case 'security':
            loadSecurityHistory();
            break;
        case 'notifications':
            loadUserNotifications();
            break;
        case 'wishlist':
            loadWishlist();
            break;
        case 'settings':
            loadUserSettings();
            break;
    }
}

/**
 * Populate profile form with data
 */
function populateProfileForm() {
    if (!userProfile) return;
    
    // Personal Info
    setFormValue('fullName', userProfile.personalInfo.fullName);
    setFormValue('email', userProfile.personalInfo.email);
    setFormValue('phone', userProfile.personalInfo.phone);
    setFormValue('location', userProfile.personalInfo.location);
    setFormValue('website', userProfile.personalInfo.website);
    setFormValue('birthday', userProfile.personalInfo.birthday);
    setFormValue('gender', userProfile.personalInfo.gender);
    
    // Bio
    const bioTextarea = document.getElementById('bio');
    if (bioTextarea) {
        bioTextarea.value = userProfile.bio || '';
        updateCharCount('bio', bioTextarea.value.length);
    }
    
    // Social Links
    setFormValue('discord', userProfile.social.discord);
    setFormValue('twitter', userProfile.social.twitter);
    setFormValue('github', userProfile.social.github);
    setFormValue('telegram', userProfile.social.telegram);
    
    // Preferences
    setFormValue('theme', userProfile.preferences.theme);
    setFormValue('language', userProfile.preferences.language);
    setFormValue('currency', userProfile.preferences.currency);
    setFormValue('timezone', userProfile.preferences.timezone);
    setFormValue('emailNotifications', userProfile.preferences.emailNotifications);
    setFormValue('pushNotifications', userProfile.preferences.pushNotifications);
    setFormValue('twoFactorAuth', userProfile.preferences.twoFactorAuth);
    setFormValue('privacyMode', userProfile.preferences.privacyMode);
    
    // Update avatar preview
    updateAvatarPreview();
    
    // Update cover image preview
    updateCoverPreview();
}

/**
 * Set form field value
 * @param {string} fieldId - Field ID
 * @param {any} value - Field value
 */
function setFormValue(fieldId, value) {
    const element = document.getElementById(fieldId);
    if (!element) return;
    
    if (element.type === 'checkbox' || element.type === 'radio') {
        element.checked = Boolean(value);
    } else {
        element.value = value || '';
    }
}

/**
 * Update username display
 */
function updateUsernameDisplay() {
    // Update in navigation
    const usernameElements = document.querySelectorAll('.username-display, #profileUsername');
    usernameElements.forEach(element => {
        element.textContent = currentUser.username;
    });
    
    // Update in profile header
    const profileName = document.getElementById('profileName');
    if (profileName) {
        profileName.textContent = userProfile.personalInfo.fullName || currentUser.username;
    }
    
    // Update user role
    const roleElements = document.querySelectorAll('.user-role');
    roleElements.forEach(element => {
        element.textContent = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);
        element.className = `user-role role-${currentUser.role}`;
    });
}

/**
 * Update avatar preview
 */
function updateAvatarPreview() {
    const avatarPreview = document.getElementById('avatarPreview');
    if (!avatarPreview) return;
    
    if (userProfile.avatar) {
        // If avatar is base64 string
        if (userProfile.avatar.startsWith('data:image')) {
            avatarPreview.src = userProfile.avatar;
        } else {
            // If avatar is URL
            avatarPreview.src = userProfile.avatar;
        }
    } else {
        // Default avatar based on username
        const colors = ['00cfff', '8a3ffc', '00ff88', 'ffaa00', 'ff4444'];
        const colorIndex = currentUser.username.length % colors.length;
        const backgroundColor = colors[colorIndex];
        
        // Generate initials
        const initials = currentUser.username.charAt(0).toUpperCase();
        
        // Create SVG avatar
        const svg = `
            <svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                <circle cx="100" cy="100" r="100" fill="#${backgroundColor}"/>
                <text x="100" y="120" text-anchor="middle" font-family="Arial, sans-serif" font-size="80" font-weight="bold" fill="white">${initials}</text>
            </svg>
        `;
        
        avatarPreview.src = 'data:image/svg+xml;base64,' + btoa(svg);
    }
}

/**
 * Update cover image preview
 */
function updateCoverPreview() {
    const coverPreview = document.getElementById('coverPreview');
    if (!coverPreview) return;
    
    if (userProfile.coverImage) {
        coverPreview.style.backgroundImage = `url('${userProfile.coverImage}')`;
        coverPreview.classList.add('has-cover');
    } else {
        coverPreview.style.backgroundImage = '';
        coverPreview.classList.remove('has-cover');
    }
}

/**
 * Update profile stats
 */
function updateProfileStats() {
    if (!userProfile) return;
    
    // Update stats elements
    setStatValue('statJoinDate', formatDate(userProfile.stats.joinDate));
    setStatValue('statTotalOrders', userProfile.stats.totalOrders);
    setStatValue('statTotalSpent', `$${userProfile.stats.totalSpent.toFixed(2)}`);
    setStatValue('statMemberLevel', userProfile.stats.memberLevel);
    
    // Update badges
    updateBadgesDisplay();
    
    // Update progress bars
    updateProgressBars();
}

/**
 * Set stat value
 * @param {string} elementId - Element ID
 * @param {any} value - Value to set
 */
function setStatValue(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = value;
    }
}

/**
 * Update badges display
 */
function updateBadgesDisplay() {
    const badgesContainer = document.getElementById('profileBadges');
    if (!badgesContainer || !userProfile.stats.badges) return;
    
    badgesContainer.innerHTML = '';
    
    const badgeConfig = {
        'new-member': { icon: 'fas fa-star', color: 'var(--primary)', title: 'New Member' },
        'verified': { icon: 'fas fa-check-circle', color: 'var(--success)', title: 'Verified' },
        'premium': { icon: 'fas fa-crown', color: 'var(--warning)', title: 'Premium User' },
        'vip': { icon: 'fas fa-gem', color: 'var(--purple)', title: 'VIP Member' },
        'early-adopter': { icon: 'fas fa-rocket', color: 'var(--info)', title: 'Early Adopter' },
        'top-buyer': { icon: 'fas fa-shopping-cart', color: 'var(--success)', title: 'Top Buyer' },
        'active-user': { icon: 'fas fa-fire', color: 'var(--danger)', title: 'Active User' },
        'contributor': { icon: 'fas fa-code', color: 'var(--primary)', title: 'Contributor' }
    };
    
    userProfile.stats.badges.forEach(badgeId => {
        const badge = badgeConfig[badgeId];
        if (badge) {
            const badgeEl = document.createElement('div');
            badgeEl.className = 'profile-badge';
            badgeEl.title = badge.title;
            badgeEl.innerHTML = `<i class="${badge.icon}"></i>`;
            badgeEl.style.color = badge.color;
            badgesContainer.appendChild(badgeEl);
        }
    });
}

/**
 * Update progress bars
 */
function updateProgressBars() {
    // Profile completion
    const completion = calculateProfileCompletion();
    const completionBar = document.getElementById('profileCompletionBar');
    const completionText = document.getElementById('profileCompletionText');
    
    if (completionBar) {
        completionBar.style.width = `${completion}%`;
        completionBar.setAttribute('aria-valuenow', completion);
    }
    
    if (completionText) {
        completionText.textContent = `${completion}% Complete`;
    }
    
    // Member level progress
    const levelProgress = calculateLevelProgress();
    const levelBar = document.getElementById('levelProgressBar');
    const levelText = document.getElementById('levelProgressText');
    
    if (levelBar) {
        levelBar.style.width = `${levelProgress}%`;
        levelBar.setAttribute('aria-valuenow', levelProgress);
    }
    
    if (levelText) {
        levelText.textContent = `${levelProgress}% to next level`;
    }
}

/**
 * Calculate profile completion percentage
 * @returns {number} Completion percentage
 */
function calculateProfileCompletion() {
    if (!userProfile) return 0;
    
    let completedFields = 0;
    const totalFields = 10; // Adjust based on your form fields
    
    // Check personal info
    if (userProfile.personalInfo.fullName) completedFields++;
    if (userProfile.personalInfo.email) completedFields++;
    if (userProfile.personalInfo.phone) completedFields++;
    if (userProfile.bio && userProfile.bio.length > 10) completedFields++;
    if (userProfile.avatar) completedFields++;
    
    // Check social links
    if (userProfile.social.discord) completedFields++;
    if (userProfile.social.twitter) completedFields++;
    
    // Check preferences
    if (userProfile.preferences.theme) completedFields++;
    if (userProfile.preferences.language) completedFields++;
    if (userProfile.preferences.currency) completedFields++;
    
    return Math.round((completedFields / totalFields) * 100);
}

/**
 * Calculate level progress
 * @returns {number} Level progress percentage
 */
function calculateLevelProgress() {
    const levels = {
        'Bronze': 0,
        'Silver': 1000,
        'Gold': 5000,
        'Platinum': 10000,
        'Diamond': 25000
    };
    
    const currentLevel = userProfile.stats.memberLevel;
    const spent = userProfile.stats.totalSpent;
    
    const levelOrder = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];
    const currentIndex = levelOrder.indexOf(currentLevel);
    
    if (currentIndex === -1 || currentIndex === levelOrder.length - 1) {
        return 100; // Max level or unknown level
    }
    
    const nextLevel = levelOrder[currentIndex + 1];
    const currentThreshold = levels[currentLevel];
    const nextThreshold = levels[nextLevel];
    
    const progress = ((spent - currentThreshold) / (nextThreshold - currentThreshold)) * 100;
    return Math.min(Math.max(progress, 0), 100);
}

/**
 * Update profile completion display
 */
function updateProfileCompletion() {
    const completion = calculateProfileCompletion();
    const completionElement = document.getElementById('profileCompletion');
    
    if (completionElement) {
        completionElement.textContent = `${completion}%`;
        completionElement.className = `profile-completion ${completion >= 80 ? 'high' : completion >= 50 ? 'medium' : 'low'}`;
    }
}

// ==================== EVENT LISTENERS ====================

/**
 * Initialize event listeners
 */
function initEventListeners() {
    // Form input listeners for auto-save
    const formInputs = document.querySelectorAll('#profileForm input, #profileForm textarea, #profileForm select');
    formInputs.forEach(input => {
        input.addEventListener('input', function() {
            unsavedChanges = true;
            autoSaveProfile();
            
            // Update character count for bio
            if (this.id === 'bio') {
                updateCharCount('bio', this.value.length);
            }
        });
        
        input.addEventListener('change', function() {
            updateProfileField(this.id, this.value);
        });
    });
    
    // Save button
    const saveButton = document.getElementById('saveProfileBtn');
    if (saveButton) {
        saveButton.addEventListener('click', saveProfile);
    }
    
    // Cancel button
    const cancelButton = document.getElementById('cancelEditBtn');
    if (cancelButton) {
        cancelButton.addEventListener('click', cancelEdit);
    }
    
    // Edit button
    const editButton = document.getElementById('editProfileBtn');
    if (editButton) {
        editButton.addEventListener('click', enableEditMode);
    }
    
    // Change password form
    const changePasswordForm = document.getElementById('changePasswordForm');
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', changePassword);
    }
    
    // Delete account button
    const deleteAccountBtn = document.getElementById('deleteAccountBtn');
    if (deleteAccountBtn) {
        deleteAccountBtn.addEventListener('click', confirmDeleteAccount);
    }
    
    // Export data button
    const exportDataBtn = document.getElementById('exportDataBtn');
    if (exportDataBtn) {
        exportDataBtn.addEventListener('click', exportUserData);
    }
    
    // Theme toggle
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
    
    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    // Avatar upload
    const avatarUpload = document.getElementById('avatarUpload');
    if (avatarUpload) {
        avatarUpload.addEventListener('change', handleAvatarUpload);
    }
    
    // Cover upload
    const coverUpload = document.getElementById('coverUpload');
    if (coverUpload) {
        coverUpload.addEventListener('change', handleCoverUpload);
    }
    
    // Remove avatar button
    const removeAvatarBtn = document.getElementById('removeAvatarBtn');
    if (removeAvatarBtn) {
        removeAvatarBtn.addEventListener('click', removeAvatar);
    }
    
    // Remove cover button
    const removeCoverBtn = document.getElementById('removeCoverBtn');
    if (removeCoverBtn) {
        removeCoverBtn.addEventListener('click', removeCover);
    }
    
    // Bio character counter
    const bioTextarea = document.getElementById('bio');
    if (bioTextarea) {
        bioTextarea.addEventListener('input', function() {
            updateCharCount('bio', this.value.length);
        });
    }
}

/**
 * Initialize avatar upload
 */
function initAvatarUpload() {
    const avatarUpload = document.getElementById('avatarUpload');
    const avatarDropzone = document.getElementById('avatarDropzone');
    
    if (avatarDropzone) {
        // Drag and drop events
        avatarDropzone.addEventListener('dragover', function(e) {
            e.preventDefault();
            this.classList.add('dragover');
        });
        
        avatarDropzone.addEventListener('dragleave', function() {
            this.classList.remove('dragover');
        });
        
        avatarDropzone.addEventListener('drop', function(e) {
            e.preventDefault();
            this.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                handleAvatarFile(files[0]);
            }
        });
        
        // Click to upload
        avatarDropzone.addEventListener('click', function() {
            avatarUpload.click();
        });
    }
}

/**
 * Handle avatar upload
 * @param {Event} e - File input event
 */
function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (file) {
        handleAvatarFile(file);
    }
}

/**
 * Handle avatar file
 * @param {File} file - Image file
 */
function handleAvatarFile(file) {
    // Validate file
    if (!PROFILE_CONFIG.allowedAvatarTypes.includes(file.type)) {
        showNotification('Please upload a valid image file (JPEG, PNG, GIF, WebP)', 'error');
        return;
    }
    
    if (file.size > PROFILE_CONFIG.maxAvatarSize) {
        showNotification(`File size must be less than ${PROFILE_CONFIG.maxAvatarSize / (1024 * 1024)}MB`, 'error');
        return;
    }
    
    // Show loading
    showLoading('avatarPreview', 'Uploading...');
    
    // Read file as data URL
    const reader = new FileReader();
    reader.onload = function(e) {
        userProfile.avatar = e.target.result;
        updateAvatarPreview();
        unsavedChanges = true;
        autoSaveProfile();
        showNotification('Avatar updated successfully', 'success');
    };
    reader.onerror = function() {
        showNotification('Failed to upload avatar', 'error');
    };
    reader.readAsDataURL(file);
}

/**
 * Remove avatar
 */
function removeAvatar() {
    if (confirm('Are you sure you want to remove your avatar?')) {
        userProfile.avatar = null;
        updateAvatarPreview();
        unsavedChanges = true;
        autoSaveProfile();
        showNotification('Avatar removed', 'info');
    }
}

/**
 * Handle cover image upload
 * @param {Event} e - File input event
 */
function handleCoverUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file
    if (!PROFILE_CONFIG.allowedAvatarTypes.includes(file.type)) {
        showNotification('Please upload a valid image file (JPEG, PNG, GIF, WebP)', 'error');
        return;
    }
    
    if (file.size > PROFILE_CONFIG.maxAvatarSize) {
        showNotification(`File size must be less than ${PROFILE_CONFIG.maxAvatarSize / (1024 * 1024)}MB`, 'error');
        return;
    }
    
    // Read file as data URL
    const reader = new FileReader();
    reader.onload = function(e) {
        userProfile.coverImage = e.target.result;
        updateCoverPreview();
        unsavedChanges = true;
        autoSaveProfile();
        showNotification('Cover image updated successfully', 'success');
    };
    reader.readAsDataURL(file);
}

/**
 * Remove cover image
 */
function removeCover() {
    if (confirm('Are you sure you want to remove your cover image?')) {
        userProfile.coverImage = null;
        updateCoverPreview();
        unsavedChanges = true;
        autoSaveProfile();
        showNotification('Cover image removed', 'info');
    }
}

// ==================== PROFILE ACTIONS ====================

/**
 * Enable edit mode
 */
function enableEditMode() {
    isEditing = true;
    document.getElementById('profileForm').classList.add('editing');
    document.getElementById('editProfileBtn').style.display = 'none';
    document.getElementById('saveProfileBtn').style.display = 'inline-flex';
    document.getElementById('cancelEditBtn').style.display = 'inline-flex';
    
    // Enable all form fields
    const formInputs = document.querySelectorAll('#profileForm input, #profileForm textarea, #profileForm select');
    formInputs.forEach(input => {
        input.disabled = false;
        input.readOnly = false;
    });
    
    showNotification('Edit mode enabled', 'info');
}

/**
 * Save profile
 */
function saveProfile() {
    // Validate form
    if (!validateProfileForm()) {
        return;
    }
    
    // Update profile object from form
    updateProfileFromForm();
    
    // Save to localStorage
    saveProfileData();
    
    // Exit edit mode
    exitEditMode();
    
    // Show success message
    showNotification('Profile saved successfully', 'success');
    
    // Track event
    trackProfileEvent('profile_saved');
}

/**
 * Cancel edit
 */
function cancelEdit() {
    if (unsavedChanges) {
        if (!confirm('You have unsaved changes. Are you sure you want to cancel?')) {
            return;
        }
    }
    
    // Reload profile data
    populateProfileForm();
    exitEditMode();
    showNotification('Edit cancelled', 'info');
}

/**
 * Exit edit mode
 */
function exitEditMode() {
    isEditing = false;
    unsavedChanges = false;
    
    document.getElementById('profileForm').classList.remove('editing');
    document.getElementById('editProfileBtn').style.display = 'inline-flex';
    document.getElementById('saveProfileBtn').style.display = 'none';
    document.getElementById('cancelEditBtn').style.display = 'none';
    
    // Disable form fields
    const formInputs = document.querySelectorAll('#profileForm input, #profileForm textarea, #profileForm select');
    formInputs.forEach(input => {
        input.disabled = true;
        input.readOnly = true;
    });
}

/**
 * Validate profile form
 * @returns {boolean} True if valid
 */
function validateProfileForm() {
    const email = document.getElementById('email').value;
    const website = document.getElementById('website').value;
    
    // Validate email
    if (email && !isValidEmail(email)) {
        showNotification('Please enter a valid email address', 'error');
        return false;
    }
    
    // Validate website URL
    if (website && !isValidUrl(website)) {
        showNotification('Please enter a valid website URL', 'error');
        return false;
    }
    
    return true;
}

/**
 * Update profile from form
 */
function updateProfileFromForm() {
    if (!userProfile) return;
    
    // Personal Info
    userProfile.personalInfo.fullName = document.getElementById('fullName').value;
    userProfile.personalInfo.email = document.getElementById('email').value;
    userProfile.personalInfo.phone = document.getElementById('phone').value;
    userProfile.personalInfo.location = document.getElementById('location').value;
    userProfile.personalInfo.website = document.getElementById('website').value;
    userProfile.personalInfo.birthday = document.getElementById('birthday').value;
    userProfile.personalInfo.gender = document.getElementById('gender').value;
    
    // Bio
    userProfile.bio = document.getElementById('bio').value;
    
    // Social Links
    userProfile.social.discord = document.getElementById('discord').value;
    userProfile.social.twitter = document.getElementById('twitter').value;
    userProfile.social.github = document.getElementById('github').value;
    userProfile.social.telegram = document.getElementById('telegram').value;
    
    // Preferences
    userProfile.preferences.theme = document.getElementById('theme').value;
    userProfile.preferences.language = document.getElementById('language').value;
    userProfile.preferences.currency = document.getElementById('currency').value;
    userProfile.preferences.timezone = document.getElementById('timezone').value;
    userProfile.preferences.emailNotifications = document.getElementById('emailNotifications').checked;
    userProfile.preferences.pushNotifications = document.getElementById('pushNotifications').checked;
    userProfile.preferences.twoFactorAuth = document.getElementById('twoFactorAuth').checked;
    userProfile.preferences.privacyMode = document.getElementById('privacyMode').value;
    
    // Update username display
    updateUsernameDisplay();
}

/**
 * Update specific profile field
 * @param {string} fieldId - Field ID
 * @param {any} value - Field value
 */
function updateProfileField(fieldId, value) {
    if (!userProfile) return;
    
    const fieldMap = {
        'fullName': 'personalInfo.fullName',
        'email': 'personalInfo.email',
        'phone': 'personalInfo.phone',
        'location': 'personalInfo.location',
        'website': 'personalInfo.website',
        'birthday': 'personalInfo.birthday',
        'gender': 'personalInfo.gender',
        'bio': 'bio',
        'discord': 'social.discord',
        'twitter': 'social.twitter',
        'github': 'social.github',
        'telegram': 'social.telegram',
        'theme': 'preferences.theme',
        'language': 'preferences.language',
        'currency': 'preferences.currency',
        'timezone': 'preferences.timezone',
        'emailNotifications': 'preferences.emailNotifications',
        'pushNotifications': 'preferences.pushNotifications',
        'twoFactorAuth': 'preferences.twoFactorAuth',
        'privacyMode': 'preferences.privacyMode'
    };
    
    const path = fieldMap[fieldId];
    if (path) {
        // Set value using path
        const keys = path.split('.');
        let obj = userProfile;
        for (let i = 0; i < keys.length - 1; i++) {
            obj = obj[keys[i]];
        }
        obj[keys[keys.length - 1]] = value;
        
        unsavedChanges = true;
    }
}

// ==================== SECURITY FUNCTIONS ====================

/**
 * Initialize security settings
 */
function initSecuritySettings() {
    // Load login history
    loadSecurityHistory();
    
    // Initialize 2FA if enabled
    if (PROFILE_CONFIG.enableTwoFactor) {
        initTwoFactorAuth();
    }
}

/**
 * Change password
 * @param {Event} e - Form submit event
 */
function changePassword(e) {
    e.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // Validate
    if (!currentPassword || !newPassword || !confirmPassword) {
        showNotification('Please fill all password fields', 'error');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        showNotification('New passwords do not match', 'error');
        return;
    }
    
    if (newPassword.length < 6) {
        showNotification('Password must be at least 6 characters', 'error');
        return;
    }
    
    // Verify current password
    const users = JSON.parse(localStorage.getItem('bxv_users')) || [];
    const userIndex = users.findIndex(u => u.username === currentUser.username);
    
    if (userIndex === -1 || users[userIndex].password !== currentPassword) {
        showNotification('Current password is incorrect', 'error');
        return;
    }
    
    // Update password
    users[userIndex].password = newPassword;
    localStorage.setItem('bxv_users', JSON.stringify(users));
    
    // Update security info
    userProfile.security.lastPasswordChange = new Date().toISOString();
    saveProfileData();
    
    // Clear form
    e.target.reset();
    
    // Show success
    showNotification('Password changed successfully', 'success');
    
    // Track event
    trackProfileEvent('password_changed');
}

/**
 * Initialize password strength meter
 */
function initPasswordStrengthMeter() {
    const passwordInput = document.getElementById('newPassword');
    const strengthMeter = document.getElementById('passwordStrength');
    
    if (!passwordInput || !strengthMeter) return;
    
    passwordInput.addEventListener('input', function() {
        const strength = calculatePasswordStrength(this.value);
        updateStrengthMeter(strengthMeter, strength);
    });
}

/**
 * Calculate password strength
 * @param {string} password - Password to check
 * @returns {number} Strength score (0-100)
 */
function calculatePasswordStrength(password) {
    if (!password) return 0;
    
    let score = 0;
    
    // Length
    if (password.length >= 8) score += 25;
    if (password.length >= 12) score += 15;
    
    // Complexity
    if (/[a-z]/.test(password)) score += 10;
    if (/[A-Z]/.test(password)) score += 15;
    if (/[0-9]/.test(password)) score += 15;
    if (/[^a-zA-Z0-9]/.test(password)) score += 20;
    
    return Math.min(score, 100);
}

/**
 * Update strength meter
 * @param {HTMLElement} meter - Strength meter element
 * @param {number} strength - Strength score
 */
function updateStrengthMeter(meter, strength) {
    if (!meter) return;
    
    const bars = meter.querySelectorAll('.strength-bar');
    const text = meter.querySelector('.strength-text');
    
    // Reset all bars
    bars.forEach(bar => {
        bar.classList.remove('weak', 'fair', 'good', 'strong');
    });
    
    // Update based on strength
    let level = '';
    let activeBars = 0;
    
    if (strength >= 75) {
        level = 'strong';
        activeBars = 4;
    } else if (strength >= 50) {
        level = 'good';
        activeBars = 3;
    } else if (strength >= 25) {
        level = 'fair';
        activeBars = 2;
    } else if (strength > 0) {
        level = 'weak';
        activeBars = 1;
    }
    
    // Activate bars
    for (let i = 0; i < activeBars; i++) {
        bars[i].classList.add(level);
    }
    
    // Update text
    if (text) {
        text.textContent = level ? level.charAt(0).toUpperCase() + level.slice(1) : '';
        text.className = `strength-text ${level}`;
    }
}

/**
 * Load security history
 */
function loadSecurityHistory() {
    const historyContainer = document.getElementById('securityHistory');
    if (!historyContainer || !userProfile.security.loginHistory) return;
    
    let historyHTML = '';
    
    // Get last 10 logins
    const recentLogins = userProfile.security.loginHistory
        .slice(-10)
        .reverse();
    
    if (recentLogins.length === 0) {
        historyHTML = '<div class="empty-state">No login history yet</div>';
    } else {
        recentLogins.forEach(login => {
            historyHTML += `
                <div class="history-item">
                    <div class="history-icon">
                        <i class="fas fa-sign-in-alt"></i>
                    </div>
                    <div class="history-details">
                        <div class="history-title">Successful Login</div>
                        <div class="history-info">
                            <span>${formatDate(login.timestamp)}</span>
                            <span>•</span>
                            <span>${login.ip || 'Unknown IP'}</span>
                            <span>•</span>
                            <span>${login.device || 'Unknown Device'}</span>
                        </div>
                    </div>
                </div>
            `;
        });
    }
    
    historyContainer.innerHTML = historyHTML;
}

/**
 * Initialize two-factor authentication
 */
function initTwoFactorAuth() {
    const twoFactorToggle = document.getElementById('twoFactorAuth');
    const twoFactorSetup = document.getElementById('twoFactorSetup');
    
    if (!twoFactorToggle || !twoFactorSetup) return;
    
    twoFactorToggle.addEventListener('change', function() {
        if (this.checked) {
            twoFactorSetup.style.display = 'block';
            setupTwoFactorAuth();
        } else {
            twoFactorSetup.style.display = 'none';
            disableTwoFactorAuth();
        }
    });
}

/**
 * Setup two-factor authentication
 */
function setupTwoFactorAuth() {
    // This would typically generate a QR code for Google Authenticator
    // For demo purposes, we'll show a mock setup
    const twoFactorCode = document.getElementById('twoFactorCode');
    if (twoFactorCode) {
        // Generate a mock secret key
        const secretKey = generateSecretKey();
        twoFactorCode.textContent = secretKey;
        
        // Show QR code (mock)
        const qrCode = document.getElementById('twoFactorQR');
        if (qrCode) {
            qrCode.innerHTML = `
                <div class="qr-mock">
                    <div class="qr-grid">
                        ${Array(25).fill('<div class="qr-cell"></div>').join('')}
                    </div>
                    <p>Scan with Google Authenticator</p>
                </div>
            `;
        }
    }
}

/**
 * Disable two-factor authentication
 */
function disableTwoFactorAuth() {
    showNotification('Two-factor authentication disabled', 'info');
}

/**
 * Generate a mock secret key
 * @returns {string} Secret key
 */
function generateSecretKey() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let key = '';
    for (let i = 0; i < 16; i++) {
        key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
}

// ==================== DATA LOADING ====================

/**
 * Load recent activity
 */
function loadRecentActivity() {
    const activityContainer = document.getElementById('recentActivity');
    if (!activityContainer) return;
    
    // Get activity from localStorage
    const activity = JSON.parse(localStorage.getItem(`bxv_activity_${currentUser.username}`)) || [];
    
    let activityHTML = '';
    
    if (activity.length === 0) {
        activityHTML = '<div class="empty-state">No recent activity</div>';
    } else {
        // Get last 10 activities
        const recentActivity = activity.slice(-10).reverse();
        
        recentActivity.forEach(item => {
            activityHTML += `
                <div class="activity-item">
                    <div class="activity-icon ${item.type}">
                        <i class="${getActivityIcon(item.type)}"></i>
                    </div>
                    <div class="activity-content">
                        <div class="activity-title">${item.title}</div>
                        <div class="activity-desc">${item.description}</div>
                        <div class="activity-time">${formatTimeAgo(item.timestamp)}</div>
                    </div>
                </div>
            `;
        });
    }
    
    activityContainer.innerHTML = activityHTML;
}

/**
 * Get activity icon based on type
 * @param {string} type - Activity type
 * @returns {string} Icon class
 */
function getActivityIcon(type) {
    const icons = {
        'login': 'fas fa-sign-in-alt',
        'logout': 'fas fa-sign-out-alt',
        'purchase': 'fas fa-shopping-cart',
        'profile_update': 'fas fa-user-edit',
        'password_change': 'fas fa-key',
        'order': 'fas fa-box',
        'download': 'fas fa-download',
        'message': 'fas fa-envelope',
        'notification': 'fas fa-bell'
    };
    
    return icons[type] || 'fas fa-circle';
}

/**
 * Load user orders
 */
function loadUserOrders() {
    const ordersContainer = document.getElementById('userOrders');
    if (!ordersContainer) return;
    
    // Get orders from localStorage
    const orders = JSON.parse(localStorage.getItem(`bxv_orders_${currentUser.username}`)) || [];
    
    let ordersHTML = '';
    
    if (orders.length === 0) {
        ordersHTML = `
            <div class="empty-state">
                <i class="fas fa-shopping-cart"></i>
                <h3>No orders yet</h3>
                <p>Start shopping to see your orders here</p>
                <a href="store.html" class="btn btn-primary">Browse Store</a>
            </div>
        `;
    } else {
        // Get last 5 orders
        const recentOrders = orders.slice(-5).reverse();
        
        recentOrders.forEach(order => {
            ordersHTML += `
                <div class="order-card">
                    <div class="order-header">
                        <div class="order-id">Order #${order.id}</div>
                        <div class="order-status ${order.status}">${order.status}</div>
                    </div>
                    <div class="order-details">
                        <div class="order-date">${formatDate(order.date)}</div>
                        <div class="order-total">$${order.total.toFixed(2)}</div>
                    </div>
                    <div class="order-items">
                        ${order.items.map(item => `
                            <div class="order-item">
                                <span class="item-name">${item.name}</span>
                                <span class="item-quantity">x${item.quantity}</span>
                                <span class="item-price">$${item.price.toFixed(2)}</span>
                            </div>
                        `).join('')}
                    </div>
                    <div class="order-actions">
                        <button class="btn btn-sm" onclick="viewOrder('${order.id}')">View Details</button>
                        ${order.status === 'delivered' ? 
                            `<button class="btn btn-sm btn-secondary" onclick="downloadProduct('${order.items[0]?.id}')">Download</button>` : ''}
                    </div>
                </div>
            `;
        });
    }
    
    ordersContainer.innerHTML = ordersHTML;
}

/**
 * Load wishlist
 */
function loadWishlist() {
    const wishlistContainer = document.getElementById('userWishlist');
    if (!wishlistContainer) return;
    
    // Get wishlist from localStorage
    const wishlist = JSON.parse(localStorage.getItem('bxv_wishlist')) || [];
    
    let wishlistHTML = '';
    
    if (wishlist.length === 0) {
        wishlistHTML = `
            <div class="empty-state">
                <i class="fas fa-heart"></i>
                <h3>Wishlist is empty</h3>
                <p>Add products to your wishlist to see them here</p>
                <a href="store.html" class="btn btn-primary">Browse Store</a>
            </div>
        `;
    } else {
        wishlist.forEach(item => {
            wishlistHTML += `
                <div class="wishlist-item">
                    <div class="wishlist-image">
                        <img src="${item.image || 'https://via.placeholder.com/100x70/0a1520/00cfff?text=Product'}" 
                             alt="${item.name}">
                    </div>
                    <div class="wishlist-info">
                        <h4>${item.name}</h4>
                        <div class="wishlist-price">$${item.price.toFixed(2)}</div>
                        <div class="wishlist-added">Added ${formatTimeAgo(item.addedAt)}</div>
                    </div>
                    <div class="wishlist-actions">
                        <button class="btn btn-sm" onclick="addToCartFromWishlist('${item.id}')">
                            <i class="fas fa-cart-plus"></i> Add to Cart
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="removeFromWishlist('${item.id}')">
                            <i class="fas fa-trash"></i> Remove
                        </button>
                    </div>
                </div>
            `;
        });
    }
    
    wishlistContainer.innerHTML = wishlistHTML;
}

/**
 * Load user notifications
 */
function loadUserNotifications() {
    const notificationsContainer = document.getElementById('userNotifications');
    if (!notificationsContainer) return;
    
    // Get notifications from localStorage
    const notifications = JSON.parse(localStorage.getItem('bxv_notifications')) || [];
    const userNotifications = notifications.filter(n => n.user === currentUser.username);
    
    let notificationsHTML = '';
    
    if (userNotifications.length === 0) {
        notificationsHTML = '<div class="empty-state">No notifications</div>';
    } else {
        // Get last 10 notifications
        const recentNotifications = userNotifications.slice(-10).reverse();
        
        recentNotifications.forEach(notification => {
            notificationsHTML += `
                <div class="notification-item ${notification.read ? 'read' : 'unread'}">
                    <div class="notification-icon ${notification.type}">
                        <i class="${notification.icon || 'fas fa-bell'}"></i>
                    </div>
                    <div class="notification-content">
                        <div class="notification-title">${notification.title}</div>
                        <div class="notification-message">${notification.message}</div>
                        <div class="notification-time">${formatTimeAgo(notification.timestamp)}</div>
                    </div>
                    <div class="notification-actions">
                        ${!notification.read ? 
                            `<button class="btn btn-sm" onclick="markNotificationAsRead('${notification.id}')">Mark as read</button>` : ''}
                    </div>
                </div>
            `;
        });
    }
    
    notificationsContainer.innerHTML = notificationsHTML;
}

/**
 * Load user settings
 */
function loadUserSettings() {
    // Settings are loaded in populateProfileForm()
}

// ==================== EXPORT FUNCTIONALITY ====================

/**
 * Initialize export functionality
 */
function initExportFunctionality() {
    const exportFormat = document.getElementById('exportFormat');
    if (exportFormat) {
        exportFormat.addEventListener('change', function() {
            const formatInfo = document.getElementById('exportFormatInfo');
            if (formatInfo) {
                formatInfo.textContent = getFormatInfo(this.value);
            }
        });
    }
}

/**
 * Export user data
 */
function exportUserData() {
    const format = document.getElementById('exportFormat')?.value || 'json';
    const includePrivate = document.getElementById('exportPrivateData')?.checked || false;
    
    // Prepare data for export
    const exportData = {
        profile: userProfile,
        userInfo: {
            username: currentUser.username,
            role: currentUser.role,
            joinDate: userProfile.stats.joinDate
        },
        exportDate: new Date().toISOString(),
        exportFormat: format
    };
    
    // Remove private data if not included
    if (!includePrivate) {
        delete exportData.profile.security;
        delete exportData.profile.personalInfo.phone;
        delete exportData.profile.personalInfo.birthday;
        delete exportData.profile.social;
    }
    
    // Export based on format
    let dataStr, mimeType, fileExtension;
    
    switch(format) {
        case 'json':
            dataStr = JSON.stringify(exportData, null, 2);
            mimeType = 'application/json';
            fileExtension = 'json';
            break;
            
        case 'csv':
            dataStr = convertToCSV(exportData);
            mimeType = 'text/csv';
            fileExtension = 'csv';
            break;
            
        case 'txt':
            dataStr = convertToText(exportData);
            mimeType = 'text/plain';
            fileExtension = 'txt';
            break;
    }
    
    // Create download link
    const dataUri = 'data:' + mimeType + ';charset=utf-8,' + encodeURIComponent(dataStr);
    const fileName = `bxv-export-${currentUser.username}-${Date.now()}.${fileExtension}`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', fileName);
    linkElement.click();
    
    // Show success message
    showNotification(`Data exported as ${format.toUpperCase()}`, 'success');
    
    // Track event
    trackProfileEvent('data_exported', format);
}

/**
 * Get format info
 * @param {string} format - Export format
 * @returns {string} Format information
 */
function getFormatInfo(format) {
    const info = {
        'json': 'Structured data in JSON format, best for backups',
        'csv': 'Spreadsheet format, good for data analysis',
        'txt': 'Plain text, human-readable format'
    };
    
    return info[format] || '';
}

/**
 * Convert data to CSV
 * @param {Object} data - Data to convert
 * @returns {string} CSV string
 */
function convertToCSV(data) {
    // Simple CSV conversion for profile data
    let csv = 'Category,Field,Value\n';
    
    // Add personal info
    for (const [key, value] of Object.entries(data.profile.personalInfo)) {
        if (value) {
            csv += `Personal Info,${key},${value}\n`;
        }
    }
    
    // Add stats
    for (const [key, value] of Object.entries(data.profile.stats)) {
        csv += `Stats,${key},${value}\n`;
    }
    
    return csv;
}

/**
 * Convert data to text
 * @param {Object} data - Data to convert
 * @returns {string} Text string
 */
function convertToText(data) {
    let text = `BXV Profile Export for ${data.userInfo.username}\n`;
    text += `Exported on: ${formatDate(data.exportDate)}\n`;
    text += '='.repeat(50) + '\n\n';
    
    // Personal Info
    text += 'PERSONAL INFORMATION:\n';
    text += '-'.repeat(30) + '\n';
    for (const [key, value] of Object.entries(data.profile.personalInfo)) {
        if (value) {
            text += `${key}: ${value}\n`;
        }
    }
    text += '\n';
    
    // Stats
    text += 'PROFILE STATS:\n';
    text += '-'.repeat(30) + '\n';
    for (const [key, value] of Object.entries(data.profile.stats)) {
        text += `${key}: ${value}\n`;
    }
    
    return text;
}

// ==================== ACCOUNT MANAGEMENT ====================

/**
 * Confirm account deletion
 */
function confirmDeleteAccount() {
    const modalHTML = `
        <div class="modal-overlay" id="deleteAccountModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-exclamation-triangle"></i> Delete Account</h3>
                    <button class="modal-close" onclick="closeModal('deleteAccountModal')">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="warning-message">
                        <i class="fas fa-exclamation-circle"></i>
                        <p>This action cannot be undone. All your data will be permanently deleted.</p>
                    </div>
                    
                    <div class="delete-confirmation">
                        <p>To confirm, please type your username:</p>
                        <input type="text" id="confirmUsername" class="form-control" placeholder="${currentUser.username}">
                        <p class="help-text">Type <strong>${currentUser.username}</strong> to confirm deletion</p>
                    </div>
                    
                    <div class="delete-options">
                        <label class="checkbox-label">
                            <input type="checkbox" id="deleteAllData">
                            <span>Delete all my data (orders, wishlist, etc.)</span>
                        </label>
                        <label class="checkbox-label">
                            <input type="checkbox" id="exportBeforeDelete">
                            <span>Export my data before deleting</span>
                        </label>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('deleteAccountModal')">Cancel</button>
                    <button class="btn btn-danger" onclick="deleteAccount()" id="confirmDeleteBtn" disabled>
                        <i class="fas fa-trash"></i> Delete Account Permanently
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Add event listener for username confirmation
    const confirmInput = document.getElementById('confirmUsername');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    
    confirmInput.addEventListener('input', function() {
        confirmBtn.disabled = this.value !== currentUser.username;
    });
    
    // Show modal
    document.getElementById('deleteAccountModal').style.display = 'flex';
}

/**
 * Close modal
 * @param {string} modalId - Modal ID
 */
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.remove();
    }
}

/**
 * Delete user account
 */
function deleteAccount() {
    const deleteAllData = document.getElementById('deleteAllData').checked;
    const exportBeforeDelete = document.getElementById('exportBeforeDelete').checked;
    
    // Export data if requested
    if (exportBeforeDelete) {
        exportUserData();
    }
    
    // Remove user data from localStorage
    localStorage.removeItem(`bxv_profile_${currentUser.username}`);
    
    if (deleteAllData) {
        localStorage.removeItem(`bxv_orders_${currentUser.username}`);
        localStorage.removeItem(`bxv_activity_${currentUser.username}`);
        
        // Remove from wishlist
        const wishlist = JSON.parse(localStorage.getItem('bxv_wishlist')) || [];
        const filteredWishlist = wishlist.filter(item => item.username !== currentUser.username);
        localStorage.setItem('bxv_wishlist', JSON.stringify(filteredWishlist));
    }
    
    // Remove user from users list
    const users = JSON.parse(localStorage.getItem('bxv_users')) || [];
    const updatedUsers = users.filter(u => u.username !== currentUser.username);
    localStorage.setItem('bxv_users', JSON.stringify(updatedUsers));
    
    // Clear user session
    localStorage.removeItem('loggedIn');
    localStorage.removeItem('username');
    localStorage.removeItem('userRole');
    
    // Show success message
    showNotification('Account deleted successfully', 'success');
    
    // Redirect to homepage after delay
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}

/**
 * Logout user
 */
function logout() {
    // Add logout activity
    addActivity('logout', 'Logged out', 'User logged out from the system');
    
    // Clear session
    localStorage.removeItem('loggedIn');
    localStorage.removeItem('username');
    localStorage.removeItem('userRole');
    
    // Redirect to login page
    window.location.href = 'login.html';
}

// ==================== THEME FUNCTIONS ====================

/**
 * Initialize theme selector
 */
function initThemeSelector() {
    const themeSelect = document.getElementById('theme');
    if (themeSelect) {
        // Set current theme
        themeSelect.value = userProfile.preferences.theme;
        
        // Apply theme on change
        themeSelect.addEventListener('change', function() {
            applyTheme(this.value);
        });
    }
}

/**
 * Apply theme
 * @param {string} theme - Theme name
 */
function applyTheme(theme) {
    document.body.setAttribute('data-theme', theme);
    userProfile.preferences.theme = theme;
    unsavedChanges = true;
    autoSaveProfile();
}

/**
 * Toggle theme (light/dark)
 */
function toggleTheme() {
    const currentTheme = userProfile.preferences.theme;
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    applyTheme(newTheme);
    showNotification(`Theme changed to ${newTheme}`, 'info');
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Show notification
 * @param {string} message - Notification message
 * @param {string} type - Notification type (success, error, info, warning)
 */
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.profile-notification');
    if (existing) {
        existing.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `profile-notification ${type}`;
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
 * Show loading state
 * @param {string} elementId - Element ID to show loading on
 * @param {string} message - Loading message
 */
function showLoading(elementId, message = 'Loading...') {
    const element = document.getElementById(elementId);
    if (element) {
        const originalContent = element.innerHTML;
        element.innerHTML = `
            <div class="loading-overlay">
                <div class="loading-spinner"></div>
                <div class="loading-text">${message}</div>
            </div>
            ${originalContent}
        `;
        element.classList.add('loading');
    }
}

/**
 * Hide loading state
 * @param {string} elementId - Element ID to hide loading from
 */
function hideLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        const loadingOverlay = element.querySelector('.loading-overlay');
        if (loadingOverlay) {
            loadingOverlay.remove();
        }
        element.classList.remove('loading');
    }
}

/**
 * Update character count
 * @param {string} fieldId - Field ID
 * @param {number} currentLength - Current character count
 */
function updateCharCount(fieldId, currentLength) {
    const counter = document.getElementById(`${fieldId}Counter`);
    if (counter) {
        counter.textContent = `${currentLength}/${PROFILE_CONFIG.maxBioLength}`;
        counter.className = `char-counter ${currentLength > PROFILE_CONFIG.maxBioLength ? 'error' : ''}`;
    }
}

/**
 * Format date
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date
 */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

/**
 * Format time ago
 * @param {string} dateString - ISO date string
 * @returns {string} Time ago string
 */
function formatTimeAgo(dateString) {
    if (!dateString) return 'Just now';
    
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minute = 60 * 1000;
    const hour = minute * 60;
    const day = hour * 24;
    const week = day * 7;
    const month = day * 30;
    const year = day * 365;
    
    if (diff < minute) return 'Just now';
    if (diff < hour) return `${Math.floor(diff / minute)} minutes ago`;
    if (diff < day) return `${Math.floor(diff / hour)} hours ago`;
    if (diff < week) return `${Math.floor(diff / day)} days ago`;
    if (diff < month) return `${Math.floor(diff / week)} weeks ago`;
    if (diff < year) return `${Math.floor(diff / month)} months ago`;
    return `${Math.floor(diff / year)} years ago`;
}

/**
 * Validate email
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate URL
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid
 */
function isValidUrl(url) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

/**
 * Add activity log
 * @param {string} type - Activity type
 * @param {string} title - Activity title
 * @param {string} description - Activity description
 */
function addActivity(type, title, description) {
    const activity = {
        type: type,
        title: title,
        description: description,
        timestamp: new Date().toISOString()
    };
    
    // Get existing activity
    const activities = JSON.parse(localStorage.getItem(`bxv_activity_${currentUser.username}`)) || [];
    activities.push(activity);
    
    // Keep only last 100 activities
    if (activities.length > 100) {
        activities.shift();
    }
    
    // Save
    localStorage.setItem(`bxv_activity_${currentUser.username}`, JSON.stringify(activities));
}

/**
 * Track profile event for analytics
 * @param {string} action - Action type
 * @param {string} label - Event label
 */
function trackProfileEvent(action, label = '') {
    // Implement analytics tracking here
    console.log(`Profile ${action}: ${label}`);
    
    // Example: Send to Google Analytics
    if (typeof gtag !== 'undefined') {
        gtag('event', 'profile_' + action, {
            'event_category': 'engagement',
            'event_label': label
        });
    }
}

/**
 * Start session timer
 */
function startSessionTimer() {
    setInterval(() => {
        const lastActivity = localStorage.getItem('lastActivity');
        const now = Date.now();
        
        if (lastActivity && (now - parseInt(lastActivity)) > PROFILE_CONFIG.sessionTimeout) {
            showNotification('Session expired due to inactivity', 'warning');
            logout();
        }
    }, 60000); // Check every minute
}

// ==================== PUBLIC API ====================

// Make functions available globally
window.enableEditMode = enableEditMode;
window.saveProfile = saveProfile;
window.cancelEdit = cancelEdit;
window.logout = logout;
window.changePassword = changePassword;
window.confirmDeleteAccount = confirmDeleteAccount;
window.deleteAccount = deleteAccount;
window.exportUserData = exportUserData;
window.toggleTheme = toggleTheme;
window.closeModal = closeModal;
window.viewOrder = function(orderId) {
    // Implement order view functionality
    console.log('View order:', orderId);
};
window.downloadProduct = function(productId) {
    // Implement download functionality
    console.log('Download product:', productId);
};
window.addToCartFromWishlist = function(productId) {
    // Implement add to cart from wishlist
    console.log('Add to cart from wishlist:', productId);
};
window.removeFromWishlist = function(productId) {
    // Implement remove from wishlist
    console.log('Remove from wishlist:', productId);
};
window.markNotificationAsRead = function(notificationId) {
    // Implement mark as read
    console.log('Mark notification as read:', notificationId);
};

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProfileSystem);
} else {
    initProfileSystem();
}

console.log('Profile JS loaded successfully');