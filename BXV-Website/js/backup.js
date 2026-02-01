/**
 * BXV Website - Complete Backup & Restore System
 * Version: 1.2
 * Author: BXV Team
 * Description: Full backup system for website data with encryption
 */

// ==================== CONFIGURATION ====================
const BACKUP_CONFIG = {
    AUTO_BACKUP_INTERVAL: 3600000, // 1 hour in milliseconds
    MAX_BACKUP_FILES: 10,
    ENCRYPTION_ENABLED: true,
    COMPRESSION_ENABLED: true,
    STORAGE_KEY_PREFIX: 'bxv_backup_',
    BACKUP_TYPES: {
        FULL: 'full',
        INCREMENTAL: 'incremental',
        DATABASE_ONLY: 'database_only',
        SETTINGS_ONLY: 'settings_only'
    }
};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    initializeBackupSystem();
    checkAutoBackupSchedule();
    updateBackupStats();
});

// ==================== CORE BACKUP FUNCTIONS ====================

/**
 * Initialize the backup system
 */
function initializeBackupSystem() {
    console.log('🔧 Backup System Initialized');
    
    // Create backup directory in localStorage if not exists
    if (!localStorage.getItem('bxv_backup_index')) {
        localStorage.setItem('bxv_backup_index', JSON.stringify([]));
    }
    
    // Initialize event listeners
    setupBackupEventListeners();
    
    // Check if first backup is needed
    if (getAllBackups().length === 0) {
        console.log('⚠️ No backups found. Creating initial backup...');
        createAutoBackup();
    }
}

/**
 * Create a manual backup
 * @param {string} backupType - Type of backup (full, incremental, etc.)
 * @param {string} description - User description for backup
 */
async function createManualBackup(backupType = BACKUP_CONFIG.BACKUP_TYPES.FULL, description = '') {
    try {
        showBackupStatus('⏳ Creating backup...', 'info');
        
        // Collect all data
        const backupData = await collectBackupData(backupType);
        
        // Create backup object
        const backup = {
            id: generateBackupId(),
            timestamp: new Date().toISOString(),
            type: backupType,
            description: description || `Manual ${backupType} backup`,
            data: backupData,
            size: JSON.stringify(backupData).length,
            version: '1.0',
            checksum: generateChecksum(backupData)
        };
        
        // Compress if enabled
        if (BACKUP_CONFIG.COMPRESSION_ENABLED) {
            backup.data = compressData(backup.data);
            backup.compressed = true;
        }
        
        // Encrypt if enabled
        if (BACKUP_CONFIG.ENCRYPTION_ENABLED) {
            backup.data = await encryptData(backup.data);
            backup.encrypted = true;
        }
        
        // Save backup
        saveBackup(backup);
        
        // Update UI
        updateBackupList();
        updateBackupStats();
        
        showBackupStatus('✅ Backup created successfully!', 'success');
        
        // Log to activity
        logBackupActivity('Backup created', {
            type: backupType,
            size: formatFileSize(backup.size),
            id: backup.id
        });
        
        return backup;
        
    } catch (error) {
        console.error('Backup creation failed:', error);
        showBackupStatus('❌ Backup failed: ' + error.message, 'error');
        return null;
    }
}

/**
 * Create automatic scheduled backup
 */
function createAutoBackup() {
    const now = new Date();
    const lastBackup = getLastBackupTime();
    
    // Check if enough time has passed
    if (lastBackup && (now - lastBackup) < BACKUP_CONFIG.AUTO_BACKUP_INTERVAL) {
        return;
    }
    
    createManualBackup(
        BACKUP_CONFIG.BACKUP_TYPES.INCREMENTAL,
        `Auto backup at ${now.toLocaleTimeString()}`
    ).then(backup => {
        if (backup) {
            showNotification('Auto backup completed', 'info');
        }
    });
}

/**
 * Collect all data for backup based on type
 * @param {string} backupType - Type of backup
 */
