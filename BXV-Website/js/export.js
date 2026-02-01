/**
 * BXV Website - Data Export System
 * Version: 2.0
 * Author: BXV Team
 */

// ==================== EXPORT CONFIG ====================
const EXPORT_CONFIG = {
    maxExportSize: 10 * 1024 * 1024, // 10MB
    batchSize: 100, // Records per batch
    compressionEnabled: true,
    defaultFormat: 'json',
    includeImages: false,
    autoDownload: true,
    encryptionEnabled: false,
    backupBeforeExport: true
};

// ==================== GLOBAL VARIABLES ====================
let exportQueue = [];
let exportProgress = 0;
let isExporting = false;
let currentUser = null;
let exportInitialized = false;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    if (!exportInitialized) {
        initExportSystem();
        exportInitialized = true;
    }
});

/**
 * Initialize the export system
 */
function initExportSystem() {
    // Check authentication
    if (!checkExportAuthentication()) {
        redirectToLogin();
        return;
    }

    // Load user data
    loadExportUserData();
    
    // Initialize UI components
    initExportUI();
    
    // Initialize event listeners
    initExportEventListeners();
    
    // Load export history
    loadExportHistory();
    
    // Load available data types
    loadDataTypes();
    
    console.log('Export System Initialized');
}

/**
 * Check authentication for export page
 * @returns {boolean} True if authenticated
 */
function checkExportAuthentication() {
    // Skip auth check if we're on export-data.html (it has its own auth)
    if (window.location.pathname.includes('export-data.html')) {
        return true;
    }
    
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

/**
 * Load user data for export
 */
function loadExportUserData() {
    currentUser = {
        username: localStorage.getItem('username'),
        role: localStorage.getItem('userRole') || 'user',
        userId: localStorage.getItem('userId') || generateUserId()
    };
}

/**
 * Generate user ID if not exists
 * @returns {string} User ID
 */
function generateUserId() {
    const userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('userId', userId);
    return userId;
}

// ==================== UI FUNCTIONS ====================

/**
 * Initialize export UI components
 */
function initExportUI() {
    // Set page title
    document.title = 'Export Data | BXV';
    
    // Initialize format selector
    initFormatSelector();
    
    // Initialize data type checkboxes
    initDataTypeCheckboxes();
    
    // Initialize date range picker
    initDateRangePicker();
    
    // Initialize encryption toggle
    initEncryptionToggle();
    
    // Initialize compression toggle
    initCompressionToggle();
    
    // Initialize progress bar
    initProgressBar();
    
    // Update file size estimate
    updateFileSizeEstimate();
}

/**
 * Initialize format selector
 */
function initFormatSelector() {
    const formatSelect = document.getElementById('exportFormat');
    if (formatSelect) {
        // Set default format
        formatSelect.value = EXPORT_CONFIG.defaultFormat;
        
        // Add event listener
        formatSelect.addEventListener('change', function() {
            updateFormatInfo(this.value);
            updateFileSizeEstimate();
            updateExportButton();
        });
        
        // Initial update
        updateFormatInfo(formatSelect.value);
    }
}

/**
 * Update format information
 * @param {string} format - Selected format
 */
function updateFormatInfo(format) {
    const formatInfo = document.getElementById('formatInfo');
    if (!formatInfo) return;
    
    const info = {
        'json': 'Structured data in JSON format. Best for backups and data migration.',
        'csv': 'Spreadsheet format. Good for data analysis in Excel or Google Sheets.',
        'txt': 'Plain text format. Human-readable but limited structure.',
        'xml': 'XML format. Good for data exchange between different systems.',
        'pdf': 'PDF format. Best for printable reports and documentation.'
    };
    
    formatInfo.textContent = info[format] || 'Select a format to see details.';
    
    // Show/hide format-specific options
    updateFormatSpecificOptions(format);
}

/**
 * Update format-specific options
 * @param {string} format - Selected format
 */
function updateFormatSpecificOptions(format) {
    const jsonOptions = document.getElementById('jsonOptions');
    const csvOptions = document.getElementById('csvOptions');
    const pdfOptions = document.getElementById('pdfOptions');
    
    // Hide all options first
    if (jsonOptions) jsonOptions.style.display = 'none';
    if (csvOptions) csvOptions.style.display = 'none';
    if (pdfOptions) pdfOptions.style.display = 'none';
    
    // Show relevant options
    switch(format) {
        case 'json':
            if (jsonOptions) jsonOptions.style.display = 'block';
            break;
        case 'csv':
            if (csvOptions) csvOptions.style.display = 'block';
            break;
        case 'pdf':
            if (pdfOptions) pdfOptions.style.display = 'block';
            break;
    }
}

/**
 * Initialize data type checkboxes
 */
function initDataTypeCheckboxes() {
    const selectAllCheckbox = document.getElementById('selectAllData');
    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', function() {
            const checkboxes = document.querySelectorAll('.data-type-checkbox');
            checkboxes.forEach(checkbox => {
                checkbox.checked = this.checked;
                checkbox.disabled = this.checked;
            });
            updateFileSizeEstimate();
            updateExportButton();
        });
    }
    
    // Add change listeners to individual checkboxes
    const checkboxes = document.querySelectorAll('.data-type-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            updateSelectAllCheckbox();
            updateFileSizeEstimate();
            updateExportButton();
        });
    });
}

/**
 * Update select all checkbox state
 */
function updateSelectAllCheckbox() {
    const selectAllCheckbox = document.getElementById('selectAllData');
    if (!selectAllCheckbox) return;
    
    const checkboxes = document.querySelectorAll('.data-type-checkbox');
    const checkedCount = Array.from(checkboxes).filter(cb => cb.checked).length;
    
    if (checkedCount === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
    } else if (checkedCount === checkboxes.length) {
        selectAllCheckbox.checked = true;
        selectAllCheckbox.indeterminate = false;
    } else {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = true;
    }
}

/**
 * Initialize date range picker
 */
function initDateRangePicker() {
    const dateRange = document.getElementById('dateRange');
    if (dateRange) {
        // Set default date range (last 30 days)
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
        
        document.getElementById('dateStart').valueAsDate = startDate;
        document.getElementById('dateEnd').valueAsDate = endDate;
        
        // Add event listeners
        dateRange.addEventListener('change', function() {
            updateFileSizeEstimate();
            updateExportButton();
        });
    }
}

