/**
 * BXV Website - Complete Wishlist System
 * Version: 2.3
 * Author: BXV Team
 * Description: Full wishlist functionality with sharing, notifications, and sync
 */

// ==================== CONFIGURATION ====================
const WISHLIST_CONFIG = {
    STORAGE_KEY: 'bxv_wishlist',
    MAX_WISHLIST_ITEMS: 100,
    SYNC_INTERVAL: 30000, // 30 seconds
    RECENTLY_VIEWED_KEY: 'bxv_recently_viewed',
    SHARE_EXPIRY_DAYS: 30,
    AUTO_SAVE_DELAY: 1000,
    PRICE_ALERT_THRESHOLD: 0.2, // 20% price drop
    DEFAULT_CATEGORY: 'default'
};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    initializeWishlist();
    updateWishlistCount();
    loadWishlistUI();
    setupEventListeners();
    checkPriceAlerts();
    syncWishlist();
});

// ==================== CORE WISHLIST FUNCTIONS ====================

/**
 * Initialize wishlist system
 */
function initializeWishlist() {
    console.log('❤️ Wishlist System Initialized');
    
    // Create wishlist if not exists
    if (!localStorage.getItem(WISHLIST_CONFIG.STORAGE_KEY)) {
        localStorage.setItem(WISHLIST_CONFIG.STORAGE_KEY, JSON.stringify({
            items: [],
            categories: ['default'],
            settings: {
                public: false,
                notifications: true,
                autoSync: true
            },
            metadata: {
                created: new Date().toISOString(),
                updated: new Date().toISOString(),
                version: '2.0'
            }
        }));
    }
    
    // Initialize recently viewed
    if (!localStorage.getItem(WISHLIST_CONFIG.RECENTLY_VIEWED_KEY)) {
        localStorage.setItem(WISHLIST_CONFIG.RECENTLY_VIEWED_KEY, JSON.stringify([]));
    }
    
    // Dispatch initialization event
    document.dispatchEvent(new CustomEvent('wishlistInitialized'));
}

/**
 * Get wishlist data
 * @returns {Object} Wishlist data
 */
function getWishlist() {
    try {
        return JSON.parse(localStorage.getItem(WISHLIST_CONFIG.STORAGE_KEY)) || {
            items: [],
            categories: ['default'],
            settings: { public: false, notifications: true },
            metadata: { created: new Date().toISOString(), updated: new Date().toISOString() }
        };
    } catch (error) {
        console.error('Error reading wishlist:', error);
        return { items: [], categories: ['default'], settings: {}, metadata: {} };
    }
}

/**
 * Save wishlist data
 * @param {Object} wishlist - Wishlist data
 */
function saveWishlist(wishlist) {
    try {
        wishlist.metadata.updated = new Date().toISOString();
        localStorage.setItem(WISHLIST_CONFIG.STORAGE_KEY, JSON.stringify(wishlist));
        
        // Update UI
        updateWishlistCount();
        
        // Dispatch change event
        document.dispatchEvent(new CustomEvent('wishlistUpdated', {
            detail: { wishlist }
        }));
        
        return true;
    } catch (error) {
        console.error('Error saving wishlist:', error);
        return false;
    }
}

/**
 * Add item to wishlist
 * @param {Object} product - Product object
 * @param {string} category - Category name
 * @returns {boolean} Success status
 */
function addToWishlist(product, category = WISHLIST_CONFIG.DEFAULT_CATEGORY) {
    const wishlist = getWishlist();
    
    // Check if already in wishlist
    const existingIndex = wishlist.items.findIndex(item => 
        item.id === product.id || 
        (item.sku && item.sku === product.sku)
    );
    
    if (existingIndex !== -1) {
        // Update existing item
        wishlist.items[existingIndex].quantity = (wishlist.items[existingIndex].quantity || 1) + 1;
        wishlist.items[existingIndex].updated = new Date().toISOString();
        
        showWishlistNotification('Item quantity updated in wishlist', 'info');
    } else {
        // Check limit
        if (wishlist.items.length >= WISHLIST_CONFIG.MAX_WISHLIST_ITEMS) {
            showWishlistNotification('Wishlist is full! Remove some items first.', 'error');
            return false;
        }
        
        // Add new item
        const wishlistItem = {
            id: product.id || generateId(),
            productId: product.id,
            name: product.name || product.title,
            description: product.description || '',
            price: product.price || 0,
            originalPrice: product.originalPrice || product.price || 0,
            image: product.image || product.thumbnail || '',
            url: product.url || window.location.href,
            sku: product.sku || '',
            category: category,
            quantity: 1,
            notes: '',
            priority: 'medium', // low, medium, high, urgent
            addedDate: new Date().toISOString(),
            updated: new Date().toISOString(),
            metadata: {
                vendor: product.vendor || '',
                tags: product.tags || [],
                inStock: product.inStock || true,
                stockQuantity: product.stockQuantity || 0,
                lastPriceCheck: new Date().toISOString()
            }
        };
        
        wishlist.items.push(wishlistItem);
        showWishlistNotification('Added to wishlist!', 'success');
        
        // Add to recently viewed
        addToRecentlyViewed(product);
    }
    
    // Add category if new
    if (!wishlist.categories.includes(category)) {
        wishlist.categories.push(category);
    }
    
    // Save
    saveWishlist(wishlist);
    
    // Update UI
    updateWishlistUI();
    
    // Log activity
    logWishlistActivity('item_added', {
        productId: product.id,
        productName: product.name,
        category: category
    });
    
    return true;
}