async function collectBackupData(backupType) {
    const data = {
        metadata: {
            siteName: 'BXV Website',
            backupType: backupType,
            timestamp: new Date().toISOString(),
            url: window.location.href
        },
        collections: {}
    };
    
    switch (backupType) {
        case BACKUP_CONFIG.BACKUP_TYPES.FULL:
            data.collections = await collectAllData();
            break;
            
        case BACKUP_CONFIG.BACKUP_TYPES.INCREMENTAL:
            data.collections = await collectIncrementalData();
            break;
            
        case BACKUP_CONFIG.BACKUP_TYPES.DATABASE_ONLY:
            data.collections.database = await collectDatabaseData();
            break;
            
        case BACKUP_CONFIG.BACKUP_TYPES.SETTINGS_ONLY:
            data.collections.settings = await collectSettingsData();
            break;
    }
    
    return data;
}

/**
 * Collect all website data
 */
async function collectAllData() {
    return {
        // User Data
        users: getAllUsers(),
        sessions: getAllSessions(),
        
        // Products
        products: getAllProducts(),
        categories: getAllCategories(),
        inventory: getInventoryData(),
        
        // Orders
        orders: getAllOrders(),
        cartItems: getAllCartItems(),
        
        // Settings
        settings: getSiteSettings(),
        configuration: getConfiguration(),
        
        // Content
        pages: getAllPages(),
        media: getMediaLibrary(),
        
        // Analytics
        analytics: getAnalyticsData(),
        logs: getSystemLogs(),
        
        // Notifications
        notifications: getAllNotifications(),
        messages: getAllMessages()
    };
}

/**
 * Collect incremental data (changes since last backup)
 */
async function collectIncrementalData() {
    const lastBackup = getLastBackup();
    const allData = await collectAllData();
    
    if (!lastBackup) {
        return allData;
    }
    
    // Filter only changed data
    const incrementalData = {};
    
    for (const [key, currentData] of Object.entries(allData)) {
        const lastBackupData = lastBackup.data.collections[key] || [];
        
        // Find new or modified items
        const changes = findDataChanges(currentData, lastBackupData, key);
        
        if (changes.length > 0) {
            incrementalData[key] = changes;
        }
    }
    
    return incrementalData;
}

// ==================== RESTORE FUNCTIONS ====================

/**
 * Restore from a backup
 * @param {string} backupId - ID of backup to restore
 * @param {boolean} confirm - Require confirmation
 */
async function restoreBackup(backupId, confirm = true) {
    try {
        if (confirm) {
            const userConfirmed = await showRestoreConfirmation();
            if (!userConfirmed) return;
        }
        
        showBackupStatus('⏳ Restoring backup...', 'info');
        
        // Get backup
        const backup = getBackupById(backupId);
        if (!backup) {
            throw new Error('Backup not found');
        }
        
        let backupData = backup.data;
        
        // Decrypt if encrypted
        if (backup.encrypted) {
            backupData = await decryptData(backupData);
        }
        
        // Decompress if compressed
        if (backup.compressed) {
            backupData = decompressData(backupData);
        }
        
        // Restore data
        await restoreData(backupData.collections, backup.type);
        
        // Update UI
        showBackupStatus('✅ Backup restored successfully!', 'success');
        
        // Log activity
        logBackupActivity('Backup restored', {
            backupId: backupId,
            type: backup.type,
            timestamp: backup.timestamp
        });
        
        // Show success message
        showRestoreSuccessMessage();
        
        return true;
        
    } catch (error) {
        console.error('Restore failed:', error);
        showBackupStatus('❌ Restore failed: ' + error.message, 'error');
        return false;
    }
}

/**
 * Restore data to the system
 * @param {object} collections - Data collections to restore
 * @param {string} backupType - Type of backup
 */
async function restoreData(collections, backupType) {
    // Save current state for possible rollback
    const preRestoreState = await createRollbackPoint();
    
    try {
        // Restore based on backup type
        switch (backupType) {
            case BACKUP_CONFIG.BACKUP_TYPES.FULL:
                await restoreFullBackup(collections);
                break;
                
            case BACKUP_CONFIG.BACKUP_TYPES.INCREMENTAL:
                await restoreIncrementalBackup(collections);
                break;
                
            case BACKUP_CONFIG.BACKUP_TYPES.DATABASE_ONLY:
                await restoreDatabaseOnly(collections.database);
                break;
                
            case BACKUP_CONFIG.BACKUP_TYPES.SETTINGS_ONLY:
                await restoreSettingsOnly(collections.settings);
                break;
        }
        
        // Clear rollback point on success
        clearRollbackPoint();
        
    } catch (error) {
        // Rollback on error
        await performRollback(preRestoreState);
        throw error;
    }
}

