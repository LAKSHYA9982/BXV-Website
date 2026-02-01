/* ============================================
   BXV WEBSITE - AUTHENTICATION SYSTEM
   File: auth.js
   Version: 2.0 | Complete Auth System
   ============================================ */

// ===== GLOBAL AUTH CONFIGURATION =====
const AUTH_CONFIG = {
    minPasswordLength: 6,
    maxLoginAttempts: 5,
    lockoutTime: 15 * 60 * 1000, // 15 minutes in milliseconds
    sessionTimeout: 24 * 60 * 60 * 1000, // 24 hours
    requireEmailVerification: false,
    enableRememberMe: true
};

// ===== USERS DATABASE (Can be replaced with backend API) =====
const USERS_DATABASE = {
    // Admin user (pre-defined)
    'admin': {
        username: 'admin',
        password: 'Admin@123', // Strong password
        email: 'admin@bxv.com',
        fullName: 'System Administrator',
        role: 'admin',
        created: new Date().toISOString(),
        lastLogin: null,
        verified: true,
        locked: false,
        loginAttempts: 0,
        premium: true,
        affiliateCode: 'ADMIN001',
        balance: 0
    },
    
    // Sample regular user
    'john': {
        username: 'john',
        password: 'User@123',
        email: 'john@example.com',
        fullName: 'John Doe',
        role: 'user',
        created: new Date().toISOString(),
        lastLogin: null,
        verified: true,
        locked: false,
        loginAttempts: 0,
        premium: false,
        affiliateCode: 'JOHN123',
        balance: 100
    }
};

// ===== SESSION MANAGEMENT =====
class SessionManager {
    constructor() {
        this.currentUser = null;
        this.sessionTimer = null;
        this.init();
    }

    init() {
        // Check for existing session
        this.checkExistingSession();
        
        // Auto-logout timer
        this.setupAutoLogout();
        
        // Update UI based on login state
        this.updateUI();
    }

    checkExistingSession() {
        const sessionData = localStorage.getItem('bxv_session');
        const rememberMe = localStorage.getItem('bxv_remember');
        
        if (sessionData) {
            try {
                const session = JSON.parse(sessionData);
                
                // Check if session is still valid
                if (session.expires > Date.now() || rememberMe === 'true') {
                    this.currentUser = session.user;
                    this.updateUI();
                    return true;
                } else {
                    this.clearSession();
                }
            } catch (error) {
                console.error('Session parse error:', error);
                this.clearSession();
            }
        }
        return false;
    }

    createSession(user, remember = false) {
        const session = {
            user: {
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                premium: user.premium,
                affiliateCode: user.affiliateCode,
                balance: user.balance
            },
            token: this.generateToken(),
            created: Date.now(),
            expires: Date.now() + AUTH_CONFIG.sessionTimeout
        };

        localStorage.setItem('bxv_session', JSON.stringify(session));
        
        if (remember) {
            localStorage.setItem('bxv_remember', 'true');
        }

        // Update user's last login
        if (USERS_DATABASE[user.username]) {
            USERS_DATABASE[user.username].lastLogin = new Date().toISOString();
            USERS_DATABASE[user.username].loginAttempts = 0;
        }

        this.currentUser = session.user;
        this.showToast('Login successful!', 'success');
        this.updateUI();
        
        // Redirect based on role
        this.redirectAfterLogin();
    }

    clearSession() {
        localStorage.removeItem('bxv_session');
        localStorage.removeItem('bxv_remember');
        this.currentUser = null;
        this.updateUI();
        
        if (window.location.pathname.includes('dashboard') || 
            window.location.pathname.includes('admin')) {
            window.location.href = 'login.html';
        }
    }

    generateToken() {
        return 'bxv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    setupAutoLogout() {
        if (this.sessionTimer) {
            clearTimeout(this.sessionTimer);
        }

        this.sessionTimer = setTimeout(() => {
            if (this.currentUser && !localStorage.getItem('bxv_remember')) {
                this.showToast('Session expired. Please login again.', 'warning');
                this.clearSession();
            }
        }, AUTH_CONFIG.sessionTimeout);
    }

    updateUI() {
        // Update navigation based on login state
        const nav = document.querySelector('nav');
        if (!nav) return;

        const userSection = nav.querySelector('.nav-user') || this.createUserSection();
        
        if (this.currentUser) {
            // User is logged in
            const usernameSpan = userSection.querySelector('#navUsername');
            if (usernameSpan) {
                usernameSpan.textContent = this.currentUser.username;
            }

            // Update cart/wishlist badges if any
            this.updateBadges();
            
            // Show user-specific links
            this.showUserLinks();
        } else {
            // User is not logged in
            this.showGuestLinks();
        }
    }

