/**
 * BXV Website - Bulk Actions System
 * Version: 2.0
 * Author: BXV Team
 */

// ==================== BULK ACTIONS CONFIG ====================
const BULK_CONFIG = {
    maxSelection: 1000,
    enableSelectAll: true,
    enableShiftSelect: true,
    animationSpeed: 200,
    confirmDeletion: true,
    confirmLimit: 10,
    batchSize: 50,
    defaultActions: ['delete', 'edit', 'export', 'move', 'copy', 'archive', 'activate', 'deactivate'],
    preserveSelection: false
};

// ==================== GLOBAL VARIABLES ====================
let bulkSelection = new Set();
let isSelectAll = false;
let isShiftSelecting = false;
let lastSelectedIndex = -1;
let bulkActionInProgress = false;
let bulkInitialized = false;
let currentContext = null; // 'products', 'users', 'orders', etc.

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    if (!bulkInitialized) {
        initBulkActionsSystem();
        bulkInitialized = true;
    }
});

/**
 * Initialize the bulk actions system
 */
function initBulkActionsSystem() {
    // Detect current context
    detectContext();
    
    // Initialize UI components
    initBulkUI();
    
    // Initialize event listeners
    initBulkEventListeners();
    
    // Load saved selection if any
    loadSavedSelection();
    
    console.log(`Bulk Actions System Initialized for ${currentContext}`);
}

/**
 * Detect current context from page
 */
function detectContext() {
    const path = window.location.pathname;
    
    if (path.includes('admin.html') || path.includes('admin-panel')) {
        currentContext = 'products';
    } else if (path.includes('users.html') || path.includes('user-management')) {
        currentContext = 'users';
    } else if (path.includes('orders.html') || path.includes('order-management')) {
        currentContext = 'orders';
    } else if (path.includes('store.html') || path.includes('product-management')) {
        currentContext = 'products';
    } else if (path.includes('notifications.html')) {
        currentContext = 'notifications';
    } else if (path.includes('backup.html')) {
        currentContext = 'backups';
    } else if (path.includes('messages.html')) {
        currentContext = 'messages';
    } else {
        currentContext = 'general';
    }
    
    // Set context-specific configurations
    setContextConfig();
}

/**
 * Set context-specific configurations
 */
function setContextConfig() {
    switch(currentContext) {
        case 'products':
            BULK_CONFIG.defaultActions = ['delete', 'edit', 'export', 'duplicate', 'archive', 'activate', 'deactivate', 'move_category'];
            BULK_CONFIG.confirmLimit = 5;
            break;
        case 'users':
            BULK_CONFIG.defaultActions = ['delete', 'edit', 'export', 'activate', 'deactivate', 'send_email', 'change_role'];
            BULK_CONFIG.confirmLimit = 10;
            break;
        case 'orders':
            BULK_CONFIG.defaultActions = ['delete', 'export', 'status_pending', 'status_processing', 'status_completed', 'status_cancelled', 'print_invoice'];
            BULK_CONFIG.confirmLimit = 15;
            break;
        case 'notifications':
            BULK_CONFIG.defaultActions = ['delete', 'mark_read', 'mark_unread', 'export'];
            BULK_CONFIG.confirmLimit = 20;
            break;
        case 'backups':
            BULK_CONFIG.defaultActions = ['delete', 'export', 'restore', 'download'];
            BULK_CONFIG.confirmLimit = 5;
            break;
        case 'messages':
            BULK_CONFIG.defaultActions = ['delete', 'mark_read', 'mark_unread', 'archive', 'export'];
            BULK_CONFIG.confirmLimit = 20;
            break;
    }
}

// ==================== UI FUNCTIONS ====================

/**
 * Initialize bulk UI components
 */
function initBulkUI() {
    // Create bulk actions container if it doesn't exist
    if (!document.getElementById('bulkActionsContainer')) {
        createBulkActionsContainer();
    }
    
    // Initialize select all checkbox
    initSelectAllCheckbox();
    
    // Initialize bulk actions dropdown
    initBulkActionsDropdown();
    
    // Update bulk UI state
    updateBulkUI();
}

/**
 * Create bulk actions container
 */
