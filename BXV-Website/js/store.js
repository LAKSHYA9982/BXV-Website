/* ============================================
   BXV WEBSITE - STORE SYSTEM
   File: store.js
   Version: 2.0 | Complete E-commerce Store
   ============================================ */

// ===== STORE CONFIGURATION =====
const STORE_CONFIG = {
    currency: '₹',
    taxRate: 0.18, // 18% GST
    shippingCost: 50,
    freeShippingThreshold: 500,
    itemsPerPage: 12,
    enableWishlist: true,
    enableReviews: true,
    enableQuickView: true,
    enableStockNotification: true
};

// ===== PRODUCTS DATABASE =====
const PRODUCTS_DATABASE = [
    {
        id: 1,
        name: 'Discord Nitro 1 Month',
        category: 'discord',
        subcategory: 'nitro',
        price: 299,
        originalPrice: 399,
        description: 'Get Discord Nitro for 1 month with all premium features',
        features: ['HD Video', 'Bigger Uploads', 'Custom Emoji', 'Server Boost'],
        stock: 50,
        sku: 'DISC-NITRO-1M',
        rating: 4.8,
        reviews: 128,
        tags: ['discord', 'nitro', 'premium', 'gaming'],
        image: '💎',
        status: 'hot',
        added: '2024-01-15'
    },
    {
        id: 2,
        name: 'Discord Server Boost',
        category: 'discord',
        subcategory: 'boost',
        price: 199,
        originalPrice: 249,
        description: 'Boost your Discord server for better audio quality and more emoji slots',
        features: ['Better Audio', 'More Emoji', 'Custom URL', 'Server Banner'],
        stock: 100,
        sku: 'DISC-BOOST-1',
        rating: 4.5,
        reviews: 89,
        tags: ['discord', 'boost', 'server', 'audio'],
        image: '🚀',
        status: 'sale',
        added: '2024-01-20'
    },
    {
        id: 3,
        name: 'Premium Discord Bot',
        category: 'discord',
        subcategory: 'bots',
        price: 599,
        originalPrice: 799,
        description: 'Fully customizable Discord bot with moderation, music, and leveling features',
        features: ['Moderation', 'Music Player', 'Level System', 'Custom Commands'],
        stock: 25,
        sku: 'DISC-BOT-PREM',
        rating: 4.9,
        reviews: 45,
        tags: ['discord', 'bot', 'automation', 'moderation'],
        image: '🤖',
        status: 'new',
        added: '2024-02-01'
    },
    {
        id: 4,
        name: 'Digital Marketing Tool',
        category: 'tools',
        subcategory: 'marketing',
        price: 899,
        originalPrice: 1299,
        description: 'Complete digital marketing suite for social media management',
        features: ['Auto Posting', 'Analytics', 'Scheduling', 'Multiple Platforms'],
        stock: 30,
        sku: 'DIGI-MARKET-PRO',
        rating: 4.7,
        reviews: 67,
        tags: ['marketing', 'social', 'automation', 'business'],
        image: '📈',
        status: 'trending',
        added: '2024-01-25'
    },
    {
        id: 5,
        name: 'SEO Optimization Tool',
        category: 'tools',
        subcategory: 'seo',
        price: 749,
        originalPrice: 999,
        description: 'Advanced SEO tool for keyword research and website optimization',
        features: ['Keyword Research', 'Rank Tracking', 'Backlink Analysis', 'Site Audit'],
        stock: 40,
        sku: 'SEO-TOOL-PRO',
        rating: 4.6,
        reviews: 56,
        tags: ['seo', 'keywords', 'optimization', 'analytics'],
        image: '🔍',
        status: 'hot',
        added: '2024-01-28'
    },
    {
        id: 6,
        name: 'Video Editing Software',
        category: 'tools',
        subcategory: 'creative',
        price: 1299,
        originalPrice: 1999,
        description: 'Professional video editing software with effects and transitions',
        features: ['4K Editing', 'Effects Library', 'Color Grading', 'Audio Editing'],
        stock: 20,
        sku: 'VID-EDIT-PRO',
        rating: 4.9,
        reviews: 34,
        tags: ['video', 'editing', 'creative', '4k'],
        image: '🎬',
        status: 'premium',
        added: '2024-02-05'
    },
    {
        id: 7,
        name: 'Discord Custom Emoji Pack',
        category: 'discord',
        subcategory: 'emoji',
        price: 149,
        originalPrice: 199,
        description: 'Pack of 50 custom Discord emojis for your server',
        features: ['50 Emojis', 'HD Quality', 'Multiple Themes', 'Animated'],
        stock: 150,
        sku: 'EMOJI-PACK-50',
        rating: 4.4,
        reviews: 92,
        tags: ['discord', 'emoji', 'custom', 'fun'],
        image: '😄',
        status: 'sale',
        added: '2024-01-30'
    },
    {
        id: 8,
        name: 'Social Media Manager',
        category: 'tools',
        subcategory: 'social',
        price: 499,
        originalPrice: 699,
        description: 'Manage all your social media accounts from one dashboard',
        features: ['Multi-platform', 'Auto Publishing', 'Engagement Tools', 'Reports'],
        stock: 60,
        sku: 'SOCIAL-MANAGER',
        rating: 4.5,
        reviews: 78,
        tags: ['social', 'media', 'management', 'automation'],
        image: '📱',
        status: 'new',
        added: '2024-02-10'
    },
    {
        id: 9,
        name: 'Discord Theme Pack',
        category: 'discord',
        subcategory: 'themes',
        price: 99,
        originalPrice: 149,
        description: 'Beautiful Discord themes to customize your client',
        features: ['10 Themes', 'Dark/Light Mode', 'Custom CSS', 'Easy Install'],
        stock: 200,
        sku: 'THEME-PACK-10',
        rating: 4.3,
        reviews: 112,
        tags: ['discord', 'theme', 'customization', 'ui'],
        image: '🎨',
        status: 'popular',
        added: '2024-01-22'
    },
    {
        id: 10,
        name: 'Email Marketing Tool',
        category: 'tools',
        subcategory: 'email',
        price: 699,
        originalPrice: 899,
        description: 'Create and send professional email campaigns',
        features: ['Template Library', 'Email Automation', 'Analytics', 'List Management'],
        stock: 35,
        sku: 'EMAIL-MARKETING',
        rating: 4.7,
        reviews: 43,
        tags: ['email', 'marketing', 'automation', 'campaign'],
        image: '✉️',
        status: 'trending',
        added: '2024-02-03'
    },
    {
        id: 11,
        name: 'Discord Music Bot Hosting',
        category: 'discord',
        subcategory: 'hosting',
        price: 399,
        originalPrice: 499,
        description: '24/7 hosting for your Discord music bot',
        features: ['99.9% Uptime', 'High Quality Audio', 'Multiple Bots', '24/7 Support'],
        stock: 15,
        sku: 'MUSIC-HOSTING',
        rating: 4.8,
        reviews: 28,
        tags: ['discord', 'music', 'hosting', 'bot'],
        image: '🎵',
        status: 'premium',
        added: '2024-02-08'
    },
    {
        id: 12,
        name: 'Graphic Design Tool',
        category: 'tools',
        subcategory: 'design',
        price: 799,
        originalPrice: 1199,
        description: 'Professional graphic design software for banners, logos and more',
        features: ['Template Library', 'AI Tools', 'Export Options', 'Collaboration'],
        stock: 45,
        sku: 'DESIGN-PRO',
        rating: 4.6,
        reviews: 61,
        tags: ['design', 'graphic', 'creative', 'ai'],
        image: '🎨',
        status: 'new',
        added: '2024-02-12'
    }
];

