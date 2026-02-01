/**
 * BXV Website - Notifications System
 * Version: 1.0
 * Author: BXV Team
 */

// ==================== NOTIFICATIONS CONFIG ====================
const NOTIFICATION_CONFIG = {
    maxNotifications: 50,
    autoHideDelay: 5000,
    position: "top-right",
    soundEnabled: true,
    vibrateEnabled: false
};

// ==================== GLOBAL VARIABLES ====================
let notifications = JSON.parse(localStorage.getItem('bxv_notifications')) || [];
let unreadCount = parseInt(localStorage.getItem('bxv_unread_count')) || 0;
let notificationSound = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    initNotificationSystem();
    updateNotificationBadge();
    loadNotificationPreferences();
});

// ==================== CORE FUNCTIONS ====================

/**
 * Initialize the notification system
 */
function initNotificationSystem() {
    // Create notification container if it doesn't exist
    if (!document.getElementById('notificationContainer')) {
        const container = document.createElement('div');
        container.id = 'notificationContainer';
        container.className = 'notification-container ' + NOTIFICATION_CONFIG.position;
        document.body.appendChild(container);
    }

    // Initialize sound
    if (NOTIFICATION_CONFIG.soundEnabled) {
        notificationSound = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAA==');
    }

    // Load existing notifications
    renderNotifications();
}

/**
 * Create a new notification
 * @param {Object} options - Notification options
 */
function createNotification(options) {
    const defaultOptions = {
        id: Date.now() + Math.random(),
        title: 'Notification',
        message: '',
        type: 'info', // info, success, warning, error, system
        icon: 'fas fa-bell',
        priority: 'normal', // low, normal, high, urgent
        read: false,
        timestamp: new Date().toISOString(),
        action: null, // { label: 'View', callback: function() {} }
        expires: null,
        category: 'general'
    };

    const notification = { ...defaultOptions, ...options };

    // Add to notifications array (limit to maxNotifications)
    notifications.unshift(notification);
    if (notifications.length > NOTIFICATION_CONFIG.maxNotifications) {
        notifications = notifications.slice(0, NOTIFICATION_CONFIG.maxNotifications);
    }

    // Update unread count
    if (!notification.read) {
        unreadCount++;
        localStorage.setItem('bxv_unread_count', unreadCount.toString());
    }

    // Save to localStorage
    localStorage.setItem('bxv_notifications', JSON.stringify(notifications));

    // Render notification
    renderNotification(notification);

    // Play sound
    if (NOTIFICATION_CONFIG.soundEnabled && notificationSound) {
        notificationSound.currentTime = 0;
        notificationSound.play().catch(e => console.log('Sound play failed:', e));
    }

    // Update badge
    updateNotificationBadge();

    // Auto hide if enabled
    if (NOTIFICATION_CONFIG.autoHideDelay > 0 && notification.priority !== 'urgent') {
        setTimeout(() => {
            removeNotificationFromUI(notification.id);
        }, NOTIFICATION_CONFIG.autoHideDelay);
    }

    // Dispatch event
    document.dispatchEvent(new CustomEvent('notificationCreated', { detail: notification }));

    return notification.id;
}

/**
 * Render a single notification
 * @param {Object} notification - Notification object
 */
