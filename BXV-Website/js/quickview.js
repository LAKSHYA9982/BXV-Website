/**
 * BXV Website - Product Quick View System
 * Version: 2.0
 * Author: BXV Team
 */

// ==================== QUICKVIEW CONFIG ====================
const QUICKVIEW_CONFIG = {
    animationSpeed: 300,
    enableZoom: true,
    maxQuantity: 99,
    showStock: true,
    showSKU: true,
    showRatings: true,
    enableRelatedProducts: true,
    autoCloseOnAddToCart: false
};

// ==================== GLOBAL VARIABLES ====================
let currentProduct = null;
let currentImageIndex = 0;
let quantity = 1;
let zoomEnabled = false;
let quickviewInitialized = false;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    if (!quickviewInitialized) {
        initQuickViewSystem();
        quickviewInitialized = true;
    }
});

/**
 * Initialize the quick view system
 */
function initQuickViewSystem() {
    // Create quick view modal container if it doesn't exist
    if (!document.getElementById('quickViewModal')) {
        createQuickViewModal();
    }

    // Attach event listeners to all "Quick View" buttons
    attachQuickViewListeners();

    // Load configuration from localStorage
    loadQuickViewPreferences();

    // Initialize zoom if enabled
    if (QUICKVIEW_CONFIG.enableZoom) {
        initImageZoom();
    }

    console.log('QuickView System Initialized');
}

/**
 * Create the quick view modal structure
 */