function createBulkActionsContainer() {
    const containerHTML = `
        <div id="bulkActionsContainer" class="bulk-actions-container">
            <!-- Bulk Selection Info -->
            <div class="bulk-selection-info">
                <div class="selection-count">
                    <label class="checkbox-label bulk-select-all">
                        <input type="checkbox" id="bulkSelectAll">
                        <span class="checkmark"></span>
                        <span class="selection-text">
                            <span id="selectedCount">0</span> items selected
                        </span>
                    </label>
                </div>
                
                <div class="selection-actions">
                    <button class="btn btn-sm btn-clear-selection" id="clearSelectionBtn">
                        <i class="fas fa-times"></i> Clear
                    </button>
                </div>
            </div>
            
            <!-- Bulk Actions Bar -->
            <div class="bulk-actions-bar" id="bulkActionsBar">
                <div class="bulk-actions-header">
                    <h4><i class="fas fa-tasks"></i> Bulk Actions</h4>
                    <span class="selected-items-count">
                        <span id="bulkSelectedCount">0</span> selected
                    </span>
                </div>
                
                <div class="bulk-actions-content">
                    <!-- Quick Actions -->
                    <div class="quick-bulk-actions">
                        <button class="btn btn-sm btn-bulk-action" data-action="delete" id="bulkDeleteBtn">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                        <button class="btn btn-sm btn-bulk-action" data-action="export" id="bulkExportBtn">
                            <i class="fas fa-download"></i> Export
                        </button>
                        <button class="btn btn-sm btn-bulk-action" data-action="edit" id="bulkEditBtn">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                    </div>
                    
                    <!-- Advanced Actions Dropdown -->
                    <div class="bulk-actions-dropdown">
                        <button class="btn btn-sm btn-dropdown" id="moreActionsBtn">
                            <i class="fas fa-ellipsis-h"></i> More Actions
                            <i class="fas fa-chevron-down"></i>
                        </button>
                        <div class="dropdown-menu" id="moreActionsMenu">
                            <div class="dropdown-header">Bulk Operations</div>
                            <!-- Action items will be populated by JavaScript -->
                        </div>
                    </div>
                </div>
                
                <div class="bulk-actions-footer">
                    <button class="btn btn-sm btn-primary" id="applyBulkActionBtn" disabled>
                        <i class="fas fa-play"></i> Apply Action
                    </button>
                    <button class="btn btn-sm btn-secondary" id="cancelBulkActionBtn">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                </div>
            </div>
            
            <!-- Bulk Processing Modal -->
            <div class="bulk-processing-modal" id="bulkProcessingModal">
                <div class="modal-overlay"></div>
                <div class="modal-content">
                    <div class="modal-header">
                        <h3><i class="fas fa-sync-alt fa-spin"></i> Processing Bulk Action</h3>
                        <button class="modal-close" id="closeProcessingModal">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="processing-progress">
                            <div class="progress-bar">
                                <div class="progress-fill" id="bulkProgressFill" style="width: 0%"></div>
                            </div>
                            <div class="progress-info">
                                <span id="bulkProgressText">Initializing...</span>
                                <span id="bulkProgressPercent">0%</span>
                            </div>
                        </div>
                        
                        <div class="processing-details">
                            <div class="detail-item">
                                <i class="fas fa-tasks"></i>
                                <span>Action: <strong id="currentBulkAction">-</strong></span>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-list"></i>
                                <span>Total Items: <strong id="totalBulkItems">0</strong></span>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-check-circle"></i>
                                <span>Processed: <strong id="processedBulkItems">0</strong></span>
                            </div>
                            <div class="detail-item">
                                <i class="fas fa-clock"></i>
                                <span>Estimated Time: <strong id="estimatedTime">-</strong></span>
                            </div>
                        </div>
                        
                        <div class="processing-log" id="bulkProcessingLog">
                            <div class="log-header">
                                <h5><i class="fas fa-clipboard-list"></i> Processing Log</h5>
                                <button class="btn btn-xs" id="clearLogBtn">
                                    <i class="fas fa-eraser"></i> Clear
                                </button>
                            </div>
                            <div class="log-content" id="bulkLogContent">
                                <!-- Log entries will appear here -->
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" id="pauseProcessingBtn">
                            <i class="fas fa-pause"></i> Pause
                        </button>
                        <button class="btn btn-danger" id="cancelProcessingBtn">
                            <i class="fas fa-times"></i> Cancel Processing
                        </button>
                    </div>
                </div>
            </div>
            
            <!-- Bulk Edit Modal -->
            <div class="bulk-edit-modal" id="bulkEditModal">
                <div class="modal-overlay"></div>
                <div class="modal-content modal-lg">
                    <div class="modal-header">
                        <h3><i class="fas fa-edit"></i> Bulk Edit <span id="bulkEditCount">0</span> Items</h3>
                        <button class="modal-close" id="closeEditModal">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <form id="bulkEditForm">
                            <!-- Form fields will be populated based on context -->
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" id="cancelEditBtn">
                            Cancel
                        </button>
                        <button class="btn btn-primary" id="saveBulkEditBtn">
                            <i class="fas fa-save"></i> Save Changes
                        </button>
                    </div>
                </div>
            </div>
            
            <!-- Bulk Delete Confirmation -->
            <div class="bulk-delete-modal" id="bulkDeleteModal">
                <div class="modal-overlay"></div>
                <div class="modal-content">
                    <div class="modal-header">
                        <h3><i class="fas fa-exclamation-triangle"></i> Confirm Bulk Delete</h3>
                        <button class="modal-close" id="closeDeleteModal">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="warning-message">
                            <i class="fas fa-exclamation-circle"></i>
                            <p>You are about to delete <strong id="deleteCount">0</strong> items.</p>
                            <p class="warning-text">This action cannot be undone. Are you sure you want to proceed?</p>
                        </div>
                        
                        <div class="delete-options">
                            <label class="checkbox-label">
                                <input type="checkbox" id="confirmPermanentDelete">
                                <span>Permanently delete (cannot be recovered)</span>
                            </label>
                            <label class="checkbox-label">
                                <input type="checkbox" id="confirmDeleteBackup">
                                <span>Create backup before deleting</span>
                            </label>
                            <label class="checkbox-label">
                                <input type="checkbox" id="sendDeletionEmail">
                                <span>Send deletion notification email</span>
                            </label>
                        </div>
                        
                        <div class="preview-delete-items" id="previewDeleteItems">
                            <!-- Preview of items to delete -->
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" id="cancelDeleteBtn">
                            Cancel
                        </button>
                        <button class="btn btn-danger" id="confirmDeleteBtn">
                            <i class="fas fa-trash"></i> Delete Items
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Add to page
    const mainContainer = document.querySelector('.container, main, .content, .admin-container') || document.body;
    mainContainer.insertAdjacentHTML('afterbegin', containerHTML);
    
    // Initialize dropdown menu
    populateActionsDropdown();
}

/**
 * Initialize select all checkbox
 */
function initSelectAllCheckbox() {
    const selectAllCheckbox = document.getElementById('bulkSelectAll');
    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', function() {
            toggleSelectAll(this.checked);
        });
    }
}

/**
 * Initialize bulk actions dropdown
 */
function initBulkActionsDropdown() {
    const moreActionsBtn = document.getElementById('moreActionsBtn');
    const moreActionsMenu = document.getElementById('moreActionsMenu');
    
    if (moreActionsBtn && moreActionsMenu) {
        moreActionsBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            moreActionsMenu.classList.toggle('show');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', function() {
            moreActionsMenu.classList.remove('show');
        });
        
        // Prevent dropdown from closing when clicking inside
        moreActionsMenu.addEventListener('click', function(e) {
            e.stopPropagation();
        });
    }
}

/**
 * Populate actions dropdown with context-specific actions
 */
function populateActionsDropdown() {
    const moreActionsMenu = document.getElementById('moreActionsMenu');
    if (!moreActionsMenu) return;
    
    // Clear existing actions (except header)
    const header = moreActionsMenu.querySelector('.dropdown-header');
    moreActionsMenu.innerHTML = '';
    if (header) {
        moreActionsMenu.appendChild(header);
    }
    
    // Get actions for current context
    const actions = getContextActions();
    
    // Add action items
    actions.forEach(action => {
        const actionItem = document.createElement('a');
        actionItem.href = '#';
        actionItem.className = 'dropdown-item';
        actionItem.dataset.action = action.id;
        actionItem.innerHTML = `
            <i class="${action.icon}"></i>
            <span>${action.label}</span>
        `;
        
        actionItem.addEventListener('click', function(e) {
            e.preventDefault();
            selectBulkAction(action.id);
            moreActionsMenu.classList.remove('show');
        });
        
        moreActionsMenu.appendChild(actionItem);
    });
}

/**
 * Get actions for current context
 * @returns {Array} Array of action objects
 */
function getContextActions() {
    const baseActions = [
        { id: 'delete', label: 'Delete', icon: 'fas fa-trash' },
        { id: 'edit', label: 'Edit', icon: 'fas fa-edit' },
        { id: 'export', label: 'Export', icon: 'fas fa-download' },
        { id: 'duplicate', label: 'Duplicate', icon: 'fas fa-copy' },
        { id: 'archive', label: 'Archive', icon: 'fas fa-archive' },
        { id: 'activate', label: 'Activate', icon: 'fas fa-check-circle' },
        { id: 'deactivate', label: 'Deactivate', icon: 'fas fa-times-circle' }
    ];
    
    const contextActions = {
        'products': [
            ...baseActions,
            { id: 'move_category', label: 'Move to Category', icon: 'fas fa-folder' },
            { id: 'change_price', label: 'Change Price', icon: 'fas fa-tag' },
            { id: 'update_stock', label: 'Update Stock', icon: 'fas fa-box' },
            { id: 'toggle_featured', label: 'Toggle Featured', icon: 'fas fa-star' },
            { id: 'add_tags', label: 'Add Tags', icon: 'fas fa-tags' }
        ],
        'users': [
            ...baseActions,
            { id: 'change_role', label: 'Change Role', icon: 'fas fa-user-tag' },
            { id: 'send_email', label: 'Send Email', icon: 'fas fa-envelope' },
            { id: 'reset_password', label: 'Reset Password', icon: 'fas fa-key' },
            { id: 'ban', label: 'Ban Users', icon: 'fas fa-ban' },
            { id: 'unban', label: 'Unban Users', icon: 'fas fa-check' }
        ],
        'orders': [
            ...baseActions,
            { id: 'status_pending', label: 'Mark as Pending', icon: 'fas fa-clock' },
            { id: 'status_processing', label: 'Mark as Processing', icon: 'fas fa-cog' },
            { id: 'status_completed', label: 'Mark as Completed', icon: 'fas fa-check-circle' },
            { id: 'status_cancelled', label: 'Mark as Cancelled', icon: 'fas fa-times-circle' },
            { id: 'print_invoice', label: 'Print Invoices', icon: 'fas fa-print' },
            { id: 'send_notification', label: 'Send Notification', icon: 'fas fa-bell' }
        ],
        'notifications': [
            ...baseActions.filter(a => a.id !== 'edit'),
            { id: 'mark_read', label: 'Mark as Read', icon: 'fas fa-envelope-open' },
            { id: 'mark_unread', label: 'Mark as Unread', icon: 'fas fa-envelope' },
            { id: 'send_push', label: 'Send Push Notification', icon: 'fas fa-mobile-alt' }
        ],
        'backups': [
            ...baseActions,
            { id: 'restore', label: 'Restore', icon: 'fas fa-undo' },
            { id: 'download', label: 'Download', icon: 'fas fa-download' },
            { id: 'schedule', label: 'Schedule Backup', icon: 'fas fa-calendar' }
        ],
        'messages': [
            ...baseActions,
            { id: 'mark_read', label: 'Mark as Read', icon: 'fas fa-envelope-open' },
            { id: 'mark_unread', label: 'Mark as Unread', icon: 'fas fa-envelope' },
            { id: 'reply', label: 'Reply', icon: 'fas fa-reply' },
            { id: 'forward', label: 'Forward', icon: 'fas fa-share' }
        ]
    };
    
    return contextActions[currentContext] || baseActions;
}

// ==================== EVENT LISTENERS ====================

/**
 * Initialize event listeners
 */
function initBulkEventListeners() {
    // Clear selection button
    const clearBtn = document.getElementById('clearSelectionBtn');
    if (clearBtn) {
        clearBtn.addEventListener('click', clearSelection);
    }
    
    // Quick action buttons
    const quickActions = ['bulkDeleteBtn', 'bulkExportBtn', 'bulkEditBtn'];
    quickActions.forEach(btnId => {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.addEventListener('click', function() {
                const action = this.dataset.action;
                selectBulkAction(action);
            });
        }
    });
    
    // Apply bulk action button
    const applyBtn = document.getElementById('applyBulkActionBtn');
    if (applyBtn) {
        applyBtn.addEventListener('click', applyBulkAction);
    }
    
    // Cancel bulk action button
    const cancelBtn = document.getElementById('cancelBulkActionBtn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', cancelBulkAction);
    }
    
    // Modal close buttons
    const closeButtons = ['closeProcessingModal', 'closeEditModal', 'closeDeleteModal'];
    closeButtons.forEach(btnId => {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.addEventListener('click', function() {
                const modalId = this.closest('.modal-content').parentElement.id.replace('close', '').toLowerCase();
                closeModal(modalId);
            });
        }
    });
    
    // Cancel buttons
    const cancelButtons = ['cancelEditBtn', 'cancelDeleteBtn', 'cancelProcessingBtn'];
    cancelButtons.forEach(btnId => {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.addEventListener('click', function() {
                const modalId = this.closest('.modal-content').parentElement.id;
                closeModal(modalId);
            });
        }
    });
    
    // Save bulk edit button
    const saveEditBtn = document.getElementById('saveBulkEditBtn');
    if (saveEditBtn) {
        saveEditBtn.addEventListener('click', saveBulkEdit);
    }
    
    // Confirm delete button
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', confirmBulkDelete);
    }
    
    // Pause processing button
    const pauseBtn = document.getElementById('pauseProcessingBtn');
    if (pauseBtn) {
        pauseBtn.addEventListener('click', togglePauseProcessing);
    }
    
    // Clear log button
    const clearLogBtn = document.getElementById('clearLogBtn');
    if (clearLogBtn) {
        clearLogBtn.addEventListener('click', clearProcessingLog);
    }
    
    // Modal overlays
    const overlays = document.querySelectorAll('.modal-overlay');
    overlays.forEach(overlay => {
        overlay.addEventListener('click', function() {
            const modalId = this.parentElement.id;
            closeModal(modalId);
        });
    });
    
    // Select checkboxes in table/list
    setupCheckboxListeners();
    
    // Shift selection
    if (BULK_CONFIG.enableShiftSelect) {
        setupShiftSelection();
    }
    
    // Keyboard shortcuts
    setupKeyboardShortcuts();
    
    // Before page unload
    window.addEventListener('beforeunload', saveSelectionBeforeUnload);
}

/**
 * Setup checkbox listeners for table/list items
 */
function setupCheckboxListeners() {
    // Use event delegation for dynamically added checkboxes
    document.addEventListener('change', function(e) {
        if (e.target.matches('.item-checkbox, [data-bulk-select]')) {
            const checkbox = e.target;
            const itemId = checkbox.dataset.id || checkbox.value;
            
            if (checkbox.checked) {
                selectItem(itemId, checkbox);
            } else {
                deselectItem(itemId);
            }
            
            updateBulkUI();
        }
    });
    
    // Also handle click for better UX
    document.addEventListener('click', function(e) {
        if (e.target.matches('.item-checkbox, [data-bulk-select]')) {
            // Update last selected index for shift selection
            if (BULK_CONFIG.enableShiftSelect) {
                updateLastSelectedIndex(e.target);
            }
        }
    });
}

/**
 * Setup shift selection
 */
function setupShiftSelection() {
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Shift') {
            isShiftSelecting = true;
        }
    });
    
    document.addEventListener('keyup', function(e) {
        if (e.key === 'Shift') {
            isShiftSelecting = false;
        }
    });
    
    // Handle shift click on checkboxes
    document.addEventListener('click', function(e) {
        if (isShiftSelecting && e.target.matches('.item-checkbox, [data-bulk-select]')) {
            const currentCheckbox = e.target;
            const currentIndex = getCheckboxIndex(currentCheckbox);
            
            if (lastSelectedIndex !== -1 && currentIndex !== -1) {
                e.preventDefault();
                selectRange(lastSelectedIndex, currentIndex);
            }
            
            updateLastSelectedIndex(currentCheckbox);
        }
    });
}

/**
 * Setup keyboard shortcuts
 */
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + A to select all
        if ((e.ctrlKey || e.metaKey) && e.key === 'a' && !e.target.matches('input, textarea, select')) {
            e.preventDefault();
            toggleSelectAll(true);
        }
        
        // Escape to clear selection
        if (e.key === 'Escape' && bulkSelection.size > 0) {
            clearSelection();
        }
        
        // Delete key for bulk delete
        if (e.key === 'Delete' && bulkSelection.size > 0) {
            e.preventDefault();
            selectBulkAction('delete');
        }
        
        // Ctrl/Cmd + D to duplicate
        if ((e.ctrlKey || e.metaKey) && e.key === 'd' && bulkSelection.size > 0) {
            e.preventDefault();
            selectBulkAction('duplicate');
        }
        
        // Ctrl/Cmd + E to edit
        if ((e.ctrlKey || e.metaKey) && e.key === 'e' && bulkSelection.size > 0) {
            e.preventDefault();
            selectBulkAction('edit');
        }
    });
}

/**
 * Update last selected index
 * @param {HTMLElement} checkbox - Checkbox element
 */
function updateLastSelectedIndex(checkbox) {
    lastSelectedIndex = getCheckboxIndex(checkbox);
}

/**
 * Get checkbox index in list
 * @param {HTMLElement} checkbox - Checkbox element
 * @returns {number} Index or -1 if not found
 */
function getCheckboxIndex(checkbox) {
    const checkboxes = document.querySelectorAll('.item-checkbox, [data-bulk-select]');
    return Array.from(checkboxes).indexOf(checkbox);
}

/**
 * Select range of checkboxes
 * @param {number} startIndex - Start index
 * @param {number} endIndex - End index
 */
function selectRange(startIndex, endIndex) {
    const checkboxes = document.querySelectorAll('.item-checkbox, [data-bulk-select]');
    const start = Math.min(startIndex, endIndex);
    const end = Math.max(startIndex, endIndex);
    
    for (let i = start; i <= end; i++) {
        const checkbox = checkboxes[i];
        if (checkbox && !checkbox.disabled) {
            checkbox.checked = true;
            const itemId = checkbox.dataset.id || checkbox.value;
            selectItem(itemId, checkbox);
        }
    }
    
    updateBulkUI();
}

// ==================== SELECTION FUNCTIONS ====================

/**
 * Select an item
 * @param {string} itemId - Item ID
 * @param {HTMLElement} checkbox - Checkbox element
 */
function selectItem(itemId, checkbox) {
    if (bulkSelection.size >= BULK_CONFIG.maxSelection) {
        showBulkNotification(`Maximum selection limit reached (${BULK_CONFIG.maxSelection})`, 'warning');
        if (checkbox) checkbox.checked = false;
        return;
    }
    
    bulkSelection.add(itemId);
    
    // Add visual selection
    const itemElement = findItemElement(itemId);
    if (itemElement) {
        itemElement.classList.add('selected');
        
        // Highlight row if in table
        const row = itemElement.closest('tr, .list-item, .item-row');
        if (row) {
            row.classList.add('selected');
        }
    }
}

/**
 * Deselect an item
 * @param {string} itemId - Item ID
 */
function deselectItem(itemId) {
    bulkSelection.delete(itemId);
    
    // Remove visual selection
    const itemElement = findItemElement(itemId);
    if (itemElement) {
        itemElement.classList.remove('selected');
        
        const row = itemElement.closest('tr, .list-item, .item-row');
        if (row) {
            row.classList.remove('selected');
        }
    }
}

/**
 * Find item element by ID
 * @param {string} itemId - Item ID
 * @returns {HTMLElement|null} Item element
 */
function findItemElement(itemId) {
    // Try various selectors
    const selectors = [
        `[data-id="${itemId}"]`,
        `[data-item-id="${itemId}"]`,
        `[data-product-id="${itemId}"]`,
        `[data-user-id="${itemId}"]`,
        `[data-order-id="${itemId}"]`,
        `#item_${itemId}`,
        `.item-${itemId}`
    ];
    
    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) return element;
    }
    
    return null;
}