// ==================== BACKUP MANAGEMENT ====================

/**
 * Get all backups
 */
function getAllBackups() {
    try {
        const index = JSON.parse(localStorage.getItem('bxv_backup_index') || '[]');
        return index.map(backupId => {
            const backup = localStorage.getItem(BACKUP_CONFIG.STORAGE_KEY_PREFIX + backupId);
            return backup ? JSON.parse(backup) : null;
        }).filter(Boolean).sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
        );
    } catch (error) {
        console.error('Error getting backups:', error);
        return [];
    }
}

/**
 * Save backup to storage
 * @param {object} backup - Backup object
 */
function saveBackup(backup) {
    try {
        // Add to index
        const index = JSON.parse(localStorage.getItem('bxv_backup_index') || '[]');
        index.unshift(backup.id);
        
        // Limit number of backups
        if (index.length > BACKUP_CONFIG.MAX_BACKUP_FILES) {
            const removedIds = index.splice(BACKUP_CONFIG.MAX_BACKUP_FILES);
            removedIds.forEach(id => {
                localStorage.removeItem(BACKUP_CONFIG.STORAGE_KEY_PREFIX + id);
            });
        }
        
        // Save backup
        localStorage.setItem(BACKUP_CONFIG.STORAGE_KEY_PREFIX + backup.id, JSON.stringify(backup));
        localStorage.setItem('bxv_backup_index', JSON.stringify(index));
        
        return true;
        
    } catch (error) {
        console.error('Error saving backup:', error);
        return false;
    }
}

/**
 * Delete a backup
 * @param {string} backupId - ID of backup to delete
 */
function deleteBackup(backupId) {
    try {
        // Remove from index
        const index = JSON.parse(localStorage.getItem('bxv_backup_index') || '[]');
        const newIndex = index.filter(id => id !== backupId);
        localStorage.setItem('bxv_backup_index', JSON.stringify(newIndex));
        
        // Remove backup data
        localStorage.removeItem(BACKUP_CONFIG.STORAGE_KEY_PREFIX + backupId);
        
        // Update UI
        updateBackupList();
        updateBackupStats();
        
        showNotification('Backup deleted successfully', 'success');
        
        return true;
        
    } catch (error) {
        console.error('Error deleting backup:', error);
        showNotification('Failed to delete backup', 'error');
        return false;
    }
}

/**
 * Export backup to file
 * @param {string} backupId - ID of backup to export
 */
function exportBackup(backupId) {
    try {
        const backup = getBackupById(backupId);
        if (!backup) {
            throw new Error('Backup not found');
        }
        
        // Create export data
        const exportData = {
            ...backup,
            exportDate: new Date().toISOString(),
            exportFormat: 'bxv_backup_v1'
        };
        
        // Create blob and download
        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bxv_backup_${backupId}_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showNotification('Backup exported successfully', 'success');
        
    } catch (error) {
        console.error('Export failed:', error);
        showNotification('Export failed: ' + error.message, 'error');
    }
}

/**
 * Import backup from file
 * @param {File} file - File to import
 */
async function importBackup(file) {
    try {
        showBackupStatus('⏳ Importing backup...', 'info');
        
        const text = await file.text();
        const backup = JSON.parse(text);
        
        // Validate backup format
        if (!validateBackupFormat(backup)) {
            throw new Error('Invalid backup format');
        }
        
        // Save imported backup
        backup.id = generateBackupId(); // New ID for imported backup
        backup.imported = true;
        backup.importDate = new Date().toISOString();
        
        saveBackup(backup);
        
        // Update UI
        updateBackupList();
        updateBackupStats();
        
        showBackupStatus('✅ Backup imported successfully!', 'success');
        
        return backup;
        
    } catch (error) {
        console.error('Import failed:', error);
        showBackupStatus('❌ Import failed: ' + error.message, 'error');
        return null;
    }
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Generate unique backup ID
 */
function generateBackupId() {
    return 'backup_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Generate checksum for data
 * @param {object} data - Data to checksum
 */
function generateChecksum(data) {
    const str = JSON.stringify(data);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash.toString(36);
}

/**
 * Format file size
 * @param {number} bytes - Size in bytes
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Show backup status
 * @param {string} message - Status message
 * @param {string} type - Message type (info, success, error)
 */
function showBackupStatus(message, type = 'info') {
    // Create or update status element
    let statusEl = document.getElementById('backupStatus');
    if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.id = 'backupStatus';
        statusEl.className = 'backup-status';
        document.body.appendChild(statusEl);
    }
    
    statusEl.textContent = message;
    statusEl.className = `backup-status status-${type}`;
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        statusEl.style.opacity = '0';
        setTimeout(() => {
            if (statusEl.parentNode) {
                statusEl.parentNode.removeChild(statusEl);
            }
        }, 300);
    }, 5000);
}