function createQuickViewModal() {
    const modalHTML = `
        <div id="quickViewModal" class="quickview-modal">
            <div class="quickview-overlay" onclick="closeQuickView()"></div>
            <div class="quickview-container">
                <!-- Close Button -->
                <button class="quickview-close-btn" onclick="closeQuickView()">
                    <i class="fas fa-times"></i>
                </button>

                <!-- Loading Spinner -->
                <div class="quickview-loading">
                    <div class="loading-spinner"></div>
                    <p>Loading product details...</p>
                </div>

                <!-- Quick View Content -->
                <div class="quickview-content" style="display: none;">
                    <div class="quickview-left">
                        <!-- Product Images -->
                        <div class="quickview-image-main">
                            <img id="quickviewMainImage" src="" alt="Product Image">
                            <div class="image-zoom-lens"></div>
                            <div class="image-zoom-result"></div>
                            
                            <!-- Product Badges -->
                            <div class="product-badges" id="quickviewBadges"></div>
                            
                            <!-- Image Navigation -->
                            <button class="image-nav-btn prev-btn" onclick="prevImage()">
                                <i class="fas fa-chevron-left"></i>
                            </button>
                            <button class="image-nav-btn next-btn" onclick="nextImage()">
                                <i class="fas fa-chevron-right"></i>
                            </button>
                            
                            <!-- Zoom Controls -->
                            <div class="zoom-controls" style="display: ${QUICKVIEW_CONFIG.enableZoom ? 'flex' : 'none'}">
                                <button class="zoom-btn" onclick="zoomIn()" title="Zoom In">
                                    <i class="fas fa-search-plus"></i>
                                </button>
                                <button class="zoom-btn" onclick="zoomOut()" title="Zoom Out">
                                    <i class="fas fa-search-minus"></i>
                                </button>
                                <button class="zoom-btn" onclick="resetZoom()" title="Reset Zoom">
                                    <i class="fas fa-sync-alt"></i>
                                </button>
                            </div>
                        </div>

                        <!-- Thumbnail Images -->
                        <div class="quickview-thumbnails" id="quickviewThumbnails"></div>
                    </div>

                    <div class="quickview-right">
                        <!-- Product Header -->
                        <div class="quickview-header">
                            <div class="product-category" id="quickviewCategory"></div>
                            <h2 class="product-title" id="quickviewTitle"></h2>
                            <div class="product-meta">
                                <div class="product-sku" id="quickviewSKU" style="display: ${QUICKVIEW_CONFIG.showSKU ? 'flex' : 'none'}"></div>
                                <div class="product-stock" id="quickviewStock" style="display: ${QUICKVIEW_CONFIG.showStock ? 'flex' : 'none'}"></div>
                            </div>
                        </div>

                        <!-- Product Rating -->
                        <div class="quickview-rating" id="quickviewRating" style="display: ${QUICKVIEW_CONFIG.showRatings ? 'block' : 'none'}">
                            <div class="stars" id="quickviewStars"></div>
                            <span class="rating-count" id="quickviewRatingCount"></span>
                            <a href="#reviews" class="view-reviews" onclick="scrollToReviews()">View all reviews</a>
                        </div>

                        <!-- Product Price -->
                        <div class="quickview-price">
                            <span class="current-price" id="quickviewCurrentPrice"></span>
                            <span class="original-price" id="quickviewOriginalPrice"></span>
                            <span class="discount-badge" id="quickviewDiscount"></span>
                        </div>

                        <!-- Product Description -->
                        <div class="quickview-description">
                            <h3>Description</h3>
                            <div class="description-content" id="quickviewDescription"></div>
                        </div>

                        <!-- Product Variants (if any) -->
                        <div class="quickview-variants" id="quickviewVariants"></div>

                        <!-- Product Specifications -->
                        <div class="quickview-specs" id="quickviewSpecs"></div>

                        <!-- Quantity Selector -->
                        <div class="quickview-quantity">
                            <h3>Quantity</h3>
                            <div class="quantity-selector">
                                <button class="quantity-btn minus-btn" onclick="decreaseQuantity()">
                                    <i class="fas fa-minus"></i>
                                </button>
                                <input type="number" 
                                       id="quickviewQuantity" 
                                       class="quantity-input" 
                                       value="1" 
                                       min="1" 
                                       max="${QUICKVIEW_CONFIG.maxQuantity}"
                                       onchange="updateQuantity(this.value)">
                                <button class="quantity-btn plus-btn" onclick="increaseQuantity()">
                                    <i class="fas fa-plus"></i>
                                </button>
                                <div class="quantity-stock-info" id="quantityStockInfo"></div>
                            </div>
                        </div>

                        <!-- Action Buttons -->
                        <div class="quickview-actions">
                            <button class="btn btn-primary btn-add-to-cart" onclick="addToCartFromQuickView()">
                                <i class="fas fa-shopping-cart"></i>
                                <span>Add to Cart</span>
                                <span class="price-total" id="quickviewTotalPrice"></span>
                            </button>
                            
                            <button class="btn btn-secondary btn-buy-now" onclick="buyNowFromQuickView()">
                                <i class="fas fa-bolt"></i>
                                <span>Buy Now</span>
                            </button>
                            
                            <button class="btn btn-outline btn-wishlist" onclick="toggleWishlist()">
                                <i class="far fa-heart"></i>
                                <span>Add to Wishlist</span>
                            </button>
                        </div>

                        <!-- Additional Info -->
                        <div class="quickview-additional-info">
                            <div class="info-item">
                                <i class="fas fa-shipping-fast"></i>
                                <span>Free shipping on orders over $50</span>
                            </div>
                            <div class="info-item">
                                <i class="fas fa-shield-alt"></i>
                                <span>100% Secure Payment</span>
                            </div>
                            <div class="info-item">
                                <i class="fas fa-undo"></i>
                                <span>30-Day Return Policy</span>
                            </div>
                        </div>

                        <!-- Social Share -->
                        <div class="quickview-social">
                            <span>Share:</span>
                            <button class="social-btn" onclick="shareProduct('facebook')">
                                <i class="fab fa-facebook-f"></i>
                            </button>
                            <button class="social-btn" onclick="shareProduct('twitter')">
                                <i class="fab fa-twitter"></i>
                            </button>
                            <button class="social-btn" onclick="shareProduct('pinterest')">
                                <i class="fab fa-pinterest-p"></i>
                            </button>
                            <button class="social-btn" onclick="shareProduct('whatsapp')">
                                <i class="fab fa-whatsapp"></i>
                            </button>
                        </div>

                        <!-- Related Products -->
                        <div class="quickview-related" id="quickviewRelated" style="display: ${QUICKVIEW_CONFIG.enableRelatedProducts ? 'block' : 'none'}">
                            <h3>Related Products</h3>
                            <div class="related-products" id="relatedProductsGrid"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Initialize event listeners for modal
    initModalEvents();
}

// ==================== CORE FUNCTIONS ====================

/**
 * Open quick view for a product
 * @param {string|number} productId - Product ID or index
 * @param {Object} productData - Optional product data (if not provided, fetches from store)
 */
function openQuickView(productId, productData = null) {
    // Show loading spinner
    document.querySelector('.quickview-loading').style.display = 'flex';
    document.querySelector('.quickview-content').style.display = 'none';
    
    // Show modal
    document.getElementById('quickViewModal').classList.add('active');
    document.body.style.overflow = 'hidden';
    
    // Reset state
    currentImageIndex = 0;
    quantity = 1;
    
    // Get product data
    if (productData) {
        currentProduct = productData;
        displayProductData();
    } else {
        fetchProductData(productId);
    }
    
    // Update related products
    if (QUICKVIEW_CONFIG.enableRelatedProducts) {
        setTimeout(loadRelatedProducts, 100);
    }
    
    // Dispatch event
    document.dispatchEvent(new CustomEvent('quickViewOpened', { 
        detail: { productId: productId } 
    }));
    
    // Track analytics
    trackQuickViewEvent('open', productId);
}

/**
 * Fetch product data from store
 * @param {string|number} productId - Product ID or index
 */
function fetchProductData(productId) {
    // Try to get product from store.js data
    let product = null;
    
    // Method 1: Check if store.js data is available
    if (typeof window.data !== 'undefined' && Array.isArray(window.data)) {
        product = window.data.find(p => 
            p.id == productId || 
            p.name.toLowerCase().includes(productId.toString().toLowerCase())
        );
    }
    
    // Method 2: Check localStorage
    if (!product) {
        const products = JSON.parse(localStorage.getItem('bxv_products')) || [];
        product = products.find(p => 
            p.id == productId || 
            p.name.toLowerCase().includes(productId.toString().toLowerCase())
        );
    }
    
    // Method 3: Get by index if productId is a number
    if (!product && !isNaN(productId) && typeof window.data !== 'undefined') {
        const index = parseInt(productId);
        if (index >= 0 && index < window.data.length) {
            product = window.data[index];
        }
    }
    
    if (product) {
        currentProduct = product;
        displayProductData();
    } else {
        // Show error
        document.querySelector('.quickview-loading').innerHTML = `
            <div class="quickview-error">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Product not found</p>
                <button class="btn btn-secondary" onclick="closeQuickView()">Close</button>
            </div>
        `;
    }
}

/**
 * Display product data in quick view
 */
function displayProductData() {
    if (!currentProduct) return;
    
    // Hide loading, show content
    document.querySelector('.quickview-loading').style.display = 'none';
    document.querySelector('.quickview-content').style.display = 'flex';
    
    // Set basic info
    document.getElementById('quickviewTitle').textContent = currentProduct.name || 'Product Name';
    document.getElementById('quickviewCategory').textContent = currentProduct.category || 'Digital Product';
    document.getElementById('quickviewDescription').innerHTML = 
        currentProduct.description || '<p>No description available.</p>';
    
    // Set SKU
    if (QUICKVIEW_CONFIG.showSKU) {
        document.getElementById('quickviewSKU').innerHTML = `
            <i class="fas fa-barcode"></i>
            <span>SKU: ${currentProduct.sku || 'BXV-' + Math.floor(Math.random() * 10000)}</span>
        `;
    }
    
    // Set stock info
    if (QUICKVIEW_CONFIG.showStock) {
        const stock = currentProduct.stock || 10;
        const stockElement = document.getElementById('quickviewStock');
        stockElement.innerHTML = `
            <i class="fas fa-box"></i>
            <span>${stock > 0 ? 'In Stock' : 'Out of Stock'}: ${stock} units</span>
        `;
        stockElement.className = `product-stock ${stock > 0 ? 'in-stock' : 'out-of-stock'}`;
    }
    
    // Set price
    const price = currentProduct.price || 0;
    const originalPrice = currentProduct.originalPrice || price;
    const discount = originalPrice > price ? 
        Math.round((1 - price / originalPrice) * 100) : 0;
    
    document.getElementById('quickviewCurrentPrice').textContent = `$${price.toFixed(2)}`;
    
    if (discount > 0) {
        document.getElementById('quickviewOriginalPrice').textContent = `$${originalPrice.toFixed(2)}`;
        document.getElementById('quickviewDiscount').textContent = `-${discount}%`;
        document.getElementById('quickviewOriginalPrice').style.display = 'inline';
        document.getElementById('quickviewDiscount').style.display = 'inline';
    } else {
        document.getElementById('quickviewOriginalPrice').style.display = 'none';
        document.getElementById('quickviewDiscount').style.display = 'none';
    }
    
    // Calculate total price
    updateTotalPrice();
    
    // Set rating
    if (QUICKVIEW_CONFIG.showRatings) {
        const rating = currentProduct.rating || 4.5;
        const reviewCount = currentProduct.reviewCount || Math.floor(Math.random() * 100) + 1;
        
        // Create stars
        let starsHTML = '';
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        
        for (let i = 1; i <= 5; i++) {
            if (i <= fullStars) {
                starsHTML += '<i class="fas fa-star"></i>';
            } else if (i === fullStars + 1 && hasHalfStar) {
                starsHTML += '<i class="fas fa-star-half-alt"></i>';
            } else {
                starsHTML += '<i class="far fa-star"></i>';
            }
        }
        
        document.getElementById('quickviewStars').innerHTML = starsHTML;
        document.getElementById('quickviewRatingCount').textContent = `(${reviewCount} reviews)`;
    }
    
    // Load images
    loadProductImages();
    
    // Load variants if available
    loadProductVariants();
    
    // Load specifications
    loadProductSpecifications();
    
    // Update quantity stock info
    updateQuantityStockInfo();
    
    // Initialize image zoom
    if (QUICKVIEW_CONFIG.enableZoom) {
        setTimeout(initImageZoomForCurrent, 100);
    }
    
    // Update badges
    updateProductBadges();
}

/**
 * Close quick view modal
 */
function closeQuickView() {
    const modal = document.getElementById('quickViewModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        
        // Reset zoom
        resetZoom();
        
        // Dispatch event
        document.dispatchEvent(new CustomEvent('quickViewClosed'));
    }
}

// ==================== IMAGE FUNCTIONS ====================

/**
 * Load product images
 */
function loadProductImages() {
    const thumbnailsContainer = document.getElementById('quickviewThumbnails');
    const badgesContainer = document.getElementById('quickviewBadges');
    
    // Clear containers
    thumbnailsContainer.innerHTML = '';
    badgesContainer.innerHTML = '';
    
    // Get images from product data
    let images = [];
    
    if (currentProduct.images && Array.isArray(currentProduct.images)) {
        images = currentProduct.images;
    } else if (currentProduct.image) {
        images = [currentProduct.image];
    } else {
        // Default image
        images = ['https://via.placeholder.com/600x400/0a1520/00cfff?text=BXV+Product'];
    }
    
    // Set main image
    const mainImg = document.getElementById('quickviewMainImage');
    mainImg.src = images[0];
    mainImg.alt = currentProduct.name || 'Product Image';
    
    // Create thumbnails
    images.forEach((img, index) => {
        const thumbnail = document.createElement('div');
        thumbnail.className = `thumbnail-item ${index === 0 ? 'active' : ''}`;
        thumbnail.innerHTML = `<img src="${img}" alt="Thumbnail ${index + 1}">`;
        thumbnail.onclick = () => changeImage(index);
        
        thumbnailsContainer.appendChild(thumbnail);
    });
}

/**
 * Change main image
 * @param {number} index - Image index
 */
function changeImage(index) {
    if (!currentProduct) return;
    
    const images = currentProduct.images || [currentProduct.image] || [];
    if (index >= 0 && index < images.length) {
        currentImageIndex = index;
        
        // Update main image
        const mainImg = document.getElementById('quickviewMainImage');
        mainImg.src = images[index];
        
        // Update active thumbnail
        document.querySelectorAll('.thumbnail-item').forEach((thumb, i) => {
            thumb.classList.toggle('active', i === index);
        });
        
        // Reset zoom
        resetZoom();
        
        // Re-initialize zoom for new image
        if (QUICKVIEW_CONFIG.enableZoom && zoomEnabled) {
            setTimeout(() => initImageZoomForCurrent(), 50);
        }
    }
}

/**
 * Go to previous image
 */
function prevImage() {
    const images = currentProduct.images || [currentProduct.image] || [];
    const newIndex = (currentImageIndex - 1 + images.length) % images.length;
    changeImage(newIndex);
}

/**
 * Go to next image
 */
function nextImage() {
    const images = currentProduct.images || [currentProduct.image] || [];
    const newIndex = (currentImageIndex + 1) % images.length;
    changeImage(newIndex);
}

// ==================== ZOOM FUNCTIONS ====================

/**
 * Initialize image zoom system
 */
function initImageZoom() {
    if (!QUICKVIEW_CONFIG.enableZoom) return;
    
    const mainImg = document.getElementById('quickviewMainImage');
    const lens = document.querySelector('.image-zoom-lens');
    const result = document.querySelector('.image-zoom-result');
    
    if (!mainImg || !lens || !result) return;
    
    // Wait for image to load
    mainImg.onload = function() {
        initImageZoomForCurrent();
    };
}

/**
 * Initialize zoom for current image
 */
function initImageZoomForCurrent() {
    if (!QUICKVIEW_CONFIG.enableZoom) return;
    
    const mainImg = document.getElementById('quickviewMainImage');
    const lens = document.querySelector('.image-zoom-lens');
    const result = document.querySelector('.image-zoom-result');
    
    if (!mainImg || !lens || !result) return;
    
    // Calculate zoom ratio (3x zoom)
    const zoom = 3;
    
    // Set lens size (1/4 of image size)
    const lensSize = 100;
    lens.style.width = lensSize + 'px';
    lens.style.height = lensSize + 'px';
    
    // Set result size
    result.style.width = (mainImg.width * zoom) + 'px';
    result.style.height = (mainImg.height * zoom) + 'px';
    
    // Mouse move event for lens
    mainImg.addEventListener('mousemove', function(e) {
        if (!zoomEnabled) return;
        
        // Get cursor position relative to image
        const rect = mainImg.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Calculate lens position (centered on cursor)
        let lensX = x - lensSize / 2;
        let lensY = y - lensSize / 2;
        
        // Keep lens within image bounds
        lensX = Math.max(0, Math.min(lensX, mainImg.width - lensSize));
        lensY = Math.max(0, Math.min(lensY, mainImg.height - lensSize));
        
        // Move lens
        lens.style.left = lensX + 'px';
        lens.style.top = lensY + 'px';
        lens.style.display = 'block';
        
        // Calculate result position
        const resultX = -lensX * zoom;
        const resultY = -lensY * zoom;
        
        // Move result background
        result.style.backgroundImage = `url('${mainImg.src}')`;
        result.style.backgroundSize = (mainImg.width * zoom) + 'px ' + (mainImg.height * zoom) + 'px';
        result.style.backgroundPosition = resultX + 'px ' + resultY + 'px';
        result.style.display = 'block';
    });
    
    // Hide lens when mouse leaves image
    mainImg.addEventListener('mouseleave', function() {
        lens.style.display = 'none';
        result.style.display = 'none';
    });
    
    zoomEnabled = true;
}

/**
 * Enable/disable zoom
 */
function toggleZoom() {
    zoomEnabled = !zoomEnabled;
    const lens = document.querySelector('.image-zoom-lens');
    const result = document.querySelector('.image-zoom-result');
    
    if (zoomEnabled) {
        lens.style.display = 'block';
        result.style.display = 'block';
        initImageZoomForCurrent();
    } else {
        lens.style.display = 'none';
        result.style.display = 'none';
    }
}

/**
 * Zoom in
 */
function zoomIn() {
    // Increase zoom level (implementation depends on your needs)
    console.log('Zoom in');
}

/**
 * Zoom out
 */
function zoomOut() {
    // Decrease zoom level
    console.log('Zoom out');
}

/**
 * Reset zoom
 */
function resetZoom() {
    const mainImg = document.getElementById('quickviewMainImage');
    if (mainImg) {
        mainImg.style.transform = 'scale(1)';
    }
}

// ==================== QUANTITY FUNCTIONS ====================

/**
 * Increase quantity
 */
function increaseQuantity() {
    if (quantity < QUICKVIEW_CONFIG.maxQuantity) {
        quantity++;
        updateQuantityInput();
        updateTotalPrice();
        updateQuantityStockInfo();
    }
}

/**
 * Decrease quantity
 */
function decreaseQuantity() {
    if (quantity > 1) {
        quantity--;
        updateQuantityInput();
        updateTotalPrice();
        updateQuantityStockInfo();
    }
}

/**
 * Update quantity from input
 * @param {string} value - New quantity value
 */
function updateQuantity(value) {
    const newQty = parseInt(value) || 1;
    quantity = Math.max(1, Math.min(newQty, QUICKVIEW_CONFIG.maxQuantity));
    updateQuantityInput();
    updateTotalPrice();
    updateQuantityStockInfo();
}

/**
 * Update quantity input field
 */
function updateQuantityInput() {
    const input = document.getElementById('quickviewQuantity');
    if (input) {
        input.value = quantity;
    }
}

/**
 * Update total price display
 */
function updateTotalPrice() {
    if (!currentProduct) return;
    
    const price = currentProduct.price || 0;
    const total = price * quantity;
    const totalElement = document.getElementById('quickviewTotalPrice');
    
    if (totalElement) {
        totalElement.textContent = `$${total.toFixed(2)}`;
    }
}

/**
 * Update quantity stock info
 */
function updateQuantityStockInfo() {
    if (!currentProduct || !QUICKVIEW_CONFIG.showStock) return;
    
    const stock = currentProduct.stock || 10;
    const infoElement = document.getElementById('quantityStockInfo');
    
    if (!infoElement) return;
    
    if (stock <= 10 && stock > 0) {
        infoElement.textContent = `Only ${stock} left in stock!`;
        infoElement.style.display = 'block';
        infoElement.className = 'quantity-stock-info low-stock';
    } else if (stock === 0) {
        infoElement.textContent = 'Out of stock';
        infoElement.style.display = 'block';
        infoElement.className = 'quantity-stock-info out-of-stock';
    } else {
        infoElement.style.display = 'none';
    }
}

// ==================== PRODUCT VARIANTS ====================

/**
 * Load product variants
 */
function loadProductVariants() {
    const variantsContainer = document.getElementById('quickviewVariants');
    
    if (!currentProduct.variants || !Array.isArray(currentProduct.variants)) {
        variantsContainer.style.display = 'none';
        return;
    }
    
    variantsContainer.style.display = 'block';
    variantsContainer.innerHTML = '<h3>Options</h3>';
    
    currentProduct.variants.forEach(variant => {
        const variantGroup = document.createElement('div');
        variantGroup.className = 'variant-group';
        variantGroup.innerHTML = `<label>${variant.name}:</label>`;
        
        const optionsContainer = document.createElement('div');
        optionsContainer.className = 'variant-options';
        
        variant.options.forEach((option, index) => {
            const optionBtn = document.createElement('button');
            optionBtn.type = 'button';
            optionBtn.className = `variant-option ${index === 0 ? 'active' : ''}`;
            optionBtn.textContent = option;
            optionBtn.onclick = () => selectVariant(variant.name, option, optionBtn);
            
            if (variant.type === 'color') {
                optionBtn.style.backgroundColor = option;
                optionBtn.style.color = getContrastColor(option);
            }
            
            optionsContainer.appendChild(optionBtn);
        });
        
        variantGroup.appendChild(optionsContainer);
        variantsContainer.appendChild(variantGroup);
    });
}

/**
 * Select a variant option
 * @param {string} variantName - Variant name
 * @param {string} option - Selected option
 * @param {HTMLElement} button - Clicked button
 */
function selectVariant(variantName, option, button) {
    // Remove active class from all buttons in this group
    button.parentElement.querySelectorAll('.variant-option').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Add active class to clicked button
    button.classList.add('active');
    
    // Update product price if variant has different price
    if (currentProduct.variantPrices && currentProduct.variantPrices[option]) {
        // Update price display logic here
        console.log(`Selected ${variantName}: ${option}`);
    }
}

// ==================== PRODUCT SPECIFICATIONS ====================

/**
 * Load product specifications
 */
function loadProductSpecifications() {
    const specsContainer = document.getElementById('quickviewSpecs');
    
    if (!currentProduct.specifications || Object.keys(currentProduct.specifications).length === 0) {
        specsContainer.style.display = 'none';
        return;
    }
    
    specsContainer.style.display = 'block';
    specsContainer.innerHTML = '<h3>Specifications</h3>';
    
    const specsList = document.createElement('div');
    specsList.className = 'specs-list';
    
    for (const [key, value] of Object.entries(currentProduct.specifications)) {
        const specItem = document.createElement('div');
        specItem.className = 'spec-item';
        specItem.innerHTML = `
            <span class="spec-key">${key}:</span>
            <span class="spec-value">${value}</span>
        `;
        specsList.appendChild(specItem);
    }
    
    specsContainer.appendChild(specsList);
}

// ==================== PRODUCT BADGES ====================

/**
 * Update product badges
 */
function updateProductBadges() {
    const badgesContainer = document.getElementById('quickviewBadges');
    
    if (!badgesContainer) return;
    
    let badgesHTML = '';
    
    // Discount badge
    const originalPrice = currentProduct.originalPrice || currentProduct.price || 0;
    const price = currentProduct.price || 0;
    if (originalPrice > price) {
        const discount = Math.round((1 - price / originalPrice) * 100);
        badgesHTML += `<span class="product-badge discount">-${discount}%</span>`;
    }
    
    // New badge (if product is less than 7 days old)
    if (currentProduct.isNew) {
        badgesHTML += `<span class="product-badge new">NEW</span>`;
    }
    
    // Best seller badge
    if (currentProduct.isBestSeller) {
        badgesHTML += `<span class="product-badge bestseller">BEST SELLER</span>`;
    }
    
    // Stock status badge
    const stock = currentProduct.stock || 0;
    if (stock <= 0) {
        badgesHTML += `<span class="product-badge out-of-stock">SOLD OUT</span>`;
    } else if (stock <= 5) {
        badgesHTML += `<span class="product-badge low-stock">LOW STOCK</span>`;
    }
    
    badgesContainer.innerHTML = badgesHTML;
}

// ==================== RELATED PRODUCTS ====================

/**
 * Load related products
 */
function loadRelatedProducts() {
    if (!QUICKVIEW_CONFIG.enableRelatedProducts || !currentProduct) return;
    
    const relatedContainer = document.getElementById('relatedProductsGrid');
    if (!relatedContainer) return;
    
    // Get related products from store data
    let relatedProducts = [];
    
    if (typeof window.data !== 'undefined' && Array.isArray(window.data)) {
        relatedProducts = window.data
            .filter(p => 
                p.id !== currentProduct.id && 
                (p.category === currentProduct.category || 
                 p.tags?.some(tag => currentProduct.tags?.includes(tag)))
            )
            .slice(0, 4); // Show max 4 related products
    }
    
    if (relatedProducts.length === 0) {
        document.getElementById('quickviewRelated').style.display = 'none';
        return;
    }
    
    let relatedHTML = '';
    
    relatedProducts.forEach(product => {
        const price = product.price || 0;
        const originalPrice = product.originalPrice || price;
        const discount = originalPrice > price ? 
            Math.round((1 - price / originalPrice) * 100) : 0;
        
        relatedHTML += `
            <div class="related-product" onclick="openQuickView('${product.id}')">
                <div class="related-product-image">
                    <img src="${product.image || 'https://via.placeholder.com/150x100/0a1520/00cfff?text=BXV'}" 
                         alt="${product.name}">
                </div>
                <div class="related-product-info">
                    <h4>${product.name}</h4>
                    <div class="related-product-price">
                        <span class="current">$${price.toFixed(2)}</span>
                        ${discount > 0 ? `<span class="original">$${originalPrice.toFixed(2)}</span>` : ''}
                    </div>
                </div>
            </div>
        `;
    });
    
    relatedContainer.innerHTML = relatedHTML;
}

// ==================== ACTION FUNCTIONS ====================

/**
 * Add product to cart from quick view
 */
function addToCartFromQuickView() {
    if (!currentProduct) return;
    
    // Get selected variants
    const selectedVariants = {};
    document.querySelectorAll('.variant-group').forEach(group => {
        const variantName = group.querySelector('label').textContent.replace(':', '');
        const selectedOption = group.querySelector('.variant-option.active');
        if (selectedOption) {
            selectedVariants[variantName] = selectedOption.textContent;
        }
    });
    
    // Create cart item
    const cartItem = {
        id: currentProduct.id || Date.now(),
        name: currentProduct.name,
        price: currentProduct.price || 0,
        quantity: quantity,
        image: currentProduct.images?.[0] || currentProduct.image || '',
        variants: Object.keys(selectedVariants).length > 0 ? selectedVariants : null,
        productData: currentProduct
    };
    
    // Add to cart (using cart.js function if available)
    if (typeof window.addToCart === 'function') {
        window.addToCart(cartItem);
    } else {
        // Fallback to localStorage
        const cart = JSON.parse(localStorage.getItem('bxv_cart')) || [];
        cart.push(cartItem);
        localStorage.setItem('bxv_cart', JSON.stringify(cart));
        
        // Show success message
        showQuickViewMessage('Product added to cart!', 'success');
    }
    
    // Track event
    trackQuickViewEvent('add_to_cart', currentProduct.id);
    
    // Close quick view if configured
    if (QUICKVIEW_CONFIG.autoCloseOnAddToCart) {
        setTimeout(closeQuickView, 1000);
    }
}

/**
 * Buy now from quick view
 */
function buyNowFromQuickView() {
    // First add to cart
    addToCartFromQuickView();
    
    // Then redirect to checkout
    setTimeout(() => {
        window.location.href = 'checkout.html';
    }, 500);
    
    // Track event
    trackQuickViewEvent('buy_now', currentProduct.id);
}

/**
 * Toggle wishlist
 */
function toggleWishlist() {
    if (!currentProduct) return;
    
    const wishlistBtn = document.querySelector('.btn-wishlist');
    const isInWishlist = wishlistBtn.classList.contains('in-wishlist');
    
    if (isInWishlist) {
        // Remove from wishlist
        wishlistBtn.classList.remove('in-wishlist');
        wishlistBtn.innerHTML = '<i class="far fa-heart"></i><span>Add to Wishlist</span>';
        showQuickViewMessage('Removed from wishlist', 'info');
        
        // Remove from localStorage
        removeFromWishlist(currentProduct.id);
    } else {
        // Add to wishlist
        wishlistBtn.classList.add('in-wishlist');
        wishlistBtn.innerHTML = '<i class="fas fa-heart"></i><span>In Wishlist</span>';
        showQuickViewMessage('Added to wishlist!', 'success');
        
        // Add to localStorage
        addToWishlist(currentProduct);
    }
    
    // Track event
    trackQuickViewEvent('wishlist_toggle', currentProduct.id);
}

// ==================== SOCIAL SHARE ====================

/**
 * Share product on social media
 * @param {string} platform - Social media platform
 */
function shareProduct(platform) {
    if (!currentProduct) return;
    
    const productName = encodeURIComponent(currentProduct.name);
    const productUrl = window.location.href;
    const text = encodeURIComponent(`Check out ${currentProduct.name} on BXV Store!`);
    
    let shareUrl = '';
    
    switch(platform) {
        case 'facebook':
            shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${productUrl}`;
            break;
        case 'twitter':
            shareUrl = `https://twitter.com/intent/tweet?text=${text}&url=${productUrl}`;
            break;
        case 'pinterest':
            const image = currentProduct.images?.[0] || currentProduct.image || '';
            shareUrl = `https://pinterest.com/pin/create/button/?url=${productUrl}&media=${image}&description=${text}`;
            break;
        case 'whatsapp':
            shareUrl = `https://wa.me/?text=${text}%20${productUrl}`;
            break;
    }
    
    if (shareUrl) {
        window.open(shareUrl, '_blank', 'width=600,height=400');
    }
    
    // Track event
    trackQuickViewEvent('share', platform);
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Attach event listeners to quick view buttons
 */