/**
 * Toggle select all
 * @param {boolean} select - True to select all, false to deselect all
 */
function toggleSelectAll(select) {
    const checkboxes = document.querySelectorAll('.item-checkbox:not(:disabled), [data-bulk-select]:not(:disabled)');
    
    checkboxes.forEach(checkbox => {
        const itemId = checkbox.dataset.id || checkbox.value;
        
        if (select) {
            checkbox.checked = true;
            selectItem(itemId, checkbox);
        } else {
            checkbox.checked = false;
            deselectItem(itemId);
        }
    });
    
    isSelectAll = select;
    updateSelectAllCheckbox();
    updateBulkUI();
}

/**
 * Update select all checkbox state
 */
function updateSelectAllCheckbox() {
    const selectAllCheckbox = document.getElementById('bulkSelectAll');
    if (!selectAllCheckbox) return;
    
    const totalItems = document.querySelectorAll('.item-checkbox:not(:disabled), [data-bulk-select]:not(:disabled)').length;
    const selectedCount = bulkSelection.size;
    
    if (selectedCount === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
    } else if (selectedCount === totalItems) {
        selectAllCheckbox.checked = true;
        selectAllCheckbox.indeterminate = false;
    } else {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = true;
    }
}

/**
 * Clear all selections
 */