/**
 * Initialize encryption toggle
 */
function initEncryptionToggle() {
    const encryptionToggle = document.getElementById('enableEncryption');
    const passwordGroup = document.getElementById('encryptionPasswordGroup');
    
    if (encryptionToggle && passwordGroup) {
        encryptionToggle.addEventListener('change', function() {
            passwordGroup.style.display = this.checked ? 'block' : 'none';
            updateExportButton();
        });
        
        // Set initial state
        passwordGroup.style.display = encryptionToggle.checked ? 'block' : 'none';
    }
}

/**
 * Initialize compression toggle
 */
function initCompressionToggle() {
    const compressionToggle = document.getElementById('enableCompression');
    if (compressionToggle) {
        compressionToggle.checked = EXPORT_CONFIG.compressionEnabled;
        compressionToggle.addEventListener('change', function() {
            EXPORT_CONFIG.compressionEnabled = this.checked;
            updateFileSizeEstimate();
        });
    }
}

/**
 * Initialize progress bar
 */
function initProgressBar() {
    const progressBar = document.getElementById('exportProgressBar');
    if (progressBar) {
        progressBar.style.width = '0%';
        progressBar.setAttribute('aria-valuenow', '0');
    }
}

/**
 * Update progress bar
 * @param {number} percentage - Progress percentage (0-100)
 * @param {string} message - Progress message
 */
function updateProgressBar(percentage, message = '') {
    const progressBar = document.getElementById('exportProgressBar');
    const progressText = document.getElementById('exportProgressText');
    
    if (progressBar) {
        percentage = Math.min(100, Math.max(0, percentage));
        progressBar.style.width = percentage + '%';
        progressBar.setAttribute('aria-valuenow', percentage);
        
        // Add animation for progress
        progressBar.style.transition = 'width 0.3s ease';
    }
    
    if (progressText && message) {
        progressText.textContent = message;
    }
}

/**
 * Update file size estimate
 */
function updateFileSizeEstimate() {
    const estimateElement = document.getElementById('fileSizeEstimate');
    if (!estimateElement) return;
    
    // Calculate estimated size based on selected options
    const selectedTypes = getSelectedDataTypes();
    const format = document.getElementById('exportFormat')?.value || 'json';
    const compression = document.getElementById('enableCompression')?.checked || false;
    const dateRange = getDateRange();
    
    let estimatedSize = calculateEstimatedSize(selectedTypes, format, dateRange);
    
    // Apply compression factor
    if (compression) {
        estimatedSize = Math.round(estimatedSize * 0.7); // 30% reduction estimate
    }
    
    // Format size
    const formattedSize = formatFileSize(estimatedSize);
    estimateElement.textContent = formattedSize;
    estimateElement.className = `file-size-estimate ${getSizeClass(estimatedSize)}`;
}

/**
 * Calculate estimated file size
 * @param {Array} dataTypes - Selected data types
 * @param {string} format - Export format
 * @param {Object} dateRange - Date range
 * @returns {number} Estimated size in bytes
 */
function calculateEstimatedSize(dataTypes, format, dateRange) {
    // Base size per data type (in bytes)
    const typeSizes = {
        'profile': 5000,    // 5KB
        'orders': 2000,     // 2KB per order
        'wishlist': 1000,   // 1KB per item
        'activity': 500,    // 0.5KB per activity
        'notifications': 300, // 0.3KB per notification
        'settings': 2000,   // 2KB
        'security': 3000,   // 3KB
        'messages': 1000,   // 1KB per message
        'reviews': 800,     // 0.8KB per review
        'affiliate': 1500,  // 1.5KB
        'backup': 10000     // 10KB
    };
    
    // Format multipliers
    const formatMultipliers = {
        'json': 1.0,
        'csv': 0.8,
        'txt': 1.2,
        'xml': 1.5,
        'pdf': 2.0
    };
    
    let totalSize = 0;
    
    dataTypes.forEach(type => {
        const baseSize = typeSizes[type] || 1000;
        const itemCount = estimateItemCount(type, dateRange);
        totalSize += baseSize * itemCount;
    });
    
    // Apply format multiplier
    const multiplier = formatMultipliers[format] || 1.0;
    totalSize *= multiplier;
    
    return Math.round(totalSize);
}

/**
 * Estimate item count for data type
 * @param {string} type - Data type
 * @param {Object} dateRange - Date range
 * @returns {number} Estimated item count
 */
function estimateItemCount(type, dateRange) {
    // Get actual data count from localStorage
    let count = 0;
    
    switch(type) {
        case 'profile':
            count = 1; // One profile per user
            break;
        case 'orders':
            const orders = JSON.parse(localStorage.getItem(`bxv_orders_${currentUser.username}`)) || [];
            count = filterByDateRange(orders, dateRange).length;
            break;
        case 'wishlist':
            const wishlist = JSON.parse(localStorage.getItem('bxv_wishlist')) || [];
            count = wishlist.filter(item => item.username === currentUser.username).length;
            break;
        case 'activity':
            const activity = JSON.parse(localStorage.getItem(`bxv_activity_${currentUser.username}`)) || [];
            count = filterByDateRange(activity, dateRange).length;
            break;
        case 'notifications':
            const notifications = JSON.parse(localStorage.getItem('bxv_notifications')) || [];
            count = notifications.filter(n => n.user === currentUser.username).length;
            break;
        default:
            count = 10; // Default estimate
    }
    
    return Math.max(1, count);
}

/**
 * Filter items by date range
 * @param {Array} items - Items to filter
 * @param {Object} dateRange - Date range
 * @returns {Array} Filtered items
 */
function filterByDateRange(items, dateRange) {
    if (!dateRange || !dateRange.start || !dateRange.end) return items;
    
    const start = new Date(dateRange.start).getTime();
    const end = new Date(dateRange.end).getTime();
    
    return items.filter(item => {
        const itemDate = new Date(item.timestamp || item.date || item.createdAt).getTime();
        return itemDate >= start && itemDate <= end;
    });
}

/**
 * Format file size
 * @param {number} bytes - Size in bytes
 * @returns {string} Formatted size
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Get size class for styling
 * @param {number} bytes - Size in bytes
 * @returns {string} CSS class
 */