    createUserSection() {
        const userSection = document.createElement('div');
        userSection.className = 'nav-user';
        userSection.innerHTML = `
            <div class="user-dropdown">
                <a href="profile.html" class="user-name">
                    <i class="fas fa-user-circle"></i>
                    <span id="navUsername">Guest</span>
                    <i class="fas fa-chevron-down"></i>
                </a>
                <div class="dropdown-menu">
                    <a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>
                    <a href="profile.html"><i class="fas fa-user"></i> Profile</a>
                    <a href="wishlist.html"><i class="fas fa-heart"></i> Wishlist</a>
                    <a href="affiliate.html"><i class="fas fa-share-alt"></i> Affiliate</a>
                    <a href="export-data.html"><i class="fas fa-download"></i> Export Data</a>
                    <a onclick="logout()"><i class="fas fa-sign-out-alt"></i> Logout</a>
                </div>
            </div>
        `;
        
        const nav = document.querySelector('nav');
        if (nav) {
            // Remove any existing cart/wishlist
            const existingCart = nav.querySelector('.cart-icon');
            const existingWishlist = nav.querySelector('.wishlist-icon');
            if (existingCart) nav.removeChild(existingCart);
            if (existingWishlist) nav.removeChild(existingWishlist);
            
            // Add new icons and user section
            nav.appendChild(this.createCartIcon());
            nav.appendChild(this.createWishlistIcon());
            nav.appendChild(userSection);
        }
        
        return userSection;
    }

    createCartIcon() {
        const cartLink = document.createElement('a');
        cartLink.href = 'cart.html';
        cartLink.className = 'cart-icon';
        cartLink.innerHTML = `
            <i class="fas fa-shopping-cart"></i>
            <span class="cart-badge" id="cartBadge">0</span>
        `;
        return cartLink;
    }

    createWishlistIcon() {
        const wishlistLink = document.createElement('a');
        wishlistLink.href = 'wishlist.html';
        wishlistLink.className = 'wishlist-icon';
        wishlistLink.innerHTML = `
            <i class="fas fa-heart"></i>
            <span class="wishlist-badge" id="wishlistBadge">0</span>
        `;
        return wishlistLink;
    }

    updateBadges() {
        // Update cart badge
        const cart = JSON.parse(localStorage.getItem('bxv_cart')) || [];
        const cartBadge = document.getElementById('cartBadge');
        if (cartBadge) {
            cartBadge.textContent = cart.length;
            cartBadge.style.display = cart.length > 0 ? 'flex' : 'none';
        }

        // Update wishlist badge
        const wishlist = JSON.parse(localStorage.getItem('bxv_wishlist')) || [];
        const wishlistBadge = document.getElementById('wishlistBadge');
        if (wishlistBadge) {
            wishlistBadge.textContent = wishlist.length;
            wishlistBadge.style.display = wishlist.length > 0 ? 'flex' : 'none';
        }
    }

    showUserLinks() {
        // Hide login/register, show dashboard, profile, etc.
        const nav = document.querySelector('nav');
        if (!nav) return;

        const loginLink = nav.querySelector('a[href="login.html"]');
        const registerLink = nav.querySelector('a[href="register.html"]');
        
        if (loginLink) loginLink.style.display = 'none';
        if (registerLink) registerLink.style.display = 'none';
    }

    showGuestLinks() {
        const nav = document.querySelector('nav');
        if (!nav) return;

        const loginLink = nav.querySelector('a[href="login.html"]');
        const registerLink = nav.querySelector('a[href="register.html"]');
        
        if (loginLink) loginLink.style.display = 'flex';
        if (registerLink) registerLink.style.display = 'flex';
    }

    redirectAfterLogin() {
        setTimeout(() => {
            const redirectTo = localStorage.getItem('bxv_redirect') || 'dashboard.html';
            localStorage.removeItem('bxv_redirect');
            
            // Special redirect for admin
            if (this.currentUser.role === 'admin' && 
                !window.location.pathname.includes('admin')) {
                window.location.href = 'admin.html';
            } else if (redirectTo) {
                window.location.href = redirectTo;
            }
        }, 1000);
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 
                            type === 'error' ? 'exclamation-circle' : 
                            type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
            <div class="toast-content">${message}</div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        const container = document.getElementById('toastContainer') || this.createToastContainer();
        container.appendChild(toast);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (toast.parentElement) {
                toast.classList.add('hide');
                setTimeout(() => toast.remove(), 300);
            }
        }, 5000);
    }

    createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
        return container;
    }

    getUser() {
        return this.currentUser;
    }

    isLoggedIn() {
        return this.currentUser !== null;
    }

    isAdmin() {
        return this.currentUser && this.currentUser.role === 'admin';
    }

    isPremium() {
        return this.currentUser && this.currentUser.premium;
    }
}