function clearSelection() {
    bulkSelection.clear();
    
    // Uncheck all checkboxes
    const checkboxes = document.querySelectorAll('.item-checkbox, [data-bulk-select]');
    checkboxes.forEach(checkbox => {
        checkbox.checked = false;
    });
    
    // Remove visual selection
    const selectedElements = document.querySelectorAll('.selected, tr.selected, .list-item.selected, .item-row.selected');
    selectedElements.forEach(element => {
        element.classList.remove('selected');
    });
    
    // Reset states
    isSelectAll = false;
    lastSelectedIndex = -1;
    
    updateSelectAllCheckbox();
    updateBulkUI();
    
    showBulkNotification('Selection cleared', 'info');
}

/**
 * Update bulk UI based on selection
 */
function updateBulkUI() {
    const selectedCount = bulkSelection.size;
    const bulkSelectedCount = document.getElementById('selectedCount');
    const bulkActionCount = document.getElementById('bulkSelectedCount');
    const applyBtn = document.getElementById('applyBulkActionBtn');
    
    if (bulkSelectedCount) bulkSelectedCount.textContent = selectedCount;
    if (bulkActionCount) bulkActionCount.textContent = selectedCount;
    
    // Show/hide bulk actions bar
    const bulkActionsBar = document.getElementById('bulkActionsBar');
    if (bulkActionsBar) {
        if (selectedCount > 0) {
            bulkActionsBar.classList.add('active');
        } else {
            bulkActionsBar.classList.remove('active');
        }
    }
    
    // Enable/disable apply button
    if (applyBtn) {
        applyBtn.disabled = selectedCount === 0 || bulkActionInProgress;
    }
    
    // Update selection text color based on count
    const selectionText = document.querySelector('.selection-text');
    if (selectionText) {
        if (selectedCount === 0) {
            selectionText.classList.remove('has-selection');
        } else {
            selectionText.classList.add('has-selection');
        }
    }
}

// ==================== BULK ACTION FUNCTIONS ====================

/**
 * Select a bulk action
 * @param {string} action - Action ID
 */
function selectBulkAction(action) {
    if (bulkSelection.size === 0) {
        showBulkNotification('Please select items first', 'warning');
        return;
    }
    
    if (bulkActionInProgress) {
        showBulkNotification('Another bulk action is in progress', 'warning');
        return;
    }
    
    // Store selected action
    localStorage.setItem('selectedBulkAction', action);
    
    // Update UI to show selected action
    updateSelectedActionUI(action);
    
    // Enable apply button
    const applyBtn = document.getElementById('applyBulkActionBtn');
    if (applyBtn) {
        applyBtn.disabled = false;
        applyBtn.innerHTML = `<i class="fas fa-play"></i> Apply ${getActionLabel(action)}`;
    }
    
    showBulkNotification(`Ready to ${getActionLabel(action).toLowerCase()} ${bulkSelection.size} items`, 'info');
}

/**
 * Update UI to show selected action
 * @param {string} action - Action ID
 */
function updateSelectedActionUI(action) {
    // Update quick action buttons
    const quickActions = document.querySelectorAll('.btn-bulk-action');
    quickActions.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.action === action) {
            btn.classList.add('active');
        }
    });
    
    // Update dropdown items
    const dropdownItems = document.querySelectorAll('.dropdown-item');
    dropdownItems.forEach(item => {
        item.classList.remove('active');
        if (item.dataset.action === action) {
            item.classList.add('active');
        }
    });
    
    // Store in data attribute
    const bulkContainer = document.getElementById('bulkActionsContainer');
    if (bulkContainer) {
        bulkContainer.dataset.selectedAction = action;
    }
}

/**
 * Get action label
 * @param {string} action - Action ID
 * @returns {string} Action label
 */
function getActionLabel(action) {
    const actions = getContextActions();
    const actionObj = actions.find(a => a.id === action);
    return actionObj ? actionObj.label : action.charAt(0).toUpperCase() + action.slice(1);
}

/**
 * Apply bulk action
 */
function applyBulkAction() {
    if (bulkSelection.size === 0) {
        showBulkNotification('No items selected', 'warning');
        return;
    }
    
    if (bulkActionInProgress) {
        showBulkNotification('Action already in progress', 'warning');
        return;
    }
    
    const action = localStorage.getItem('selectedBulkAction') || 'edit';
    
    // Handle different actions
    switch(action) {
        case 'delete':
            showDeleteConfirmation();
            break;
        case 'edit':
            showBulkEditModal();
            break;
        case 'export':
            startBulkExport();
            break;
        default:
            startBulkProcessing(action);
    }
}