// ===== STORE MANAGEMENT CLASS =====
class StoreManager {
    constructor() {
        this.products = PRODUCTS_DATABASE;
        this.cart = this.loadCart();
        this.wishlist = this.loadWishlist();
        this.filteredProducts = [...this.products];
        this.currentPage = 1;
        this.currentCategory = 'all';
        this.currentSort = 'default';
        this.searchQuery = '';
        this.init();
    }

    init() {
        this.renderProducts();
        this.setupFilters();
        this.updateCartBadge();
        this.updateWishlistBadge();
        this.setupEventListeners();
    }

    // ===== CART MANAGEMENT =====
    loadCart() {
        try {
            const cartData = localStorage.getItem('bxv_cart');
            return cartData ? JSON.parse(cartData) : [];
        } catch (error) {
            console.error('Error loading cart:', error);
            return [];
        }
    }

    saveCart() {
        try {
            localStorage.setItem('bxv_cart', JSON.stringify(this.cart));
            this.updateCartBadge();
        } catch (error) {
            console.error('Error saving cart:', error);
        }
    }

    addToCart(productId, quantity = 1) {
        const product = this.products.find(p => p.id === productId);
        
        if (!product) {
            this.showToast('Product not found!', 'error');
            return false;
        }

        if (product.stock <= 0) {
            this.showToast('Product is out of stock!', 'error');
            return false;
        }

        // Check if already in cart
        const existingItem = this.cart.find(item => item.id === productId);
        
        if (existingItem) {
            if (existingItem.quantity + quantity > product.stock) {
                this.showToast(`Only ${product.stock} items available in stock!`, 'warning');
                return false;
            }
            existingItem.quantity += quantity;
        } else {
            this.cart.push({
                ...product,
                quantity: quantity,
                addedAt: new Date().toISOString()
            });
        }

        this.saveCart();
        this.showToast(`${product.name} added to cart!`, 'success');
        return true;
    }