/**
 * Update backup list UI
 */
function updateBackupList() {
    const backups = getAllBackups();
    const container = document.getElementById('backupListContainer');
    
    if (!container) return;
    
    if (backups.length === 0) {
        container.innerHTML = `
            <div class="no-backups">
                <i class="fas fa-database"></i>
                <h3>No Backups Yet</h3>
                <p>Create your first backup to secure your data</p>
                <button onclick="createManualBackup()" class="btn btn-primary">
                    <i class="fas fa-plus"></i> Create First Backup
                </button>
            </div>
        `;
        return;
    }
    
    let html = `
        <div class="backup-list-header">
            <h3><i class="fas fa-history"></i> Backup History</h3>
            <div class="backup-actions">
                <button onclick="createManualBackup()" class="btn btn-sm btn-primary">
                    <i class="fas fa-plus"></i> New Backup
                </button>
                <button onclick="openBackupSettings()" class="btn btn-sm btn-secondary">
                    <i class="fas fa-cog"></i> Settings
                </button>
            </div>
        </div>
        <div class="backup-list">
    `;
    
    backups.forEach(backup => {
        const date = new Date(backup.timestamp);
        const typeClass = `backup-type-${backup.type}`;
        const size = formatFileSize(backup.size);
        
        html += `
            <div class="backup-item ${typeClass}" data-id="${backup.id}">
                <div class="backup-item-main">
                    <div class="backup-icon">
                        <i class="fas fa-database"></i>
                    </div>
                    <div class="backup-details">
                        <h4>${backup.description}</h4>
                        <div class="backup-meta">
                            <span class="backup-time">
                                <i class="fas fa-clock"></i> ${date.toLocaleString()}
                            </span>
                            <span class="backup-size">
                                <i class="fas fa-hdd"></i> ${size}
                            </span>
                            <span class="backup-type ${typeClass}">
                                ${backup.type.toUpperCase()}
                            </span>
                            ${backup.encrypted ? '<span class="backup-encrypted"><i class="fas fa-lock"></i> Encrypted</span>' : ''}
                        </div>
                    </div>
                </div>
                <div class="backup-actions">
                    <button onclick="restoreBackup('${backup.id}')" class="btn btn-sm btn-success" title="Restore">
                        <i class="fas fa-redo"></i>
                    </button>
                    <button onclick="exportBackup('${backup.id}')" class="btn btn-sm btn-info" title="Export">
                        <i class="fas fa-download"></i>
                    </button>
                    <button onclick="deleteBackup('${backup.id}')" class="btn btn-sm btn-danger" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    });
    
    html += `</div>`;
    container.innerHTML = html;
}

/**
 * Update backup statistics
 */
function updateBackupStats() {
    const backups = getAllBackups();
    const stats = {
        total: backups.length,
        totalSize: backups.reduce((sum, b) => sum + b.size, 0),
        lastBackup: backups.length > 0 ? new Date(backups[0].timestamp) : null,
        byType: {}
    };
    
    backups.forEach(backup => {
        stats.byType[backup.type] = (stats.byType[backup.type] || 0) + 1;
    });
    
    // Update stats UI if exists
    const statsEl = document.getElementById('backupStats');
    if (statsEl) {
        statsEl.innerHTML = `
            <div class="stat-card">
                <i class="fas fa-database"></i>
                <h3>${stats.total}</h3>
                <p>Total Backups</p>
            </div>
            <div class="stat-card">
                <i class="fas fa-hdd"></i>
                <h3>${formatFileSize(stats.totalSize)}</h3>
                <p>Total Size</p>
            </div>
            <div class="stat-card">
                <i class="fas fa-clock"></i>
                <h3>${stats.lastBackup ? stats.lastBackup.toLocaleDateString() : 'Never'}</h3>
                <p>Last Backup</p>
            </div>
        `;
    }
    
    return stats;
}

// ==================== EVENT LISTENERS ====================

function setupBackupEventListeners() {
    // Auto backup button
    const autoBackupBtn = document.getElementById('autoBackupBtn');
    if (autoBackupBtn) {
        autoBackupBtn.addEventListener('click', () => createAutoBackup());
    }
    
    // Manual backup button
    const manualBackupBtn = document.getElementById('manualBackupBtn');
    if (manualBackupBtn) {
        manualBackupBtn.addEventListener('click', () => {
            const type = prompt('Backup type (full/incremental/database_only/settings_only):', 'full');
            const desc = prompt('Description:', 'Manual backup');
            if (type && desc) {
                createManualBackup(type, desc);
            }
        });
    }
    
    // Import button
    const importBtn = document.getElementById('importBackupBtn');
    if (importBtn) {
        importBtn.addEventListener('click', () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json,.bxv';
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (file) importBackup(file);
            };
            input.click();
        });
    }
    
    // Schedule check every 5 minutes
    setInterval(checkAutoBackupSchedule, 300000);
}

// ==================== DATA COLLECTION HELPERS ====================

function getAllUsers() {
    return JSON.parse(localStorage.getItem('bxv_users') || '[]');
}

function getAllProducts() {
    return JSON.parse(localStorage.getItem('bxv_products') || '[]');
}

function getAllOrders() {
    return JSON.parse(localStorage.getItem('bxv_orders') || '[]');
}

function getSiteSettings() {
    return JSON.parse(localStorage.getItem('bxv_settings') || '{}');
}

function getAllNotifications() {
    return JSON.parse(localStorage.getItem('bxv_notifications') || '[]');
}

// ==================== ENCRYPTION & COMPRESSION ====================

async function encryptData(data) {
    // Simple XOR encryption for demonstration
    // In production, use Web Crypto API
    const key = 'bxv_secret_key_2024';
    const jsonStr = JSON.stringify(data);
    let result = '';
    
    for (let i = 0; i < jsonStr.length; i++) {
        result += String.fromCharCode(jsonStr.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    
    return btoa(result); // Base64 encode
}

async function decryptData(encryptedData) {
    try {
        const key = 'bxv_secret_key_2024';
        const decoded = atob(encryptedData);
        let result = '';
        
        for (let i = 0; i < decoded.length; i++) {
            result += String.fromCharCode(decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length));
        }
        
        return JSON.parse(result);
    } catch (error) {
        console.error('Decryption failed:', error);
        throw new Error('Failed to decrypt data');
    }
}

function compressData(data) {
    // Simple compression - remove whitespace
    return JSON.stringify(data).replace(/\s+/g, '');
}

function decompressData(compressedData) {
    return JSON.parse(compressedData);
}

// ==================== STARTUP ====================

function checkAutoBackupSchedule() {
    const now = new Date();
    const lastBackup = getLastBackupTime();
    
    if (!lastBackup || (now - lastBackup) >= BACKUP_CONFIG.AUTO_BACKUP_INTERVAL) {
        createAutoBackup();
    }
}

function getLastBackupTime() {
    const backups = getAllBackups();
    return backups.length > 0 ? new Date(backups[0].timestamp) : null;
}

function getBackupById(backupId) {
    const backupData = localStorage.getItem(BACKUP_CONFIG.STORAGE_KEY_PREFIX + backupId);
    return backupData ? JSON.parse(backupData) : null;
}

function getLastBackup() {
    const backups = getAllBackups();
    return backups.length > 0 ? backups[0] : null;
}

// ==================== EXPORT FUNCTIONS ====================

// Make functions available globally
window.createManualBackup = createManualBackup;
window.restoreBackup = restoreBackup;
window.deleteBackup = deleteBackup;
window.exportBackup = exportBackup;
window.updateBackupList = updateBackupList;
window.updateBackupStats = updateBackupStats;

console.log('✅ Backup.js loaded successfully!');