function attachQuickViewListeners() {
    // Use event delegation for dynamically added buttons
    document.addEventListener('click', function(e) {
        // Check if clicked element or its parent has quick-view class
        const quickViewBtn = e.target.closest('.quick-view-btn, [data-quickview]');
        
        if (quickViewBtn) {
            e.preventDefault();
            e.stopPropagation();
            
            const productId = quickViewBtn.dataset.productId || 
                             quickViewBtn.dataset.id || 
                             quickViewBtn.dataset.quickview ||
                             quickViewBtn.closest('[data-product-id]')?.dataset.productId;
            
            if (productId) {
                openQuickView(productId);
            } else {
                console.error('No product ID found for quick view');
            }
        }
    });
}

/**
 * Initialize modal events
 */
function initModalEvents() {
    const modal = document.getElementById('quickViewModal');
    
    if (!modal) return;
    
    // Close on ESC key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeQuickView();
        }
    });
    
    // Prevent body scroll when modal is open
    modal.addEventListener('wheel', function(e) {
        if (modal.classList.contains('active')) {
            e.stopPropagation();
        }
    });
}

/**
 * Show message in quick view
 * @param {string} message - Message to show
 * @param {string} type - Message type (success, error, info)
 */
function showQuickViewMessage(message, type = 'info') {
    // Create message element
    const messageEl = document.createElement('div');
    messageEl.className = `quickview-message ${type}`;
    messageEl.textContent = message;
    
    // Add to modal
    const modal = document.getElementById('quickViewModal');
    modal.appendChild(messageEl);
    
    // Remove after 3 seconds
    setTimeout(() => {
        if (messageEl.parentNode) {
            messageEl.parentNode.removeChild(messageEl);
        }
    }, 3000);
}