/**
 * Cancel bulk action
 */
function cancelBulkAction() {
    clearSelection();
    localStorage.removeItem('selectedBulkAction');
    
    const bulkActionsBar = document.getElementById('bulkActionsBar');
    if (bulkActionsBar) {
        bulkActionsBar.classList.remove('active');
    }
    
    showBulkNotification('Bulk action cancelled', 'info');
}

// ==================== DELETE FUNCTIONS ====================

/**
 * Show delete confirmation modal
 */
function showDeleteConfirmation() {
    const deleteCount = bulkSelection.size;
    
    // Update modal
    document.getElementById('deleteCount').textContent = deleteCount;
    
    // Show preview of items to delete
    showDeletePreview();
    
    // Show modal
    showModal('bulkDeleteModal');
}

/**
 * Show preview of items to delete
 */
function showDeletePreview() {
    const previewContainer = document.getElementById('previewDeleteItems');
    if (!previewContainer) return;
    
    const itemIds = Array.from(bulkSelection);
    let previewHTML = '<div class="delete-preview-list">';
    
    // Show first 5 items
    for (let i = 0; i < Math.min(5, itemIds.length); i++) {
        const itemId = itemIds[i];
        const itemElement = findItemElement(itemId);
        const itemName = getItemDisplayName(itemId, itemElement);
        
        previewHTML += `
            <div class="delete-preview-item">
                <i class="fas fa-circle"></i>
                <span>${escapeHTML(itemName)}</span>
            </div>
        `;
    }
    
    // Show count for remaining items
    if (itemIds.length > 5) {
        const remaining = itemIds.length - 5;
        previewHTML += `
            <div class="delete-preview-more">
                <i class="fas fa-ellipsis-h"></i>
                <span>and ${remaining} more items...</span>
            </div>
        `;
    }
    
    previewHTML += '</div>';
    previewContainer.innerHTML = previewHTML;
}

/**
 * Get item display name
 * @param {string} itemId - Item ID
 * @param {HTMLElement} itemElement - Item element
 * @returns {string} Display name
 */
function getItemDisplayName(itemId, itemElement) {
    if (!itemElement) return `Item ${itemId}`;
    
    // Try to get name from various selectors
    const nameSelectors = [
        '.item-name', '.product-name', '.user-name', '.order-id',
        'td:nth-child(2)', '.name', '[data-name]', 'h3, h4'
    ];
    
    for (const selector of nameSelectors) {
        const element = itemElement.querySelector(selector);
        if (element) {
            return element.textContent.trim() || `Item ${itemId}`;
        }
    }
    
    return `Item ${itemId}`;
}

/**
 * Confirm bulk delete
 */
function confirmBulkDelete() {
    const permanent = document.getElementById('confirmPermanentDelete').checked;
    const createBackup = document.getElementById('confirmDeleteBackup').checked;
    const sendEmail = document.getElementById('sendDeletionEmail').checked;
    
    // Close modal
    closeModal('bulkDeleteModal');
    
    // Start delete processing
    startBulkProcessing('delete', {
        permanent: permanent,
        backup: createBackup,
        notify: sendEmail
    });
}

// ==================== EDIT FUNCTIONS ====================

/**
 * Show bulk edit modal
 */
function showBulkEditModal() {
    // Update count
    document.getElementById('bulkEditCount').textContent = bulkSelection.size;
    
    // Populate form based on context
    populateBulkEditForm();
    
    // Show modal
    showModal('bulkEditModal');
}

/**
 * Populate bulk edit form
 */
function populateBulkEditForm() {
    const form = document.getElementById('bulkEditForm');
    if (!form) return;
    
    let formHTML = '';
    
    switch(currentContext) {
        case 'products':
            formHTML = getProductEditForm();
            break;
        case 'users':
            formHTML = getUserEditForm();
            break;
        case 'orders':
            formHTML = getOrderEditForm();
            break;
        default:
            formHTML = getGeneralEditForm();
    }
    
    form.innerHTML = formHTML;
}

/**
 * Get product edit form HTML
 * @returns {string} Form HTML
 */
function getProductEditForm() {
    return `
        <div class="form-section">
            <h4><i class="fas fa-box"></i> Product Details</h4>
            <div class="form-group">
                <label for="bulkPrice">Price</label>
                <div class="input-group">
                    <span class="input-group-text">$</span>
                    <input type="number" id="bulkPrice" class="form-control" placeholder="Leave empty to keep current" step="0.01" min="0">
                </div>
                <div class="form-help">
                    Set new price for all selected products
                </div>
            </div>
            
            <div class="form-group">
                <label for="bulkStock">Stock Quantity</label>
                <input type="number" id="bulkStock" class="form-control" placeholder="Leave empty to keep current" min="0">
                <div class="form-help">
                    Set stock quantity for all selected products
                </div>
            </div>
            
            <div class="form-group">
                <label for="bulkCategory">Category</label>
                <select id="bulkCategory" class="form-control">
                    <option value="">Keep current categories</option>
                    <option value="discord">Discord Services</option>
                    <option value="tools">Digital Tools</option>
                    <option value="accounts">Accounts</option>
                    <option value="software">Software</option>
                    <option value="other">Other</option>
                </select>
            </div>
            
            <div class="form-group">
                <label for="bulkStatus">Status</label>
                <select id="bulkStatus" class="form-control">
                    <option value="">Keep current status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="coming_soon">Coming Soon</option>
                </select>
            </div>
        </div>
        
        <div class="form-section">
            <h4><i class="fas fa-tags"></i> Tags</h4>
            <div class="form-group">
                <label>Add Tags</label>
                <input type="text" id="addTags" class="form-control" placeholder="tag1, tag2, tag3">
                <div class="form-help">Comma-separated list of tags to add</div>
            </div>
            
            <div class="form-group">
                <label>Remove Tags</label>
                <input type="text" id="removeTags" class="form-control" placeholder="tag1, tag2, tag3">
                <div class="form-help">Comma-separated list of tags to remove</div>
            </div>
        </div>
        
        <div class="form-section">
            <h4><i class="fas fa-star"></i> Featured Status</h4>
            <div class="form-group">
                <label class="radio-label">
                    <input type="radio" name="featured" value="" checked>
                    <span>Keep current featured status</span>
                </label>
                <label class="radio-label">
                    <input type="radio" name="featured" value="featured">
                    <span>Mark as featured</span>
                </label>
                <label class="radio-label">
                    <input type="radio" name="featured" value="not_featured">
                    <span>Remove from featured</span>
                </label>
            </div>
        </div>
        
        <div class="form-section">
            <h4><i class="fas fa-percentage"></i> Discount</h4>
            <div class="form-group">
                <label for="bulkDiscount">Discount Percentage</label>
                <div class="input-group">
                    <input type="number" id="bulkDiscount" class="form-control" placeholder="0" min="0" max="100">
                    <span class="input-group-text">%</span>
                </div>
                <div class="form-help">
                    Apply discount percentage to all selected products
                </div>
            </div>
        </div>
    `;
}

/**
 * Get user edit form HTML
 * @returns {string} Form HTML
 */