// ===== VALIDATION FUNCTIONS =====
class Validator {
    static validateUsername(username) {
        if (!username || username.trim().length < 3) {
            return { valid: false, message: 'Username must be at least 3 characters long' };
        }
        
        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            return { valid: false, message: 'Username can only contain letters, numbers and underscores' };
        }
        
        return { valid: true };
    }

    static validateEmail(email) {
        if (!email) {
            return { valid: false, message: 'Email is required' };
        }
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return { valid: false, message: 'Please enter a valid email address' };
        }
        
        return { valid: true };
    }

    static validatePassword(password) {
        if (!password || password.length < AUTH_CONFIG.minPasswordLength) {
            return { 
                valid: false, 
                message: `Password must be at least ${AUTH_CONFIG.minPasswordLength} characters long` 
            };
        }
        
        // Check for strong password (optional)
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
        
        if (!hasUpperCase || !hasLowerCase || !hasNumbers) {
            return {
                valid: false,
                message: 'Password must contain uppercase, lowercase letters and numbers'
            };
        }
        
        return { valid: true };
    }

    static validateConfirmPassword(password, confirmPassword) {
        if (password !== confirmPassword) {
            return { valid: false, message: 'Passwords do not match' };
        }
        return { valid: true };
    }
}

// ===== AUTHENTICATION FUNCTIONS =====
class AuthService {
    constructor() {
        this.sessionManager = new SessionManager();
    }

    login(username, password, remember = false) {
        // Input validation
        const usernameValidation = Validator.validateUsername(username);
        if (!usernameValidation.valid) {
            this.sessionManager.showToast(usernameValidation.message, 'error');
            return false;
        }

        // Check if user exists
        const user = USERS_DATABASE[username.toLowerCase()];
        
        if (!user) {
            this.sessionManager.showToast('Invalid username or password', 'error');
            return false;
        }

        // Check if account is locked
        if (user.locked && user.lockUntil > Date.now()) {
            const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
            this.sessionManager.showToast(`Account locked. Try again in ${minutesLeft} minutes`, 'warning');
            return false;
        }

        // Check password
        if (user.password !== password) {
            user.loginAttempts = (user.loginAttempts || 0) + 1;
            
            if (user.loginAttempts >= AUTH_CONFIG.maxLoginAttempts) {
                user.locked = true;
                user.lockUntil = Date.now() + AUTH_CONFIG.lockoutTime;
                this.sessionManager.showToast('Account locked due to too many failed attempts', 'error');
            } else {
                const attemptsLeft = AUTH_CONFIG.maxLoginAttempts - user.loginAttempts;
                this.sessionManager.showToast(`Invalid password. ${attemptsLeft} attempts remaining`, 'error');
            }
            
            return false;
        }

        // Check if account is verified (if required)
        if (AUTH_CONFIG.requireEmailVerification && !user.verified) {
            this.sessionManager.showToast('Please verify your email before logging in', 'warning');
            return false;
        }

        // Successful login
        this.sessionManager.createSession(user, remember);
        return true;
    }

    register(userData) {
        const { username, email, password, confirmPassword, fullName } = userData;

        // Validate all fields
        const validations = [
            Validator.validateUsername(username),
            Validator.validateEmail(email),
            Validator.validatePassword(password),
            Validator.validateConfirmPassword(password, confirmPassword)
        ];

        for (const validation of validations) {
            if (!validation.valid) {
                this.sessionManager.showToast(validation.message, 'error');
                return false;
            }
        }

        // Check if username already exists
        if (USERS_DATABASE[username.toLowerCase()]) {
            this.sessionManager.showToast('Username already exists', 'error');
            return false;
        }

        // Check if email already exists
        for (const user in USERS_DATABASE) {
            if (USERS_DATABASE[user].email === email) {
                this.sessionManager.showToast('Email already registered', 'error');
                return false;
            }
        }

        // Generate affiliate code
        const affiliateCode = this.generateAffiliateCode(username);

        // Create new user
        USERS_DATABASE[username.toLowerCase()] = {
            username: username.toLowerCase(),
            password: password,
            email: email,
            fullName: fullName || username,
            role: 'user',
            created: new Date().toISOString(),
            lastLogin: null,
            verified: !AUTH_CONFIG.requireEmailVerification,
            locked: false,
            loginAttempts: 0,
            premium: false,
            affiliateCode: affiliateCode,
            balance: 0
        };

        this.sessionManager.showToast('Registration successful! Please login.', 'success');
        return true;
    }