    removeFromCart(productId) {
        const index = this.cart.findIndex(item => item.id === productId);
        
        if (index !== -1) {
            this.cart.splice(index, 1);
            this.saveCart();
            this.showToast('Item removed from cart', 'info');
            return true;
        }
        
        return false;
    }

    updateCartQuantity(productId, quantity) {
        const item = this.cart.find(item => item.id === productId);
        const product = this.products.find(p => p.id === productId);
        
        if (!item || !product) return false;
        
        if (quantity <= 0) {
            return this.removeFromCart(productId);
        }
        
        if (quantity > product.stock) {
            this.showToast(`Only ${product.stock} items available!`, 'warning');
            return false;
        }
        
        item.quantity = quantity;
        this.saveCart();
        return true;
    }

    clearCart() {
        this.cart = [];
        this.saveCart();
        this.showToast('Cart cleared successfully', 'info');
    }

    getCartTotal() {
        return this.cart.reduce((total, item) => {
            return total + (item.price * item.quantity);
        }, 0);
    }

    getCartCount() {
        return this.cart.reduce((count, item) => count + item.quantity, 0);
    }

    updateCartBadge() {
        const cartBadge = document.getElementById('cartBadge');
        const cartCount = this.getCartCount();
        
        if (cartBadge) {
            cartBadge.textContent = cartCount;
            cartBadge.style.display = cartCount > 0 ? 'flex' : 'none';
        }
    }

    // ===== WISHLIST MANAGEMENT =====
    loadWishlist() {
        try {
            const wishlistData = localStorage.getItem('bxv_wishlist');
            return wishlistData ? JSON.parse(wishlistData) : [];
        } catch (error) {
            console.error('Error loading wishlist:', error);
            return [];
        }
    }

    saveWishlist() {
        try {
            localStorage.setItem('bxv_wishlist', JSON.stringify(this.wishlist));
            this.updateWishlistBadge();
        } catch (error) {
            console.error('Error saving wishlist:', error);
        }
    }

    toggleWishlist(productId) {
        const product = this.products.find(p => p.id === productId);
        
        if (!product) return false;

        const index = this.wishlist.findIndex(id => id === productId);
        
        if (index === -1) {
            // Add to wishlist
            this.wishlist.push(productId);
            this.saveWishlist();
            this.showToast(`${product.name} added to wishlist!`, 'success');
            return true;
        } else {
            // Remove from wishlist
            this.wishlist.splice(index, 1);
            this.saveWishlist();
            this.showToast(`${product.name} removed from wishlist`, 'info');
            return false;
        }
    }

    isInWishlist(productId) {
        return this.wishlist.includes(productId);
    }

    updateWishlistBadge() {
        const wishlistBadge = document.getElementById('wishlistBadge');
        
        if (wishlistBadge) {
            wishlistBadge.textContent = this.wishlist.length;
            wishlistBadge.style.display = this.wishlist.length > 0 ? 'flex' : 'none';
        }
    }