function getSizeClass(bytes) {
    if (bytes < 102400) { // < 100KB
        return 'size-small';
    } else if (bytes < 1048576) { // < 1MB
        return 'size-medium';
    } else {
        return 'size-large';
    }
}

/**
 * Update export button state
 */
function updateExportButton() {
    const exportButton = document.getElementById('exportButton');
    if (!exportButton) return;
    
    const selectedTypes = getSelectedDataTypes();
    const isValid = selectedTypes.length > 0 && validateExportOptions();
    
    exportButton.disabled = !isValid || isExporting;
    
    if (isExporting) {
        exportButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Exporting...';
    } else {
        exportButton.innerHTML = '<i class="fas fa-download"></i> Export Data';
    }
}

/**
 * Validate export options
 * @returns {boolean} True if valid
 */
function validateExportOptions() {
    // Check encryption password if enabled
    const encryptionEnabled = document.getElementById('enableEncryption')?.checked;
    if (encryptionEnabled) {
        const password = document.getElementById('encryptionPassword')?.value;
        const confirmPassword = document.getElementById('confirmEncryptionPassword')?.value;
        
        if (!password || password.length < 6) {
            showExportError('Encryption password must be at least 6 characters');
            return false;
        }
        
        if (password !== confirmPassword) {
            showExportError('Encryption passwords do not match');
            return false;
        }
    }
    
    // Check date range if specified
    const dateStart = document.getElementById('dateStart')?.value;
    const dateEnd = document.getElementById('dateEnd')?.value;
    
    if (dateStart && dateEnd) {
        const start = new Date(dateStart);
        const end = new Date(dateEnd);
        
        if (start > end) {
            showExportError('Start date cannot be after end date');
            return false;
        }
    }
    
    return true;
}

// ==================== EVENT LISTENERS ====================

/**
 * Initialize event listeners
 */
function initExportEventListeners() {
    // Export button
    const exportButton = document.getElementById('exportButton');
    if (exportButton) {
        exportButton.addEventListener('click', startExport);
    }
    
    // Cancel export button
    const cancelButton = document.getElementById('cancelExport');
    if (cancelButton) {
        cancelButton.addEventListener('click', cancelExport);
    }
    
    // Export history clear button
    const clearHistoryButton = document.getElementById('clearExportHistory');
    if (clearHistoryButton) {
        clearHistoryButton.addEventListener('click', clearExportHistory);
    }
    
    // Quick export buttons
    const quickExportButtons = document.querySelectorAll('.quick-export-btn');
    quickExportButtons.forEach(button => {
        button.addEventListener('click', function() {
            const type = this.dataset.exportType;
            performQuickExport(type);
        });
    });
    
    // Download history items
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('download-export')) {
            const exportId = e.target.dataset.exportId;
            downloadExistingExport(exportId);
        }
        
        if (e.target.classList.contains('delete-export')) {
            const exportId = e.target.dataset.exportId;
            deleteExport(exportId);
        }
    });
    
    // Form validation on input
    const formInputs = document.querySelectorAll('#exportForm input, #exportForm select');
    formInputs.forEach(input => {
        input.addEventListener('input', updateExportButton);
        input.addEventListener('change', updateExportButton);
    });
    
    // Preview button
    const previewButton = document.getElementById('previewButton');
    if (previewButton) {
        previewButton.addEventListener('click', previewExport);
    }
}

// ==================== EXPORT FUNCTIONS ====================

/**
 * Start export process
 */
function startExport() {
    if (isExporting) return;
    
    // Validate options
    if (!validateExportOptions()) {
        return;
    }
    
    // Get export options
    const options = getExportOptions();
    
    // Check size limit
    const estimatedSize = calculateEstimatedSize(
        options.dataTypes,
        options.format,
        options.dateRange
    );
    
    if (estimatedSize > EXPORT_CONFIG.maxExportSize) {
        if (!confirm(`Estimated file size (${formatFileSize(estimatedSize)}) exceeds the limit (${formatFileSize(EXPORT_CONFIG.maxExportSize)}). Do you want to continue?`)) {
            return;
        }
    }
    
    // Start export
    isExporting = true;
    exportProgress = 0;
    updateExportButton();
    
    // Show progress section
    showProgressSection();
    
    // Update progress
    updateProgressBar(10, 'Preparing export...');
    
    // Create backup if enabled
    if (EXPORT_CONFIG.backupBeforeExport) {
        createExportBackup();
    }
    
    // Start export process
    performExport(options);
}

/**
 * Get export options from form
 * @returns {Object} Export options
 */
function getExportOptions() {
    return {
        dataTypes: getSelectedDataTypes(),
        format: document.getElementById('exportFormat')?.value || 'json',
        dateRange: getDateRange(),
        compression: document.getElementById('enableCompression')?.checked || false,
        encryption: document.getElementById('enableEncryption')?.checked || false,
        encryptionPassword: document.getElementById('encryptionPassword')?.value || '',
        includeMetadata: document.getElementById('includeMetadata')?.checked || true,
        prettyPrint: document.getElementById('prettyPrint')?.checked || false,
        delimiter: document.getElementById('csvDelimiter')?.value || ',',
        includeHeaders: document.getElementById('includeHeaders')?.checked || true,
        pdfTemplate: document.getElementById('pdfTemplate')?.value || 'standard'
    };
}

/**
 * Get selected data types
 * @returns {Array} Selected data types
 */