function renderNotification(notification) {
    const container = document.getElementById('notificationContainer');
    if (!container) return;

    // Create notification element
    const notificationEl = document.createElement('div');
    notificationEl.className = `notification notification-${notification.type} priority-${notification.priority}`;
    notificationEl.id = `notification-${notification.id}`;
    notificationEl.dataset.id = notification.id;

    // Priority indicators
    let priorityIcon = '';
    if (notification.priority === 'high') priorityIcon = '<i class="fas fa-exclamation-circle priority-icon"></i>';
    if (notification.priority === 'urgent') priorityIcon = '<i class="fas fa-exclamation-triangle priority-icon urgent"></i>';

    // Action button
    let actionBtn = '';
    if (notification.action) {
        actionBtn = `<button class="notification-action-btn" onclick="handleNotificationAction('${notification.id}')">
            ${notification.action.label}
        </button>`;
    }

    // Time ago
    const timeAgo = getTimeAgo(notification.timestamp);

    notificationEl.innerHTML = `
        <div class="notification-header">
            <div class="notification-title">
                <i class="${notification.icon}"></i>
                <span>${notification.title}</span>
                ${priorityIcon}
            </div>
            <div class="notification-actions">
                ${!notification.read ? `<button class="mark-read-btn" onclick="markAsRead('${notification.id}')" title="Mark as read">
                    <i class="fas fa-check"></i>
                </button>` : ''}
                <button class="close-notification-btn" onclick="removeNotification('${notification.id}')" title="Dismiss">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>
        <div class="notification-body">
            <p>${notification.message}</p>
        </div>
        <div class="notification-footer">
            <span class="notification-time">${timeAgo}</span>
            <span class="notification-category">${notification.category}</span>
            ${actionBtn}
        </div>
    `;

    // Add click to mark as read
    if (!notification.read) {
        notificationEl.addEventListener('click', function(e) {
            if (!e.target.closest('.notification-actions') && !e.target.closest('.notification-action-btn')) {
                markAsRead(notification.id);
            }
        });
    }

    // Add to container
    if (notification.priority === 'urgent') {
        container.insertBefore(notificationEl, container.firstChild);
    } else {
        container.appendChild(notificationEl);
    }

    // Add animation
    setTimeout(() => {
        notificationEl.classList.add('show');
    }, 10);
}

/**
 * Render all notifications in sidebar/dropdown
 */
function renderNotifications() {
    const sidebar = document.getElementById('notificationsSidebar');
    const dropdown = document.getElementById('notificationsDropdown');
    
    if (sidebar) {
        renderNotificationsInContainer(sidebar);
    }
    
    if (dropdown) {
        renderNotificationsInContainer(dropdown);
    }
}

/**
 * Render notifications in specific container
 * @param {HTMLElement} container - Container element
 */