    generateAffiliateCode(username) {
        const timestamp = Date.now().toString(36).substr(-4).toUpperCase();
        const random = Math.random().toString(36).substr(2, 4).toUpperCase();
        return `${username.substr(0, 3).toUpperCase()}${timestamp}${random}`;
    }

    logout() {
        this.sessionManager.clearSession();
        this.sessionManager.showToast('Logged out successfully', 'info');
    }

    changePassword(oldPassword, newPassword) {
        if (!this.sessionManager.isLoggedIn()) {
            this.sessionManager.showToast('Please login first', 'error');
            return false;
        }

        const user = USERS_DATABASE[this.sessionManager.currentUser.username];
        
        if (!user) {
            this.sessionManager.showToast('User not found', 'error');
            return false;
        }

        if (user.password !== oldPassword) {
            this.sessionManager.showToast('Old password is incorrect', 'error');
            return false;
        }

        const validation = Validator.validatePassword(newPassword);
        if (!validation.valid) {
            this.sessionManager.showToast(validation.message, 'error');
            return false;
        }

        user.password = newPassword;
        this.sessionManager.showToast('Password changed successfully', 'success');
        return true;
    }

    updateProfile(profileData) {
        if (!this.sessionManager.isLoggedIn()) {
            this.sessionManager.showToast('Please login first', 'error');
            return false;
        }

        const user = USERS_DATABASE[this.sessionManager.currentUser.username];
        
        if (!user) {
            this.sessionManager.showToast('User not found', 'error');
            return false;
        }

        // Update user data
        if (profileData.email && profileData.email !== user.email) {
            const emailValidation = Validator.validateEmail(profileData.email);
            if (!emailValidation.valid) {
                this.sessionManager.showToast(emailValidation.message, 'error');
                return false;
            }
            user.email = profileData.email;
        }

        if (profileData.fullName) {
            user.fullName = profileData.fullName;
        }

        // Update session data
        this.sessionManager.currentUser.email = user.email;
        this.sessionManager.currentUser.fullName = user.fullName;
        this.sessionManager.updateUI();

        this.sessionManager.showToast('Profile updated successfully', 'success');
        return true;
    }
}

// ===== INITIALIZE AUTH SYSTEM =====
const auth = new AuthService();

// ===== PUBLIC FUNCTIONS (For HTML onclick events) =====
function login() {
    const username = document.getElementById('username')?.value || 
                     document.getElementById('user')?.value;
    const password = document.getElementById('password')?.value || 
                     document.getElementById('pass')?.value;
    const remember = document.getElementById('remember')?.checked || false;

    if (!username || !password) {
        auth.sessionManager.showToast('Please fill in all fields', 'error');
        return;
    }

    const loginBtn = document.querySelector('#loginBtn, button[onclick="login()"]');
    if (loginBtn) {
        loginBtn.classList.add('loading');
        loginBtn.disabled = true;
    }

    setTimeout(() => {
        const success = auth.login(username, password, remember);
        
        if (loginBtn) {
            loginBtn.classList.remove('loading');
            loginBtn.disabled = false;
        }

        if (!success) {
            // Shake animation for error
            const form = document.querySelector('.login-box');
            if (form) {
                form.style.animation = 'shake 0.5s';
                setTimeout(() => form.style.animation = '', 500);
            }
        }
    }, 1000);
}

function register() {
    const username = document.getElementById('regUsername')?.value;
    const email = document.getElementById('regEmail')?.value;
    const password = document.getElementById('regPassword')?.value;
    const confirmPassword = document.getElementById('regConfirmPassword')?.value;
    const fullName = document.getElementById('regFullName')?.value;

    if (!username || !email || !password || !confirmPassword) {
        auth.sessionManager.showToast('Please fill in all required fields', 'error');
        return;
    }

    const registerBtn = document.querySelector('#registerBtn, button[onclick="register()"]');
    if (registerBtn) {
        registerBtn.classList.add('loading');
        registerBtn.disabled = true;
    }

    setTimeout(() => {
        const success = auth.register({
            username,
            email,
            password,
            confirmPassword,
            fullName
        });
        
        if (registerBtn) {
            registerBtn.classList.remove('loading');
            registerBtn.disabled = false;
        }

        if (success) {
            // Clear form
            document.querySelectorAll('.dark-input').forEach(input => {
                if (input.type !== 'submit') input.value = '';
            });
            
            // Redirect to login after 2 seconds
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        }
    }, 1000);
}