function getSelectedDataTypes() {
    const checkboxes = document.querySelectorAll('.data-type-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

/**
 * Get date range from form
 * @returns {Object} Date range
 */
function getDateRange() {
    const dateStart = document.getElementById('dateStart')?.value;
    const dateEnd = document.getElementById('dateEnd')?.value;
    
    if (!dateStart || !dateEnd) return null;
    
    return {
        start: dateStart,
        end: dateEnd,
        formatted: `${new Date(dateStart).toLocaleDateString()} - ${new Date(dateEnd).toLocaleDateString()}`
    };
}

/**
 * Perform the export
 * @param {Object} options - Export options
 */
function performExport(options) {
    // Simulate progress updates
    updateProgressBar(20, 'Collecting data...');
    
    // Collect data based on selected types
    setTimeout(() => {
        updateProgressBar(40, 'Processing data...');
        
        const exportData = collectExportData(options);
        
        setTimeout(() => {
            updateProgressBar(60, 'Formatting data...');
            
            const formattedData = formatExportData(exportData, options);
            
            setTimeout(() => {
                updateProgressBar(80, 'Finalizing...');
                
                // Apply compression if enabled
                let finalData = formattedData;
                if (options.compression) {
                    finalData = compressData(finalData);
                }
                
                // Apply encryption if enabled
                if (options.encryption && options.encryptionPassword) {
                    finalData = encryptData(finalData, options.encryptionPassword);
                }
                
                // Create export record
                const exportRecord = createExportRecord(finalData, options);
                
                setTimeout(() => {
                    updateProgressBar(100, 'Export complete!');
                    
                    // Save export record
                    saveExportRecord(exportRecord);
                    
                    // Download file
                    if (EXPORT_CONFIG.autoDownload) {
                        downloadExportFile(exportRecord);
                    }
                    
                    // Show success message
                    showExportSuccess(exportRecord);
                    
                    // Reset state
                    setTimeout(() => {
                        isExporting = false;
                        exportProgress = 0;
                        updateExportButton();
                        loadExportHistory();
                    }, 1000);
                    
                }, 500);
                
            }, 1000);
            
        }, 1000);
        
    }, 1000);
}

/**
 * Collect data for export
 * @param {Object} options - Export options
 * @returns {Object} Collected data
 */
function collectExportData(options) {
    const exportData = {
        metadata: {
            exportedBy: currentUser.username,
            exportDate: new Date().toISOString(),
            exportId: generateExportId(),
            version: '2.0',
            format: options.format,
            dataTypes: options.dataTypes,
            dateRange: options.dateRange
        },
        data: {}
    };
    
    // Collect data for each selected type
    options.dataTypes.forEach(type => {
        switch(type) {
            case 'profile':
                exportData.data.profile = collectProfileData();
                break;
            case 'orders':
                exportData.data.orders = collectOrdersData(options.dateRange);
                break;
            case 'wishlist':
                exportData.data.wishlist = collectWishlistData();
                break;
            case 'activity':
                exportData.data.activity = collectActivityData(options.dateRange);
                break;
            case 'notifications':
                exportData.data.notifications = collectNotificationsData();
                break;
            case 'settings':
                exportData.data.settings = collectSettingsData();
                break;
            case 'security':
                exportData.data.security = collectSecurityData();
                break;
            case 'messages':
                exportData.data.messages = collectMessagesData(options.dateRange);
                break;
            case 'reviews':
                exportData.data.reviews = collectReviewsData(options.dateRange);
                break;
            case 'affiliate':
                exportData.data.affiliate = collectAffiliateData();
                break;
            case 'backup':
                exportData.data.backup = collectBackupData();
                break;
        }
    });
    
    return exportData;
}

/**
 * Generate export ID
 * @returns {string} Export ID
 */
function generateExportId() {
    return 'export_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Collect profile data
 * @returns {Object} Profile data
 */
function collectProfileData() {
    const profile = JSON.parse(localStorage.getItem(`bxv_profile_${currentUser.username}`)) || {};
    return {
        personalInfo: profile.personalInfo || {},
        preferences: profile.preferences || {},
        bio: profile.bio || '',
        stats: profile.stats || {},
        settings: profile.settings || {}
    };
}

/**
 * Collect orders data
 * @param {Object} dateRange - Date range
 * @returns {Array} Orders data
 */
function collectOrdersData(dateRange) {
    const orders = JSON.parse(localStorage.getItem(`bxv_orders_${currentUser.username}`)) || [];
    return filterByDateRange(orders, dateRange);
}

/**
 * Collect wishlist data
 * @returns {Array} Wishlist data
 */
function collectWishlistData() {
    const wishlist = JSON.parse(localStorage.getItem('bxv_wishlist')) || [];
    return wishlist.filter(item => item.username === currentUser.username);
}

/**
 * Collect activity data
 * @param {Object} dateRange - Date range
 * @returns {Array} Activity data
 */
function collectActivityData(dateRange) {
    const activity = JSON.parse(localStorage.getItem(`bxv_activity_${currentUser.username}`)) || [];
    return filterByDateRange(activity, dateRange);
}

/**
 * Collect notifications data
 * @returns {Array} Notifications data
 */
function collectNotificationsData() {
    const notifications = JSON.parse(localStorage.getItem('bxv_notifications')) || [];
    return notifications.filter(n => n.user === currentUser.username);
}

/**
 * Collect settings data
 * @returns {Object} Settings data
 */
function collectSettingsData() {
    return {
        theme: localStorage.getItem('bxv_theme') || 'dark',
        language: localStorage.getItem('bxv_language') || 'en',
        notifications: JSON.parse(localStorage.getItem('bxv_notification_settings')) || {}
    };
}

/**
 * Collect security data
 * @returns {Object} Security data
 */
function collectSecurityData() {
    const profile = JSON.parse(localStorage.getItem(`bxv_profile_${currentUser.username}`)) || {};
    return {
        loginHistory: profile.security?.loginHistory || [],
        lastPasswordChange: profile.security?.lastPasswordChange,
        trustedDevices: profile.security?.trustedDevices || []
    };
}

/**
 * Collect messages data
 * @param {Object} dateRange - Date range
 * @returns {Array} Messages data
 */
function collectMessagesData(dateRange) {
    const messages = JSON.parse(localStorage.getItem(`bxv_messages_${currentUser.username}`)) || [];
    return filterByDateRange(messages, dateRange);
}

/**
 * Collect reviews data
 * @param {Object} dateRange - Date range
 * @returns {Array} Reviews data
 */
function collectReviewsData(dateRange) {
    const reviews = JSON.parse(localStorage.getItem(`bxv_reviews_${currentUser.username}`)) || [];
    return filterByDateRange(reviews, dateRange);
}

/**
 * Collect affiliate data
 * @returns {Object} Affiliate data
 */
function collectAffiliateData() {
    return JSON.parse(localStorage.getItem(`bxv_affiliate_${currentUser.username}`)) || {};
}

/**
 * Collect backup data
 * @returns {Object} Backup data
 */
function collectBackupData() {
    return {
        backups: JSON.parse(localStorage.getItem(`bxv_backups_${currentUser.username}`)) || [],
        settings: JSON.parse(localStorage.getItem('bxv_backup_settings')) || {}
    };
}

/**
 * Format export data
 * @param {Object} data - Data to format
 * @param {Object} options - Export options
 * @returns {string} Formatted data
 */
function formatExportData(data, options) {
    switch(options.format) {
        case 'json':
            return formatAsJSON(data, options);
        case 'csv':
            return formatAsCSV(data, options);
        case 'txt':
            return formatAsText(data, options);
        case 'xml':
            return formatAsXML(data, options);
        case 'pdf':
            return formatAsPDF(data, options);
        default:
            return formatAsJSON(data, options);
    }
}

/**
 * Format data as JSON
 * @param {Object} data - Data to format
 * @param {Object} options - Export options
 * @returns {string} JSON string
 */
function formatAsJSON(data, options) {
    if (options.prettyPrint) {
        return JSON.stringify(data, null, 2);
    } else {
        return JSON.stringify(data);
    }
}

/**
 * Format data as CSV
 * @param {Object} data - Data to format
 * @param {Object} options - Export options
 * @returns {string} CSV string
 */
function formatAsCSV(data, options) {
    const delimiter = options.delimiter;
    let csv = '';
    
    // For simplicity, we'll convert the first data type to CSV
    const dataTypes = Object.keys(data.data);
    if (dataTypes.length > 0) {
        const firstType = dataTypes[0];
        const items = data.data[firstType];
        
        if (Array.isArray(items) && items.length > 0) {
            // Get headers
            const headers = Object.keys(items[0]);
            if (options.includeHeaders) {
                csv += headers.join(delimiter) + '\n';
            }
            
            // Add rows
            items.forEach(item => {
                const row = headers.map(header => {
                    const value = item[header];
                    // Handle special characters and quotes
                    if (typeof value === 'string' && (value.includes(delimiter) || value.includes('"'))) {
                        return '"' + value.replace(/"/g, '""') + '"';
                    }
                    return value !== undefined && value !== null ? value : '';
                });
                csv += row.join(delimiter) + '\n';
            });
        }
    }
    
    return csv;
}

/**
 * Format data as text
 * @param {Object} data - Data to format
 * @param {Object} options - Export options
 * @returns {string} Text string
 */
function formatAsText(data, options) {
    let text = `BXV DATA EXPORT\n`;
    text += `Generated on: ${new Date().toLocaleString()}\n`;
    text += `User: ${currentUser.username}\n`;
    text += '='.repeat(50) + '\n\n';
    
    for (const [type, items] of Object.entries(data.data)) {
        text += `${type.toUpperCase()}:\n`;
        text += '-'.repeat(30) + '\n';
        
        if (Array.isArray(items)) {
            items.forEach((item, index) => {
                text += `Item ${index + 1}:\n`;
                for (const [key, value] of Object.entries(item)) {
                    text += `  ${key}: ${value}\n`;
                }
                text += '\n';
            });
        } else if (typeof items === 'object') {
            for (const [key, value] of Object.entries(items)) {
                text += `  ${key}: ${JSON.stringify(value, null, 2)}\n`;
            }
        }
        text += '\n';
    }
    
    return text;
}

/**
 * Format data as XML
 * @param {Object} data - Data to format
 * @param {Object} options - Export options
 * @returns {string} XML string
 */
function formatAsXML(data, options) {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<export>\n';
    xml += `  <metadata>\n`;
    xml += `    <exportedBy>${escapeXML(data.metadata.exportedBy)}</exportedBy>\n`;
    xml += `    <exportDate>${escapeXML(data.metadata.exportDate)}</exportDate>\n`;
    xml += `  </metadata>\n`;
    
    xml += `  <data>\n`;
    for (const [type, items] of Object.entries(data.data)) {
        xml += `    <${type}>\n`;
        
        if (Array.isArray(items)) {
            items.forEach(item => {
                xml += `      <item>\n`;
                for (const [key, value] of Object.entries(item)) {
                    xml += `        <${key}>${escapeXML(String(value))}</${key}>\n`;
                }
                xml += `      </item>\n`;
            });
        }
        
        xml += `    </${type}>\n`;
    }
    xml += `  </data>\n`;
    xml += '</export>';
    
    return xml;
}

/**
 * Escape XML special characters
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeXML(str) {
    return str.replace(/[<>&'"]/g, function(c) {
        switch(c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case "'": return '&apos;';
            case '"': return '&quot;';
            default: return c;
        }
    });
}

/**
 * Format data as PDF
 * @param {Object} data - Data to format
 * @param {Object} options - Export options
 * @returns {string} PDF data (base64)
 */
function formatAsPDF(data, options) {
    // For a real implementation, you would use a PDF library like jsPDF
    // This is a simplified version that returns HTML that can be converted to PDF
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; }
                h1 { color: #333; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; }
            </style>
        </head>
        <body>
            <h1>BXV Data Export</h1>
            <p>Generated on: ${new Date().toLocaleString()}</p>
            <p>User: ${currentUser.username}</p>
            ${Object.entries(data.data).map(([type, items]) => `
                <h2>${type.charAt(0).toUpperCase() + type.slice(1)}</h2>
                ${Array.isArray(items) && items.length > 0 ? 
                    `<table>
                        <thead>
                            <tr>
                                ${Object.keys(items[0]).map(key => `<th>${key}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${items.map(item => `
                                <tr>
                                    ${Object.values(item).map(value => `<td>${value}</td>`).join('')}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>` : 
                    '<p>No data available</p>'
                }
            `).join('')}
        </body>
        </html>
    `;
    
    // Return HTML that can be converted to PDF
    return btoa(unescape(encodeURIComponent(html)));
}

/**
 * Compress data (simplified)
 * @param {string} data - Data to compress
 * @returns {string} Compressed data
 */
function compressData(data) {
    // In a real implementation, you would use compression like gzip
    // This is a simplified version that returns the data as-is
    return data;
}

/**
 * Encrypt data (simplified)
 * @param {string} data - Data to encrypt
 * @param {string} password - Encryption password
 * @returns {string} Encrypted data
 */
function encryptData(data, password) {
    // In a real implementation, you would use proper encryption like AES
    // This is a simplified version that returns base64 encoded data
    return btoa(data + '|encrypted|' + password);
}

/**
 * Create export record
 * @param {string} data - Export data
 * @param {Object} options - Export options
 * @returns {Object} Export record
 */
function createExportRecord(data, options) {
    const exportId = generateExportId();
    const timestamp = new Date().toISOString();
    const fileSize = new Blob([data]).size;
    
    return {
        id: exportId,
        userId: currentUser.username,
        timestamp: timestamp,
        fileName: `bxv_export_${currentUser.username}_${Date.now()}.${options.format}`,
        format: options.format,
        dataTypes: options.dataTypes,
        fileSize: fileSize,
        fileSizeFormatted: formatFileSize(fileSize),
        compression: options.compression,
        encryption: options.encryption,
        dateRange: options.dateRange,
        data: data, // Store the actual data for re-download
        metadata: {
            exportedBy: currentUser.username,
            exportDate: timestamp
        }
    };
}

/**
 * Save export record
 * @param {Object} record - Export record
 */
function saveExportRecord(record) {
    // Get existing exports
    const exports = JSON.parse(localStorage.getItem(`bxv_exports_${currentUser.username}`)) || [];
    
    // Add new export
    exports.unshift(record);
    
    // Keep only last 50 exports
    if (exports.length > 50) {
        exports.pop();
    }
    
    // Save back to localStorage
    localStorage.setItem(`bxv_exports_${currentUser.username}`, JSON.stringify(exports));
    
    // Add to activity log
    addExportActivity('export_created', `Created export: ${record.fileName}`, record.id);
}

/**
 * Download export file
 * @param {Object} record - Export record
 */
function downloadExportFile(record) {
    let data = record.data;
    let mimeType = getMimeType(record.format);
    let fileName = record.fileName;
    
    // Handle encrypted data
    if (record.encryption) {
        // For encrypted data, we need to prompt for password to decrypt
        // For now, we'll download as-is with .encrypted extension
        fileName = fileName.replace(/\.\w+$/, '.encrypted');
        mimeType = 'application/octet-stream';
    }
    
    // Create download link
    const blob = new Blob([data], { type: mimeType });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    
    // Clean up
    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
    
    // Track download
    addExportActivity('export_downloaded', `Downloaded export: ${fileName}`, record.id);
}

/**
 * Get MIME type for format
 * @param {string} format - File format
 * @returns {string} MIME type
 */
function getMimeType(format) {
    const mimeTypes = {
        'json': 'application/json',
        'csv': 'text/csv',
        'txt': 'text/plain',
        'xml': 'application/xml',
        'pdf': 'application/pdf'
    };
    
    return mimeTypes[format] || 'application/octet-stream';
}

/**
 * Show progress section
 */
function showProgressSection() {
    const progressSection = document.getElementById('exportProgressSection');
    if (progressSection) {
        progressSection.style.display = 'block';
        progressSection.scrollIntoView({ behavior: 'smooth' });
    }
}

/**
 * Hide progress section
 */
function hideProgressSection() {
    const progressSection = document.getElementById('exportProgressSection');
    if (progressSection) {
        progressSection.style.display = 'none';
    }
}

/**
 * Cancel export
 */
function cancelExport() {
    if (!isExporting) return;
    
    if (confirm('Are you sure you want to cancel the export?')) {
        isExporting = false;
        exportProgress = 0;
        updateExportButton();
        hideProgressSection();
        updateProgressBar(0, 'Export cancelled');
        
        // Show cancellation message
        showExportError('Export cancelled by user');
    }
}

// ==================== QUICK EXPORT FUNCTIONS ====================

/**
 * Perform quick export
 * @param {string} type - Quick export type
 */
function performQuickExport(type) {
    const quickExports = {
        'profile': {
            dataTypes: ['profile'],
            format: 'json',
            fileName: `bxv_profile_${currentUser.username}_${Date.now()}.json`
        },
        'orders': {
            dataTypes: ['orders'],
            format: 'csv',
            fileName: `bxv_orders_${currentUser.username}_${Date.now()}.csv`
        },
        'wishlist': {
            dataTypes: ['wishlist'],
            format: 'json',
            fileName: `bxv_wishlist_${currentUser.username}_${Date.now()}.json`
        },
        'backup': {
            dataTypes: ['profile', 'orders', 'wishlist', 'settings'],
            format: 'json',
            fileName: `bxv_backup_${currentUser.username}_${Date.now()}.json`
        }
    };
    
    const config = quickExports[type];
    if (!config) return;
    
    // Set up quick export
    const options = {
        ...config,
        compression: EXPORT_CONFIG.compressionEnabled,
        encryption: false,
        includeMetadata: true,
        prettyPrint: true
    };
    
    // Show progress
    isExporting = true;
    showProgressSection();
    updateProgressBar(10, `Preparing ${type} export...`);
    updateExportButton();
    
    // Perform export
    setTimeout(() => {
        const data = collectQuickExportData(config.dataTypes);
        const formattedData = formatExportData(data, options);
        const record = createExportRecord(formattedData, options);
        
        saveExportRecord(record);
        downloadExportFile(record);
        
        updateProgressBar(100, `${type} export complete!`);
        
        setTimeout(() => {
            isExporting = false;
            updateExportButton();
            loadExportHistory();
            showExportSuccess(record, true);
        }, 1000);
        
    }, 1000);
}

/**
 * Collect data for quick export
 * @param {Array} dataTypes - Data types to collect
 * @returns {Object} Collected data
 */
function collectQuickExportData(dataTypes) {
    const data = {
        metadata: {
            exportedBy: currentUser.username,
            exportDate: new Date().toISOString(),
            exportId: generateExportId(),
            version: '2.0',
            dataTypes: dataTypes
        },
        data: {}
    };
    
    dataTypes.forEach(type => {
        switch(type) {
            case 'profile':
                data.data.profile = collectProfileData();
                break;
            case 'orders':
                data.data.orders = collectOrdersData(null);
                break;
            case 'wishlist':
                data.data.wishlist = collectWishlistData();
                break;
            case 'settings':
                data.data.settings = collectSettingsData();
                break;
        }
    });
    
    return data;
}

// ==================== EXPORT HISTORY FUNCTIONS ====================

/**
 * Load export history
 */
function loadExportHistory() {
    const historyContainer = document.getElementById('exportHistory');
    if (!historyContainer) return;
    
    // Get exports from localStorage
    const exports = JSON.parse(localStorage.getItem(`bxv_exports_${currentUser.username}`)) || [];
    
    let historyHTML = '';
    
    if (exports.length === 0) {
        historyHTML = `
            <div class="empty-history">
                <i class="fas fa-history"></i>
                <h3>No export history</h3>
                <p>Your export history will appear here after you create exports.</p>
            </div>
        `;
    } else {
        exports.forEach(exportRecord => {
            const date = new Date(exportRecord.timestamp);
            const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
            
            historyHTML += `
                <div class="export-history-item">
                    <div class="export-history-icon">
                        <i class="${getFormatIcon(exportRecord.format)}"></i>
                    </div>
                    <div class="export-history-details">
                        <div class="export-history-header">
                            <h4>${exportRecord.fileName}</h4>
                            <span class="export-history-date">${formattedDate}</span>
                        </div>
                        <div class="export-history-info">
                            <span class="export-format">${exportRecord.format.toUpperCase()}</span>
                            <span class="export-size">${exportRecord.fileSizeFormatted}</span>
                            <span class="export-types">${exportRecord.dataTypes.length} data types</span>
                            ${exportRecord.compression ? '<span class="export-compression"><i class="fas fa-compress-alt"></i> Compressed</span>' : ''}
                            ${exportRecord.encryption ? '<span class="export-encryption"><i class="fas fa-lock"></i> Encrypted</span>' : ''}
                        </div>
                    </div>
                    <div class="export-history-actions">
                        <button class="btn btn-sm download-export" data-export-id="${exportRecord.id}">
                            <i class="fas fa-download"></i> Download
                        </button>
                        <button class="btn btn-sm btn-danger delete-export" data-export-id="${exportRecord.id}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });
    }
    
    historyContainer.innerHTML = historyHTML;
}

/**
 * Get format icon
 * @param {string} format - File format
 * @returns {string} Icon class
 */
function getFormatIcon(format) {
    const icons = {
        'json': 'fas fa-code',
        'csv': 'fas fa-file-csv',
        'txt': 'fas fa-file-alt',
        'xml': 'fas fa-file-code',
        'pdf': 'fas fa-file-pdf'
    };
    
    return icons[format] || 'fas fa-file';
}

/**
 * Download existing export
 * @param {string} exportId - Export ID
 */
function downloadExistingExport(exportId) {
    const exports = JSON.parse(localStorage.getItem(`bxv_exports_${currentUser.username}`)) || [];
    const exportRecord = exports.find(e => e.id === exportId);
    
    if (exportRecord) {
        downloadExportFile(exportRecord);
    } else {
        showExportError('Export not found');
    }
}

/**
 * Delete export
 * @param {string} exportId - Export ID
 */
function deleteExport(exportId) {
    if (!confirm('Are you sure you want to delete this export?')) {
        return;
    }
    
    const exports = JSON.parse(localStorage.getItem(`bxv_exports_${currentUser.username}`)) || [];
    const filteredExports = exports.filter(e => e.id !== exportId);
    
    localStorage.setItem(`bxv_exports_${currentUser.username}`, JSON.stringify(filteredExports));
    
    // Reload history
    loadExportHistory();
    
    // Show success message
    showExportSuccess({ fileName: 'Export deleted' }, false);
    
    // Add to activity log
    addExportActivity('export_deleted', 'Deleted export', exportId);
}

/**
 * Clear export history
 */
function clearExportHistory() {
    if (!confirm('Are you sure you want to clear all export history? This cannot be undone.')) {
        return;
    }
    
    localStorage.removeItem(`bxv_exports_${currentUser.username}`);
    loadExportHistory();
    
    showExportSuccess({ fileName: 'Export history cleared' }, false);
    addExportActivity('history_cleared', 'Cleared export history');
}

// ==================== DATA TYPES LOADING ====================

/**
 * Load available data types
 */
function loadDataTypes() {
    const dataTypesContainer = document.getElementById('dataTypesList');
    if (!dataTypesContainer) return;
    
    const dataTypes = [
        { id: 'profile', name: 'Profile Information', description: 'Your personal profile data and settings', icon: 'fas fa-user', size: '~5KB' },
        { id: 'orders', name: 'Order History', description: 'All your past orders and transactions', icon: 'fas fa-shopping-cart', size: '~2KB/order' },
        { id: 'wishlist', name: 'Wishlist', description: 'Products you have saved for later', icon: 'fas fa-heart', size: '~1KB/item' },
        { id: 'activity', name: 'Activity Log', description: 'Your account activity history', icon: 'fas fa-history', size: '~0.5KB/activity' },
        { id: 'notifications', name: 'Notifications', description: 'Your notification history', icon: 'fas fa-bell', size: '~0.3KB/notification' },
        { id: 'settings', name: 'Account Settings', description: 'Your account preferences and settings', icon: 'fas fa-cog', size: '~2KB' },
        { id: 'security', name: 'Security Data', description: 'Login history and security settings', icon: 'fas fa-shield-alt', size: '~3KB' },
        { id: 'messages', name: 'Messages', description: 'Your sent and received messages', icon: 'fas fa-envelope', size: '~1KB/message' },
        { id: 'reviews', name: 'Product Reviews', description: 'Reviews you have written', icon: 'fas fa-star', size: '~0.8KB/review' },
        { id: 'affiliate', name: 'Affiliate Data', description: 'Your affiliate program information', icon: 'fas fa-handshake', size: '~1.5KB' },
        { id: 'backup', name: 'Backup Data', description: 'Your backup and restore points', icon: 'fas fa-save', size: '~10KB' }
    ];
    
    let html = '';
    
    dataTypes.forEach(type => {
        html += `
            <div class="data-type-item">
                <label class="data-type-checkbox-label">
                    <input type="checkbox" 
                           class="data-type-checkbox" 
                           value="${type.id}" 
                           id="dataType_${type.id}">
                    <div class="data-type-content">
                        <div class="data-type-icon">
                            <i class="${type.icon}"></i>
                        </div>
                        <div class="data-type-info">
                            <div class="data-type-header">
                                <h4>${type.name}</h4>
                                <span class="data-type-size">${type.size}</span>
                            </div>
                            <p class="data-type-desc">${type.description}</p>
                        </div>
                    </div>
                </label>
            </div>
        `;
    });
    
    dataTypesContainer.innerHTML = html;
    
    // Re-initialize checkbox event listeners
    initDataTypeCheckboxes();
}

// ==================== BACKUP FUNCTIONS ====================

/**
 * Create export backup
 */
function createExportBackup() {
    const backup = {
        timestamp: new Date().toISOString(),
        type: 'export_backup',
        data: {
            exports: JSON.parse(localStorage.getItem(`bxv_exports_${currentUser.username}`)) || [],
            lastExport: new Date().toISOString()
        }
    };
    
    // Get existing backups
    const backups = JSON.parse(localStorage.getItem(`bxv_export_backups_${currentUser.username}`)) || [];
    backups.unshift(backup);
    
    // Keep only last 5 backups
    if (backups.length > 5) {
        backups.pop();
    }
    
    localStorage.setItem(`bxv_export_backups_${currentUser.username}`, JSON.stringify(backups));
}

// ==================== PREVIEW FUNCTIONS ====================

/**
 * Preview export data
 */
function previewExport() {
    const options = getExportOptions();
    const selectedTypes = getSelectedDataTypes();
    
    if (selectedTypes.length === 0) {
        showExportError('Please select at least one data type to preview');
        return;
    }
    
    // Collect sample data (first 3 items of each type)
    const sampleData = {};
    selectedTypes.forEach(type => {
        let data;
        switch(type) {
            case 'profile':
                data = collectProfileData();
                break;
            case 'orders':
                data = collectOrdersData(options.dateRange).slice(0, 3);
                break;
            case 'wishlist':
                data = collectWishlistData().slice(0, 3);
                break;
            default:
                data = { message: 'Sample data preview not available for this type' };
        }
        sampleData[type] = data;
    });
    
    // Format preview
    const previewData = {
        metadata: {
            preview: true,
            dataTypes: selectedTypes,
            recordCount: Object.values(sampleData).reduce((sum, data) => 
                sum + (Array.isArray(data) ? data.length : 1), 0)
        },
        data: sampleData
    };
    
    const formattedPreview = formatAsJSON(previewData, { prettyPrint: true });
    
    // Show preview in modal
    showPreviewModal(formattedPreview);
}

/**
 * Show preview modal
 * @param {string} previewData - Formatted preview data
 */
function showPreviewModal(previewData) {
    const modalHTML = `
        <div class="modal-overlay" id="previewModal">
            <div class="modal-content modal-lg">
                <div class="modal-header">
                    <h3><i class="fas fa-eye"></i> Export Preview</h3>
                    <button class="modal-close" onclick="closePreviewModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="preview-info">
                        <p>This is a preview of what your export will contain. Only sample data is shown.</p>
                    </div>
                    <div class="preview-content">
                        <pre><code id="previewCode">${escapeHTML(previewData)}</code></pre>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closePreviewModal()">Close</button>
                    <button class="btn btn-primary" onclick="startExport()">
                        <i class="fas fa-download"></i> Export Full Data
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Highlight JSON syntax
    highlightJSON();
    
    // Show modal
    document.getElementById('previewModal').style.display = 'flex';
}

/**
 * Close preview modal
 */
function closePreviewModal() {
    const modal = document.getElementById('previewModal');
    if (modal) {
        modal.remove();
    }
}

/**
 * Escape HTML
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

/**
 * Highlight JSON syntax
 */
function highlightJSON() {
    const codeElement = document.getElementById('previewCode');
    if (!codeElement) return;
    
    // Simple JSON highlighting
    const json = codeElement.textContent;
    let highlighted = json
        .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?)/g, function(match) {
            let cls = 'json-string';
            if (/:$/.test(match)) {
                cls = 'json-key';
            }
            return '<span class="' + cls + '">' + match + '</span>';
        })
        .replace(/\b(true|false|null)\b/g, '<span class="json-literal">$&</span>')
        .replace(/\b-?\d+(\.\d+)?([eE][+-]?\d+)?\b/g, '<span class="json-number">$&</span>');
    
    codeElement.innerHTML = highlighted;
}

// ==================== NOTIFICATION FUNCTIONS ====================

/**
 * Show export success message
 * @param {Object} record - Export record
 * @param {boolean} isQuickExport - Whether it's a quick export
 */
function showExportSuccess(record, isQuickExport = false) {
    const message = isQuickExport 
        ? `Quick export completed: ${record.fileName}`
        : `Export completed: ${record.fileName} (${record.fileSizeFormatted})`;
    
    showExportNotification(message, 'success');
}

/**
 * Show export error
 * @param {string} message - Error message
 */
function showExportError(message) {
    showExportNotification(message, 'error');
}

/**
 * Show export notification
 * @param {string} message - Notification message
 * @param {string} type - Notification type
 */
function showExportNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.export-notification');
    if (existing) {
        existing.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `export-notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="${getExportNotificationIcon(type)}"></i>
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
 * Get export notification icon
 * @param {string} type - Notification type
 * @returns {string} Icon class
 */
function getExportNotificationIcon(type) {
    const icons = {
        'success': 'fas fa-check-circle',
        'error': 'fas fa-exclamation-circle',
        'warning': 'fas fa-exclamation-triangle',
        'info': 'fas fa-info-circle'
    };
    
    return icons[type] || 'fas fa-info-circle';
}

/**
 * Add export activity log
 * @param {string} type - Activity type
 * @param {string} title - Activity title
 * @param {string} details - Activity details
 */
function addExportActivity(type, title, details = '') {
    const activity = {
        type: type,
        title: title,
        details: details,
        timestamp: new Date().toISOString(),
        user: currentUser.username
    };
    
    // Get existing activity
    const activities = JSON.parse(localStorage.getItem(`bxv_export_activity_${currentUser.username}`)) || [];
    activities.push(activity);
    
    // Keep only last 100 activities
    if (activities.length > 100) {
        activities.shift();
    }
    
    localStorage.setItem(`bxv_export_activity_${currentUser.username}`, JSON.stringify(activities));
}

// ==================== PUBLIC API ====================

// Make functions available globally
window.startExport = startExport;
window.cancelExport = cancelExport;
window.performQuickExport = performQuickExport;
window.downloadExistingExport = downloadExistingExport;
window.deleteExport = deleteExport;
window.clearExportHistory = clearExportHistory;
window.closePreviewModal = closePreviewModal;
window.previewExport = previewExport;

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initExportSystem);
} else {
    initExportSystem();
}

console.log('Export JS loaded successfully');