/**
 * Remove item from wishlist
 * @param {string} itemId - Item ID to remove
 * @returns {boolean} Success status
 */
function removeFromWishlist(itemId) {
    const wishlist = getWishlist();
    const initialLength = wishlist.items.length;
    
    wishlist.items = wishlist.items.filter(item => item.id !== itemId);
    
    if (wishlist.items.length < initialLength) {
        saveWishlist(wishlist);
        updateWishlistUI();
        showWishlistNotification('Removed from wishlist', 'info');
        
        logWishlistActivity('item_removed', { itemId });
        return true;
    }
    
    return false;
}

/**
 * Update wishlist item
 * @param {string} itemId - Item ID
 * @param {Object} updates - Updates to apply
 */
function updateWishlistItem(itemId, updates) {
    const wishlist = getWishlist();
    const itemIndex = wishlist.items.findIndex(item => item.id === itemId);
    
    if (itemIndex !== -1) {
        wishlist.items[itemIndex] = {
            ...wishlist.items[itemIndex],
            ...updates,
            updated: new Date().toISOString()
        };
        
        saveWishlist(wishlist);
        updateWishlistUI();
        
        // Show notification if needed
        if (updates.quantity || updates.priority || updates.notes) {
            showWishlistNotification('Wishlist item updated', 'info');
        }
        
        return true;
    }
    
    return false;
}

/**
 * Move item to cart
 * @param {string} itemId - Item ID
 * @param {number} quantity - Quantity to move
 */
function moveToCart(itemId, quantity = 1) {
    const wishlist = getWishlist();
    const item = wishlist.items.find(item => item.id === itemId);
    
    if (!item) {
        showWishlistNotification('Item not found in wishlist', 'error');
        return false;
    }
    
    // Add to cart (assuming cart system exists)
    if (typeof addToCart === 'function') {
        const success = addToCart({
            id: item.productId,
            name: item.name,
            price: item.price,
            image: item.image,
            quantity: Math.min(quantity, item.quantity || 1)
        });
        
        if (success) {
            // Remove or reduce quantity
            if (item.quantity <= quantity) {
                removeFromWishlist(itemId);
            } else {
                updateWishlistItem(itemId, {
                    quantity: item.quantity - quantity
                });
            }
            
            showWishlistNotification('Moved to cart!', 'success');
            logWishlistActivity('moved_to_cart', { itemId, quantity });
            return true;
        }
    } else {
        console.warn('Cart system not found');
        showWishlistNotification('Cart system not available', 'error');
    }
    
    return false;
}

/**
 * Clear entire wishlist
 * @param {boolean} confirm - Require confirmation
 */
function clearWishlist(confirm = true) {
    if (confirm) {
        if (!window.confirm('Are you sure you want to clear your entire wishlist? This cannot be undone.')) {
            return false;
        }
    }
    
    const wishlist = getWishlist();
    const itemCount = wishlist.items.length;
    
    wishlist.items = [];
    wishlist.categories = ['default'];
    saveWishlist(wishlist);
    
    updateWishlistUI();
    showWishlistNotification(`Cleared ${itemCount} items from wishlist`, 'info');
    
    logWishlistActivity('wishlist_cleared', { itemCount });
    
    return true;
}

// ==================== WISHLIST UI FUNCTIONS ====================

/**
 * Update wishlist count badge
 */
function updateWishlistCount() {
    const wishlist = getWishlist();
    const count = wishlist.items.length;
    
    // Update all wishlist count elements
    document.querySelectorAll('.wishlist-count, .wishlist-badge').forEach(element => {
        element.textContent = count;
        element.style.display = count > 0 ? 'flex' : 'none';
    });
    
    // Update title if on wishlist page
    const wishlistTitle = document.getElementById('wishlistTitle');
    if (wishlistTitle) {
        wishlistTitle.textContent = `My Wishlist (${count} items)`;
    }
    
    return count;
}

/**
 * Load wishlist UI
 */