function getUserEditForm() {
    return `
        <div class="form-section">
            <h4><i class="fas fa-user"></i> User Details</h4>
            <div class="form-group">
                <label for="bulkUserRole">Role</label>
                <select id="bulkUserRole" class="form-control">
                    <option value="">Keep current roles</option>
                    <option value="admin">Admin</option>
                    <option value="user">User</option>
                    <option value="moderator">Moderator</option>
                    <option value="vip">VIP</option>
                </select>
            </div>
            
            <div class="form-group">
                <label for="bulkUserStatus">Account Status</label>
                <select id="bulkUserStatus" class="form-control">
                    <option value="">Keep current status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                    <option value="banned">Banned</option>
                </select>
            </div>
            
            <div class="form-group">
                <label for="bulkUserGroup">User Group</label>
                <input type="text" id="bulkUserGroup" class="form-control" placeholder="Leave empty to keep current">
                <div class="form-help">Assign users to a group</div>
            </div>
        </div>
        
        <div class="form-section">
            <h4><i class="fas fa-shield-alt"></i> Permissions</h4>
            <div class="permissions-grid">
                <label class="checkbox-label">
                    <input type="checkbox" id="permStore">
                    <span>Access to Store</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="permDownload">
                    <span>Download Products</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="permUpload">
                    <span>Upload Products</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="permAdmin">
                    <span>Admin Panel Access</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="permSupport">
                    <span>Support Access</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="permAffiliate">
                    <span>Affiliate Access</span>
                </label>
            </div>
            <div class="form-help">
                Select permissions to grant to all selected users
            </div>
        </div>
        
        <div class="form-section">
            <h4><i class="fas fa-envelope"></i> Notification Settings</h4>
            <div class="form-group">
                <label class="checkbox-label">
                    <input type="checkbox" id="notifyEmail" checked>
                    <span>Send email notification about changes</span>
                </label>
            </div>
        </div>
    `;
}

/**
 * Get order edit form HTML
 * @returns {string} Form HTML
 */
function getOrderEditForm() {
    return `
        <div class="form-section">
            <h4><i class="fas fa-shopping-cart"></i> Order Status</h4>
            <div class="form-group">
                <label for="bulkOrderStatus">Update Status to</label>
                <select id="bulkOrderStatus" class="form-control">
                    <option value="">Keep current status</option>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="refunded">Refunded</option>
                </select>
            </div>
        </div>
        
        <div class="form-section">
            <h4><i class="fas fa-truck"></i> Shipping Information</h4>
            <div class="form-group">
                <label for="bulkTrackingNumber">Tracking Number</label>
                <input type="text" id="bulkTrackingNumber" class="form-control" placeholder="Leave empty to keep current">
            </div>
            
            <div class="form-group">
                <label for="bulkShippingMethod">Shipping Method</label>
                <select id="bulkShippingMethod" class="form-control">
                    <option value="">Keep current method</option>
                    <option value="standard">Standard Shipping</option>
                    <option value="express">Express Shipping</option>
                    <option value="digital">Digital Delivery</option>
                </select>
            </div>
        </div>
        
        <div class="form-section">
            <h4><i class="fas fa-bell"></i> Notifications</h4>
            <div class="form-group">
                <label class="checkbox-label">
                    <input type="checkbox" id="notifyCustomer" checked>
                    <span>Notify customers about status change</span>
                </label>
            </div>
            
            <div class="form-group">
                <label for="notificationMessage">Custom Message</label>
                <textarea id="notificationMessage" class="form-control" rows="3" placeholder="Optional custom message for notification"></textarea>
            </div>
        </div>
    `;
}

/**
 * Get general edit form HTML
 * @returns {string} Form HTML
 */
function getGeneralEditForm() {
    return `
        <div class="form-section">
            <h4><i class="fas fa-cog"></i> General Settings</h4>
            <div class="form-group">
                <label for="bulkStatus">Status</label>
                <select id="bulkStatus" class="form-control">
                    <option value="">Keep current status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="archived">Archived</option>
                </select>
            </div>
            
            <div class="form-group">
                <label for="bulkVisibility">Visibility</label>
                <select id="bulkVisibility" class="form-control">
                    <option value="">Keep current visibility</option>
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                    <option value="hidden">Hidden</option>
                </select>
            </div>
            
            <div class="form-group">
                <label for="bulkTags">Tags</label>
                <input type="text" id="bulkTags" class="form-control" placeholder="tag1, tag2, tag3">
                <div class="form-help">Comma-separated list of tags</div>
            </div>
        </div>
    `;
}

/**
 * Save bulk edit
 */
function saveBulkEdit() {
    // Get form values
    const formData = getBulkEditFormData();
    
    // Validate if needed
    if (!validateBulkEditForm(formData)) {
        return;
    }
    
    // Close modal
    closeModal('bulkEditModal');
    
    // Start edit processing
    startBulkProcessing('edit', formData);
}

/**
 * Get bulk edit form data
 * @returns {Object} Form data
 */
function getBulkEditFormData() {
    const formData = {};
    
    switch(currentContext) {
        case 'products':
            formData.price = document.getElementById('bulkPrice').value;
            formData.stock = document.getElementById('bulkStock').value;
            formData.category = document.getElementById('bulkCategory').value;
            formData.status = document.getElementById('bulkStatus').value;
            formData.addTags = document.getElementById('addTags').value;
            formData.removeTags = document.getElementById('removeTags').value;
            formData.featured = document.querySelector('input[name="featured"]:checked').value;
            formData.discount = document.getElementById('bulkDiscount').value;
            break;
        case 'users':
            formData.role = document.getElementById('bulkUserRole').value;
            formData.status = document.getElementById('bulkUserStatus').value;
            formData.group = document.getElementById('bulkUserGroup').value;
            formData.permissions = {
                store: document.getElementById('permStore').checked,
                download: document.getElementById('permDownload').checked,
                upload: document.getElementById('permUpload').checked,
                admin: document.getElementById('permAdmin').checked,
                support: document.getElementById('permSupport').checked,
                affiliate: document.getElementById('permAffiliate').checked
            };
            formData.notify = document.getElementById('notifyEmail').checked;
            break;
        case 'orders':
            formData.status = document.getElementById('bulkOrderStatus').value;
            formData.tracking = document.getElementById('bulkTrackingNumber').value;
            formData.shipping = document.getElementById('bulkShippingMethod').value;
            formData.notify = document.getElementById('notifyCustomer').checked;
            formData.message = document.getElementById('notificationMessage').value;
            break;
        default:
            formData.status = document.getElementById('bulkStatus').value;
            formData.visibility = document.getElementById('bulkVisibility').value;
            formData.tags = document.getElementById('bulkTags').value;
    }
    
    return formData;
}

/**
 * Validate bulk edit form
 * @param {Object} formData - Form data
 * @returns {boolean} True if valid
 */
function validateBulkEditForm(formData) {
    // Add validation logic based on context
    if (currentContext === 'products') {
        if (formData.price && (parseFloat(formData.price) < 0)) {
            showBulkNotification('Price cannot be negative', 'error');
            return false;
        }
        
        if (formData.stock && (parseInt(formData.stock) < 0)) {
            showBulkNotification('Stock cannot be negative', 'error');
            return false;
        }
        
        if (formData.discount && (parseFloat(formData.discount) < 0 || parseFloat(formData.discount) > 100)) {
            showBulkNotification('Discount must be between 0 and 100', 'error');
            return false;
        }
    }
    
    return true;
}

// ==================== PROCESSING FUNCTIONS ====================

/**
 * Start bulk processing
 * @param {string} action - Action to perform
 * @param {Object} options - Action options
 */
function startBulkProcessing(action, options = {}) {
    bulkActionInProgress = true;
    
    // Update UI
    document.getElementById('currentBulkAction').textContent = getActionLabel(action);
    document.getElementById('totalBulkItems').textContent = bulkSelection.size;
    document.getElementById('processedBulkItems').textContent = '0';
    
    // Clear previous log
    clearProcessingLog();
    
    // Show processing modal
    showModal('bulkProcessingModal');
    
    // Start processing
    processBulkItems(action, options);
}

/**
 * Process bulk items
 * @param {string} action - Action to perform
 * @param {Object} options - Action options
 */