function logout() {
    auth.logout();
}

function checkAccess() {
    const loggedIn = auth.sessionManager.isLoggedIn();
    const currentPage = window.location.pathname;
    const userRole = auth.sessionManager.currentUser?.role;

    // Pages that don't require authentication
    const publicPages = ['index.html', 'login.html', 'register.html', 'store.html'];
    const isPublicPage = publicPages.some(page => currentPage.includes(page));

    if (!loggedIn && !isPublicPage) {
        localStorage.setItem('bxv_redirect', currentPage.split('/').pop());
        window.location.href = 'login.html';
        return false;
    }

    // Admin pages protection
    if (currentPage.includes('admin') && userRole !== 'admin') {
        auth.sessionManager.showToast('Admin access required!', 'error');
        window.location.href = 'dashboard.html';
        return false;
    }

    // Premium pages protection
    if (currentPage.includes('premium') && !auth.sessionManager.isPremium()) {
        auth.sessionManager.showToast('Premium membership required!', 'warning');
        window.location.href = 'dashboard.html';
        return false;
    }

    return true;
}

function updateProfile() {
    const email = document.getElementById('profileEmail')?.value;
    const fullName = document.getElementById('profileFullName')?.value;
    const currentPassword = document.getElementById('currentPassword')?.value;
    const newPassword = document.getElementById('newPassword')?.value;
    const confirmPassword = document.getElementById('confirmPassword')?.value;

    const profileData = {};
    if (email) profileData.email = email;
    if (fullName) profileData.fullName = fullName;

    let success = true;

    // Update basic profile info
    if (email || fullName) {
        success = auth.updateProfile(profileData);
    }

    // Change password if all fields are filled
    if (currentPassword && newPassword && confirmPassword) {
        if (newPassword !== confirmPassword) {
            auth.sessionManager.showToast('New passwords do not match', 'error');
            return;
        }
        success = auth.changePassword(currentPassword, newPassword) && success;
    }

    if (success) {
        // Clear password fields
        if (document.getElementById('currentPassword')) {
            document.getElementById('currentPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmPassword').value = '';
        }
    }
}

function forgotPassword() {
    const email = prompt('Please enter your email address:');
    
    if (!email) {
        return;
    }

    // Find user by email
    let userFound = null;
    for (const username in USERS_DATABASE) {
        if (USERS_DATABASE[username].email === email) {
            userFound = USERS_DATABASE[username];
            break;
        }
    }

    if (userFound) {
        // In a real app, you would send an email here
        // For demo, just show a message with the password
        alert(`Password reset instructions would be sent to ${email}\n\nFor demo purposes, your password is: ${userFound.password}`);
        auth.sessionManager.showToast('Reset instructions sent to your email', 'info');
    } else {
        auth.sessionManager.showToast('Email not found in our system', 'error');
    }
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    // Check access on page load
    checkAccess();

    // Update UI based on login state
    auth.sessionManager.updateUI();

    // Add shake animation for errors
    const style = document.createElement('style');
    style.textContent = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
            20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
    `;
    document.head.appendChild(style);

    // Auto-focus on first input in forms
    const firstInput = document.querySelector('input[type="text"], input[type="email"]');
    if (firstInput && !firstInput.value) {
        firstInput.focus();
    }

    // Enter key support for login/register forms
    document.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            const activeElement = document.activeElement;
            if (activeElement.tagName === 'INPUT') {
                const form = activeElement.closest('form');
                if (form) {
                    if (form.id === 'loginForm' || form.querySelector('input[type="password"]')) {
                        login();
                    } else if (form.id === 'registerForm') {
                        register();
                    }
                }
            }
        }
    });
});

// ===== EXPORT FOR USE IN OTHER FILES =====
window.auth = auth;
window.logout = logout;
window.login = login;
window.register = register;
window.checkAccess = checkAccess;
window.updateProfile = updateProfile;
window.forgotPassword = forgotPassword;

// For debugging (remove in production)
console.log('Auth.js loaded successfully');
console.log('Available users:', Object.keys(USERS_DATABASE));