function loadWishlistUI() {
    const container = document.getElementById('wishlistContainer');
    if (!container) return;
    
    const wishlist = getWishlist();
    
    if (wishlist.items.length === 0) {
        container.innerHTML = `
            <div class="empty-wishlist">
                <div class="empty-icon">
                    <i class="fas fa-heart"></i>
                </div>
                <h3>Your wishlist is empty</h3>
                <p>Save items you love for later. Start adding products to your wishlist!</p>
                <div class="empty-actions">
                    <button onclick="window.location.href='/store.html'" class="btn btn-primary">
                        <i class="fas fa-shopping-bag"></i> Browse Products
                    </button>
                    <button onclick="window.location.href='/categories.html'" class="btn btn-secondary">
                        <i class="fas fa-tags"></i> View Categories
                    </button>
                </div>
                ${wishlist.settings.public ? `
                <div class="empty-share">
                    <p>Share your wishlist with others:</p>
                    <div class="share-buttons">
                        <button onclick="shareWishlist()" class="btn btn-sm btn-outline">
                            <i class="fas fa-share"></i> Share Link
                        </button>
                    </div>
                </div>
                ` : ''}
            </div>
        `;
        return;
    }
    
    // Build wishlist UI
    let html = `
        <div class="wishlist-header">
            <div class="wishlist-header-left">
                <h2><i class="fas fa-heart"></i> My Wishlist</h2>
                <div class="wishlist-stats">
                    <span class="stat">
                        <i class="fas fa-box"></i> ${wishlist.items.length} items
                    </span>
                    <span class="stat">
                        <i class="fas fa-tags"></i> ${wishlist.categories.length} categories
                    </span>
                    <span class="stat">
                        <i class="fas fa-coins"></i> ${formatCurrency(calculateWishlistTotal())}
                    </span>
                </div>
            </div>
            <div class="wishlist-header-right">
                <div class="wishlist-actions">
                    <button onclick="exportWishlist()" class="btn btn-secondary" title="Export">
                        <i class="fas fa-download"></i> Export
                    </button>
                    <button onclick="shareWishlist()" class="btn btn-secondary" title="Share">
                        <i class="fas fa-share"></i> Share
                    </button>
                    <button onclick="clearWishlist()" class="btn btn-danger" title="Clear All">
                        <i class="fas fa-trash"></i> Clear
                    </button>
                </div>
            </div>
        </div>
        
        <div class="wishlist-controls">
            <div class="search-filter">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" id="wishlistSearch" placeholder="Search wishlist..." 
                           onkeyup="filterWishlistItems()">
                </div>
                <div class="filter-options">
                    <select id="categoryFilter" onchange="filterWishlistItems()">
                        <option value="">All Categories</option>
                        ${wishlist.categories.map(cat => 
                            `<option value="${cat}">${cat}</option>`
                        ).join('')}
                    </select>
                    <select id="sortFilter" onchange="sortWishlistItems()">
                        <option value="date_added">Date Added</option>
                        <option value="name">Name A-Z</option>
                        <option value="price_low">Price: Low to High</option>
                        <option value="price_high">Price: High to Low</option>
                        <option value="priority">Priority</option>
                    </select>
                </div>
            </div>
            
            <div class="bulk-actions" id="wishlistBulkActions" style="display: none;">
                <div class="bulk-info">
                    <span id="selectedCount">0</span> items selected
                </div>
                <div class="bulk-buttons">
                    <button onclick="moveSelectedToCart()" class="btn btn-sm btn-success">
                        <i class="fas fa-cart-plus"></i> Add to Cart
                    </button>
                    <button onclick="deleteSelectedItems()" class="btn btn-sm btn-danger">
                        <i class="fas fa-trash"></i> Remove
                    </button>
                    <button onclick="updateSelectedCategory()" class="btn btn-sm btn-info">
                        <i class="fas fa-folder"></i> Move to Category
                    </button>
                </div>
            </div>
        </div>
        
        <div class="wishlist-items" id="wishlistItemsContainer">
    `;
    
    // Group items by category
    const itemsByCategory = groupItemsByCategory(wishlist.items);
    
    Object.keys(itemsByCategory).forEach(category => {
        html += `
            <div class="wishlist-category-section" data-category="${category}">
                <div class="category-header">
                    <h3>
                        <i class="fas fa-folder"></i> ${category}
                        <span class="category-count">${itemsByCategory[category].length} items</span>
                    </h3>
                    <div class="category-actions">
                        <button onclick="moveAllToCart('${category}')" class="btn btn-sm btn-success">
                            <i class="fas fa-cart-plus"></i> Add All to Cart
                        </button>
                        <button onclick="exportCategory('${category}')" class="btn btn-sm btn-secondary">
                            <i class="fas fa-download"></i> Export
                        </button>
                    </div>
                </div>
                <div class="category-items">
        `;
        
        itemsByCategory[category].forEach(item => {
            const priceChange = calculatePriceChange(item);
            const priorityClass = `priority-${item.priority || 'medium'}`;
            const inStockClass = item.metadata.inStock ? 'in-stock' : 'out-of-stock';
            
            html += `
                <div class="wishlist-item ${priorityClass} ${inStockClass}" data-item-id="${item.id}">
                    <div class="item-checkbox">
                        <input type="checkbox" class="item-select" data-id="${item.id}" 
                               onchange="updateBulkActions()">
                    </div>
                    <div class="item-image">
                        <img src="${item.image || 'https://via.placeholder.com/150'}" 
                             alt="${item.name}" 
                             onerror="this.src='https://via.placeholder.com/150'">
                        ${item.metadata.inStock ? '' : `
                            <div class="stock-badge out-of-stock">
                                <i class="fas fa-times"></i> Out of Stock
                            </div>
                        `}
                    </div>
                    <div class="item-details">
                        <div class="item-header">
                            <h4 class="item-title">
                                <a href="${item.url || '#'}" target="_blank">${item.name}</a>
                                ${item.priority === 'urgent' ? 
                                    '<span class="priority-badge urgent"><i class="fas fa-exclamation-triangle"></i> Urgent</span>' : 
                                  item.priority === 'high' ? 
                                    '<span class="priority-badge high"><i class="fas fa-exclamation-circle"></i> High</span>' : ''}
                            </h4>
                            <div class="item-meta">
                                <span class="sku">SKU: ${item.sku || 'N/A'}</span>
                                <span class="added-date">
                                    <i class="fas fa-calendar"></i> ${formatDate(item.addedDate)}
                                </span>
                            </div>
                        </div>
                        
                        <div class="item-description">
                            ${item.description || 'No description available.'}
                        </div>
                        
                        ${item.notes ? `
                            <div class="item-notes">
                                <strong><i class="fas fa-sticky-note"></i> Notes:</strong> ${item.notes}
                            </div>
                        ` : ''}
                        
                        <div class="item-tags">
                            ${(item.metadata.tags || []).map(tag => 
                                `<span class="tag">${tag}</span>`
                            ).join('')}
                        </div>
                    </div>
                    
                    <div class="item-sidebar">
                        <div class="item-price">
                            <div class="current-price">${formatCurrency(item.price)}</div>
                            ${priceChange ? `
                                <div class="price-change ${priceChange.type}">
                                    <i class="fas fa-${priceChange.type === 'increase' ? 'arrow-up' : 'arrow-down'}"></i>
                                    ${priceChange.percentage}%
                                </div>
                            ` : ''}
                            ${item.originalPrice && item.originalPrice !== item.price ? `
                                <div class="original-price">${formatCurrency(item.originalPrice)}</div>
                            ` : ''}
                        </div>
                        
                        <div class="item-quantity">
                            <label>Qty:</label>
                            <div class="quantity-control">
                                <button onclick="updateItemQuantity('${item.id}', -1)" class="qty-btn minus">
                                    <i class="fas fa-minus"></i>
                                </button>
                                <input type="number" value="${item.quantity || 1}" min="1" max="99"
                                       onchange="updateItemQuantity('${item.id}', 0, this.value)"
                                       class="qty-input">
                                <button onclick="updateItemQuantity('${item.id}', 1)" class="qty-btn plus">
                                    <i class="fas fa-plus"></i>
                                </button>
                            </div>
                        </div>
                        
                        <div class="item-actions">
                            <button onclick="moveToCart('${item.id}')" 
                                    class="btn btn-success btn-sm" 
                                    ${!item.metadata.inStock ? 'disabled' : ''}>
                                <i class="fas fa-cart-plus"></i> Add to Cart
                            </button>
                            <button onclick="viewItemDetails('${item.id}')" class="btn btn-info btn-sm">
                                <i class="fas fa-eye"></i> View
                            </button>
                            <button onclick="removeFromWishlist('${item.id}')" class="btn btn-danger btn-sm">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                        
                        <div class="item-settings">
                            <div class="priority-select">
                                <label>Priority:</label>
                                <select onchange="updateItemPriority('${item.id}', this.value)">
                                    <option value="low" ${item.priority === 'low' ? 'selected' : ''}>Low</option>
                                    <option value="medium" ${(!item.priority || item.priority === 'medium') ? 'selected' : ''}>Medium</option>
                                    <option value="high" ${item.priority === 'high' ? 'selected' : ''}>High</option>
                                    <option value="urgent" ${item.priority === 'urgent' ? 'selected' : ''}>Urgent</option>
                                </select>
                            </div>
                            <div class="category-select">
                                <label>Category:</label>
                                <select onchange="updateItemCategory('${item.id}', this.value)">
                                    <option value="">Move to...</option>
                                    ${wishlist.categories.map(cat => 
                                        `<option value="${cat}" ${cat === item.category ? 'selected' : ''}>
                                            ${cat}
                                        </option>`
                                    ).join('')}
                                    <option value="_new">+ New Category</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += `
                </div>
            </div>
        `;
    });
    
    html += `
        </div>
        
        <div class="wishlist-summary">
            <div class="summary-card">
                <h4><i class="fas fa-chart-bar"></i> Wishlist Summary</h4>
                <div class="summary-stats">
                    <div class="stat">
                        <span class="label">Total Items:</span>
                        <span class="value">${wishlist.items.length}</span>
                    </div>
                    <div class="stat">
                        <span class="label">Total Value:</span>
                        <span class="value">${formatCurrency(calculateWishlistTotal())}</span>
                    </div>
                    <div class="stat">
                        <span class="label">Categories:</span>
                        <span class="value">${wishlist.categories.length}</span>
                    </div>
                    <div class="stat">
                        <span class="label">Last Updated:</span>
                        <span class="value">${formatDate(wishlist.metadata.updated, true)}</span>
                    </div>
                </div>
                <div class="summary-actions">
                    <button onclick="generateWishlistReport()" class="btn btn-primary">
                        <i class="fas fa-file-pdf"></i> Generate Report
                    </button>
                    <button onclick="printWishlist()" class="btn btn-secondary">
                        <i class="fas fa-print"></i> Print
                    </button>
                </div>
            </div>
            
            <div class="recently-viewed">
                <h4><i class="fas fa-clock"></i> Recently Viewed</h4>
                <div id="recentlyViewedContainer"></div>
            </div>
        </div>
    `;
    
    container.innerHTML = html;
    loadRecentlyViewed();
}

// ==================== WISHLIST MANAGEMENT ====================

/**
 * Update item quantity
 * @param {string} itemId - Item ID
 * @param {number} change - Change amount
 * @param {number} value - Direct value
 */
function updateItemQuantity(itemId, change = 0, value = null) {
    const wishlist = getWishlist();
    const item = wishlist.items.find(item => item.id === itemId);
    
    if (!item) return;
    
    let newQuantity;
    if (value !== null) {
        newQuantity = parseInt(value) || 1;
    } else {
        newQuantity = (item.quantity || 1) + change;
    }
    
    if (newQuantity < 1) newQuantity = 1;
    if (newQuantity > 99) newQuantity = 99;
    
    updateWishlistItem(itemId, { quantity: newQuantity });
}

/**
 * Update item priority
 * @param {string} itemId - Item ID
 * @param {string} priority - Priority level
 */
function updateItemPriority(itemId, priority) {
    updateWishlistItem(itemId, { priority });
}

/**
 * Update item category
 * @param {string} itemId - Item ID
 * @param {string} category - New category
 */
function updateItemCategory(itemId, category) {
    if (category === '_new') {
        const newCategory = prompt('Enter new category name:');
        if (newCategory) {
            updateWishlistItem(itemId, { category: newCategory });
        }
    } else if (category) {
        updateWishlistItem(itemId, { category });
    }
}

/**
 * Update item notes
 * @param {string} itemId - Item ID
 * @param {string} notes - Notes text
 */
function updateItemNotes(itemId, notes) {
    updateWishlistItem(itemId, { notes });
}

/**
 * Check if item is in wishlist
 * @param {string} productId - Product ID
 * @returns {boolean} In wishlist status
 */
function isInWishlist(productId) {
    const wishlist = getWishlist();
    return wishlist.items.some(item => 
        item.productId === productId || item.id === productId
    );
}

/**
 * Get item from wishlist
 * @param {string} productId - Product ID
 * @returns {Object|null} Wishlist item
 */
function getWishlistItem(productId) {
    const wishlist = getWishlist();
    return wishlist.items.find(item => 
        item.productId === productId || item.id === productId
    ) || null;
}

/**
 * Toggle wishlist item
 * @param {Object} product - Product object
 */
function toggleWishlistItem(product) {
    if (isInWishlist(product.id)) {
        const item = getWishlistItem(product.id);
        if (item) {
            removeFromWishlist(item.id);
        }
    } else {
        addToWishlist(product);
    }
}

// ==================== FILTER & SORT ====================

/**
 * Filter wishlist items
 */
function filterWishlistItems() {
    const searchTerm = document.getElementById('wishlistSearch')?.value.toLowerCase() || '';
    const categoryFilter = document.getElementById('categoryFilter')?.value || '';
    
    const items = document.querySelectorAll('.wishlist-item');
    let visibleCount = 0;
    
    items.forEach(item => {
        const title = item.querySelector('.item-title').textContent.toLowerCase();
        const category = item.closest('.wishlist-category-section').dataset.category;
        const matchesSearch = title.includes(searchTerm);
        const matchesCategory = !categoryFilter || category === categoryFilter;
        
        if (matchesSearch && matchesCategory) {
            item.style.display = 'flex';
            item.closest('.wishlist-category-section').style.display = 'block';
            visibleCount++;
        } else {
            item.style.display = 'none';
        }
    });
    
    // Hide empty categories
    document.querySelectorAll('.wishlist-category-section').forEach(section => {
        const visibleItems = section.querySelectorAll('.wishlist-item[style="display: flex;"]');
        section.style.display = visibleItems.length > 0 ? 'block' : 'none';
    });
    
    // Update search results info
    const resultsInfo = document.getElementById('searchResultsInfo');
    if (!resultsInfo && (searchTerm || categoryFilter)) {
        const container = document.querySelector('.wishlist-controls');
        if (container) {
            const infoEl = document.createElement('div');
            infoEl.id = 'searchResultsInfo';
            infoEl.className = 'search-results-info';
            infoEl.innerHTML = `
                Showing ${visibleCount} of ${items.length} items
                ${searchTerm ? `for "${searchTerm}"` : ''}
                ${categoryFilter ? `in "${categoryFilter}"` : ''}
                <button onclick="clearFilters()" class="btn btn-sm">
                    <i class="fas fa-times"></i> Clear
                </button>
            `;
            container.appendChild(infoEl);
        }
    } else if (resultsInfo) {
        resultsInfo.querySelector('button').onclick = clearFilters;
    }
}

/**
 * Sort wishlist items
 */
function sortWishlistItems() {
    const sortBy = document.getElementById('sortFilter')?.value || 'date_added';
    const wishlist = getWishlist();
    
    let sortedItems;
    switch (sortBy) {
        case 'name':
            sortedItems = [...wishlist.items].sort((a, b) => 
                a.name.localeCompare(b.name)
            );
            break;
        case 'price_low':
            sortedItems = [...wishlist.items].sort((a, b) => 
                (a.price || 0) - (b.price || 0)
            );
            break;
        case 'price_high':
            sortedItems = [...wishlist.items].sort((a, b) => 
                (b.price || 0) - (a.price || 0)
            );
            break;
        case 'priority':
            const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
            sortedItems = [...wishlist.items].sort((a, b) => 
                (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2)
            );
            break;
        case 'date_added':
        default:
            sortedItems = [...wishlist.items].sort((a, b) => 
                new Date(b.addedDate) - new Date(a.addedDate)
            );
    }
    
    wishlist.items = sortedItems;
    saveWishlist(wishlist);
    loadWishlistUI();
}

/**
 * Clear all filters
 */
function clearFilters() {
    const searchInput = document.getElementById('wishlistSearch');
    const categoryFilter = document.getElementById('categoryFilter');
    const sortFilter = document.getElementById('sortFilter');
    
    if (searchInput) searchInput.value = '';
    if (categoryFilter) categoryFilter.value = '';
    if (sortFilter) sortFilter.value = 'date_added';
    
    const resultsInfo = document.getElementById('searchResultsInfo');
    if (resultsInfo) resultsInfo.remove();
    
    filterWishlistItems();
}

// ==================== BULK ACTIONS ====================

/**
 * Update bulk actions UI
 */
function updateBulkActions() {
    const selectedItems = document.querySelectorAll('.item-select:checked');
    const bulkActions = document.getElementById('wishlistBulkActions');
    const selectedCount = document.getElementById('selectedCount');
    
    if (selectedItems.length > 0) {
        if (bulkActions) bulkActions.style.display = 'flex';
        if (selectedCount) selectedCount.textContent = selectedItems.length;
    } else {
        if (bulkActions) bulkActions.style.display = 'none';
    }
}

/**
 * Move selected items to cart
 */
function moveSelectedToCart() {
    const selectedItems = document.querySelectorAll('.item-select:checked');
    let movedCount = 0;
    
    selectedItems.forEach(checkbox => {
        const itemId = checkbox.dataset.id;
        if (moveToCart(itemId)) {
            movedCount++;
        }
    });
    
    if (movedCount > 0) {
        showWishlistNotification(`Moved ${movedCount} items to cart`, 'success');
    }
    
    updateBulkActions();
}

/**
 * Delete selected items
 */
function deleteSelectedItems() {
    const selectedItems = document.querySelectorAll('.item-select:checked');
    
    if (selectedItems.length === 0) return;
    
    if (confirm(`Remove ${selectedItems.length} items from wishlist?`)) {
        selectedItems.forEach(checkbox => {
            removeFromWishlist(checkbox.dataset.id);
        });
        
        showWishlistNotification(`Removed ${selectedItems.length} items`, 'info');
        updateBulkActions();
    }
}

/**
 * Update category for selected items
 */
function updateSelectedCategory() {
    const wishlist = getWishlist();
    const newCategory = prompt('Enter new category for selected items:', '');
    
    if (!newCategory) return;
    
    const selectedItems = document.querySelectorAll('.item-select:checked');
    selectedItems.forEach(checkbox => {
        updateItemCategory(checkbox.dataset.id, newCategory);
    });
    
    showWishlistNotification(`Moved ${selectedItems.length} items to "${newCategory}"`, 'info');
    updateBulkActions();
}

/**
 * Move all items in category to cart
 * @param {string} category - Category name
 */
function moveAllToCart(category) {
    const wishlist = getWishlist();
    const categoryItems = wishlist.items.filter(item => item.category === category);
    
    if (categoryItems.length === 0) return;
    
    if (confirm(`Add all ${categoryItems.length} items from "${category}" to cart?`)) {
        let movedCount = 0;
        categoryItems.forEach(item => {
            if (moveToCart(item.id, item.quantity || 1)) {
                movedCount++;
            }
        });
        
        showWishlistNotification(`Added ${movedCount} items from "${category}" to cart`, 'success');
    }
}

// ==================== SHARING & EXPORT ====================

/**
 * Share wishlist
 */
function shareWishlist() {
    const wishlist = getWishlist();
    
    if (wishlist.items.length === 0) {
        showWishlistNotification('Cannot share empty wishlist', 'error');
        return;
    }
    
    // Generate shareable link
    const shareData = {
        items: wishlist.items.map(item => ({
            name: item.name,
            price: item.price,
            image: item.image,
            url: item.url
        })),
        metadata: {
            sharedDate: new Date().toISOString(),
            expiry: new Date(Date.now() + WISHLIST_CONFIG.SHARE_EXPIRY_DAYS * 24 * 60 * 60 * 1000).toISOString()
        }
    };
    
    const shareCode = btoa(JSON.stringify(shareData));
    const shareUrl = `${window.location.origin}/wishlist/shared/${shareCode}`;
    
    // Try Web Share API first
    if (navigator.share) {
        navigator.share({
            title: 'My Wishlist',
            text: `Check out my wishlist with ${wishlist.items.length} items!`,
            url: shareUrl
        }).catch(error => {
            console.log('Web Share failed:', error);
            copyToClipboard(shareUrl);
        });
    } else {
        copyToClipboard(shareUrl);
    }
    
    // Make wishlist public temporarily
    wishlist.settings.public = true;
    saveWishlist(wishlist);
    
    showWishlistNotification('Share link copied to clipboard!', 'success');
}

/**
 * Export wishlist
 */
function exportWishlist() {
    const wishlist = getWishlist();
    
    if (wishlist.items.length === 0) {
        showWishlistNotification('Cannot export empty wishlist', 'error');
        return;
    }
    
    const exportData = {
        ...wishlist,
        exportDate: new Date().toISOString(),
        exportFormat: 'bxv_wishlist_v2'
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wishlist_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showWishlistNotification('Wishlist exported successfully', 'success');
}

/**
 * Export specific category
 * @param {string} category - Category name
 */
function exportCategory(category) {
    const wishlist = getWishlist();
    const categoryItems = wishlist.items.filter(item => item.category === category);
    
    if (categoryItems.length === 0) {
        showWishlistNotification(`No items in category "${category}"`, 'error');
        return;
    }
    
    const exportData = {
        category: category,
        items: categoryItems,
        exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wishlist_${category}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showWishlistNotification(`"${category}" category exported`, 'success');
}

// ==================== RECENTLY VIEWED ====================

/**
 * Add product to recently viewed
 * @param {Object} product - Product object
 */
function addToRecentlyViewed(product) {
    const recentlyViewed = JSON.parse(
        localStorage.getItem(WISHLIST_CONFIG.RECENTLY_VIEWED_KEY) || '[]'
    );
    
    // Remove if already exists
    const existingIndex = recentlyViewed.findIndex(item => item.id === product.id);
    if (existingIndex !== -1) {
        recentlyViewed.splice(existingIndex, 1);
    }
    
    // Add to beginning
    recentlyViewed.unshift({
        id: product.id,
        name: product.name,
        image: product.image,
        price: product.price,
        url: product.url || window.location.href,
        viewedDate: new Date().toISOString()
    });
    
    // Keep only last 10 items
    if (recentlyViewed.length > 10) {
        recentlyViewed.length = 10;
    }
    
    localStorage.setItem(WISHLIST_CONFIG.RECENTLY_VIEWED_KEY, JSON.stringify(recentlyViewed));
    loadRecentlyViewed();
}

/**
 * Load recently viewed items
 */
function loadRecentlyViewed() {
    const container = document.getElementById('recentlyViewedContainer');
    if (!container) return;
    
    const recentlyViewed = JSON.parse(
        localStorage.getItem(WISHLIST_CONFIG.RECENTLY_VIEWED_KEY) || '[]'
    );
    
    if (recentlyViewed.length === 0) {
        container.innerHTML = `
            <div class="empty-recent">
                <i class="fas fa-clock"></i>
                <p>No recently viewed items</p>
            </div>
        `;
        return;
    }
    
    let html = '<div class="recent-items">';
    
    recentlyViewed.slice(0, 5).forEach(item => {
        html += `
            <div class="recent-item" onclick="window.location.href='${item.url}'">
                <img src="${item.image || 'https://via.placeholder.com/60'}" 
                     alt="${item.name}"
                     onerror="this.src='https://via.placeholder.com/60'">
                <div class="recent-details">
                    <h6>${item.name.substring(0, 30)}${item.name.length > 30 ? '...' : ''}</h6>
                    <div class="recent-price">${formatCurrency(item.price)}</div>
                </div>
                <button onclick="event.stopPropagation(); addToWishlist(${JSON.stringify(item).replace(/"/g, '&quot;')})" 
                        class="btn btn-sm btn-outline">
                    <i class="fas fa-heart"></i>
                </button>
            </div>
        `;
    });
    
    html += '</div>';
    
    if (recentlyViewed.length > 5) {
        html += `
            <div class="recent-more">
                <button onclick="viewAllRecentlyViewed()" class="btn btn-sm btn-link">
                    View all ${recentlyViewed.length} items →
                </button>
            </div>
        `;
    }
    
    container.innerHTML = html;
}

// ==================== PRICE ALERTS ====================

/**
 * Check for price changes
 */
function checkPriceAlerts() {
    const wishlist = getWishlist();
    
    wishlist.items.forEach(item => {
        const daysSinceCheck = Math.floor(
            (new Date() - new Date(item.metadata.lastPriceCheck)) / (1000 * 60 * 60 * 24)
        );
        
        // Check price daily
        if (daysSinceCheck >= 1) {
            checkItemPrice(item);
        }
    });
}

/**
 * Check price for specific item
 * @param {Object} item - Wishlist item
 */
async function checkItemPrice(item) {
    try {
        // In a real app, you would fetch current price from API
        // For demo, we'll simulate price check
        const currentPrice = await simulatePriceCheck(item);
        
        if (currentPrice !== null && currentPrice !== item.price) {
            const change = ((currentPrice - item.price) / item.price) * 100;
            
            // Update item price
            updateWishlistItem(item.id, {
                price: currentPrice,
                originalPrice: item.price
            });
            
            // Show alert for significant changes
            if (Math.abs(change) >= WISHLIST_CONFIG.PRICE_ALERT_THRESHOLD * 100) {
                showPriceAlert(item, change, currentPrice);
            }
            
            // Update last check time
            updateWishlistItem(item.id, {
                'metadata.lastPriceCheck': new Date().toISOString()
            });
        }
    } catch (error) {
        console.error('Price check failed:', error);
    }
}

/**
 * Simulate price check (replace with real API call)
 * @param {Object} item - Wishlist item
 */
async function simulatePriceCheck(item) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Simulate price change (10% chance)
    if (Math.random() < 0.1) {
        const change = (Math.random() - 0.5) * 0.3; // ±15%
        return Math.round(item.price * (1 + change) * 100) / 100;
    }
    
    return item.price;
}

/**
 * Show price alert
 * @param {Object} item - Wishlist item
 * @param {number} change - Price change percentage
 * @param {number} newPrice - New price
 */
function showPriceAlert(item, change, newPrice) {
    const message = `Price ${change > 0 ? 'increased' : 'dropped'} by ${Math.abs(change).toFixed(1)}% for "${item.name}"`;
    
    showWishlistNotification(message, change < 0 ? 'success' : 'warning');
    
    // Create notification in system
    if (typeof createNotification === 'function') {
        createNotification({
            title: `Price ${change > 0 ? 'Increase' : 'Drop'} Alert`,
            message: `${item.name} is now ${formatCurrency(newPrice)} (${change > 0 ? '+' : ''}${change.toFixed(1)}%)`,
            type: change < 0 ? 'success' : 'warning',
            icon: change < 0 ? 'fas fa-arrow-down' : 'fas fa-arrow-up',
            action: {
                label: 'View Item',
                callback: () => window.open(item.url, '_blank')
            }
        });
    }
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Calculate wishlist total
 */
function calculateWishlistTotal() {
    const wishlist = getWishlist();
    return wishlist.items.reduce((total, item) => {
        return total + (item.price || 0) * (item.quantity || 1);
    }, 0);
}

/**
 * Calculate price change
 * @param {Object} item - Wishlist item
 */
function calculatePriceChange(item) {
    if (!item.originalPrice || item.originalPrice === item.price) {
        return null;
    }
    
    const change = ((item.price - item.originalPrice) / item.originalPrice) * 100;
    
    return {
        percentage: Math.abs(change).toFixed(1),
        type: change > 0 ? 'increase' : 'decrease'
    };
}

/**
 * Group items by category
 * @param {Array} items - Wishlist items
 */
function groupItemsByCategory(items) {
    const grouped = {};
    
    items.forEach(item => {
        const category = item.category || WISHLIST_CONFIG.DEFAULT_CATEGORY;
        if (!grouped[category]) {
            grouped[category] = [];
        }
        grouped[category].push(item);
    });
    
    return grouped;
}

/**
 * Format currency
 * @param {number} amount - Amount to format
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(amount || 0);
}

/**
 * Format date
 * @param {string} dateString - ISO date string
 * @param {boolean} relative - Show relative time
 */
function formatDate(dateString, relative = false) {
    if (!dateString) return 'Unknown';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    
    if (relative && diffMs < 24 * 60 * 60 * 1000) {
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        if (diffHours < 1) {
            const diffMinutes = Math.floor(diffMs / (1000 * 60));
            return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
        }
        return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    }
    
    return date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

/**
 * Show wishlist notification
 * @param {string} message - Notification message
 * @param {string} type - Notification type
 */
function showWishlistNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `wishlist-notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : 
                           type === 'error' ? 'exclamation-circle' : 
                           type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 3000);
}