    // ===== PRODUCT RENDERING =====
    renderProducts(products = this.filteredProducts) {
        const container = document.getElementById('storeGrid') || document.getElementById('productsGrid');
        if (!container) return;

        // Clear existing products
        container.innerHTML = '';

        // Check if no products found
        if (products.length === 0) {
            container.innerHTML = `
                <div class="no-products">
                    <div class="no-products-icon">
                        <i class="fas fa-search"></i>
                    </div>
                    <h3>No products found</h3>
                    <p>Try changing your search or filter criteria</p>
                    <button onclick="store.resetFilters()" class="btn btn-primary">
                        <i class="fas fa-redo"></i> Reset Filters
                    </button>
                </div>
            `;
            return;
        }

        // Render products
        products.forEach(product => {
            const productElement = this.createProductCard(product);
            container.appendChild(productElement);
        });

        // Update product count
        this.updateProductCount();
    }

    createProductCard(product) {
        const isInWishlist = this.isInWishlist(product.id);
        const discount = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
        const isInCart = this.cart.some(item => item.id === product.id);
        
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <div class="stock-badge ${product.stock > 20 ? 'stock-in' : product.stock > 0 ? 'stock-limited' : 'stock-out'}">
                ${product.stock > 20 ? 'In Stock' : product.stock > 0 ? 'Low Stock' : 'Out of Stock'}
            </div>
            
            ${product.status ? `<div class="status-badge status-${product.status}">${product.status.toUpperCase()}</div>` : ''}
            
            ${discount > 0 ? `<div class="discount-badge">${discount}% OFF</div>` : ''}
            
            <div class="product-image">
                ${product.image}
            </div>
            
            <div class="product-category">${product.category.toUpperCase()}</div>
            
            <h3>${product.name}</h3>
            
            <div class="product-description">${product.description}</div>
            
            <div class="product-rating">
                <div class="stars">
                    ${this.generateStars(product.rating)}
                </div>
                <span class="rating-text">(${product.reviews})</span>
            </div>
            
            <div class="product-price">
                ${STORE_CONFIG.currency}${product.price}
                ${product.originalPrice > product.price ? 
                    `<span class="original-price">${STORE_CONFIG.currency}${product.originalPrice}</span>` : ''}
            </div>
            
            <div class="product-stock">
                <i class="fas fa-box"></i> 
                <span>${product.stock > 0 ? `${product.stock} available` : 'Out of stock'}</span>
            </div>
            
            <div class="product-actions">
                ${product.stock > 0 ? `
                    <button class="product-action-btn ${isInCart ? 'in-cart' : ''}" 
                            onclick="store.addToCart(${product.id})">
                        <i class="fas ${isInCart ? 'fa-check' : 'fa-shopping-cart'}"></i>
                        ${isInCart ? 'In Cart' : 'Add to Cart'}
                    </button>
                    <button class="product-action-btn buy-now" 
                            onclick="store.buyNow(${product.id})">
                        <i class="fas fa-bolt"></i> Buy Now
                    </button>
                ` : `
                    <button class="product-action-btn" disabled>
                        <i class="fas fa-times"></i> Out of Stock
                    </button>
                    <button class="product-action-btn notify" 
                            onclick="store.notifyMe(${product.id})">
                        <i class="fas fa-bell"></i> Notify Me
                    </button>
                `}
                
                ${STORE_CONFIG.enableWishlist ? `
                    <button class="product-action-btn wishlist ${isInWishlist ? 'active' : ''}" 
                            onclick="store.toggleWishlist(${product.id})">
                        <i class="fas fa-heart${isInWishlist ? '' : '-o'}"></i>
                    </button>
                ` : ''}
                
                ${STORE_CONFIG.enableQuickView ? `
                    <button class="product-action-btn quick-view" 
                            onclick="store.quickView(${product.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                ` : ''}
            </div>
        `;

        return card;
    }

    generateStars(rating) {
        let stars = '';
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        
        for (let i = 1; i <= 5; i++) {
            if (i <= fullStars) {
                stars += '<i class="fas fa-star"></i>';
            } else if (i === fullStars + 1 && hasHalfStar) {
                stars += '<i class="fas fa-star-half-alt"></i>';
            } else {
                stars += '<i class="far fa-star"></i>';
            }
        }
        
        return stars;
    }

    updateProductCount() {
        const countElement = document.getElementById('productCount');
        if (countElement) {
            countElement.textContent = this.filteredProducts.length;
        }
    }

    // ===== FILTERS & SEARCH =====
    setupFilters() {
        this.setupSearch();
        this.setupCategoryFilter();
        this.setupSortFilter();
        this.setupPriceFilter();
    }

    setupSearch() {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value.toLowerCase();
                this.applyFilters();
            });
        }
    }

    setupCategoryFilter() {
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', (e) => {
                this.currentCategory = e.target.value;
                this.applyFilters();
            });
        }
    }

    setupSortFilter() {
        const sortFilter = document.getElementById('sortFilter');
        if (sortFilter) {
            sortFilter.addEventListener('change', (e) => {
                this.currentSort = e.target.value;
                this.sortProducts();
            });
        }
    }

    setupPriceFilter() {
        const priceRange = document.getElementById('priceRange');
        const priceValue = document.getElementById('priceValue');
        
        if (priceRange && priceValue) {
            priceRange.addEventListener('input', (e) => {
                const value = e.target.value;
                priceValue.textContent = `${STORE_CONFIG.currency}${value}`;
                this.applyFilters();
            });
        }
    }

    applyFilters() {
        let filtered = [...this.products];

        // Apply search filter
        if (this.searchQuery) {
            filtered = filtered.filter(product => 
                product.name.toLowerCase().includes(this.searchQuery) ||
                product.description.toLowerCase().includes(this.searchQuery) ||
                product.tags.some(tag => tag.toLowerCase().includes(this.searchQuery)) ||
                product.category.toLowerCase().includes(this.searchQuery)
            );
        }

        // Apply category filter
        if (this.currentCategory && this.currentCategory !== 'all') {
            filtered = filtered.filter(product => 
                product.category === this.currentCategory
            );
        }

        // Apply price filter
        const priceRange = document.getElementById('priceRange');
        if (priceRange) {
            const maxPrice = parseInt(priceRange.value);
            filtered = filtered.filter(product => product.price <= maxPrice);
        }

        // Apply stock filter
        const stockFilter = document.getElementById('stockFilter');
        if (stockFilter && stockFilter.value !== 'all') {
            if (stockFilter.value === 'in-stock') {
                filtered = filtered.filter(product => product.stock > 0);
            } else if (stockFilter.value === 'out-of-stock') {
                filtered = filtered.filter(product => product.stock <= 0);
            }
        }

        // Apply status filter
        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter && statusFilter.value !== 'all') {
            filtered = filtered.filter(product => product.status === statusFilter.value);
        }

        this.filteredProducts = filtered;
        this.sortProducts();
        this.renderProducts();
    }

    sortProducts() {
        switch (this.currentSort) {
            case 'price-low':
                this.filteredProducts.sort((a, b) => a.price - b.price);
                break;
            case 'price-high':
                this.filteredProducts.sort((a, b) => b.price - a.price);
                break;
            case 'name-asc':
                this.filteredProducts.sort((a, b) => a.name.localeCompare(b.name));
                break;
            case 'name-desc':
                this.filteredProducts.sort((a, b) => b.name.localeCompare(a.name));
                break;
            case 'rating':
                this.filteredProducts.sort((a, b) => b.rating - a.rating);
                break;
            case 'newest':
                this.filteredProducts.sort((a, b) => new Date(b.added) - new Date(a.added));
                break;
            case 'popular':
                this.filteredProducts.sort((a, b) => b.reviews - a.reviews);
                break;
            default:
                // Default sorting (by ID or as they come)
                break;
        }
    }

    resetFilters() {
        this.searchQuery = '';
        this.currentCategory = 'all';
        this.currentSort = 'default';
        
        const searchInput = document.getElementById('searchInput');
        const categoryFilter = document.getElementById('categoryFilter');
        const sortFilter = document.getElementById('sortFilter');
        const priceRange = document.getElementById('priceRange');
        const priceValue = document.getElementById('priceValue');
        const stockFilter = document.getElementById('stockFilter');
        const statusFilter = document.getElementById('statusFilter');
        
        if (searchInput) searchInput.value = '';
        if (categoryFilter) categoryFilter.value = 'all';
        if (sortFilter) sortFilter.value = 'default';
        if (priceRange) {
            priceRange.value = Math.max(...this.products.map(p => p.price));
            if (priceValue) priceValue.textContent = `${STORE_CONFIG.currency}${priceRange.value}`;
        }
        if (stockFilter) stockFilter.value = 'all';
        if (statusFilter) statusFilter.value = 'all';
        
        this.filteredProducts = [...this.products];
        this.renderProducts();
        this.showToast('Filters reset successfully', 'info');
    }

    // ===== PRODUCT ACTIONS =====
    buyNow(productId) {
        const success = this.addToCart(productId);
        if (success) {
            // Redirect to checkout
            setTimeout(() => {
                window.location.href = 'cart.html?checkout=true';
            }, 500);
        }
    }

    quickView(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3 class="modal-title">${product.name}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="quick-view-content">
                        <div class="quick-view-image">
                            ${product.image}
                        </div>
                        <div class="quick-view-details">
                            <div class="product-category">${product.category.toUpperCase()}</div>
                            <h2>${product.name}</h2>
                            <div class="product-price">
                                ${STORE_CONFIG.currency}${product.price}
                                ${product.originalPrice > product.price ? 
                                    `<span class="original-price">${STORE_CONFIG.currency}${product.originalPrice}</span>` : ''}
                            </div>
                            <div class="product-rating">
                                <div class="stars">
                                    ${this.generateStars(product.rating)}
                                </div>
                                <span class="rating-text">${product.rating} (${product.reviews} reviews)</span>
                            </div>
                            <div class="product-description-full">
                                ${product.description}
                            </div>
                            <div class="product-features">
                                <h4>Features:</h4>
                                <ul>
                                    ${product.features.map(feature => `<li><i class="fas fa-check"></i> ${feature}</li>`).join('')}
                                </ul>
                            </div>
                            <div class="product-meta">
                                <div class="meta-item">
                                    <i class="fas fa-box"></i>
                                    <span>SKU: ${product.sku}</span>
                                </div>
                                <div class="meta-item">
                                    <i class="fas fa-layer-group"></i>
                                    <span>Stock: ${product.stock}</span>
                                </div>
                                <div class="meta-item">
                                    <i class="fas fa-calendar"></i>
                                    <span>Added: ${new Date(product.added).toLocaleDateString()}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Close
                    </button>
                    ${product.stock > 0 ? `
                        <button class="btn btn-primary" onclick="store.addToCart(${product.id}); this.closest('.modal').remove()">
                            <i class="fas fa-shopping-cart"></i> Add to Cart
                        </button>
                        <button class="btn btn-success" onclick="store.buyNow(${product.id}); this.closest('.modal').remove()">
                            <i class="fas fa-bolt"></i> Buy Now
                        </button>
                    ` : `
                        <button class="btn btn-primary" disabled>
                            <i class="fas fa-times"></i> Out of Stock
                        </button>
                    `}
                    ${STORE_CONFIG.enableWishlist ? `
                        <button class="btn btn-outline ${this.isInWishlist(product.id) ? 'active' : ''}" 
                                onclick="store.toggleWishlist(${product.id}); this.classList.toggle('active')">
                            <i class="fas fa-heart${this.isInWishlist(product.id) ? '' : '-o'}"></i>
                            ${this.isInWishlist(product.id) ? 'Remove Wishlist' : 'Add to Wishlist'}
                        </button>
                    ` : ''}
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        // Close modal on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                document.body.style.overflow = '';
            }
        });
    }

    notifyMe(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const email = prompt(`Enter your email to get notified when "${product.name}" is back in stock:`);
        
        if (email) {
            // In a real app, you would save this to a database
            this.showToast(`You'll be notified at ${email} when this product is back in stock!`, 'success');
        }
    }

    // ===== UTILITY FUNCTIONS =====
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

    setupEventListeners() {
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + F to focus search
            if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
                e.preventDefault();
                const searchInput = document.getElementById('searchInput');
                if (searchInput) searchInput.focus();
            }
            
            // Esc to close modals
            if (e.key === 'Escape') {
                const modal = document.querySelector('.modal.show');
                if (modal) modal.remove();
            }
        });
    }

    // ===== EXPORT/IMPORT =====
    exportCart() {
        const cartData = JSON.stringify(this.cart, null, 2);
        const blob = new Blob([cartData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `bxv-cart-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Cart exported successfully!', 'success');
    }

    importCart() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const importedCart = JSON.parse(event.target.result);
                    if (Array.isArray(importedCart)) {
                        this.cart = importedCart;
                        this.saveCart();
                        this.showToast('Cart imported successfully!', 'success');
                        
                        // Refresh if on cart page
                        if (window.location.pathname.includes('cart.html')) {
                            window.location.reload();
                        }
                    } else {
                        throw new Error('Invalid cart format');
                    }
                } catch (error) {
                    this.showToast('Error importing cart. Invalid file format.', 'error');
                }
            };
            reader.readAsText(file);
        };
        
        input.click();
    }

    // ===== GETTERS =====
    getProduct(productId) {
        return this.products.find(p => p.id === productId);
    }

    getProductsByCategory(category) {
        return this.products.filter(p => p.category === category);
    }

    getFeaturedProducts() {
        return this.products.filter(p => p.status === 'hot' || p.status === 'new' || p.status === 'trending').slice(0, 6);
    }

    getDiscountedProducts() {
        return this.products.filter(p => p.originalPrice > p.price).slice(0, 6);
    }

    getNewProducts() {
        return this.products.sort((a, b) => new Date(b.added) - new Date(a.added)).slice(0, 6);
    }

    // ===== STATISTICS =====
    getStoreStats() {
        return {
            totalProducts: this.products.length,
            totalCategories: [...new Set(this.products.map(p => p.category))].length,
            totalStock: this.products.reduce((sum, p) => sum + p.stock, 0),
            totalValue: this.products.reduce((sum, p) => sum + (p.price * p.stock), 0),
            averageRating: (this.products.reduce((sum, p) => sum + p.rating, 0) / this.products.length).toFixed(1),
            outOfStock: this.products.filter(p => p.stock <= 0).length
        };
    }
}

// ===== INITIALIZE STORE =====
const store = new StoreManager();

// ===== PUBLIC FUNCTIONS =====
window.store = store;

// For backward compatibility
function filterProducts() {
    store.applyFilters();
}

function addToCart(productId, quantity = 1) {
    return store.addToCart(productId, quantity);
}

function toggleWishlist(productId) {
    return store.toggleWishlist(productId);
}

// ===== PAGE-SPECIFIC INITIALIZATION =====
if (window.location.pathname.includes('store.html')) {
    document.addEventListener('DOMContentLoaded', function() {
        // Initialize category filter options
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            const categories = [...new Set(PRODUCTS_DATABASE.map(p => p.category))];
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category;
                option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
                categoryFilter.appendChild(option);
            });
        }

        // Initialize price range
        const priceRange = document.getElementById('priceRange');
        const priceValue = document.getElementById('priceValue');
        if (priceRange && priceValue) {
            const maxPrice = Math.max(...PRODUCTS_DATABASE.map(p => p.price));
            priceRange.max = Math.ceil(maxPrice / 100) * 100;
            priceRange.value = priceRange.max;
            priceValue.textContent = `${STORE_CONFIG.currency}${priceRange.value}`;
        }

        // Show store stats
        const stats = store.getStoreStats();
        const statsElement = document.getElementById('storeStats');
        if (statsElement) {
            statsElement.innerHTML = `
                <div class="store-stat">
                    <i class="fas fa-cube"></i>
                    <span>${stats.totalProducts} Products</span>
                </div>
                <div class="store-stat">
                    <i class="fas fa-tags"></i>
                    <span>${stats.totalCategories} Categories</span>
                </div>
                <div class="store-stat">
                    <i class="fas fa-star"></i>
                    <span>${stats.averageRating} Avg Rating</span>
                </div>
                <div class="store-stat">
                    <i class="fas fa-box-open"></i>
                    <span>${stats.totalStock} In Stock</span>
                </div>
            `;
        }
    });
}

// For debugging (remove in production)
console.log('Store.js loaded successfully');
console.log('Total products:', PRODUCTS_DATABASE.length);
console.log('Store stats:', store.getStoreStats());