async function processBulkItems(action, options) {
    const itemIds = Array.from(bulkSelection);
    const totalItems = itemIds.length;
    let processed = 0;
    let errors = 0;
    let paused = false;
    
    // Store processing state
    window.bulkProcessingState = {
        action: action,
        options: options,
        itemIds: itemIds,
        processed: 0,
        errors: 0,
        paused: false,
        cancelled: false
    };
    
    // Calculate estimated time (rough estimate: 100ms per item)
    const estimatedTime = Math.ceil(totalItems * 100 / 1000);
    document.getElementById('estimatedTime').textContent = `${estimatedTime}s`;
    
    // Process in batches
    const batchSize = BULK_CONFIG.batchSize;
    
    for (let i = 0; i < totalItems; i += batchSize) {
        // Check if cancelled
        if (window.bulkProcessingState.cancelled) {
            addLogEntry('Processing cancelled by user', 'warning');
            break;
        }
        
        // Check if paused
        while (window.bulkProcessingState.paused) {
            await sleep(100);
            if (window.bulkProcessingState.cancelled) {
                addLogEntry('Processing cancelled while paused', 'warning');
                break;
            }
        }
        
        if (window.bulkProcessingState.cancelled) break;
        
        // Process batch
        const batch = itemIds.slice(i, i + batchSize);
        const batchResults = await processBatch(batch, action, options);
        
        // Update counts
        processed += batchResults.processed;
        errors += batchResults.errors;
        
        // Update UI
        updateProcessingProgress(processed, totalItems);
        document.getElementById('processedBulkItems').textContent = processed;
        
        // Add log entries
        batchResults.logs.forEach(log => addLogEntry(log.message, log.type));
        
        // Small delay between batches to prevent UI freezing
        if (i + batchSize < totalItems) {
            await sleep(50);
        }
    }
    
    // Processing complete
    bulkActionInProgress = false;
    window.bulkProcessingState = null;
    
    // Update progress to 100%
    updateProcessingProgress(totalItems, totalItems);
    
    // Show completion message
    if (errors === 0) {
        addLogEntry(`Successfully processed ${processed} items`, 'success');
        showBulkNotification(`Bulk action completed: ${processed} items processed`, 'success');
    } else {
        addLogEntry(`Processing complete: ${processed} processed, ${errors} errors`, 'warning');
        showBulkNotification(`Bulk action completed with ${errors} errors`, 'warning');
    }
    
    // Clear selection if configured
    if (!BULK_CONFIG.preserveSelection) {
        setTimeout(() => {
            clearSelection();
            closeModal('bulkProcessingModal');
        }, 2000);
    } else {
        // Enable close button after 2 seconds
        setTimeout(() => {
            const closeBtn = document.getElementById('closeProcessingModal');
            if (closeBtn) closeBtn.disabled = false;
        }, 2000);
    }
}

/**
 * Process a batch of items
 * @param {Array} batch - Item IDs batch
 * @param {string} action - Action to perform
 * @param {Object} options - Action options
 * @returns {Object} Batch results
 */
async function processBatch(batch, action, options) {
    const results = {
        processed: 0,
        errors: 0,
        logs: []
    };
    
    for (const itemId of batch) {
        try {
            // Perform action based on type
            const success = await performSingleAction(itemId, action, options);
            
            if (success) {
                results.processed++;
                results.logs.push({
                    message: `Processed item ${itemId}`,
                    type: 'success'
                });
            } else {
                results.errors++;
                results.logs.push({
                    message: `Failed to process item ${itemId}`,
                    type: 'error'
                });
            }
        } catch (error) {
            results.errors++;
            results.logs.push({
                message: `Error processing item ${itemId}: ${error.message}`,
                type: 'error'
            });
        }
    }
    
    return results;
}

/**
 * Perform single action on item
 * @param {string} itemId - Item ID
 * @param {string} action - Action to perform
 * @param {Object} options - Action options
 * @returns {Promise<boolean>} Success status
 */
async function performSingleAction(itemId, action, options) {
    // Simulate API call delay
    await sleep(10);
    
    // Get item data based on context
    const itemData = getItemData(itemId);
    
    if (!itemData) {
        throw new Error('Item not found');
    }
    
    // Perform action based on type
    switch(action) {
        case 'delete':
            return deleteItem(itemId, options);
        case 'edit':
            return editItem(itemId, options);
        case 'export':
            return exportItem(itemId, options);
        case 'duplicate':
            return duplicateItem(itemId, options);
        case 'archive':
            return archiveItem(itemId, options);
        case 'activate':
            return activateItem(itemId, options);
        case 'deactivate':
            return deactivateItem(itemId, options);
        case 'move_category':
            return moveItemCategory(itemId, options);
        case 'change_price':
            return changeItemPrice(itemId, options);
        case 'update_stock':
            return updateItemStock(itemId, options);
        case 'toggle_featured':
            return toggleItemFeatured(itemId, options);
        case 'add_tags':
            return addItemTags(itemId, options);
        case 'change_role':
            return changeUserRole(itemId, options);
        case 'send_email':
            return sendUserEmail(itemId, options);
        case 'reset_password':
            return resetUserPassword(itemId, options);
        case 'ban':
            return banUser(itemId, options);
        case 'unban':
            return unbanUser(itemId, options);
        case 'status_pending':
            return changeOrderStatus(itemId, 'pending', options);
        case 'status_processing':
            return changeOrderStatus(itemId, 'processing', options);
        case 'status_completed':
            return changeOrderStatus(itemId, 'completed', options);
        case 'status_cancelled':
            return changeOrderStatus(itemId, 'cancelled', options);
        case 'print_invoice':
            return printOrderInvoice(itemId, options);
        case 'send_notification':
            return sendOrderNotification(itemId, options);
        case 'mark_read':
            return markAsRead(itemId, options);
        case 'mark_unread':
            return markAsUnread(itemId, options);
        case 'send_push':
            return sendPushNotification(itemId, options);
        case 'restore':
            return restoreBackup(itemId, options);
        case 'download':
            return downloadBackup(itemId, options);
        case 'schedule':
            return scheduleBackup(itemId, options);
        case 'reply':
            return replyToMessage(itemId, options);
        case 'forward':
            return forwardMessage(itemId, options);
        default:
            throw new Error(`Unknown action: ${action}`);
    }
}

/**
 * Get item data
 * @param {string} itemId - Item ID
 * @returns {Object|null} Item data
 */
function getItemData(itemId) {
    // This would typically fetch from API or localStorage
    // For demo, we'll simulate
    return {
        id: itemId,
        name: `Item ${itemId}`,
        type: currentContext
    };
}

// ==================== ACTION IMPLEMENTATIONS ====================

// Note: These are simplified implementations.
// In a real application, these would make API calls.

async function deleteItem(itemId, options) {
    // Simulate deletion
    console.log(`Deleting ${currentContext} ${itemId}`, options);
    
    // Remove from localStorage based on context
    const storageKey = getStorageKey();
    const items = JSON.parse(localStorage.getItem(storageKey)) || [];
    const filtered = items.filter(item => item.id !== itemId);
    localStorage.setItem(storageKey, JSON.stringify(filtered));
    
    // Remove from UI
    const itemElement = findItemElement(itemId);
    if (itemElement) {
        itemElement.style.opacity = '0.5';
        setTimeout(() => {
            if (itemElement.parentNode) {
                itemElement.parentNode.removeChild(itemElement);
            }
        }, 300);
    }
    
    return true;
}