function renderNotificationsInContainer(container) {
    if (!container) return;
    
    let html = '';
    
    if (notifications.length === 0) {
        html = `<div class="no-notifications">
            <i class="fas fa-bell-slash"></i>
            <p>No notifications yet</p>
        </div>`;
    } else {
        // Group by date
        const grouped = groupNotificationsByDate(notifications);
        
        for (const [date, dayNotifications] of Object.entries(grouped)) {
            html += `<div class="notification-day-group">
                <div class="day-header">${date}</div>`;
            
            dayNotifications.forEach(notification => {
                const time = new Date(notification.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                
                html += `<div class="notification-item ${notification.read ? 'read' : 'unread'}" data-id="${notification.id}">
                    <div class="notification-item-icon">
                        <i class="${notification.icon} ${notification.type}"></i>
                    </div>
                    <div class="notification-item-content">
                        <div class="notification-item-header">
                            <strong>${notification.title}</strong>
                            <span class="notification-item-time">${time}</span>
                        </div>
                        <p>${notification.message}</p>
                        ${notification.action ? `<button class="item-action-btn" onclick="handleNotificationAction('${notification.id}')">${notification.action.label}</button>` : ''}
                    </div>
                    <div class="notification-item-actions">
                        ${!notification.read ? `<button class="item-mark-read" onclick="markAsRead('${notification.id}')">
                            <i class="fas fa-circle"></i>
                        </button>` : ''}
                    </div>
                </div>`;
            });
            
            html += `</div>`;
        }
    }
    
    container.innerHTML = html;
    
    // Add event listeners
    container.querySelectorAll('.notification-item').forEach(item => {
        item.addEventListener('click', function(e) {
            if (!e.target.closest('.item-action-btn') && !e.target.closest('.item-mark-read')) {
                const id = this.dataset.id;
                markAsRead(id);
            }
        });
    });
}

// ==================== NOTIFICATION MANAGEMENT ====================

/**
 * Mark notification as read
 * @param {string} id - Notification ID
 */
function markAsRead(id) {
    const notification = notifications.find(n => n.id == id);
    if (notification && !notification.read) {
        notification.read = true;
        unreadCount = Math.max(0, unreadCount - 1);
        
        // Update in localStorage
        localStorage.setItem('bxv_notifications', JSON.stringify(notifications));
        localStorage.setItem('bxv_unread_count', unreadCount.toString());
        
        // Update UI
        updateNotificationUI(id);
        updateNotificationBadge();
        
        // Dispatch event
        document.dispatchEvent(new CustomEvent('notificationRead', { detail: notification }));
    }
}

/**
 * Mark all notifications as read
 */
function markAllAsRead() {
    let changed = false;
    
    notifications.forEach(notification => {
        if (!notification.read) {
            notification.read = true;
            changed = true;
        }
    });
    
    if (changed) {
        unreadCount = 0;
        localStorage.setItem('bxv_notifications', JSON.stringify(notifications));
        localStorage.setItem('bxv_unread_count', '0');
        
        updateAllNotificationUI();
        updateNotificationBadge();
        
        document.dispatchEvent(new CustomEvent('allNotificationsRead'));
        
        // Show confirmation
        createNotification({
            title: 'All notifications marked as read',
            message: 'All notifications have been marked as read.',
            type: 'success',
            icon: 'fas fa-check-circle'
        });
    }
}

/**
 * Remove a notification
 * @param {string} id - Notification ID
 */
function removeNotification(id) {
    // Remove from UI first
    removeNotificationFromUI(id);
    
    // Remove from array
    const index = notifications.findIndex(n => n.id == id);
    if (index !== -1) {
        if (!notifications[index].read) {
            unreadCount = Math.max(0, unreadCount - 1);
        }
        notifications.splice(index, 1);
        
        // Update localStorage
        localStorage.setItem('bxv_notifications', JSON.stringify(notifications));
        localStorage.setItem('bxv_unread_count', unreadCount.toString());
        
        updateNotificationBadge();
        renderNotifications();
        
        document.dispatchEvent(new CustomEvent('notificationRemoved', { detail: id }));
    }
}

/**
 * Clear all notifications
 */
function clearAllNotifications() {
    if (notifications.length === 0) return;
    
    if (confirm('Are you sure you want to clear all notifications?')) {
        notifications = [];
        unreadCount = 0;
        
        localStorage.setItem('bxv_notifications', JSON.stringify([]));
        localStorage.setItem('bxv_unread_count', '0');
        
        // Clear UI
        const container = document.getElementById('notificationContainer');
        if (container) container.innerHTML = '';
        
        updateNotificationBadge();
        renderNotifications();
        
        document.dispatchEvent(new CustomEvent('allNotificationsCleared'));
        
        createNotification({
            title: 'Notifications cleared',
            message: 'All notifications have been cleared.',
            type: 'info',
            icon: 'fas fa-trash-alt'
        });
    }
}

// ==================== UI UPDATES ====================

/**
 * Update notification badge count
 */
function updateNotificationBadge() {
    // Update all badge elements
    document.querySelectorAll('.notification-badge').forEach(badge => {
        if (unreadCount > 0) {
            badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    });
    
    // Update title if there are unread notifications
    if (unreadCount > 0) {
        document.title = `(${unreadCount}) BXV Dashboard`;
    } else {
        document.title = 'BXV Dashboard';
    }
}

/**
 * Update single notification in UI
 * @param {string} id - Notification ID
 */
function updateNotificationUI(id) {
    // Update in popup container
    const notificationEl = document.getElementById(`notification-${id}`);
    if (notificationEl) {
        notificationEl.classList.add('read');
        const markReadBtn = notificationEl.querySelector('.mark-read-btn');
        if (markReadBtn) markReadBtn.remove();
    }
    
    // Update in sidebar/dropdown
    document.querySelectorAll(`.notification-item[data-id="${id}"]`).forEach(item => {
        item.classList.remove('unread');
        item.classList.add('read');
        const markReadBtn = item.querySelector('.item-mark-read');
        if (markReadBtn) markReadBtn.remove();
    });
}

/**
 * Update all notifications in UI
 */
function updateAllNotificationUI() {
    // Update all popup notifications
    document.querySelectorAll('.notification').forEach(el => {
        el.classList.add('read');
        const markReadBtn = el.querySelector('.mark-read-btn');
        if (markReadBtn) markReadBtn.remove();
    });
    
    // Update all sidebar items
    document.querySelectorAll('.notification-item').forEach(item => {
        item.classList.remove('unread');
        item.classList.add('read');
        const markReadBtn = item.querySelector('.item-mark-read');
        if (markReadBtn) markReadBtn.remove();
    });
}

/**
 * Remove notification from UI (popup)
 * @param {string} id - Notification ID
 */
function removeNotificationFromUI(id) {
    const notificationEl = document.getElementById(`notification-${id}`);
    if (notificationEl) {
        notificationEl.classList.add('hiding');
        setTimeout(() => {
            if (notificationEl.parentNode) {
                notificationEl.parentNode.removeChild(notificationEl);
            }
        }, 300);
    }
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Handle notification action button click
 * @param {string} id - Notification ID
 */
function handleNotificationAction(id) {
    const notification = notifications.find(n => n.id == id);
    if (notification && notification.action && notification.action.callback) {
        notification.action.callback();
        
        // Mark as read after action
        markAsRead(id);
    }
}

/**
 * Get time ago string
 * @param {string} timestamp - ISO timestamp
 * @returns {string} Time ago string
 */
function getTimeAgo(timestamp) {
    const now = new Date();
    const past = new Date(timestamp);
    const diff = now - past;
    
    const minute = 60 * 1000;
    const hour = minute * 60;
    const day = hour * 24;
    const week = day * 7;
    
    if (diff < minute) return 'Just now';
    if (diff < hour) return Math.floor(diff / minute) + ' minutes ago';
    if (diff < day) return Math.floor(diff / hour) + ' hours ago';
    if (diff < week) return Math.floor(diff / day) + ' days ago';
    
    return past.toLocaleDateString();
}

/**
 * Group notifications by date
 * @param {Array} notifications - Notifications array
 * @returns {Object} Grouped notifications
 */
function groupNotificationsByDate(notifications) {
    const groups = {};
    
    notifications.forEach(notification => {
        const date = new Date(notification.timestamp);
        const dateStr = date.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        
        if (!groups[dateStr]) {
            groups[dateStr] = [];
        }
        
        groups[dateStr].push(notification);
    });
    
    return groups;
}

/**
 * Load notification preferences
 */
function loadNotificationPreferences() {
    const prefs = JSON.parse(localStorage.getItem('bxv_notification_prefs')) || {};
    
    if (prefs.autoHideDelay !== undefined) {
        NOTIFICATION_CONFIG.autoHideDelay = prefs.autoHideDelay;
    }
    
    if (prefs.soundEnabled !== undefined) {
        NOTIFICATION_CONFIG.soundEnabled = prefs.soundEnabled;
    }
    
    if (prefs.position !== undefined) {
        NOTIFICATION_CONFIG.position = prefs.position;
    }
}

/**
 * Save notification preferences
 */
function saveNotificationPreferences() {
    localStorage.setItem('bxv_notification_prefs', JSON.stringify({
        autoHideDelay: NOTIFICATION_CONFIG.autoHideDelay,
        soundEnabled: NOTIFICATION_CONFIG.soundEnabled,
        position: NOTIFICATION_CONFIG.position
    }));
}

// ==================== PRE-BUILT NOTIFICATION TEMPLATES ====================

/**
 * System notification template
 */
function sendSystemNotification(title, message, type = 'info') {
    return createNotification({
        title: title,
        message: message,
        type: type,
        icon: 'fas fa-cog',
        category: 'system',
        priority: 'normal'
    });
}

/**
 * Order notification template
 */
function sendOrderNotification(orderId, status, amount = null) {
    const statusIcons = {
        'pending': 'fas fa-clock',
        'processing': 'fas fa-sync-alt',
        'completed': 'fas fa-check-circle',
        'cancelled': 'fas fa-times-circle',
        'refunded': 'fas fa-undo'
    };
    
    const statusColors = {
        'pending': 'warning',
        'processing': 'info',
        'completed': 'success',
        'cancelled': 'error',
        'refunded': 'info'
    };
    
    const messages = {
        'pending': 'Your order is pending confirmation.',
        'processing': 'Your order is being processed.',
        'completed': 'Your order has been completed!',
        'cancelled': 'Your order was cancelled.',
        'refunded': 'Your order has been refunded.'
    };
    
    return createNotification({
        title: `Order #${orderId} ${status}`,
        message: amount ? `${messages[status]} Amount: $${amount}` : messages[status],
        type: statusColors[status] || 'info',
        icon: statusIcons[status] || 'fas fa-shopping-cart',
        category: 'orders',
        priority: status === 'completed' ? 'high' : 'normal',
        action: {
            label: 'View Order',
            callback: function() {
                window.location.href = `order-details.html?id=${orderId}`;
            }
        }
    });
}

/**
 * Security notification template
 */
function sendSecurityNotification(event, message, ip = null) {
    return createNotification({
        title: `Security Alert: ${event}`,
        message: ip ? `${message} from IP: ${ip}` : message,
        type: 'error',
        icon: 'fas fa-shield-alt',
        category: 'security',
        priority: 'high',
        action: {
            label: 'Review Activity',
            callback: function() {
                window.location.href = 'security-logs.html';
            }
        }
    });
}

/**
 * New message notification template
 */
function sendMessageNotification(from, preview, messageId) {
    return createNotification({
        title: `New message from ${from}`,
        message: preview,
        type: 'info',
        icon: 'fas fa-envelope',
        category: 'messages',
        priority: 'normal',
        action: {
            label: 'View Message',
            callback: function() {
                window.location.href = `messages.html#${messageId}`;
            }
        }
    });
}

// ==================== EXPORT FUNCTIONS ====================

/**
 * Export notifications to JSON file
 */
function exportNotifications() {
    const dataStr = JSON.stringify(notifications, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `bxv-notifications-${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    createNotification({
        title: 'Notifications exported',
        message: `All notifications have been exported to ${exportFileDefaultName}`,
        type: 'success',
        icon: 'fas fa-file-export'
    });
}

/**
 * Import notifications from JSON file
 * @param {File} file - JSON file to import
 */
function importNotifications(file) {
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            
            if (Array.isArray(imported)) {
                notifications = [...imported, ...notifications].slice(0, NOTIFICATION_CONFIG.maxNotifications);
                localStorage.setItem('bxv_notifications', JSON.stringify(notifications));
                
                // Recalculate unread count
                unreadCount = notifications.filter(n => !n.read).length;
                localStorage.setItem('bxv_unread_count', unreadCount.toString());
                
                // Update UI
                renderNotifications();
                updateNotificationBadge();
                
                createNotification({
                    title: 'Notifications imported',
                    message: `Successfully imported ${imported.length} notifications`,
                    type: 'success',
                    icon: 'fas fa-file-import'
                });
            } else {
                throw new Error('Invalid file format');
            }
        } catch (error) {
            createNotification({
                title: 'Import failed',
                message: 'Failed to import notifications. Invalid file format.',
                type: 'error',
                icon: 'fas fa-exclamation-triangle'
            });
        }
    };
    reader.readAsText(file);
}

// ==================== TEST FUNCTIONS (Remove in production) ====================

/**
 * Test the notification system
 */
function testNotificationSystem() {
    // Create test notifications
    createNotification({
        title: 'Welcome to BXV!',
        message: 'Your account has been successfully activated.',
        type: 'success',
        icon: 'fas fa-rocket',
        priority: 'normal'
    });
    
    setTimeout(() => {
        createNotification({
            title: 'New Product Available',
            message: 'Check out our latest digital tools in the store.',
            type: 'info',
            icon: 'fas fa-store',
            priority: 'low',
            action: {
                label: 'Visit Store',
                callback: function() {
                    window.location.href = 'store.html';
                }
            }
        });
    }, 1000);
    
    setTimeout(() => {
        createNotification({
            title: 'Security Alert',
            message: 'New login detected from different device.',
            type: 'error',
            icon: 'fas fa-shield-alt',
            priority: 'high'
        });
    }, 2000);
    
    setTimeout(() => {
        sendOrderNotification('BXV-2024-001', 'completed', 49.99);
    }, 3000);
}

// ==================== GLOBAL EXPORTS ====================
// Make functions available globally
window.createNotification = createNotification;
window.markAsRead = markAsRead;
window.markAllAsRead = markAllAsRead;
window.removeNotification = removeNotification;
window.clearAllNotifications = clearAllNotifications;
window.testNotificationSystem = testNotificationSystem;
window.exportNotifications = exportNotifications;
window.importNotifications = importNotifications;
window.sendSystemNotification = sendSystemNotification;
window.sendOrderNotification = sendOrderNotification;
window.sendSecurityNotification = sendSecurityNotification;
window.sendMessageNotification = sendMessageNotification;

// Initialize when loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNotificationSystem);
} else {
    initNotificationSystem();
}