/**
 * Copy text to clipboard
 * @param {string} text - Text to copy
 */
function copyToClipboard(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
}

/**
 * Generate unique ID
 */
function generateId() {
    return 'item_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/**
 * Log wishlist activity
 * @param {string} action - Activity action
 * @param {Object} data - Activity data
 */
function logWishlistActivity(action, data) {
    const activity = {
        action,
        data,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent
    };
    
    console.log('Wishlist Activity:', activity);
    
    // You could send this to analytics service
    // Example: sendToAnalytics('wishlist_activity', activity);
}

/**
 * Sync wishlist with server/backup
 */
async function syncWishlist() {
    const wishlist = getWishlist();
    
    if (!wishlist.settings.autoSync) return;
    
    try {
        // In a real app, you would sync with backend
        // Example: await api.syncWishlist(wishlist);
        console.log('Wishlist synced successfully');
    } catch (error) {
        console.error('Wishlist sync failed:', error);
    }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Auto-save for inputs
    let saveTimeout;
    document.addEventListener('input', (e) => {
        if (e.target.matches('.qty-input, .item-notes input, .item-notes textarea')) {
            clearTimeout(saveTimeout);
            saveTimeout = setTimeout(updateWishlistUI, WISHLIST_CONFIG.AUTO_SAVE_DELAY);
        }
    });
    
    // Update UI on storage changes
    window.addEventListener('storage', (e) => {
        if (e.key === WISHLIST_CONFIG.STORAGE_KEY) {
            updateWishlistUI();
        }
    });
    
    // Sync interval
    if (WISHLIST_CONFIG.SYNC_INTERVAL > 0) {
        setInterval(syncWishlist, WISHLIST_CONFIG.SYNC_INTERVAL);
    }
}

// ==================== EXPORT FUNCTIONS ====================

// Make functions globally available
window.addToWishlist = addToWishlist;
window.removeFromWishlist = removeFromWishlist;
window.toggleWishlistItem = toggleWishlistItem;
window.isInWishlist = isInWishlist;
window.getWishlist = getWishlist;
window.clearWishlist = clearWishlist;
window.updateWishlistUI = loadWishlistUI;

// Initialize on load
console.log('✅ Wishlist.js loaded successfully!');