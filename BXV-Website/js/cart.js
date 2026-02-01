/* ============================================
   BXV WEBSITE - CART SYSTEM
   File: cart.js
   Version: 2.0 | Complete Cart & Checkout System
   ============================================ */

// ===== CART CONFIGURATION =====
const CART_CONFIG = {
    currency: '₹',
    taxRate: 0.18, // 18% GST
    shippingCost: 50,
    freeShippingThreshold: 500,
    enableGiftWrap: true,
    giftWrapCost: 25,
    enableCoupons: true,
    autoUpdate: true,
    saveToLocalStorage: true,
    maxQuantity: 10
};

// ===== CART CLASS =====
class CartManager {
    constructor() {
        this.cart = [];
        this.coupons = [];
        this.appliedCoupon = null;
        this.giftWrap = false;
        this.init();
    }

    init() {
        this.loadCart();
        this.loadCoupons();
        this.setupEventListeners();
        this.renderCart();
        this.updateCartBadge();
        
        // Check URL for checkout parameter
        this.checkUrlParams();
    }

    // ===== CART OPERATIONS =====
    loadCart() {
        try {
            const cartData = localStorage.getItem('bxv_cart');
            this.cart = cartData ? JSON.parse(cartData) : [];
            
            // Load gift wrap preference
            this.giftWrap = localStorage.getItem('bxv_gift_wrap') === 'true';
            
            // Load applied coupon
            this.appliedCoupon = localStorage.getItem('bxv_applied_coupon');
        } catch (error) {
            console.error('Error loading cart:', error);
            this.cart = [];
        }
    }

    saveCart() {
        if (!CART_CONFIG.saveToLocalStorage) return;
        
        try {
            localStorage.setItem('bxv_cart', JSON.stringify(this.cart));
            localStorage.setItem('bxv_gift_wrap', this.giftWrap.toString());
            
            if (this.appliedCoupon) {
                localStorage.setItem('bxv_applied_coupon', this.appliedCoupon);
            } else {
                localStorage.removeItem('bxv_applied_coupon');
            }
        } catch (error) {
            console.error('Error saving cart:', error);
        }
    }