/**
 * Scroll to reviews section
 */
function scrollToReviews() {
    // This would scroll to reviews on the product page
    // For quick view, we can show reviews in a tab
    const reviewsTab = document.createElement('div');
    reviewsTab.className = 'quickview-reviews-tab';
    reviewsTab.innerHTML = `
        <h3>Customer Reviews</h3>
        <div class="reviews-content">
            <p>Reviews would be displayed here.</p>
        </div>
    `;
    
    // You would implement actual reviews loading here
    console.log('Scroll to reviews - implement reviews loading');
}

/**
 * Get contrast color for background
 * @param {string} hexColor - Hex color code
 * @returns {string} Black or white
 */
function getContrastColor(hexColor) {
    // Convert hex to RGB
    const r = parseInt(hexColor.substr(1, 2), 16);
    const g = parseInt(hexColor.substr(3, 2), 16);
    const b = parseInt(hexColor.substr(5, 2), 16);
    
    // Calculate luminance
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    
    return luminance > 0.5 ? '#000000' : '#FFFFFF';
}

/**
 * Load quick view preferences from localStorage
 */
function loadQuickViewPreferences() {
    const prefs = JSON.parse(localStorage.getItem('bxv_quickview_prefs')) || {};
    
    Object.keys(prefs).forEach(key => {
        if (QUICKVIEW_CONFIG.hasOwnProperty(key)) {
            QUICKVIEW_CONFIG[key] = prefs[key];
        }
    });
}