async function editItem(itemId, options) {
    console.log(`Editing ${currentContext} ${itemId}`, options);
    
    // Update in localStorage
    const storageKey = getStorageKey();
    const items = JSON.parse(localStorage.getItem(storageKey)) || [];
    const index = items.findIndex(item => item.id === itemId);
    
    if (index !== -1) {
        // Apply edits
        Object.keys(options).forEach(key => {
            if (options[key]) {
                items[index][key] = options[key];
            }
        });
        
        localStorage.setItem(storageKey, JSON.stringify(items));
        
        // Update UI
        updateItemUI(itemId, items[index]);
    }
    
    return true;
}

async function exportItem(itemId, options) {
    console.log(`Exporting ${currentContext} ${itemId}`);
    return true;
}

async function duplicateItem(itemId, options) {
    console.log(`Duplicating ${currentContext} ${itemId}`);
    return true;
}

async function archiveItem(itemId, options) {
    console.log(`Archiving ${currentContext} ${itemId}`);
    return true;
}

async function activateItem(itemId, options) {
    console.log(`Activating ${currentContext} ${itemId}`);
    return true;
}

async function deactivateItem(itemId, options) {
    console.log(`Deactivating ${currentContext} ${itemId}`);
    return true;
}

// ... and so on for other actions

/**
 * Get storage key for current context
 * @returns {string} Storage key
 */
function getStorageKey() {
    const keys = {
        'products': 'bxv_products',
        'users': 'bxv_users',
        'orders': 'bxv_orders',
        'notifications': 'bxv_notifications',
        'backups': 'bxv_backups',
        'messages': 'bxv_messages'
    };
    
    return keys[currentContext] || 'bxv_items';
}

/**
 * Update item UI
 * @param {string} itemId - Item ID
 * @param {Object} data - Item data
 */
function updateItemUI(itemId, data) {
    const itemElement = findItemElement(itemId);
    if (!itemElement) return;
    
    // Update relevant elements based on context
    // This would update the displayed information
    console.log(`Updating UI for ${itemId}`, data);
}

// ==================== UI UPDATES ====================

/**
 * Update processing progress
 * @param {number} processed - Processed count
 * @param {number} total - Total count
 */
function updateProcessingProgress(processed, total) {
    const percentage = total > 0 ? Math.round((processed / total) * 100) : 0;
    
    // Update progress bar
    const progressFill = document.getElementById('bulkProgressFill');
    if (progressFill) {
        progressFill.style.width = `${percentage}%`;
    }
    
    // Update progress text
    const progressText = document.getElementById('bulkProgressText');
    const progressPercent = document.getElementById('bulkProgressPercent');
    
    if (progressText) {
        progressText.textContent = `Processing ${processed} of ${total} items`;
    }
    
    if (progressPercent) {
        progressPercent.textContent = `${percentage}%`;
    }
}

/**
 * Add log entry
 * @param {string} message - Log message
 * @param {string} type - Log type (success, error, warning, info)
 */
function addLogEntry(message, type = 'info') {
    const logContent = document.getElementById('bulkLogContent');
    if (!logContent) return;
    
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    logEntry.innerHTML = `
        <span class="log-time">[${timestamp}]</span>
        <span class="log-message">${escapeHTML(message)}</span>
        <i class="log-icon fas ${getLogIcon(type)}"></i>
    `;
    
    logContent.appendChild(logEntry);
    
    // Auto-scroll to bottom
    logContent.scrollTop = logContent.scrollHeight;
    
    // Limit log entries
    const maxEntries = 100;
    const entries = logContent.querySelectorAll('.log-entry');
    if (entries.length > maxEntries) {
        entries[0].remove();
    }
}

/**
 * Get log icon
 * @param {string} type - Log type
 * @returns {string} Icon class
 */
function getLogIcon(type) {
    const icons = {
        'success': 'fa-check-circle',
        'error': 'fa-times-circle',
        'warning': 'fa-exclamation-triangle',
        'info': 'fa-info-circle'
    };
    
    return icons[type] || 'fa-info-circle';
}

/**
 * Clear processing log
 */
function clearProcessingLog() {
    const logContent = document.getElementById('bulkLogContent');
    if (logContent) {
        logContent.innerHTML = '';
    }
}

/**
 * Toggle pause processing
 */
function togglePauseProcessing() {
    if (!window.bulkProcessingState) return;
    
    window.bulkProcessingState.paused = !window.bulkProcessingState.paused;
    
    const pauseBtn = document.getElementById('pauseProcessingBtn');
    if (pauseBtn) {
        if (window.bulkProcessingState.paused) {
            pauseBtn.innerHTML = '<i class="fas fa-play"></i> Resume';
            pauseBtn.classList.remove('btn-secondary');
            pauseBtn.classList.add('btn-success');
            addLogEntry('Processing paused', 'warning');
        } else {
            pauseBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
            pauseBtn.classList.remove('btn-success');
            pauseBtn.classList.add('btn-secondary');
            addLogEntry('Processing resumed', 'info');
        }
    }
}

/**
 * Start bulk export
 */
function startBulkExport() {
    const itemIds = Array.from(bulkSelection);
    
    // Create export data
    const exportData = {
        exportedAt: new Date().toISOString(),
        context: currentContext,
        itemCount: itemIds.length,
        items: []
    };
    
    // Get item details
    itemIds.forEach(itemId => {
        const itemData = getItemData(itemId);
        if (itemData) {
            exportData.items.push(itemData);
        }
    });
    
    // Create JSON file
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    
    // Create download link
    const exportFileName = `bxv_${currentContext}_export_${Date.now()}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileName);
    linkElement.click();
    
    // Show notification
    showBulkNotification(`Exported ${itemIds.length} items to ${exportFileName}`, 'success');
    
    // Clear selection
    if (!BULK_CONFIG.preserveSelection) {
        clearSelection();
    }
}

// ==================== MODAL FUNCTIONS ====================

/**
 * Show modal
 * @param {string} modalId - Modal ID
 */
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

/**
 * Close modal
 * @param {string} modalId - Modal ID
 */
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// ==================== PERSISTENCE ====================

/**
 * Load saved selection
 */
function loadSavedSelection() {
    if (!BULK_CONFIG.preserveSelection) return;
    
    try {
        const saved = localStorage.getItem(`bxv_bulk_selection_${currentContext}`);
        if (saved) {
            const selection = JSON.parse(saved);
            selection.forEach(itemId => {
                // Find and select checkbox
                const checkbox = document.querySelector(`[data-id="${itemId}"], [value="${itemId}"]`);
                if (checkbox && !checkbox.disabled) {
                    checkbox.checked = true;
                    selectItem(itemId, checkbox);
                }
            });
            
            updateBulkUI();
        }
    } catch (error) {
        console.log('Failed to load saved selection:', error);
    }
}

/**
 * Save selection before page unload
 */
function saveSelectionBeforeUnload() {
    if (!BULK_CONFIG.preserveSelection) return;
    
    try {
        const selection = Array.from(bulkSelection);
        localStorage.setItem(`bxv_bulk_selection_${currentContext}`, JSON.stringify(selection));
    } catch (error) {
        console.log('Failed to save selection:', error);
    }
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Show bulk notification
 * @param {string} message - Notification message
 * @param {string} type - Notification type
 */
function showBulkNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.bulk-notification');
    if (existing) {
        existing.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `bulk-notification ${type}`;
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
 * Sleep function
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise} Promise that resolves after ms
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Escape HTML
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
window.toggleSelectAll = toggleSelectAll;
window.clearSelection = clearSelection;
window.selectBulkAction = selectBulkAction;
window.applyBulkAction = applyBulkAction;
window.cancelBulkAction = cancelBulkAction;
window.togglePauseProcessing = togglePauseProcessing;
window.clearProcessingLog = clearProcessingLog;

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBulkActionsSystem);
} else {
    initBulkActionsSystem();
}

console.log('Bulk Actions JS loaded successfully');