    addToCart(product, quantity = 1) {
        // Validate product
        if (!product || !product.id) {
            this.showToast('Invalid product', 'error');
            return false;
        }

        // Check if product is in stock
        if (product.stock <= 0) {
            this.showToast(`${product.name} is out of stock!`, 'error');
            return false;
        }

        // Check if already in cart
        const existingItemIndex = this.cart.findIndex(item => item.id === product.id);
        
        if (existingItemIndex !== -1) {
            // Update existing item quantity
            const newQuantity = this.cart[existingItemIndex].quantity + quantity;
            
            if (newQuantity > CART_CONFIG.maxQuantity) {
                this.showToast(`Maximum ${CART_CONFIG.maxQuantity} items allowed per product`, 'warning');
                return false;
            }
            
            if (newQuantity > product.stock) {
                this.showToast(`Only ${product.stock} items available in stock!`, 'warning');
                return false;
            }
            
            this.cart[existingItemIndex].quantity = newQuantity;
        } else {
            // Add new item to cart
            if (quantity > CART_CONFIG.maxQuantity) {
                this.showToast(`Maximum ${CART_CONFIG.maxQuantity} items allowed per product`, 'warning');
                return false;
            }
            
            if (quantity > product.stock) {
                this.showToast(`Only ${product.stock} items available in stock!`, 'warning');
                return false;
            }
            
            this.cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                originalPrice: product.originalPrice || product.price,
                image: product.image || '📦',
                category: product.category || 'general',
                stock: product.stock || 0,
                sku: product.sku || `PROD-${product.id}`,
                quantity: quantity,
                addedAt: new Date().toISOString()
            });
        }

        this.saveCart();
        this.updateCartBadge();
        
        // Show success message
        const message = existingItemIndex !== -1 ? 
            `Updated ${product.name} quantity to ${this.cart[existingItemIndex].quantity}` :
            `${product.name} added to cart!`;
        
        this.showToast(message, 'success');
        return true;
    }

    removeFromCart(productId) {
        const index = this.cart.findIndex(item => item.id === productId);
        
        if (index !== -1) {
            const productName = this.cart[index].name;
            this.cart.splice(index, 1);
            this.saveCart();
            this.updateCartBadge();
            this.showToast(`${productName} removed from cart`, 'info');
            return true;
        }
        
        return false;
    }

    updateQuantity(productId, quantity) {
        const item = this.cart.find(item => item.id === productId);
        
        if (!item) return false;
        
        if (quantity <= 0) {
            return this.removeFromCart(productId);
        }
        
        if (quantity > CART_CONFIG.maxQuantity) {
            this.showToast(`Maximum ${CART_CONFIG.maxQuantity} items allowed per product`, 'warning');
            return false;
        }
        
        // Check stock availability
        if (quantity > item.stock) {
            this.showToast(`Only ${item.stock} items available in stock!`, 'warning');
            return false;
        }
        
        item.quantity = quantity;
        this.saveCart();
        
        if (CART_CONFIG.autoUpdate) {
            this.updateCartItem(productId);
        }
        
        return true;
    }

    incrementQuantity(productId) {
        const item = this.cart.find(item => item.id === productId);
        
        if (!item) return false;
        
        return this.updateQuantity(productId, item.quantity + 1);
    }

    decrementQuantity(productId) {
        const item = this.cart.find(item => item.id === productId);
        
        if (!item) return false;
        
        return this.updateQuantity(productId, item.quantity - 1);
    }

    clearCart() {
        if (this.cart.length === 0) {
            this.showToast('Cart is already empty', 'info');
            return false;
        }

        if (confirm('Are you sure you want to clear your cart?')) {
            this.cart = [];
            this.appliedCoupon = null;
            this.giftWrap = false;
            this.saveCart();
            this.updateCartBadge();
            this.showToast('Cart cleared successfully', 'success');
            return true;
        }
        
        return false;
    }

    // ===== CART CALCULATIONS =====
    getSubtotal() {
        return this.cart.reduce((total, item) => {
            return total + (item.price * item.quantity);
        }, 0);
    }

    getTaxAmount() {
        return this.getSubtotal() * CART_CONFIG.taxRate;
    }

    getShippingCost() {
        const subtotal = this.getSubtotal();
        return subtotal >= CART_CONFIG.freeShippingThreshold ? 0 : CART_CONFIG.shippingCost;
    }

    getGiftWrapCost() {
        return this.giftWrap ? CART_CONFIG.giftWrapCost : 0;
    }

    getDiscountAmount() {
        if (!this.appliedCoupon) return 0;
        
        const coupon = this.coupons.find(c => c.code === this.appliedCoupon);
        if (!coupon || !coupon.active) return 0;
        
        const subtotal = this.getSubtotal();
        
        if (coupon.type === 'percentage') {
            return (subtotal * coupon.value) / 100;
        } else if (coupon.type === 'fixed') {
            return Math.min(coupon.value, subtotal);
        } else if (coupon.type === 'free_shipping') {
            return 0; // Free shipping handled separately
        }
        
        return 0;
    }

    getTotal() {
        const subtotal = this.getSubtotal();
        const tax = this.getTaxAmount();
        const shipping = this.getShippingCost();
        const giftWrap = this.getGiftWrapCost();
        const discount = this.getDiscountAmount();
        
        return Math.max(0, subtotal + tax + shipping + giftWrap - discount);
    }

    getSavings() {
        const originalTotal = this.cart.reduce((total, item) => {
            return total + (item.originalPrice * item.quantity);
        }, 0);
        
        const currentTotal = this.getSubtotal();
        return Math.max(0, originalTotal - currentTotal);
    }

    getItemCount() {
        return this.cart.reduce((count, item) => count + item.quantity, 0);
    }

    // ===== COUPON MANAGEMENT =====
    loadCoupons() {
        this.coupons = [
            {
                code: 'WELCOME10',
                type: 'percentage',
                value: 10,
                description: '10% off on your first order',
                minPurchase: 100,
                active: true,
                expires: '2024-12-31'
            },
            {
                code: 'SAVE50',
                type: 'fixed',
                value: 50,
                description: '₹50 off on orders above ₹300',
                minPurchase: 300,
                active: true,
                expires: '2024-12-31'
            },
            {
                code: 'FREESHIP',
                type: 'free_shipping',
                value: 0,
                description: 'Free shipping on all orders',
                minPurchase: 0,
                active: true,
                expires: '2024-12-31'
            },
            {
                code: 'BXV20',
                type: 'percentage',
                value: 20,
                description: '20% off on premium products',
                minPurchase: 500,
                active: true,
                expires: '2024-12-31'
            }
        ];
    }

    applyCoupon(code) {
        if (!CART_CONFIG.enableCoupons) {
            this.showToast('Coupons are disabled', 'warning');
            return false;
        }

        const coupon = this.coupons.find(c => c.code.toUpperCase() === code.toUpperCase());
        
        if (!coupon) {
            this.showToast('Invalid coupon code', 'error');
            return false;
        }

        if (!coupon.active) {
            this.showToast('This coupon is no longer active', 'error');
            return false;
        }

        // Check expiry
        if (coupon.expires && new Date(coupon.expires) < new Date()) {
            this.showToast('This coupon has expired', 'error');
            return false;
        }

        // Check minimum purchase
        const subtotal = this.getSubtotal();
        if (coupon.minPurchase > 0 && subtotal < coupon.minPurchase) {
            this.showToast(`Minimum purchase of ${CART_CONFIG.currency}${coupon.minPurchase} required`, 'warning');
            return false;
        }

        // Check if coupon already applied
        if (this.appliedCoupon === coupon.code) {
            this.showToast('Coupon already applied', 'info');
            return false;
        }

        this.appliedCoupon = coupon.code;
        this.saveCart();
        this.updateOrderSummary();
        
        this.showToast(`Coupon "${coupon.code}" applied successfully!`, 'success');
        return true;
    }

    removeCoupon() {
        if (!this.appliedCoupon) {
            this.showToast('No coupon applied', 'info');
            return false;
        }

        this.appliedCoupon = null;
        this.saveCart();
        this.updateOrderSummary();
        
        this.showToast('Coupon removed', 'info');
        return true;
    }

    toggleGiftWrap() {
        this.giftWrap = !this.giftWrap;
        this.saveCart();
        this.updateOrderSummary();
        
        const message = this.giftWrap ? 
            'Gift wrap added (+₹' + CART_CONFIG.giftWrapCost + ')' :
            'Gift wrap removed';
        
        this.showToast(message, 'info');
        return this.giftWrap;
    }

    // ===== CART RENDERING =====
    renderCart() {
        const container = document.getElementById('cartContainer') || 
                         document.getElementById('cartItems');
        
        if (!container) {
            console.warn('Cart container not found');
            return;
        }

        // Check if cart is empty
        if (this.cart.length === 0) {
            this.renderEmptyCart();
            return;
        }

        // Render cart items
        if (window.location.pathname.includes('cart.html')) {
            this.renderCartPage();
        } else {
            this.renderCartPreview();
        }
    }

    renderEmptyCart() {
        const container = document.getElementById('cartContainer') || 
                         document.getElementById('cartItems');
        
        if (!container) return;

        container.innerHTML = `
            <div class="cart-empty">
                <div class="cart-empty-icon">
                    <i class="fas fa-shopping-cart"></i>
                </div>
                <h3>Your cart is empty</h3>
                <p>Looks like you haven't added any products to your cart yet.</p>
                <div class="cart-empty-actions">
                    <a href="store.html" class="btn btn-primary">
                        <i class="fas fa-store"></i> Continue Shopping
                    </a>
                    <button onclick="cart.loadSampleCart()" class="btn btn-secondary">
                        <i class="fas fa-magic"></i> Load Sample Cart
                    </button>
                </div>
            </div>
        `;

        // Hide order summary if exists
        const orderSummary = document.getElementById('orderSummary');
        if (orderSummary) {
            orderSummary.style.display = 'none';
        }
    }

    renderCartPage() {
        const container = document.getElementById('cartItems');
        if (!container) return;

        // Render cart header
        container.innerHTML = `
            <div class="cart-header">
                <h2>Your Shopping Cart (${this.getItemCount()} items)</h2>
                <button onclick="cart.clearCart()" class="btn btn-danger btn-sm">
                    <i class="fas fa-trash"></i> Clear Cart
                </button>
            </div>
            
            <div class="cart-items">
                ${this.cart.map(item => this.renderCartItem(item)).join('')}
            </div>
            
            <div class="cart-actions">
                <a href="store.html" class="btn btn-secondary">
                    <i class="fas fa-arrow-left"></i> Continue Shopping
                </a>
                <div class="cart-totals-mobile">
                    <div class="cart-total-row">
                        <span>Total:</span>
                        <span class="cart-total-price">${CART_CONFIG.currency}${this.getTotal().toFixed(2)}</span>
                    </div>
                    <a href="#checkout" class="btn btn-primary btn-block">
                        <i class="fas fa-lock"></i> Proceed to Checkout
                    </a>
                </div>
            </div>
        `;

        // Render order summary
        this.renderOrderSummary();
        
        // Render coupon section
        this.renderCouponSection();
        
        // Render gift wrap option
        if (CART_CONFIG.enableGiftWrap) {
            this.renderGiftWrapOption();
        }
    }

    renderCartPreview() {
        const container = document.getElementById('cartItems');
        if (!container) return;

        container.innerHTML = `
            <div class="cart-preview">
                <h4>Cart Preview (${this.getItemCount()} items)</h4>
                <div class="cart-preview-items">
                    ${this.cart.slice(0, 3).map(item => this.renderCartPreviewItem(item)).join('')}
                </div>
                ${this.cart.length > 3 ? `
                    <div class="cart-preview-more">
                        + ${this.cart.length - 3} more items
                    </div>
                ` : ''}
                <div class="cart-preview-total">
                    <span>Total:</span>
                    <strong>${CART_CONFIG.currency}${this.getTotal().toFixed(2)}</strong>
                </div>
                <div class="cart-preview-actions">
                    <a href="cart.html" class="btn btn-primary btn-sm">
                        <i class="fas fa-shopping-cart"></i> View Cart
                    </a>
                    <button onclick="cart.checkout()" class="btn btn-success btn-sm">
                        <i class="fas fa-bolt"></i> Checkout
                    </button>
                </div>
            </div>
        `;
    }

    renderCartItem(item) {
        const discount = item.originalPrice > item.price ? 
            Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100) : 0;
        
        return `
            <div class="cart-item" data-id="${item.id}">
                <div class="cart-item-image">
                    ${item.image}
                </div>
                
                <div class="cart-item-details">
                    <div class="cart-item-header">
                        <h4 class="cart-item-title">${item.name}</h4>
                        <button class="cart-item-remove" onclick="cart.removeFromCart(${item.id})">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    
                    <div class="cart-item-meta">
                        <span class="cart-item-sku">SKU: ${item.sku}</span>
                        <span class="cart-item-category">${item.category}</span>
                    </div>
                    
                    <div class="cart-item-price-info">
                        <div class="cart-item-price">
                            ${CART_CONFIG.currency}${item.price.toFixed(2)}
                            ${item.originalPrice > item.price ? 
                                `<span class="cart-item-original-price">${CART_CONFIG.currency}${item.originalPrice.toFixed(2)}</span>` : ''}
                        </div>
                        
                        ${discount > 0 ? `
                            <div class="cart-item-discount">
                                Save ${discount}%
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="cart-item-stock">
                        <i class="fas fa-box"></i>
                        <span class="${item.stock > 10 ? 'in-stock' : item.stock > 0 ? 'low-stock' : 'out-of-stock'}">
                            ${item.stock > 0 ? `${item.stock} in stock` : 'Out of stock'}
                        </span>
                    </div>
                </div>
                
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="cart.decrementQuantity(${item.id})" 
                            ${item.quantity <= 1 ? 'disabled' : ''}>
                        <i class="fas fa-minus"></i>
                    </button>
                    
                    <input type="number" class="quantity-input" value="${item.quantity}" min="1" 
                           max="${Math.min(CART_CONFIG.maxQuantity, item.stock)}" 
                           onchange="cart.updateQuantity(${item.id}, this.value)"
                           onblur="cart.updateQuantity(${item.id}, this.value)">
                    
                    <button class="quantity-btn" onclick="cart.incrementQuantity(${item.id})"
                            ${item.quantity >= Math.min(CART_CONFIG.maxQuantity, item.stock) ? 'disabled' : ''}>
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
                
                <div class="cart-item-total">
                    <strong>${CART_CONFIG.currency}${(item.price * item.quantity).toFixed(2)}</strong>
                    ${item.originalPrice > item.price ? 
                        `<div class="cart-item-savings">
                            Save ${CART_CONFIG.currency}${((item.originalPrice - item.price) * item.quantity).toFixed(2)}
                        </div>` : ''}
                </div>
                
                <div class="cart-item-actions">
                    <button class="btn-icon" title="Save for later" onclick="cart.moveToWishlist(${item.id})">
                        <i class="fas fa-heart"></i>
                    </button>
                    <button class="btn-icon" title="Buy now" onclick="cart.buyNow(${item.id})">
                        <i class="fas fa-bolt"></i>
                    </button>
                </div>
            </div>
        `;
    }

    renderCartPreviewItem(item) {
        return `
            <div class="cart-preview-item">
                <div class="cart-preview-item-image">
                    ${item.image}
                </div>
                <div class="cart-preview-item-info">
                    <div class="cart-preview-item-name">${item.name}</div>
                    <div class="cart-preview-item-details">
                        <span>${CART_CONFIG.currency}${item.price} × ${item.quantity}</span>
                        <strong>${CART_CONFIG.currency}${(item.price * item.quantity).toFixed(2)}</strong>
                    </div>
                </div>
            </div>
        `;
    }

    renderOrderSummary() {
        const container = document.getElementById('orderSummary');
        if (!container) return;

        const subtotal = this.getSubtotal();
        const tax = this.getTaxAmount();
        const shipping = this.getShippingCost();
        const giftWrap = this.getGiftWrapCost();
        const discount = this.getDiscountAmount();
        const total = this.getTotal();
        const savings = this.getSavings();

        container.innerHTML = `
            <div class="order-summary">
                <h3>Order Summary</h3>
                
                <div class="order-summary-items">
                    ${this.cart.map(item => `
                        <div class="order-summary-item">
                            <span>${item.name} × ${item.quantity}</span>
                            <span>${CART_CONFIG.currency}${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                    `).join('')}
                </div>
                
                <div class="order-summary-breakdown">
                    <div class="order-summary-row">
                        <span>Subtotal</span>
                        <span>${CART_CONFIG.currency}${subtotal.toFixed(2)}</span>
                    </div>
                    
                    ${savings > 0 ? `
                        <div class="order-summary-row discount">
                            <span>Savings</span>
                            <span>-${CART_CONFIG.currency}${savings.toFixed(2)}</span>
                        </div>
                    ` : ''}
                    
                    ${discount > 0 ? `
                        <div class="order-summary-row discount">
                            <span>Coupon Discount (${this.appliedCoupon})</span>
                            <span>-${CART_CONFIG.currency}${discount.toFixed(2)}</span>
                        </div>
                    ` : ''}
                    
                    <div class="order-summary-row">
                        <span>Tax (${(CART_CONFIG.taxRate * 100)}% GST)</span>
                        <span>${CART_CONFIG.currency}${tax.toFixed(2)}</span>
                    </div>
                    
                    <div class="order-summary-row">
                        <span>Shipping</span>
                        <span>
                            ${shipping === 0 ? 'FREE' : CART_CONFIG.currency + shipping.toFixed(2)}
                            ${subtotal < CART_CONFIG.freeShippingThreshold && shipping > 0 ? 
                                `<small>Add ${CART_CONFIG.currency}${(CART_CONFIG.freeShippingThreshold - subtotal).toFixed(2)} more for free shipping</small>` : ''}
                        </span>
                    </div>
                    
                    ${giftWrap > 0 ? `
                        <div class="order-summary-row">
                            <span>Gift Wrap</span>
                            <span>${CART_CONFIG.currency}${giftWrap.toFixed(2)}</span>
                        </div>
                    ` : ''}
                </div>
                
                <div class="order-summary-total">
                    <span>Total</span>
                    <span class="total-price">${CART_CONFIG.currency}${total.toFixed(2)}</span>
                </div>
                
                <div class="order-summary-actions">
                    <button onclick="cart.checkout()" class="btn btn-primary btn-block" ${this.cart.length === 0 ? 'disabled' : ''}>
                        <i class="fas fa-lock"></i> Proceed to Secure Checkout
                    </button>
                    
                    <div class="payment-methods">
                        <div class="payment-method">
                            <i class="fab fa-cc-visa"></i>
                        </div>
                        <div class="payment-method">
                            <i class="fab fa-cc-mastercard"></i>
                        </div>
                        <div class="payment-method">
                            <i class="fab fa-cc-paypal"></i>
                        </div>
                        <div class="payment-method">
                            <i class="fas fa-university"></i>
                        </div>
                        <div class="payment-method">
                            <i class="fab fa-cc-amazon-pay"></i>
                        </div>
                    </div>
                    
                    <div class="secure-checkout">
                        <i class="fas fa-shield-alt"></i>
                        <span>100% Secure Checkout • SSL Encrypted</span>
                    </div>
                </div>
            </div>
        `;
    }

    renderCouponSection() {
        if (!CART_CONFIG.enableCoupons) return;

        const container = document.getElementById('couponSection') || 
                         document.querySelector('.coupon-section');
        
        if (!container) return;

        container.innerHTML = `
            <div class="coupon-container">
                <h4><i class="fas fa-tag"></i> Apply Coupon Code</h4>
                
                ${this.appliedCoupon ? `
                    <div class="coupon-applied">
                        <div class="coupon-applied-info">
                            <strong>${this.appliedCoupon}</strong>
                            <span>Applied successfully</span>
                        </div>
                        <button class="btn btn-danger btn-sm" onclick="cart.removeCoupon()">
                            <i class="fas fa-times"></i> Remove
                        </button>
                    </div>
                ` : `
                    <div class="coupon-input-group">
                        <input type="text" id="couponCode" placeholder="Enter coupon code" 
                               class="dark-input" value="${this.appliedCoupon || ''}">
                        <button class="btn btn-primary" onclick="cart.applyCouponInput()">
                            <i class="fas fa-check"></i> Apply
                        </button>
                    </div>
                `}
                
                <div class="available-coupons">
                    <h5>Available Coupons:</h5>
                    <div class="coupon-list">
                        ${this.coupons.filter(c => c.active).map(coupon => `
                            <div class="coupon-card">
                                <div class="coupon-code">${coupon.code}</div>
                                <div class="coupon-details">
                                    <div class="coupon-description">${coupon.description}</div>
                                    <div class="coupon-requirements">
                                        Min. purchase: ${CART_CONFIG.currency}${coupon.minPurchase}
                                    </div>
                                </div>
                                <button class="btn btn-outline btn-sm" onclick="cart.applyCoupon('${coupon.code}')">
                                    Apply
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    renderGiftWrapOption() {
        const container = document.getElementById('giftWrapSection') || 
                         document.querySelector('.gift-wrap-section');
        
        if (!container) return;

        container.innerHTML = `
            <div class="gift-wrap-option">
                <div class="gift-wrap-header">
                    <h4><i class="fas fa-gift"></i> Gift Wrap Option</h4>
                    <label class="switch">
                        <input type="checkbox" ${this.giftWrap ? 'checked' : ''} 
                               onchange="cart.toggleGiftWrap()">
                        <span class="slider"></span>
                    </label>
                </div>
                
                <div class="gift-wrap-details ${this.giftWrap ? 'active' : ''}">
                    <p>Add a special gift wrap to your order for ${CART_CONFIG.currency}${CART_CONFIG.giftWrapCost}</p>
                    <div class="gift-wrap-features">
                        <div class="gift-wrap-feature">
                            <i class="fas fa-check"></i>
                            <span>Premium wrapping paper</span>
                        </div>
                        <div class="gift-wrap-feature">
                            <i class="fas fa-check"></i>
                            <span>Custom message card</span>
                        </div>
                        <div class="gift-wrap-feature">
                            <i class="fas fa-check"></i>
                            <span>Gift receipt included</span>
                        </div>
                    </div>
                    
                    ${this.giftWrap ? `
                        <div class="gift-message">
                            <label for="giftMessage">Gift Message (Optional):</label>
                            <textarea id="giftMessage" class="dark-textarea" 
                                      placeholder="Add a personal message..." rows="3"></textarea>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    // ===== CART INTERACTIONS =====
    updateCartItem(productId) {
        const item = this.cart.find(item => item.id === productId);
        if (!item) return;

        const cartItemElement = document.querySelector(`.cart-item[data-id="${productId}"]`);
        if (!cartItemElement) return;

        // Update quantity input
        const quantityInput = cartItemElement.querySelector('.quantity-input');
        if (quantityInput) {
            quantityInput.value = item.quantity;
            
            // Update button states
            const minusBtn = cartItemElement.querySelector('.quantity-btn:first-child');
            const plusBtn = cartItemElement.querySelector('.quantity-btn:last-child');
            
            if (minusBtn) minusBtn.disabled = item.quantity <= 1;
            if (plusBtn) plusBtn.disabled = item.quantity >= Math.min(CART_CONFIG.maxQuantity, item.stock);
        }

        // Update total price
        const totalElement = cartItemElement.querySelector('.cart-item-total strong');
        if (totalElement) {
            totalElement.textContent = `${CART_CONFIG.currency}${(item.price * item.quantity).toFixed(2)}`;
        }

        // Update savings
        if (item.originalPrice > item.price) {
            const savingsElement = cartItemElement.querySelector('.cart-item-savings');
            if (savingsElement) {
                savingsElement.textContent = `Save ${CART_CONFIG.currency}${((item.originalPrice - item.price) * item.quantity).toFixed(2)}`;
            }
        }

        this.updateOrderSummary();
    }

    updateOrderSummary() {
        if (window.location.pathname.includes('cart.html')) {
            this.renderOrderSummary();
        }
        
        this.updateCartBadge();
    }

    updateCartBadge() {
        const cartBadge = document.getElementById('cartBadge');
        if (cartBadge) {
            const itemCount = this.getItemCount();
            cartBadge.textContent = itemCount;
            cartBadge.style.display = itemCount > 0 ? 'flex' : 'none';
        }
    }

    // ===== CHECKOUT PROCESS =====
    checkout() {
        // Check if cart is empty
        if (this.cart.length === 0) {
            this.showToast('Your cart is empty. Add some products first!', 'warning');
            return;
        }

        // Check for out of stock items
        const outOfStockItems = this.cart.filter(item => item.stock <= 0);
        if (outOfStockItems.length > 0) {
            this.showToast('Some items in your cart are out of stock. Please remove them to proceed.', 'error');
            return;
        }

        // Check for insufficient stock
        const insufficientStock = this.cart.filter(item => item.quantity > item.stock);
        if (insufficientStock.length > 0) {
            this.showToast('Some items have insufficient stock. Please adjust quantities.', 'error');
            return;
        }

        // Check if user is logged in
        if (!window.auth || !window.auth.sessionManager || !window.auth.sessionManager.isLoggedIn()) {
            this.showToast('Please login to proceed with checkout', 'warning');
            
            // Save current cart and redirect to login
            this.saveCart();
            localStorage.setItem('bxv_checkout_redirect', 'true');
            
            setTimeout(() => {
                window.location.href = 'login.html?redirect=checkout';
            }, 1500);
            return;
        }

        // Proceed to checkout
        this.saveCart();
        
        // Show checkout modal or redirect to checkout page
        if (window.location.pathname.includes('cart.html')) {
            this.showCheckoutModal();
        } else {
            window.location.href = 'cart.html?checkout=true';
        }
    }

    showCheckoutModal() {
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h3 class="modal-title">
                        <i class="fas fa-lock"></i> Secure Checkout
                    </h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="checkout-steps">
                        <div class="checkout-step active">
                            <div class="step-number">1</div>
                            <div class="step-content">
                                <h5>Review Order</h5>
                                <p>${this.getItemCount()} items • ${CART_CONFIG.currency}${this.getTotal().toFixed(2)}</p>
                            </div>
                        </div>
                        <div class="checkout-step">
                            <div class="step-number">2</div>
                            <div class="step-content">
                                <h5>Payment Method</h5>
                                <p>Select your preferred payment option</p>
                            </div>
                        </div>
                        <div class="checkout-step">
                            <div class="step-number">3</div>
                            <div class="step-content">
                                <h5>Confirmation</h5>
                                <p>Review and confirm your order</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="checkout-summary">
                        <h4>Order Summary</h4>
                        <div class="checkout-summary-items">
                            ${this.cart.slice(0, 3).map(item => `
                                <div class="checkout-summary-item">
                                    <span>${item.name} × ${item.quantity}</span>
                                    <span>${CART_CONFIG.currency}${(item.price * item.quantity).toFixed(2)}</span>
                                </div>
                            `).join('')}
                            ${this.cart.length > 3 ? `
                                <div class="checkout-summary-more">
                                    + ${this.cart.length - 3} more items
                                </div>
                            ` : ''}
                        </div>
                        <div class="checkout-total">
                            <span>Total Amount:</span>
                            <strong>${CART_CONFIG.currency}${this.getTotal().toFixed(2)}</strong>
                        </div>
                    </div>
                    
                    <div class="payment-options">
                        <h4>Select Payment Method</h4>
                        <div class="payment-option-cards">
                            <div class="payment-option-card active" onclick="cart.selectPaymentMethod('card')">
                                <div class="payment-option-icon">
                                    <i class="fas fa-credit-card"></i>
                                </div>
                                <div class="payment-option-content">
                                    <h5>Credit/Debit Card</h5>
                                    <p>Pay with Visa, Mastercard, or Rupay</p>
                                </div>
                                <div class="payment-option-check">
                                    <i class="fas fa-check"></i>
                                </div>
                            </div>
                            
                            <div class="payment-option-card" onclick="cart.selectPaymentMethod('paypal')">
                                <div class="payment-option-icon">
                                    <i class="fab fa-paypal"></i>
                                </div>
                                <div class="payment-option-content">
                                    <h5>PayPal</h5>
                                    <p>Pay with your PayPal account</p>
                                </div>
                                <div class="payment-option-check">
                                    <i class="fas fa-check"></i>
                                </div>
                            </div>
                            
                            <div class="payment-option-card" onclick="cart.selectPaymentMethod('crypto')">
                                <div class="payment-option-icon">
                                    <i class="fab fa-bitcoin"></i>
                                </div>
                                <div class="payment-option-content">
                                    <h5>Cryptocurrency</h5>
                                    <p>Pay with Bitcoin, Ethereum, etc.</p>
                                </div>
                                <div class="payment-option-check">
                                    <i class="fas fa-check"></i>
                                </div>
                            </div>
                            
                            <div class="payment-option-card" onclick="cart.selectPaymentMethod('wallet')">
                                <div class="payment-option-icon">
                                    <i class="fas fa-wallet"></i>
                                </div>
                                <div class="payment-option-content">
                                    <h5>Wallet Balance</h5>
                                    <p>Use your BXV wallet balance</p>
                                </div>
                                <div class="payment-option-check">
                                    <i class="fas fa-check"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                    <button class="btn btn-primary" onclick="cart.processPayment()">
                        <i class="fas fa-lock"></i> Pay ${CART_CONFIG.currency}${this.getTotal().toFixed(2)}
                    </button>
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

    selectPaymentMethod(method) {
        // Remove active class from all cards
        document.querySelectorAll('.payment-option-card').forEach(card => {
            card.classList.remove('active');
        });
        
        // Add active class to selected card
        const selectedCard = document.querySelector(`.payment-option-card[onclick*="${method}"]`);
        if (selectedCard) {
            selectedCard.classList.add('active');
        }
        
        this.selectedPaymentMethod = method;
        this.showToast(`${method.charAt(0).toUpperCase() + method.slice(1)} selected`, 'info');
    }

    processPayment() {
        if (!this.selectedPaymentMethod) {
            this.showToast('Please select a payment method', 'warning');
            return;
        }

        // Create order
        const order = this.createOrder();
        
        // Show processing animation
        this.showProcessingAnimation();
        
        // Simulate payment processing
        setTimeout(() => {
            // Remove processing animation
            this.hideProcessingAnimation();
            
            // Show success message
            this.showOrderSuccess(order);
            
            // Clear cart
            this.clearCartAfterOrder();
            
            // Close modal
            const modal = document.querySelector('.modal.show');
            if (modal) modal.remove();
            document.body.style.overflow = '';
            
        }, 2000);
    }

    createOrder() {
        const orderId = 'ORD' + Date.now().toString().substr(-8);
        const user = window.auth?.sessionManager?.getUser() || { username: 'Guest' };
        
        const order = {
            id: orderId,
            userId: user.id || 0,
            userName: user.username || 'Guest',
            items: this.cart.map(item => ({
                productId: item.id,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                total: item.price * item.quantity
            })),
            subtotal: this.getSubtotal(),
            tax: this.getTaxAmount(),
            shipping: this.getShippingCost(),
            giftWrap: this.getGiftWrapCost(),
            discount: this.getDiscountAmount(),
            total: this.getTotal(),
            paymentMethod: this.selectedPaymentMethod || 'card',
            status: 'processing',
            date: new Date().toISOString(),
            shippingAddress: 'To be provided',
            billingAddress: 'Same as shipping',
            giftMessage: document.getElementById('giftMessage')?.value || ''
        };

        // Save order to localStorage (in real app, this would go to backend)
        try {
            const orders = JSON.parse(localStorage.getItem('bxv_orders') || '[]');
            orders.push(order);
            localStorage.setItem('bxv_orders', JSON.stringify(orders));
        } catch (error) {
            console.error('Error saving order:', error);
        }

        return order;
    }

    showProcessingAnimation() {
        const modalBody = document.querySelector('.modal-body');
        if (!modalBody) return;

        const processingOverlay = document.createElement('div');
        processingOverlay.className = 'processing-overlay';
        processingOverlay.innerHTML = `
            <div class="processing-content">
                <div class="processing-spinner"></div>
                <h4>Processing Payment...</h4>
                <p>Please wait while we process your payment</p>
                <p class="processing-details">
                    <i class="fas fa-lock"></i> Your payment is secured with 256-bit SSL encryption
                </p>
            </div>
        `;

        modalBody.appendChild(processingOverlay);
    }

    hideProcessingAnimation() {
        const processingOverlay = document.querySelector('.processing-overlay');
        if (processingOverlay) {
            processingOverlay.remove();
        }
    }

    showOrderSuccess(order) {
        const successModal = document.createElement('div');
        successModal.className = 'modal show';
        successModal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h3 class="modal-title" style="color: var(--success);">
                        <i class="fas fa-check-circle"></i> Order Successful!
                    </h3>
                </div>
                <div class="modal-body">
                    <div class="order-success">
                        <div class="order-success-icon">
                            <i class="fas fa-check-circle"></i>
                        </div>
                        
                        <h4>Thank You for Your Order!</h4>
                        <p>Your order has been placed successfully and is being processed.</p>
                        
                        <div class="order-details-success">
                            <div class="order-detail-item">
                                <span>Order ID:</span>
                                <strong>${order.id}</strong>
                            </div>
                            <div class="order-detail-item">
                                <span>Date:</span>
                                <span>${new Date(order.date).toLocaleString()}</span>
                            </div>
                            <div class="order-detail-item">
                                <span>Total Amount:</span>
                                <strong>${CART_CONFIG.currency}${order.total.toFixed(2)}</strong>
                            </div>
                            <div class="order-detail-item">
                                <span>Payment Method:</span>
                                <span>${order.paymentMethod}</span>
                            </div>
                            <div class="order-detail-item">
                                <span>Status:</span>
                                <span class="status-badge status-processing">Processing</span>
                            </div>
                        </div>
                        
                        <div class="order-success-actions">
                            <button class="btn btn-primary" onclick="cart.printInvoice('${order.id}')">
                                <i class="fas fa-print"></i> Print Invoice
                            </button>
                            <button class="btn btn-secondary" onclick="cart.viewOrder('${order.id}')">
                                <i class="fas fa-eye"></i> View Order
                            </button>
                            <a href="dashboard.html" class="btn btn-outline">
                                <i class="fas fa-tachometer-alt"></i> Go to Dashboard
                            </a>
                        </div>
                        
                        <div class="order-success-note">
                            <i class="fas fa-info-circle"></i>
                            <p>You will receive an email confirmation shortly. You can track your order from your dashboard.</p>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" onclick="this.closest('.modal').remove(); window.location.href='store.html'">
                        <i class="fas fa-shopping-cart"></i> Continue Shopping
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(successModal);
        document.body.style.overflow = 'hidden';
    }

    clearCartAfterOrder() {
        this.cart = [];
        this.appliedCoupon = null;
        this.giftWrap = false;
        this.saveCart();
        this.updateCartBadge();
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
        // Auto-update cart on quantity change
        if (CART_CONFIG.autoUpdate) {
            document.addEventListener('input', (e) => {
                if (e.target.classList.contains('quantity-input')) {
                    const cartItem = e.target.closest('.cart-item');
                    if (cartItem) {
                        const productId = parseInt(cartItem.dataset.id);
                        const quantity = parseInt(e.target.value);
                        
                        if (!isNaN(quantity) && quantity > 0) {
                            this.updateQuantity(productId, quantity);
                        }
                    }
                }
            });
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + Enter to checkout
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                this.checkout();
            }
            
            // Esc to close modals
            if (e.key === 'Escape') {
                const modal = document.querySelector('.modal.show');
                if (modal) modal.remove();
            }
        });

        // Check for checkout redirect
        window.addEventListener('load', () => {
            if (window.location.search.includes('checkout=true')) {
                setTimeout(() => {
                    this.checkout();
                }, 500);
            }
        });
    }

    checkUrlParams() {
        const urlParams = new URLSearchParams(window.location.search);
        
        if (urlParams.has('checkout') && urlParams.get('checkout') === 'true') {
            setTimeout(() => {
                document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        }
        
        if (urlParams.has('coupon')) {
            const couponCode = urlParams.get('coupon');
            this.applyCoupon(couponCode);
        }
    }

    // ===== HELPER FUNCTIONS =====
    applyCouponInput() {
        const couponInput = document.getElementById('couponCode');
        if (!couponInput || !couponInput.value.trim()) {
            this.showToast('Please enter a coupon code', 'warning');
            return;
        }

        this.applyCoupon(couponInput.value.trim());
    }

    moveToWishlist(productId) {
        // Check if wishlist exists
        if (typeof window.store !== 'undefined' && typeof window.store.toggleWishlist === 'function') {
            // Add to wishlist
            window.store.toggleWishlist(productId);
            
            // Remove from cart
            this.removeFromCart(productId);
        } else {
            this.showToast('Wishlist feature is not available', 'warning');
        }
    }

    buyNow(productId) {
        const item = this.cart.find(item => item.id === productId);
        if (!item) return;

        // Remove all other items from cart
        this.cart = [item];
        this.saveCart();
        this.updateCartBadge();
        
        // Proceed to checkout
        this.checkout();
    }

    printInvoice(orderId) {
        // This would open a printable invoice
        // For now, just show a message
        this.showToast('Invoice printing feature will be available soon', 'info');
    }

    viewOrder(orderId) {
        // Redirect to order details page
        window.location.href = `dashboard.html?order=${orderId}`;
    }

    loadSampleCart() {
        if (this.cart.length > 0 && !confirm('This will replace your current cart. Continue?')) {
            return;
        }

        // Sample products
        const sampleProducts = [
            {
                id: 1,
                name: 'Discord Nitro 1 Month',
                price: 299,
                originalPrice: 399,
                image: '💎',
                category: 'discord',
                stock: 50,
                sku: 'DISC-NITRO-1M'
            },
            {
                id: 2,
                name: 'Discord Server Boost',
                price: 199,
                originalPrice: 249,
                image: '🚀',
                category: 'discord',
                stock: 100,
                sku: 'DISC-BOOST-1'
            },
            {
                id: 3,
                name: 'Premium Discord Bot',
                price: 599,
                originalPrice: 799,
                image: '🤖',
                category: 'discord',
                stock: 25,
                sku: 'DISC-BOT-PREM'
            }
        ];

        // Clear current cart
        this.cart = [];
        
        // Add sample products
        sampleProducts.forEach(product => {
            this.addToCart(product, Math.floor(Math.random() * 2) + 1);
        });

        // Apply a sample coupon
        this.applyCoupon('WELCOME10');
        
        this.showToast('Sample cart loaded successfully!', 'success');
    }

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
                        this.renderCart();
                        this.showToast('Cart imported successfully!', 'success');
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

    // ===== PUBLIC API =====
    getCart() {
        return [...this.cart];
    }

    getCartCount() {
        return this.getItemCount();
    }

    getCartTotal() {
        return this.getTotal();
    }

    isEmpty() {
        return this.cart.length === 0;
    }

    hasItem(productId) {
        return this.cart.some(item => item.id === productId);
    }

    getItemQuantity(productId) {
        const item = this.cart.find(item => item.id === productId);
        return item ? item.quantity : 0;
    }
}

// ===== INITIALIZE CART =====
const cart = new CartManager();

// ===== GLOBAL FUNCTIONS =====
window.cart = cart;

// For backward compatibility
function updateQuantity(productId, quantity) {
    return cart.updateQuantity(productId, quantity);
}

function removeFromCart(productId) {
    return cart.removeFromCart(productId);
}

function addToCart(product, quantity = 1) {
    return cart.addToCart(product, quantity);
}

function clearCart() {
    return cart.clearCart();
}

function checkout() {
    return cart.checkout();
}

// ===== PAGE INITIALIZATION =====
if (window.location.pathname.includes('cart.html')) {
    document.addEventListener('DOMContentLoaded', function() {
        // Initialize cart on cart page
        cart.renderCart();
        
        // Setup checkout button
        const checkoutBtn = document.getElementById('checkoutBtn');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => cart.checkout());
        }
        
        // Setup continue shopping button
        const continueBtn = document.getElementById('continueShopping');
        if (continueBtn) {
            continueBtn.addEventListener('click', () => {
                window.location.href = 'store.html';
            });
        }
        
        // Setup clear cart button
        const clearBtn = document.getElementById('clearCartBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => cart.clearCart());
        }
        
        // Setup coupon apply button
        const applyCouponBtn = document.getElementById('applyCouponBtn');
        if (applyCouponBtn) {
            applyCouponBtn.addEventListener('click', () => {
                const couponInput = document.getElementById('couponInput');
                if (couponInput && couponInput.value) {
                    cart.applyCoupon(couponInput.value);
                }
            });
        }
    });
}

// ===== EXPORT FOR USE IN STORE =====
if (typeof window.store !== 'undefined') {
    // Integrate with store if available
    window.store.cartManager = cart;
}

// For debugging
console.log('Cart.js loaded successfully');
console.log('Cart items:', cart.getCartCount());
console.log('Cart total:', cart.getCartTotal());