/**
 * Save quick view preferences to localStorage
 */
function saveQuickViewPreferences() {
    localStorage.setItem('bxv_quickview_prefs', JSON.stringify(QUICKVIEW_CONFIG));
}

/**
 * Track quick view events for analytics
 * @param {string} action - Action type
 * @param {string} productId - Product ID
 */
function trackQuickViewEvent(action, productId) {
    // Implement analytics tracking here
    console.log(`QuickView ${action}: ${productId}`);
    
    // Example: Send to Google Analytics
    if (typeof gtag !== 'undefined') {
        gtag('event', 'quickview_' + action, {
            'event_category': 'engagement',
            'event_label': productId
        });
    }
}

// ==================== WISHLIST FUNCTIONS ====================

/**
 * Add product to wishlist
 * @param {Object} product - Product to add
 */
function addToWishlist(product) {
    const wishlist = JSON.parse(localStorage.getItem('bxv_wishlist')) || [];
    
    // Check if already in wishlist
    if (!wishlist.find(item => item.id === product.id)) {
        wishlist.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.images?.[0] || product.image,
            addedAt: new Date().toISOString()
        });
        
        localStorage.setItem('bxv_wishlist', JSON.stringify(wishlist));
    }
}

/**
 * Remove product from wishlist
 * @param {string} productId - Product ID to remove
 */
function removeFromWishlist(productId) {
    let wishlist = JSON.parse(localStorage.getItem('bxv_wishlist')) || [];
    wishlist = wishlist.filter(item => item.id !== productId);
    localStorage.setItem('bxv_wishlist', JSON.stringify(wishlist));
}

/**
 * Check if product is in wishlist
 * @param {string} productId - Product ID to check
 * @returns {boolean} True if in wishlist
 */
function isInWishlist(productId) {
    const wishlist = JSON.parse(localStorage.getItem('bxv_wishlist')) || [];
    return wishlist.some(item => item.id === productId);
}

// ==================== PUBLIC API ====================

// Make functions available globally
window.openQuickView = openQuickView;
window.closeQuickView = closeQuickView;
window.initQuickViewSystem = initQuickViewSystem;
window.addToCartFromQuickView = addToCartFromQuickView;
window.buyNowFromQuickView = buyNowFromQuickView;
window.toggleWishlist = toggleWishlist;
window.shareProduct = shareProduct;

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initQuickViewSystem);
} else {
    initQuickViewSystem();
}

console.log('QuickView JS loaded successfully');