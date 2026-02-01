/* ============================================
   BXV WEBSITE - ADMIN PANEL SYSTEM
   File: admin.js
   Version: 2.0 | Complete Admin System
   ============================================ */

// ===== ADMIN CONFIGURATION =====
const ADMIN_CONFIG = {
    itemsPerPage: 10,
    autoSaveInterval: 30000, // 30 seconds
    enableBulkActions: true,
    enableExport: true,
    backupInterval: 3600000, // 1 hour
    logRetentionDays: 30
};

// ===== GLOBAL VARIABLES =====
let currentTab = 'products';
let products = [];
let users = [];
let orders = [];
let stats = {};
let selectedItems = [];
let isEditing = false;
let currentEditId = null;

// ===== ADMIN CLASS =====
class AdminManager {
    constructor() {
        this.init();
    }

    init() {
        // Check admin access
        if (!this.checkAdminAccess()) {
            return;
        }

        // Load data
        this.loadData();
        
        // Initialize UI
        this.setupTabs();
        this.setupEventListeners();
        this.updateStats();
        this.setupAutoSave();
        
        // Show initial tab
        this.showTab(currentTab);
    }

    // ===== ACCESS CONTROL =====
    checkAdminAccess() {
        // Check if user is logged in
        if (!window.auth || !window.auth.sessionManager || !window.auth.sessionManager.isLoggedIn()) {
            this.showToast('Please login first', 'error');
            setTimeout(() => window.location.href = 'login.html', 1000);
            return false;
        }

        // Check if user is admin
        if (!window.auth.sessionManager.isAdmin()) {
            this.showToast('Admin access required', 'error');
            setTimeout(() => window.location.href = 'dashboard.html', 1000);
            return false;
        }

        return true;
    }

    // ===== DATA MANAGEMENT =====
    loadData() {
        this.loadProducts();
        this.loadUsers();
        this.loadOrders();
        this.loadStats();
    }

    loadProducts() {
        try {
            const savedProducts = localStorage.getItem('bxv_products');
            products = savedProducts ? JSON.parse(savedProducts) : [...PRODUCTS_DATABASE];
            
            // Initialize if empty
            if (products.length === 0) {
                products = [...PRODUCTS_DATABASE];
                this.saveProducts();
            }
        } catch (error) {
            console.error('Error loading products:', error);
            products = [...PRODUCTS_DATABASE];
        }
    }

    loadUsers() {
        try {
            const savedUsers = localStorage.getItem('bxv_users');
            users = savedUsers ? JSON.parse(savedUsers) : [];
            
            // Add default admin if not exists
            if (!users.some(u => u.username === 'admin')) {
                users.push({
                    id: 1,
                    username: 'admin',
                    email: 'admin@bxv.com',
                    fullName: 'System Administrator',
                    role: 'admin',
                    status: 'active',
                    created: new Date().toISOString(),
                    lastLogin: new Date().toISOString(),
                    premium: true,
                    balance: 0,
                    affiliateCode: 'ADMIN001'
                });
                this.saveUsers();
            }
        } catch (error) {
            console.error('Error loading users:', error);
            users = [];
        }
    }

    loadOrders() {
        try {
            const savedOrders = localStorage.getItem('bxv_orders');
            orders = savedOrders ? JSON.parse(savedOrders) : this.generateSampleOrders();
            
            if (orders.length === 0) {
                orders = this.generateSampleOrders();
                this.saveOrders();
            }
        } catch (error) {
            console.error('Error loading orders:', error);
            orders = this.generateSampleOrders();
        }
    }

    loadStats() {
        try {
            const savedStats = localStorage.getItem('bxv_stats');
            stats = savedStats ? JSON.parse(savedStats) : this.calculateStats();
        } catch (error) {
            console.error('Error loading stats:', error);
            stats = this.calculateStats();
        }
    }

    saveProducts() {
        try {
            localStorage.setItem('bxv_products', JSON.stringify(products));
        } catch (error) {
            console.error('Error saving products:', error);
        }
    }

    saveUsers() {
        try {
            localStorage.setItem('bxv_users', JSON.stringify(users));
        } catch (error) {
            console.error('Error saving users:', error);
        }
    }

    saveOrders() {
        try {
            localStorage.setItem('bxv_orders', JSON.stringify(orders));
        } catch (error) {
            console.error('Error saving orders:', error);
        }
    }

    saveStats() {
        try {
            localStorage.setItem('bxv_stats', JSON.stringify(stats));
        } catch (error) {
            console.error('Error saving stats:', error);
        }
    }

    generateSampleOrders() {
        const sampleOrders = [];
        const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
        const productsList = products.length > 0 ? products : PRODUCTS_DATABASE;
        
        for (let i = 1; i <= 20; i++) {
            const productCount = Math.floor(Math.random() * 3) + 1;
            const items = [];
            let total = 0;
            
            for (let j = 0; j < productCount; j++) {
                const product = productsList[Math.floor(Math.random() * productsList.length)];
                const quantity = Math.floor(Math.random() * 3) + 1;
                items.push({
                    productId: product.id,
                    name: product.name,
                    price: product.price,
                    quantity: quantity,
                    total: product.price * quantity
                });
                total += product.price * quantity;
            }
            
            sampleOrders.push({
                id: `ORD${1000 + i}`,
                userId: Math.floor(Math.random() * 5) + 1,
                userName: `User${i}`,
                items: items,
                total: total,
                status: statuses[Math.floor(Math.random() * statuses.length)],
                paymentMethod: ['card', 'paypal', 'crypto'][Math.floor(Math.random() * 3)],
                date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
                shippingAddress: `Address ${i}, City, Country`
            });
        }
        
        return sampleOrders;
    }

    calculateStats() {
        const today = new Date();
        const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

        const recentOrders = orders.filter(order => new Date(order.date) >= lastMonth);
        const recentRevenue = recentOrders.reduce((sum, order) => sum + order.total, 0);
        
        const activeUsers = users.filter(user => user.status === 'active').length;
        const newUsers = users.filter(user => new Date(user.created) >= lastWeek).length;
        
        const lowStockProducts = products.filter(p => p.stock > 0 && p.stock <= 10).length;
        const outOfStockProducts = products.filter(p => p.stock <= 0).length;

        const pendingOrders = orders.filter(o => o.status === 'pending').length;
        const processingOrders = orders.filter(o => o.status === 'processing').length;

        return {
            totalRevenue: orders.reduce((sum, order) => sum + order.total, 0),
            monthlyRevenue: recentRevenue,
            totalOrders: orders.length,
            activeUsers: activeUsers,
            newUsers: newUsers,
            totalProducts: products.length,
            lowStockProducts: lowStockProducts,
            outOfStockProducts: outOfStockProducts,
            pendingOrders: pendingOrders,
            processingOrders: processingOrders,
            averageOrderValue: orders.length > 0 ? (orders.reduce((sum, order) => sum + order.total, 0) / orders.length).toFixed(2) : 0,
            conversionRate: users.length > 0 ? ((orders.length / users.length) * 100).toFixed(2) : 0
        };
    }

    // ===== TAB MANAGEMENT =====
    setupTabs() {
        const tabButtons = document.querySelectorAll('.admin-tab');
        tabButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const tabName = e.target.dataset.tab;
                this.showTab(tabName);
            });
        });
    }

    showTab(tabName) {
        currentTab = tabName;
        
        // Update active tab button
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.tab === tabName) {
                tab.classList.add('active');
            }
        });
        
        // Hide all tab contents
        document.querySelectorAll('.tab-content').forEach(content => {
            content.style.display = 'none';
        });
        
        // Show selected tab content
        const tabContent = document.getElementById(`${tabName}Tab`);
        if (tabContent) {
            tabContent.style.display = 'block';
        }
        
        // Load tab data
        this.loadTabData(tabName);
        
        // Update URL
        history.pushState(null, null, `#${tabName}`);
    }

    loadTabData(tabName) {
        switch (tabName) {
            case 'products':
                this.renderProductsTable();
                break;
            case 'orders':
                this.renderOrdersTable();
                break;
            case 'users':
                this.renderUsersTable();
                break;
            case 'analytics':
                this.renderAnalytics();
                break;
            case 'settings':
                this.renderSettings();
                break;
            case 'backup':
                this.renderBackupInfo();
                break;
        }
    }

    // ===== PRODUCTS MANAGEMENT =====
    renderProductsTable() {
        const container = document.getElementById('productsTable');
        if (!container) return;

        container.innerHTML = `
            <div class="table-header">
                <div class="table-actions">
                    <button class="btn btn-primary" onclick="admin.showProductForm()">
                        <i class="fas fa-plus"></i> Add Product
                    </button>
                    ${ADMIN_CONFIG.enableBulkActions ? `
                        <button class="btn btn-secondary" onclick="admin.bulkDeleteProducts()" 
                                ${selectedItems.length === 0 ? 'disabled' : ''}>
                            <i class="fas fa-trash"></i> Delete Selected (${selectedItems.length})
                        </button>
                    ` : ''}
                </div>
                <div class="table-search">
                    <input type="text" id="productSearch" placeholder="Search products..." 
                           class="dark-input" onkeyup="admin.searchProducts()">
                    <select id="productCategoryFilter" class="dark-input" onchange="admin.filterProducts()">
                        <option value="all">All Categories</option>
                        <option value="discord">Discord</option>
                        <option value="tools">Tools</option>
                    </select>
                    <select id="productStockFilter" class="dark-input" onchange="admin.filterProducts()">
                        <option value="all">All Stock</option>
                        <option value="in-stock">In Stock</option>
                        <option value="low-stock">Low Stock</option>
                        <option value="out-of-stock">Out of Stock</option>
                    </select>
                </div>
            </div>
            <div class="table-container">
                <table class="admin-table">
                    <thead>
                        <tr>
                            ${ADMIN_CONFIG.enableBulkActions ? `
                                <th style="width: 50px;">
                                    <input type="checkbox" id="selectAllProducts" onchange="admin.toggleSelectAll('products')">
                                </th>
                            ` : ''}
                            <th>ID</th>
                            <th>Name</th>
                            <th>Category</th>
                            <th>Price</th>
                            <th>Stock</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="productsTableBody">
                        <!-- Products will be rendered here -->
                    </tbody>
                </table>
            </div>
            <div class="table-footer">
                <div class="table-pagination" id="productsPagination"></div>
                <div class="table-info">
                    Showing ${Math.min(products.length, ADMIN_CONFIG.itemsPerPage)} of ${products.length} products
                </div>
            </div>
        `;

        this.renderProductsTableBody();
    }

    renderProductsTableBody() {
        const container = document.getElementById('productsTableBody');
        if (!container) return;

        // Apply filters
        let filteredProducts = [...products];
        const searchQuery = document.getElementById('productSearch')?.value.toLowerCase() || '';
        const categoryFilter = document.getElementById('productCategoryFilter')?.value;
        const stockFilter = document.getElementById('productStockFilter')?.value;

        if (searchQuery) {
            filteredProducts = filteredProducts.filter(p => 
                p.name.toLowerCase().includes(searchQuery) ||
                p.description.toLowerCase().includes(searchQuery) ||
                p.sku.toLowerCase().includes(searchQuery)
            );
        }

        if (categoryFilter && categoryFilter !== 'all') {
            filteredProducts = filteredProducts.filter(p => p.category === categoryFilter);
        }

        if (stockFilter && stockFilter !== 'all') {
            switch (stockFilter) {
                case 'in-stock':
                    filteredProducts = filteredProducts.filter(p => p.stock > 10);
                    break;
                case 'low-stock':
                    filteredProducts = filteredProducts.filter(p => p.stock > 0 && p.stock <= 10);
                    break;
                case 'out-of-stock':
                    filteredProducts = filteredProducts.filter(p => p.stock <= 0);
                    break;
            }
        }

        // Clear container
        container.innerHTML = '';

        // Render products
        filteredProducts.forEach((product, index) => {
            const isSelected = selectedItems.includes(product.id);
            const row = document.createElement('tr');
            row.innerHTML = `
                ${ADMIN_CONFIG.enableBulkActions ? `
                    <td>
                        <input type="checkbox" ${isSelected ? 'checked' : ''} 
                               onchange="admin.toggleSelectItem(${product.id}, 'products')">
                    </td>
                ` : ''}
                <td>${product.id}</td>
                <td>
                    <div class="product-info">
                        <div class="product-image-small">${product.image}</div>
                        <div class="product-details">
                            <strong>${product.name}</strong>
                            <small>SKU: ${product.sku}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="category-badge category-${product.category}">
                        ${product.category}
                    </span>
                </td>
                <td>
                    <strong>₹${product.price}</strong>
                    ${product.originalPrice > product.price ? 
                        `<small class="original-price">₹${product.originalPrice}</small>` : ''}
                </td>
                <td>
                    <div class="stock-indicator ${product.stock > 10 ? 'stock-high' : 
                                                product.stock > 0 ? 'stock-low' : 'stock-out'}">
                        ${product.stock}
                    </div>
                </td>
                <td>
                    <span class="status-badge status-${product.status || 'active'}">
                        ${product.status || 'Active'}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon" title="Edit" onclick="admin.editProduct(${product.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon" title="Duplicate" onclick="admin.duplicateProduct(${product.id})">
                            <i class="fas fa-copy"></i>
                        </button>
                        <button class="btn-icon btn-danger" title="Delete" onclick="admin.deleteProduct(${product.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                        <button class="btn-icon btn-info" title="Quick View" onclick="admin.quickViewProduct(${product.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </td>
            `;
            container.appendChild(row);
        });

        // Update select all checkbox
        const selectAll = document.getElementById('selectAllProducts');
        if (selectAll) {
            const allProductIds = filteredProducts.map(p => p.id);
            const allSelected = allProductIds.length > 0 && 
                               allProductIds.every(id => selectedItems.includes(id));
            selectAll.checked = allSelected;
            selectAll.indeterminate = !allSelected && 
                                     allProductIds.some(id => selectedItems.includes(id));
        }

        // Update pagination
        this.updatePagination('products', filteredProducts.length);
    }

    showProductForm(product = null) {
        isEditing = !!product;
        currentEditId = product?.id || null;

        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h3 class="modal-title">
                        <i class="fas ${isEditing ? 'fa-edit' : 'fa-plus'}"></i>
                        ${isEditing ? 'Edit Product' : 'Add New Product'}
                    </h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="productForm" onsubmit="admin.saveProduct(event)">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="productName">Product Name *</label>
                                <input type="text" id="productName" class="dark-input" 
                                       value="${product?.name || ''}" required>
                            </div>
                            <div class="form-group">
                                <label for="productSKU">SKU *</label>
                                <input type="text" id="productSKU" class="dark-input" 
                                       value="${product?.sku || `PROD-${Date.now()}`}" required>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="productCategory">Category *</label>
                                <select id="productCategory" class="dark-input" required>
                                    <option value="">Select Category</option>
                                    <option value="discord" ${product?.category === 'discord' ? 'selected' : ''}>Discord</option>
                                    <option value="tools" ${product?.category === 'tools' ? 'selected' : ''}>Tools</option>
                                    <option value="digital" ${product?.category === 'digital' ? 'selected' : ''}>Digital</option>
                                    <option value="service" ${product?.category === 'service' ? 'selected' : ''}>Service</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="productSubcategory">Subcategory</label>
                                <input type="text" id="productSubcategory" class="dark-input" 
                                       value="${product?.subcategory || ''}" placeholder="e.g., nitro, boost, etc.">
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="productPrice">Price (₹) *</label>
                                <input type="number" id="productPrice" class="dark-input" 
                                       value="${product?.price || ''}" min="0" step="0.01" required>
                            </div>
                            <div class="form-group">
                                <label for="productOriginalPrice">Original Price (₹)</label>
                                <input type="number" id="productOriginalPrice" class="dark-input" 
                                       value="${product?.originalPrice || ''}" min="0" step="0.01">
                            </div>
                            <div class="form-group">
                                <label for="productStock">Stock *</label>
                                <input type="number" id="productStock" class="dark-input" 
                                       value="${product?.stock || '0'}" min="0" required>
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label for="productDescription">Description *</label>
                            <textarea id="productDescription" class="dark-textarea" rows="3" required>${product?.description || ''}</textarea>
                        </div>
                        
                        <div class="form-group">
                            <label for="productFeatures">Features (One per line)</label>
                            <textarea id="productFeatures" class="dark-textarea" rows="3">${product?.features ? product.features.join('\n') : ''}</textarea>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="productRating">Rating (0-5)</label>
                                <input type="number" id="productRating" class="dark-input" 
                                       value="${product?.rating || '4.5'}" min="0" max="5" step="0.1">
                            </div>
                            <div class="form-group">
                                <label for="productReviews">Reviews Count</label>
                                <input type="number" id="productReviews" class="dark-input" 
                                       value="${product?.reviews || '0'}" min="0">
                            </div>
                            <div class="form-group">
                                <label for="productStatus">Status</label>
                                <select id="productStatus" class="dark-input">
                                    <option value="active" ${product?.status === 'active' ? 'selected' : ''}>Active</option>
                                    <option value="inactive" ${product?.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                                    <option value="hot" ${product?.status === 'hot' ? 'selected' : ''}>Hot</option>
                                    <option value="new" ${product?.status === 'new' ? 'selected' : ''}>New</option>
                                    <option value="sale" ${product?.status === 'sale' ? 'selected' : ''}>Sale</option>
                                    <option value="trending" ${product?.status === 'trending' ? 'selected' : ''}>Trending</option>
                                    <option value="premium" ${product?.status === 'premium' ? 'selected' : ''}>Premium</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label for="productTags">Tags (comma separated)</label>
                            <input type="text" id="productTags" class="dark-input" 
                                   value="${product?.tags ? product.tags.join(', ') : ''}" 
                                   placeholder="e.g., discord, nitro, premium">
                        </div>
                        
                        <div class="form-group">
                            <label for="productImage">Image (Emoji or URL)</label>
                            <input type="text" id="productImage" class="dark-input" 
                                   value="${product?.image || '📦'}" placeholder="e.g., 🎮 or https://...">
                        </div>
                        
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="productFeatured" ${product?.featured ? 'checked' : ''}>
                                Featured Product
                            </label>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                    <button class="btn btn-primary" onclick="document.getElementById('productForm').submit()">
                        <i class="fas fa-save"></i> ${isEditing ? 'Update Product' : 'Save Product'}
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

    saveProduct(event) {
        event.preventDefault();
        
        const formData = {
            id: isEditing ? currentEditId : products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1,
            name: document.getElementById('productName').value,
            sku: document.getElementById('productSKU').value,
            category: document.getElementById('productCategory').value,
            subcategory: document.getElementById('productSubcategory').value || '',
            price: parseFloat(document.getElementById('productPrice').value),
            originalPrice: document.getElementById('productOriginalPrice').value ? 
                          parseFloat(document.getElementById('productOriginalPrice').value) : 
                          parseFloat(document.getElementById('productPrice').value),
            stock: parseInt(document.getElementById('productStock').value),
            description: document.getElementById('productDescription').value,
            features: document.getElementById('productFeatures').value ? 
                     document.getElementById('productFeatures').value.split('\n').filter(f => f.trim()) : [],
            rating: parseFloat(document.getElementById('productRating').value) || 4.5,
            reviews: parseInt(document.getElementById('productReviews').value) || 0,
            status: document.getElementById('productStatus').value,
            tags: document.getElementById('productTags').value ? 
                  document.getElementById('productTags').value.split(',').map(t => t.trim()) : [],
            image: document.getElementById('productImage').value || '📦',
            featured: document.getElementById('productFeatured').checked,
            added: isEditing ? (products.find(p => p.id === currentEditId)?.added || new Date().toISOString()) : 
                              new Date().toISOString()
        };

        if (isEditing) {
            // Update existing product
            const index = products.findIndex(p => p.id === currentEditId);
            if (index !== -1) {
                products[index] = { ...products[index], ...formData };
                this.showToast('Product updated successfully', 'success');
            }
        } else {
            // Add new product
            products.push(formData);
            this.showToast('Product added successfully', 'success');
        }

        this.saveProducts();
        this.renderProductsTableBody();
        
        // Close modal
        const modal = document.querySelector('.modal.show');
        if (modal) modal.remove();
        document.body.style.overflow = '';
    }

    editProduct(productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
            this.showProductForm(product);
        }
    }

    duplicateProduct(productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
            const newProduct = {
                ...product,
                id: products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1,
                sku: `${product.sku}-COPY-${Date.now()}`,
                name: `${product.name} (Copy)`,
                added: new Date().toISOString()
            };
            
            products.push(newProduct);
            this.saveProducts();
            this.renderProductsTableBody();
            this.showToast('Product duplicated successfully', 'success');
        }
    }

    deleteProduct(productId) {
        if (!confirm('Are you sure you want to delete this product?')) {
            return;
        }

        const index = products.findIndex(p => p.id === productId);
        if (index !== -1) {
            products.splice(index, 1);
            this.saveProducts();
            this.renderProductsTableBody();
            this.showToast('Product deleted successfully', 'success');
        }
    }

    bulkDeleteProducts() {
        if (selectedItems.length === 0) {
            this.showToast('No products selected', 'warning');
            return;
        }

        if (!confirm(`Are you sure you want to delete ${selectedItems.length} selected products?`)) {
            return;
        }

        products = products.filter(p => !selectedItems.includes(p.id));
        selectedItems = [];
        this.saveProducts();
        this.renderProductsTableBody();
        this.showToast(`${selectedItems.length} products deleted successfully`, 'success');
    }

    quickViewProduct(productId) {
        const product = products.find(p => p.id === productId);
        if (!product) return;

        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h3 class="modal-title">${product.name}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="product-quick-view">
                        <div class="product-image-large">${product.image}</div>
                        <div class="product-details">
                            <div class="product-meta">
                                <span class="category-badge category-${product.category}">${product.category}</span>
                                <span class="sku">SKU: ${product.sku}</span>
                            </div>
                            <h4>${product.name}</h4>
                            <div class="product-price">
                                <strong>₹${product.price}</strong>
                                ${product.originalPrice > product.price ? 
                                    `<span class="original-price">₹${product.originalPrice}</span>` : ''}
                            </div>
                            <div class="product-stock">
                                <i class="fas fa-box"></i>
                                <span class="${product.stock > 10 ? 'stock-high' : 
                                             product.stock > 0 ? 'stock-low' : 'stock-out'}">
                                    ${product.stock} in stock
                                </span>
                            </div>
                            <div class="product-rating">
                                <div class="stars">
                                    ${this.generateStars(product.rating)}
                                </div>
                                <span>${product.rating} (${product.reviews} reviews)</span>
                            </div>
                            <div class="product-description">
                                <h5>Description:</h5>
                                <p>${product.description}</p>
                            </div>
                            ${product.features.length > 0 ? `
                                <div class="product-features">
                                    <h5>Features:</h5>
                                    <ul>
                                        ${product.features.map(f => `<li>${f}</li>`).join('')}
                                    </ul>
                                </div>
                            ` : ''}
                            <div class="product-tags">
                                <h5>Tags:</h5>
                                <div class="tags">
                                    ${product.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Close
                    </button>
                    <button class="btn btn-primary" onclick="admin.editProduct(${product.id}); this.closest('.modal').remove()">
                        <i class="fas fa-edit"></i> Edit Product
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                document.body.style.overflow = '';
            }
        });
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

    searchProducts() {
        this.renderProductsTableBody();
    }

    filterProducts() {
        this.renderProductsTableBody();
    }

    toggleSelectAll(source) {
        const selectAll = document.getElementById(`selectAll${source.charAt(0).toUpperCase() + source.slice(1)}`);
        if (!selectAll) return;

        const checkboxes = document.querySelectorAll(`#${source}TableBody input[type="checkbox"]`);
        
        if (selectAll.checked) {
            // Get all visible product IDs
            const visibleRows = document.querySelectorAll(`#${source}TableBody tr`);
            const newSelected = [];
            
            visibleRows.forEach(row => {
                const id = parseInt(row.cells[1]?.textContent || row.cells[0]?.textContent);
                if (id && !isNaN(id)) {
                    newSelected.push(id);
                }
            });
            
            selectedItems = [...new Set([...selectedItems, ...newSelected])];
            
            checkboxes.forEach(checkbox => {
                checkbox.checked = true;
            });
        } else {
            // Remove all visible product IDs
            const visibleRows = document.querySelectorAll(`#${source}TableBody tr`);
            const idsToRemove = [];
            
            visibleRows.forEach(row => {
                const id = parseInt(row.cells[1]?.textContent || row.cells[0]?.textContent);
                if (id && !isNaN(id)) {
                    idsToRemove.push(id);
                }
            });
            
            selectedItems = selectedItems.filter(id => !idsToRemove.includes(id));
            
            checkboxes.forEach(checkbox => {
                checkbox.checked = false;
            });
        }

        this.updateBulkActions();
    }

    toggleSelectItem(itemId, source) {
        const index = selectedItems.indexOf(itemId);
        
        if (index === -1) {
            selectedItems.push(itemId);
        } else {
            selectedItems.splice(index, 1);
        }
        
        this.updateBulkActions();
        this.updateSelectAllCheckbox(source);
    }

    updateSelectAllCheckbox(source) {
        const selectAll = document.getElementById(`selectAll${source.charAt(0).toUpperCase() + source.slice(1)}`);
        if (!selectAll) return;

        const visibleRows = document.querySelectorAll(`#${source}TableBody tr`);
        const visibleIds = [];
        
        visibleRows.forEach(row => {
            const id = parseInt(row.cells[1]?.textContent || row.cells[0]?.textContent);
            if (id && !isNaN(id)) {
                visibleIds.push(id);
            }
        });

        const allVisibleSelected = visibleIds.length > 0 && 
                                   visibleIds.every(id => selectedItems.includes(id));
        const someVisibleSelected = visibleIds.some(id => selectedItems.includes(id));
        
        selectAll.checked = allVisibleSelected;
        selectAll.indeterminate = !allVisibleSelected && someVisibleSelected;
    }

    updateBulkActions() {
        const bulkDeleteBtn = document.querySelector('button[onclick*="bulkDelete"]');
        if (bulkDeleteBtn) {
            bulkDeleteBtn.disabled = selectedItems.length === 0;
            bulkDeleteBtn.innerHTML = `<i class="fas fa-trash"></i> Delete Selected (${selectedItems.length})`;
        }
    }

    // ===== ORDERS MANAGEMENT =====
    renderOrdersTable() {
        const container = document.getElementById('ordersTable');
        if (!container) return;

        container.innerHTML = `
            <div class="table-header">
                <div class="table-actions">
                    <button class="btn btn-primary" onclick="admin.exportOrders()">
                        <i class="fas fa-download"></i> Export Orders
                    </button>
                    <select id="orderStatusFilter" class="dark-input" onchange="admin.filterOrders()">
                        <option value="all">All Status</option>
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>
                <div class="table-search">
                    <input type="text" id="orderSearch" placeholder="Search orders..." 
                           class="dark-input" onkeyup="admin.searchOrders()">
                    <input type="date" id="orderDateFrom" class="dark-input" onchange="admin.filterOrders()">
                    <input type="date" id="orderDateTo" class="dark-input" onchange="admin.filterOrders()">
                </div>
            </div>
            <div class="table-container">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Customer</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Date</th>
                            <th>Payment</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="ordersTableBody">
                        <!-- Orders will be rendered here -->
                    </tbody>
                </table>
            </div>
            <div class="table-footer">
                <div class="table-pagination" id="ordersPagination"></div>
                <div class="table-info">
                    Showing ${Math.min(orders.length, ADMIN_CONFIG.itemsPerPage)} of ${orders.length} orders
                </div>
            </div>
        `;

        // Set date filter defaults
        const today = new Date();
        const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
        
        const dateFrom = document.getElementById('orderDateFrom');
        const dateTo = document.getElementById('orderDateTo');
        
        if (dateFrom) dateFrom.value = lastMonth.toISOString().split('T')[0];
        if (dateTo) dateTo.value = today.toISOString().split('T')[0];

        this.renderOrdersTableBody();
    }

    renderOrdersTableBody() {
        const container = document.getElementById('ordersTableBody');
        if (!container) return;

        // Apply filters
        let filteredOrders = [...orders];
        const searchQuery = document.getElementById('orderSearch')?.value.toLowerCase() || '';
        const statusFilter = document.getElementById('orderStatusFilter')?.value;
        const dateFrom = document.getElementById('orderDateFrom')?.value;
        const dateTo = document.getElementById('orderDateTo')?.value;

        if (searchQuery) {
            filteredOrders = filteredOrders.filter(order => 
                order.id.toLowerCase().includes(searchQuery) ||
                order.userName.toLowerCase().includes(searchQuery) ||
                order.items.some(item => item.name.toLowerCase().includes(searchQuery))
            );
        }

        if (statusFilter && statusFilter !== 'all') {
            filteredOrders = filteredOrders.filter(order => order.status === statusFilter);
        }

        if (dateFrom) {
            const fromDate = new Date(dateFrom);
            filteredOrders = filteredOrders.filter(order => new Date(order.date) >= fromDate);
        }

        if (dateTo) {
            const toDate = new Date(dateTo);
            toDate.setHours(23, 59, 59, 999);
            filteredOrders = filteredOrders.filter(order => new Date(order.date) <= toDate);
        }

        // Clear container
        container.innerHTML = '';

        // Render orders
        filteredOrders.forEach(order => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${order.id}</strong></td>
                <td>
                    <div class="user-info-small">
                        <strong>${order.userName}</strong>
                        <small>ID: ${order.userId}</small>
                    </div>
                </td>
                <td>
                    <div class="order-items">
                        ${order.items.slice(0, 2).map(item => `
                            <div class="order-item">
                                ${item.name} (x${item.quantity})
                            </div>
                        `).join('')}
                        ${order.items.length > 2 ? 
                            `<div class="order-more">+${order.items.length - 2} more</div>` : ''}
                    </div>
                </td>
                <td><strong>₹${order.total}</strong></td>
                <td>
                    <span class="status-badge status-${order.status}">
                        ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                </td>
                <td>${new Date(order.date).toLocaleDateString()}</td>
                <td>
                    <span class="payment-method payment-${order.paymentMethod}">
                        ${order.paymentMethod}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon" title="View Details" onclick="admin.viewOrderDetails('${order.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-icon" title="Update Status" onclick="admin.updateOrderStatus('${order.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon btn-danger" title="Cancel Order" 
                                onclick="admin.cancelOrder('${order.id}')" ${order.status === 'cancelled' ? 'disabled' : ''}>
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </td>
            `;
            container.appendChild(row);
        });

        // Update pagination
        this.updatePagination('orders', filteredOrders.length);
    }

    viewOrderDetails(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;

        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h3 class="modal-title">Order Details: ${order.id}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="order-details">
                        <div class="order-section">
                            <h4><i class="fas fa-user"></i> Customer Information</h4>
                            <div class="info-grid">
                                <div class="info-item">
                                    <label>Customer ID:</label>
                                    <span>${order.userId}</span>
                                </div>
                                <div class="info-item">
                                    <label>Customer Name:</label>
                                    <span>${order.userName}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="order-section">
                            <h4><i class="fas fa-shopping-cart"></i> Order Items</h4>
                            <table class="order-items-table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Price</th>
                                        <th>Quantity</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${order.items.map(item => `
                                        <tr>
                                            <td>${item.name}</td>
                                            <td>₹${item.price}</td>
                                            <td>${item.quantity}</td>
                                            <td>₹${item.total}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colspan="3" style="text-align: right;"><strong>Order Total:</strong></td>
                                        <td><strong>₹${order.total}</strong></td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                        
                        <div class="order-section">
                            <h4><i class="fas fa-info-circle"></i> Order Information</h4>
                            <div class="info-grid">
                                <div class="info-item">
                                    <label>Order Date:</label>
                                    <span>${new Date(order.date).toLocaleString()}</span>
                                </div>
                                <div class="info-item">
                                    <label>Order Status:</label>
                                    <span class="status-badge status-${order.status}">
                                        ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                    </span>
                                </div>
                                <div class="info-item">
                                    <label>Payment Method:</label>
                                    <span class="payment-method payment-${order.paymentMethod}">
                                        ${order.paymentMethod}
                                    </span>
                                </div>
                                <div class="info-item">
                                    <label>Shipping Address:</label>
                                    <span>${order.shippingAddress}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="order-section">
                            <h4><i class="fas fa-history"></i> Order History</h4>
                            <div class="order-timeline">
                                <div class="timeline-item">
                                    <div class="timeline-date">${new Date(order.date).toLocaleDateString()}</div>
                                    <div class="timeline-content">
                                        <strong>Order Placed</strong>
                                        <p>Order was placed by customer</p>
                                    </div>
                                </div>
                                ${order.status === 'cancelled' ? `
                                    <div class="timeline-item">
                                        <div class="timeline-date">${new Date().toLocaleDateString()}</div>
                                        <div class="timeline-content">
                                            <strong>Order Cancelled</strong>
                                            <p>Order was cancelled by admin</p>
                                        </div>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Close
                    </button>
                    <button class="btn btn-primary" onclick="admin.printOrder('${order.id}')">
                        <i class="fas fa-print"></i> Print Invoice
                    </button>
                    ${order.status !== 'cancelled' ? `
                        <button class="btn btn-warning" onclick="admin.updateOrderStatus('${order.id}')">
                            <i class="fas fa-edit"></i> Update Status
                        </button>
                    ` : ''}
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                document.body.style.overflow = '';
            }
        });
    }

    updateOrderStatus(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;

        const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
        const currentIndex = statuses.indexOf(order.status);
        
        let newStatus = prompt(`Current status: ${order.status}\n\nEnter new status (${statuses.join(', ')}):`, order.status);
        
        if (newStatus && statuses.includes(newStatus.toLowerCase())) {
            order.status = newStatus.toLowerCase();
            this.saveOrders();
            this.renderOrdersTableBody();
            this.showToast(`Order ${orderId} status updated to ${newStatus}`, 'success');
        } else if (newStatus) {
            this.showToast('Invalid status. Please enter one of: ' + statuses.join(', '), 'error');
        }
    }

    cancelOrder(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;

        if (order.status === 'cancelled') {
            this.showToast('Order is already cancelled', 'warning');
            return;
        }

        if (confirm(`Are you sure you want to cancel order ${orderId}?`)) {
            order.status = 'cancelled';
            this.saveOrders();
            this.renderOrdersTableBody();
            this.showToast(`Order ${orderId} has been cancelled`, 'success');
        }
    }

    printOrder(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;

        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
            <head>
                <title>Invoice - ${order.id}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; }
                    .invoice-header { text-align: center; margin-bottom: 30px; }
                    .invoice-details { margin-bottom: 30px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                    th { background-color: #f5f5f5; }
                    .total-row { font-weight: bold; background-color: #f5f5f5; }
                    @media print {
                        .no-print { display: none; }
                        body { padding: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="invoice-header">
                    <h1>BXV Store - Invoice</h1>
                    <p>Order ID: ${order.id}</p>
                    <p>Date: ${new Date(order.date).toLocaleString()}</p>
                </div>
                
                <div class="invoice-details">
                    <h3>Customer Information</h3>
                    <p><strong>Customer:</strong> ${order.userName}</p>
                    <p><strong>Customer ID:</strong> ${order.userId}</p>
                    <p><strong>Shipping Address:</strong> ${order.shippingAddress}</p>
                </div>
                
                <h3>Order Items</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Price</th>
                            <th>Quantity</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${order.items.map(item => `
                            <tr>
                                <td>${item.name}</td>
                                <td>₹${item.price}</td>
                                <td>${item.quantity}</td>
                                <td>₹${item.total}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr class="total-row">
                            <td colspan="3" style="text-align: right;">Total Amount:</td>
                            <td>₹${order.total}</td>
                        </tr>
                    </tfoot>
                </table>
                
                <div class="invoice-details">
                    <h3>Payment Information</h3>
                    <p><strong>Payment Method:</strong> ${order.paymentMethod}</p>
                    <p><strong>Order Status:</strong> ${order.status}</p>
                </div>
                
                <div class="no-print" style="margin-top: 50px; text-align: center;">
                    <button onclick="window.print()">Print Invoice</button>
                    <button onclick="window.close()">Close</button>
                </div>
                
                <script>
                    window.onload = function() {
                        window.print();
                    }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    }

    exportOrders() {
        const orderData = JSON.stringify(orders, null, 2);
        const blob = new Blob([orderData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `bxv-orders-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Orders exported successfully!', 'success');
    }

    searchOrders() {
        this.renderOrdersTableBody();
    }

    filterOrders() {
        this.renderOrdersTableBody();
    }

    // ===== USERS MANAGEMENT =====
    renderUsersTable() {
        const container = document.getElementById('usersTable');
        if (!container) return;

        container.innerHTML = `
            <div class="table-header">
                <div class="table-actions">
                    <button class="btn btn-primary" onclick="admin.addUser()">
                        <i class="fas fa-plus"></i> Add User
                    </button>
                    <select id="userRoleFilter" class="dark-input" onchange="admin.filterUsers()">
                        <option value="all">All Roles</option>
                        <option value="admin">Admin</option>
                        <option value="user">User</option>
                        <option value="premium">Premium</option>
                    </select>
                    <select id="userStatusFilter" class="dark-input" onchange="admin.filterUsers()">
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="suspended">Suspended</option>
                    </select>
                </div>
                <div class="table-search">
                    <input type="text" id="userSearch" placeholder="Search users..." 
                           class="dark-input" onkeyup="admin.searchUsers()">
                </div>
            </div>
            <div class="table-container">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>User</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Balance</th>
                            <th>Joined</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="usersTableBody">
                        <!-- Users will be rendered here -->
                    </tbody>
                </table>
            </div>
            <div class="table-footer">
                <div class="table-pagination" id="usersPagination"></div>
                <div class="table-info">
                    Showing ${Math.min(users.length, ADMIN_CONFIG.itemsPerPage)} of ${users.length} users
                </div>
            </div>
        `;

        this.renderUsersTableBody();
    }

    renderUsersTableBody() {
        const container = document.getElementById('usersTableBody');
        if (!container) return;

        // Apply filters
        let filteredUsers = [...users];
        const searchQuery = document.getElementById('userSearch')?.value.toLowerCase() || '';
        const roleFilter = document.getElementById('userRoleFilter')?.value;
        const statusFilter = document.getElementById('userStatusFilter')?.value;

        if (searchQuery) {
            filteredUsers = filteredUsers.filter(user => 
                user.username.toLowerCase().includes(searchQuery) ||
                user.email.toLowerCase().includes(searchQuery) ||
                user.fullName.toLowerCase().includes(searchQuery)
            );
        }

        if (roleFilter && roleFilter !== 'all') {
            if (roleFilter === 'premium') {
                filteredUsers = filteredUsers.filter(user => user.premium === true);
            } else {
                filteredUsers = filteredUsers.filter(user => user.role === roleFilter);
            }
        }

        if (statusFilter && statusFilter !== 'all') {
            filteredUsers = filteredUsers.filter(user => user.status === statusFilter);
        }

        // Clear container
        container.innerHTML = '';

        // Render users
        filteredUsers.forEach(user => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${user.id || user.username}</td>
                <td>
                    <div class="user-info-small">
                        <strong>${user.username}</strong>
                        <small>${user.fullName}</small>
                    </div>
                </td>
                <td>${user.email}</td>
                <td>
                    <span class="role-badge role-${user.role} ${user.premium ? 'premium' : ''}">
                        ${user.role}${user.premium ? ' (Premium)' : ''}
                    </span>
                </td>
                <td>
                    <span class="status-badge status-${user.status}">
                        ${user.status}
                    </span>
                </td>
                <td><strong>₹${user.balance || 0}</strong></td>
                <td>${new Date(user.created).toLocaleDateString()}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon" title="Edit User" onclick="admin.editUser('${user.username}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon" title="View Details" onclick="admin.viewUserDetails('${user.username}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${user.username !== 'admin' ? `
                            <button class="btn-icon btn-danger" title="Delete User" 
                                    onclick="admin.deleteUser('${user.username}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
            `;
            container.appendChild(row);
        });

        // Update pagination
        this.updatePagination('users', filteredUsers.length);
    }

    addUser() {
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h3 class="modal-title"><i class="fas fa-user-plus"></i> Add New User</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="userForm" onsubmit="admin.saveUser(event)">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="userUsername">Username *</label>
                                <input type="text" id="userUsername" class="dark-input" required>
                            </div>
                            <div class="form-group">
                                <label for="userEmail">Email *</label>
                                <input type="email" id="userEmail" class="dark-input" required>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="userFullName">Full Name</label>
                                <input type="text" id="userFullName" class="dark-input">
                            </div>
                            <div class="form-group">
                                <label for="userPassword">Password *</label>
                                <input type="password" id="userPassword" class="dark-input" required>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="userRole">Role *</label>
                                <select id="userRole" class="dark-input" required>
                                    <option value="user">User</option>
                                    <option value="admin">Admin</option>
                                    <option value="moderator">Moderator</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="userStatus">Status *</label>
                                <select id="userStatus" class="dark-input" required>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                    <option value="suspended">Suspended</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="userBalance">Balance (₹)</label>
                                <input type="number" id="userBalance" class="dark-input" value="0" min="0" step="0.01">
                            </div>
                            <div class="form-group">
                                <label>
                                    <input type="checkbox" id="userPremium">
                                    Premium User
                                </label>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                    <button class="btn btn-primary" onclick="document.getElementById('userForm').submit()">
                        <i class="fas fa-save"></i> Save User
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                document.body.style.overflow = '';
            }
        });
    }

    saveUser(event) {
        event.preventDefault();
        
        const userData = {
            id: users.length > 0 ? Math.max(...users.map(u => u.id || 0)) + 1 : 1,
            username: document.getElementById('userUsername').value,
            email: document.getElementById('userEmail').value,
            fullName: document.getElementById('userFullName').value || document.getElementById('userUsername').value,
            password: document.getElementById('userPassword').value,
            role: document.getElementById('userRole').value,
            status: document.getElementById('userStatus').value,
            balance: parseFloat(document.getElementById('userBalance').value) || 0,
            premium: document.getElementById('userPremium').checked,
            created: new Date().toISOString(),
            lastLogin: null,
            affiliateCode: document.getElementById('userUsername').value.toUpperCase() + Date.now().toString(36).substr(-4)
        };

        // Check if username already exists
        if (users.some(u => u.username === userData.username)) {
            this.showToast('Username already exists', 'error');
            return;
        }

        // Check if email already exists
        if (users.some(u => u.email === userData.email)) {
            this.showToast('Email already registered', 'error');
            return;
        }

        users.push(userData);
        this.saveUsers();
        this.renderUsersTableBody();
        
        // Close modal
        const modal = document.querySelector('.modal.show');
        if (modal) modal.remove();
        document.body.style.overflow = '';
        
        this.showToast('User added successfully', 'success');
    }

    editUser(username) {
        const user = users.find(u => u.username === username);
        if (!user) return;

        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h3 class="modal-title"><i class="fas fa-user-edit"></i> Edit User: ${user.username}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="editUserForm" onsubmit="admin.updateUser(event, '${username}')">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editUserEmail">Email *</label>
                                <input type="email" id="editUserEmail" class="dark-input" 
                                       value="${user.email}" required>
                            </div>
                            <div class="form-group">
                                <label for="editUserFullName">Full Name</label>
                                <input type="text" id="editUserFullName" class="dark-input" 
                                       value="${user.fullName}">
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editUserRole">Role *</label>
                                <select id="editUserRole" class="dark-input" required>
                                    <option value="user" ${user.role === 'user' ? 'selected' : ''}>User</option>
                                    <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                                    <option value="moderator" ${user.role === 'moderator' ? 'selected' : ''}>Moderator</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="editUserStatus">Status *</label>
                                <select id="editUserStatus" class="dark-input" required>
                                    <option value="active" ${user.status === 'active' ? 'selected' : ''}>Active</option>
                                    <option value="inactive" ${user.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                                    <option value="suspended" ${user.status === 'suspended' ? 'selected' : ''}>Suspended</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editUserBalance">Balance (₹)</label>
                                <input type="number" id="editUserBalance" class="dark-input" 
                                       value="${user.balance || 0}" min="0" step="0.01">
                            </div>
                            <div class="form-group">
                                <label>
                                    <input type="checkbox" id="editUserPremium" ${user.premium ? 'checked' : ''}>
                                    Premium User
                                </label>
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label for="editUserPassword">New Password (leave empty to keep current)</label>
                            <input type="password" id="editUserPassword" class="dark-input">
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                    <button class="btn btn-primary" onclick="document.getElementById('editUserForm').submit()">
                        <i class="fas fa-save"></i> Update User
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                document.body.style.overflow = '';
            }
        });
    }

    updateUser(event, username) {
        event.preventDefault();
        
        const user = users.find(u => u.username === username);
        if (!user) return;

        user.email = document.getElementById('editUserEmail').value;
        user.fullName = document.getElementById('editUserFullName').value;
        user.role = document.getElementById('editUserRole').value;
        user.status = document.getElementById('editUserStatus').value;
        user.balance = parseFloat(document.getElementById('editUserBalance').value) || 0;
        user.premium = document.getElementById('editUserPremium').checked;
        
        const newPassword = document.getElementById('editUserPassword').value;
        if (newPassword) {
            user.password = newPassword;
        }

        this.saveUsers();
        this.renderUsersTableBody();
        
        // Close modal
        const modal = document.querySelector('.modal.show');
        if (modal) modal.remove();
        document.body.style.overflow = '';
        
        this.showToast('User updated successfully', 'success');
    }

    viewUserDetails(username) {
        const user = users.find(u => u.username === username);
        if (!user) return;

        const userOrders = orders.filter(o => o.userId === user.id || o.userName === user.username);
        
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h3 class="modal-title"><i class="fas fa-user"></i> User Details: ${user.username}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="user-details">
                        <div class="user-section">
                            <h4><i class="fas fa-info-circle"></i> Basic Information</h4>
                            <div class="info-grid">
                                <div class="info-item">
                                    <label>Username:</label>
                                    <span>${user.username}</span>
                                </div>
                                <div class="info-item">
                                    <label>Email:</label>
                                    <span>${user.email}</span>
                                </div>
                                <div class="info-item">
                                    <label>Full Name:</label>
                                    <span>${user.fullName}</span>
                                </div>
                                <div class="info-item">
                                    <label>Role:</label>
                                    <span class="role-badge role-${user.role} ${user.premium ? 'premium' : ''}">
                                        ${user.role}${user.premium ? ' (Premium)' : ''}
                                    </span>
                                </div>
                                <div class="info-item">
                                    <label>Status:</label>
                                    <span class="status-badge status-${user.status}">${user.status}</span>
                                </div>
                                <div class="info-item">
                                    <label>Affiliate Code:</label>
                                    <span>${user.affiliateCode || 'N/A'}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="user-section">
                            <h4><i class="fas fa-wallet"></i> Financial Information</h4>
                            <div class="info-grid">
                                <div class="info-item">
                                    <label>Account Balance:</label>
                                    <span><strong>₹${user.balance || 0}</strong></span>
                                </div>
                                <div class="info-item">
                                    <label>Total Orders:</label>
                                    <span>${userOrders.length}</span>
                                </div>
                                <div class="info-item">
                                    <label>Total Spent:</label>
                                    <span>₹${userOrders.reduce((sum, order) => sum + order.total, 0)}</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="user-section">
                            <h4><i class="fas fa-history"></i> Account History</h4>
                            <div class="info-grid">
                                <div class="info-item">
                                    <label>Account Created:</label>
                                    <span>${new Date(user.created).toLocaleString()}</span>
                                </div>
                                <div class="info-item">
                                    <label>Last Login:</label>
                                    <span>${user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}</span>
                                </div>
                            </div>
                        </div>
                        
                        ${userOrders.length > 0 ? `
                            <div class="user-section">
                                <h4><i class="fas fa-shopping-cart"></i> Recent Orders (${userOrders.length})</h4>
                                <div class="user-orders">
                                    ${userOrders.slice(0, 5).map(order => `
                                        <div class="user-order-item">
                                            <div class="order-id">${order.id}</div>
                                            <div class="order-date">${new Date(order.date).toLocaleDateString()}</div>
                                            <div class="order-total">₹${order.total}</div>
                                            <div class="order-status">
                                                <span class="status-badge status-${order.status}">${order.status}</span>
                                            </div>
                                        </div>
                                    `).join('')}
                                    ${userOrders.length > 5 ? `
                                        <div class="user-order-more">
                                            + ${userOrders.length - 5} more orders
                                        </div>
                                    ` : ''}
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Close
                    </button>
                    <button class="btn btn-primary" onclick="admin.editUser('${username}'); this.closest('.modal').remove()">
                        <i class="fas fa-edit"></i> Edit User
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                document.body.style.overflow = '';
            }
        });
    }

    deleteUser(username) {
        if (username === 'admin') {
            this.showToast('Cannot delete admin user', 'error');
            return;
        }

        if (!confirm(`Are you sure you want to delete user ${username}?`)) {
            return;
        }

        const index = users.findIndex(u => u.username === username);
        if (index !== -1) {
            users.splice(index, 1);
            this.saveUsers();
            this.renderUsersTableBody();
            this.showToast('User deleted successfully', 'success');
        }
    }

    searchUsers() {
        this.renderUsersTableBody();
    }

    filterUsers() {
        this.renderUsersTableBody();
    }

    // ===== ANALYTICS =====
    renderAnalytics() {
        const container = document.getElementById('analyticsTab');
        if (!container) return;

        // Calculate analytics data
        const today = new Date();
        const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
        
        const weeklyOrders = orders.filter(o => new Date(o.date) >= lastWeek);
        const monthlyOrders = orders.filter(o => new Date(o.date) >= lastMonth);
        
        const weeklyRevenue = weeklyOrders.reduce((sum, order) => sum + order.total, 0);
        const monthlyRevenue = monthlyOrders.reduce((sum, order) => sum + order.total, 0);
        
        const newUsersThisWeek = users.filter(u => new Date(u.created) >= lastWeek).length;
        const newUsersThisMonth = users.filter(u => new Date(u.created) >= lastMonth).length;
        
        // Get top selling products
        const productSales = {};
        orders.forEach(order => {
            order.items.forEach(item => {
                if (!productSales[item.name]) {
                    productSales[item.name] = 0;
                }
                productSales[item.name] += item.quantity;
            });
        });
        
        const topProducts = Object.entries(productSales)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
        
        // Get revenue by category
        const categoryRevenue = {};
        orders.forEach(order => {
            order.items.forEach(item => {
                const product = products.find(p => p.name === item.name);
                if (product) {
                    if (!categoryRevenue[product.category]) {
                        categoryRevenue[product.category] = 0;
                    }
                    categoryRevenue[product.category] += item.total;
                }
            });
        });

        container.innerHTML = `
            <div class="analytics-grid">
                <div class="analytics-card">
                    <div class="analytics-card-header">
                        <h4><i class="fas fa-chart-line"></i> Revenue Overview</h4>
                    </div>
                    <div class="analytics-card-body">
                        <div class="revenue-stats">
                            <div class="revenue-stat">
                                <div class="revenue-value">₹${stats.totalRevenue.toFixed(2)}</div>
                                <div class="revenue-label">Total Revenue</div>
                            </div>
                            <div class="revenue-stat">
                                <div class="revenue-value">₹${monthlyRevenue.toFixed(2)}</div>
                                <div class="revenue-label">Monthly Revenue</div>
                            </div>
                            <div class="revenue-stat">
                                <div class="revenue-value">₹${weeklyRevenue.toFixed(2)}</div>
                                <div class="revenue-label">Weekly Revenue</div>
                            </div>
                            <div class="revenue-stat">
                                <div class="revenue-value">₹${stats.averageOrderValue}</div>
                                <div class="revenue-label">Avg. Order Value</div>
                            </div>
                        </div>
                        <div class="revenue-chart" id="revenueChart">
                            <!-- Chart will be rendered here -->
                        </div>
                    </div>
                </div>
                
                <div class="analytics-card">
                    <div class="analytics-card-header">
                        <h4><i class="fas fa-users"></i> User Statistics</h4>
                    </div>
                    <div class="analytics-card-body">
                        <div class="user-stats">
                            <div class="user-stat">
                                <div class="user-value">${stats.activeUsers}</div>
                                <div class="user-label">Active Users</div>
                            </div>
                            <div class="user-stat">
                                <div class="user-value">${newUsersThisMonth}</div>
                                <div class="user-label">New Users (Month)</div>
                            </div>
                            <div class="user-stat">
                                <div class="user-value">${newUsersThisWeek}</div>
                                <div class="user-label">New Users (Week)</div>
                            </div>
                            <div class="user-stat">
                                <div class="user-value">${stats.conversionRate}%</div>
                                <div class="user-label">Conversion Rate</div>
                            </div>
                        </div>
                        <div class="user-chart" id="userChart">
                            <!-- Chart will be rendered here -->
                        </div>
                    </div>
                </div>
                
                <div class="analytics-card full-width">
                    <div class="analytics-card-header">
                        <h4><i class="fas fa-shopping-cart"></i> Top Selling Products</h4>
                    </div>
                    <div class="analytics-card-body">
                        <table class="analytics-table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Category</th>
                                    <th>Units Sold</th>
                                    <th>Revenue</th>
                                    <th>Stock Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${topProducts.map(([productName, quantity]) => {
                                    const product = products.find(p => p.name === productName);
                                    if (!product) return '';
                                    
                                    const revenue = orders.reduce((sum, order) => {
                                        const item = order.items.find(i => i.name === productName);
                                        return sum + (item ? item.total : 0);
                                    }, 0);
                                    
                                    return `
                                        <tr>
                                            <td>
                                                <div class="product-info-small">
                                                    <div class="product-image-tiny">${product.image}</div>
                                                    <div>${product.name}</div>
                                                </div>
                                            </td>
                                            <td>${product.category}</td>
                                            <td>${quantity}</td>
                                            <td><strong>₹${revenue}</strong></td>
                                            <td>
                                                <span class="stock-indicator ${product.stock > 10 ? 'stock-high' : 
                                                                              product.stock > 0 ? 'stock-low' : 'stock-out'}">
                                                    ${product.stock} left
                                                </span>
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
                
                <div class="analytics-card">
                    <div class="analytics-card-header">
                        <h4><i class="fas fa-chart-pie"></i> Category Distribution</h4>
                    </div>
                    <div class="analytics-card-body">
                        <div class="category-distribution">
                            ${Object.entries(categoryRevenue).map(([category, revenue]) => {
                                const percentage = (revenue / stats.totalRevenue * 100).toFixed(1);
                                return `
                                    <div class="category-item">
                                        <div class="category-name">${category}</div>
                                        <div class="category-bar">
                                            <div class="category-fill" style="width: ${percentage}%"></div>
                                        </div>
                                        <div class="category-value">₹${revenue.toFixed(2)} (${percentage}%)</div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </div>
                
                <div class="analytics-card">
                    <div class="analytics-card-header">
                        <h4><i class="fas fa-chart-bar"></i> Order Status Distribution</h4>
                    </div>
                    <div class="analytics-card-body">
                        <div class="status-distribution">
                            ${['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map(status => {
                                const count = orders.filter(o => o.status === status).length;
                                const percentage = (count / orders.length * 100).toFixed(1);
                                return `
                                    <div class="status-item">
                                        <div class="status-info">
                                            <span class="status-badge status-${status}">${status}</span>
                                            <span class="status-count">${count}</span>
                                        </div>
                                        <div class="status-bar">
                                            <div class="status-fill" style="width: ${percentage}%"></div>
                                        </div>
                                        <div class="status-percentage">${percentage}%</div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="analytics-actions">
                <button class="btn btn-primary" onclick="admin.exportAnalytics()">
                    <i class="fas fa-download"></i> Export Analytics Data
                </button>
                <button class="btn btn-secondary" onclick="admin.refreshAnalytics()">
                    <i class="fas fa-sync"></i> Refresh Analytics
                </button>
            </div>
        `;

        // Render simple charts (basic CSS bars since we don't have chart library)
        this.renderSimpleCharts();
    }

    renderSimpleCharts() {
        // Simple revenue chart using CSS bars
        const revenueChart = document.getElementById('revenueChart');
        if (revenueChart) {
            const dailyRevenue = this.calculateDailyRevenue();
            
            let maxRevenue = Math.max(...Object.values(dailyRevenue));
            if (maxRevenue === 0) maxRevenue = 1;
            
            revenueChart.innerHTML = `
                <div class="daily-revenue-chart">
                    ${Object.entries(dailyRevenue).map(([day, revenue]) => {
                        const height = (revenue / maxRevenue * 100) + '%';
                        return `
                            <div class="revenue-bar">
                                <div class="bar-fill" style="height: ${height}" title="₹${revenue}"></div>
                                <div class="bar-label">${day}</div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        // Simple user chart
        const userChart = document.getElementById('userChart');
        if (userChart) {
            const dailyUsers = this.calculateDailyUsers();
            
            let maxUsers = Math.max(...Object.values(dailyUsers));
            if (maxUsers === 0) maxUsers = 1;
            
            userChart.innerHTML = `
                <div class="daily-users-chart">
                    ${Object.entries(dailyUsers).map(([day, count]) => {
                        const height = (count / maxUsers * 100) + '%';
                        return `
                            <div class="users-bar">
                                <div class="bar-fill" style="height: ${height}" title="${count} users"></div>
                                <div class="bar-label">${day}</div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }
    }

    calculateDailyRevenue() {
        const dailyRevenue = {};
        const today = new Date();
        
        // Get last 7 days
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
            const dateStr = date.toLocaleDateString('en-US', { weekday: 'short' });
            dailyRevenue[dateStr] = 0;
        }
        
        // Calculate revenue for each day
        orders.forEach(order => {
            const orderDate = new Date(order.date);
            const dayDiff = Math.floor((today - orderDate) / (24 * 60 * 60 * 1000));
            
            if (dayDiff <= 6) {
                const dateStr = orderDate.toLocaleDateString('en-US', { weekday: 'short' });
                dailyRevenue[dateStr] += order.total;
            }
        });
        
        return dailyRevenue;
    }

    calculateDailyUsers() {
        const dailyUsers = {};
        const today = new Date();
        
        // Get last 7 days
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
            const dateStr = date.toLocaleDateString('en-US', { weekday: 'short' });
            dailyUsers[dateStr] = 0;
        }
        
        // Count users for each day
        users.forEach(user => {
            const userDate = new Date(user.created);
            const dayDiff = Math.floor((today - userDate) / (24 * 60 * 60 * 1000));
            
            if (dayDiff <= 6) {
                const dateStr = userDate.toLocaleDateString('en-US', { weekday: 'short' });
                dailyUsers[dateStr]++;
            }
        });
        
        return dailyUsers;
    }

    exportAnalytics() {
        const analyticsData = {
            stats: stats,
            products: products.length,
            users: users.length,
            orders: orders.length,
            generatedAt: new Date().toISOString()
        };
        
        const dataStr = JSON.stringify(analyticsData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `bxv-analytics-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Analytics data exported successfully!', 'success');
    }

    refreshAnalytics() {
        stats = this.calculateStats();
        this.saveStats();
        this.renderAnalytics();
        this.showToast('Analytics refreshed successfully', 'success');
    }

    // ===== SETTINGS =====
    renderSettings() {
        const container = document.getElementById('settingsTab');
        if (!container) return;

        container.innerHTML = `
            <div class="settings-grid">
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h4><i class="fas fa-store"></i> Store Settings</h4>
                    </div>
                    <div class="settings-card-body">
                        <form id="storeSettingsForm" onsubmit="admin.saveStoreSettings(event)">
                            <div class="form-group">
                                <label for="storeName">Store Name</label>
                                <input type="text" id="storeName" class="dark-input" 
                                       value="${localStorage.getItem('bxv_store_name') || 'BXV Store'}">
                            </div>
                            
                            <div class="form-group">
                                <label for="storeCurrency">Currency</label>
                                <select id="storeCurrency" class="dark-input">
                                    <option value="₹" ${localStorage.getItem('bxv_currency') === '₹' ? 'selected' : ''}>₹ Indian Rupee</option>
                                    <option value="$" ${localStorage.getItem('bxv_currency') === '$' ? 'selected' : ''}>$ US Dollar</option>
                                    <option value="€" ${localStorage.getItem('bxv_currency') === '€' ? 'selected' : ''}>€ Euro</option>
                                    <option value="£" ${localStorage.getItem('bxv_currency') === '£' ? 'selected' : ''}>£ British Pound</option>
                                </select>
                            </div>
                            
                            <div class="form-group">
                                <label for="storeTax">Tax Rate (%)</label>
                                <input type="number" id="storeTax" class="dark-input" 
                                       value="${localStorage.getItem('bxv_tax_rate') || '18'}" min="0" max="100" step="0.1">
                            </div>
                            
                            <div class="form-group">
                                <label for="freeShipping">Free Shipping Threshold</label>
                                <input type="number" id="freeShipping" class="dark-input" 
                                       value="${localStorage.getItem('bxv_free_shipping') || '500'}" min="0">
                            </div>
                            
                            <div class="form-group">
                                <label>
                                    <input type="checkbox" id="enableWishlist" 
                                           ${localStorage.getItem('bxv_enable_wishlist') !== 'false' ? 'checked' : ''}>
                                    Enable Wishlist
                                </label>
                            </div>
                            
                            <div class="form-group">
                                <label>
                                    <input type="checkbox" id="enableReviews" 
                                           ${localStorage.getItem('bxv_enable_reviews') !== 'false' ? 'checked' : ''}>
                                    Enable Product Reviews
                                </label>
                            </div>
                            
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save"></i> Save Settings
                            </button>
                        </form>
                    </div>
                </div>
                
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h4><i class="fas fa-user-shield"></i> Admin Settings</h4>
                    </div>
                    <div class="settings-card-body">
                        <form id="adminSettingsForm" onsubmit="admin.saveAdminSettings(event)">
                            <div class="form-group">
                                <label for="itemsPerPage">Items Per Page</label>
                                <input type="number" id="itemsPerPage" class="dark-input" 
                                       value="${ADMIN_CONFIG.itemsPerPage}" min="5" max="100">
                            </div>
                            
                            <div class="form-group">
                                <label for="autoSave">Auto-save Interval (seconds)</label>
                                <input type="number" id="autoSave" class="dark-input" 
                                       value="${ADMIN_CONFIG.autoSaveInterval / 1000}" min="5" max="300">
                            </div>
                            
                            <div class="form-group">
                                <label>
                                    <input type="checkbox" id="enableBulkActions" 
                                           ${ADMIN_CONFIG.enableBulkActions ? 'checked' : ''}>
                                    Enable Bulk Actions
                                </label>
                            </div>
                            
                            <div class="form-group">
                                <label>
                                    <input type="checkbox" id="enableExport" 
                                           ${ADMIN_CONFIG.enableExport ? 'checked' : ''}>
                                    Enable Data Export
                                </label>
                            </div>
                            
                            <div class="form-group">
                                <label for="backupInterval">Auto-backup Interval (hours)</label>
                                <input type="number" id="backupInterval" class="dark-input" 
                                       value="${ADMIN_CONFIG.backupInterval / 3600000}" min="1" max="24">
                            </div>
                            
                            <div class="form-group">
                                <label for="logRetention">Log Retention (days)</label>
                                <input type="number" id="logRetention" class="dark-input" 
                                       value="${ADMIN_CONFIG.logRetentionDays}" min="1" max="365">
                            </div>
                            
                            <button type="submit" class="btn btn-primary">
                                <i class="fas fa-save"></i> Save Admin Settings
                            </button>
                        </form>
                    </div>
                </div>
                
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h4><i class="fas fa-bell"></i> Notification Settings</h4>
                    </div>
                    <div class="settings-card-body">
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="notifyNewOrders" checked>
                                Notify on New Orders
                            </label>
                        </div>
                        
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="notifyLowStock" checked>
                                Notify on Low Stock
                            </label>
                        </div>
                        
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="notifyNewUsers" checked>
                                Notify on New User Registration
                            </label>
                        </div>
                        
                        <div class="form-group">
                            <label for="notificationEmail">Notification Email</label>
                            <input type="email" id="notificationEmail" class="dark-input" 
                                   value="${localStorage.getItem('bxv_notification_email') || ''}" 
                                   placeholder="admin@example.com">
                        </div>
                        
                        <button class="btn btn-primary" onclick="admin.saveNotificationSettings()">
                            <i class="fas fa-save"></i> Save Notification Settings
                        </button>
                    </div>
                </div>
                
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h4><i class="fas fa-paint-brush"></i> Appearance</h4>
                    </div>
                    <div class="settings-card-body">
                        <div class="form-group">
                            <label for="themeColor">Theme Color</label>
                            <input type="color" id="themeColor" class="dark-input" 
                                   value="${localStorage.getItem('bxv_theme_color') || '#00cfff'}"
                                   style="width: 100%; height: 40px;">
                        </div>
                        
                        <div class="form-group">
                            <label for="adminTheme">Admin Theme</label>
                            <select id="adminTheme" class="dark-input" onchange="admin.changeTheme()">
                                <option value="dark" selected>Dark Theme</option>
                                <option value="light">Light Theme</option>
                                <option value="blue">Blue Theme</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label>
                                <input type="checkbox" id="enableAnimations" checked>
                                Enable Animations
                            </label>
                        </div>
                        
                        <button class="btn btn-primary" onclick="admin.saveAppearanceSettings()">
                            <i class="fas fa-save"></i> Save Appearance
                        </button>
                    </div>
                </div>
            </div>
            
            <div class="danger-zone">
                <h4><i class="fas fa-exclamation-triangle"></i> Danger Zone</h4>
                <p>These actions are irreversible. Please proceed with caution.</p>
                
                <div class="danger-actions">
                    <button class="btn btn-danger" onclick="admin.clearAllData()">
                        <i class="fas fa-trash"></i> Clear All Data
                    </button>
                    <button class="btn btn-warning" onclick="admin.resetSettings()">
                        <i class="fas fa-redo"></i> Reset to Defaults
                    </button>
                    <button class="btn btn-secondary" onclick="admin.exportAllData()">
                        <i class="fas fa-download"></i> Export All Data
                    </button>
                </div>
            </div>
        `;
    }

    saveStoreSettings(event) {
        event.preventDefault();
        
        localStorage.setItem('bxv_store_name', document.getElementById('storeName').value);
        localStorage.setItem('bxv_currency', document.getElementById('storeCurrency').value);
        localStorage.setItem('bxv_tax_rate', document.getElementById('storeTax').value);
        localStorage.setItem('bxv_free_shipping', document.getElementById('freeShipping').value);
        localStorage.setItem('bxv_enable_wishlist', document.getElementById('enableWishlist').checked);
        localStorage.setItem('bxv_enable_reviews', document.getElementById('enableReviews').checked);
        
        this.showToast('Store settings saved successfully', 'success');
    }

    saveAdminSettings(event) {
        event.preventDefault();
        
        ADMIN_CONFIG.itemsPerPage = parseInt(document.getElementById('itemsPerPage').value);
        ADMIN_CONFIG.autoSaveInterval = parseInt(document.getElementById('autoSave').value) * 1000;
        ADMIN_CONFIG.enableBulkActions = document.getElementById('enableBulkActions').checked;
        ADMIN_CONFIG.enableExport = document.getElementById('enableExport').checked;
        ADMIN_CONFIG.backupInterval = parseInt(document.getElementById('backupInterval').value) * 3600000;
        ADMIN_CONFIG.logRetentionDays = parseInt(document.getElementById('logRetention').value);
        
        localStorage.setItem('bxv_admin_config', JSON.stringify(ADMIN_CONFIG));
        this.showToast('Admin settings saved successfully', 'success');
    }

    saveNotificationSettings() {
        localStorage.setItem('bxv_notify_new_orders', document.getElementById('notifyNewOrders').checked);
        localStorage.setItem('bxv_notify_low_stock', document.getElementById('notifyLowStock').checked);
        localStorage.setItem('bxv_notify_new_users', document.getElementById('notifyNewUsers').checked);
        localStorage.setItem('bxv_notification_email', document.getElementById('notificationEmail').value);
        
        this.showToast('Notification settings saved successfully', 'success');
    }

    saveAppearanceSettings() {
        localStorage.setItem('bxv_theme_color', document.getElementById('themeColor').value);
        localStorage.setItem('bxv_enable_animations', document.getElementById('enableAnimations').checked);
        
        this.showToast('Appearance settings saved successfully', 'success');
    }

    changeTheme() {
        const theme = document.getElementById('adminTheme').value;
        localStorage.setItem('bxv_admin_theme', theme);
        
        // Add theme class to body
        document.body.className = document.body.className.replace(/theme-\w+/g, '');
        document.body.classList.add(`theme-${theme}`);
        
        this.showToast(`Theme changed to ${theme}`, 'success');
    }

    clearAllData() {
        if (!confirm('WARNING: This will delete ALL data including products, users, and orders. This action cannot be undone!')) {
            return;
        }

        if (!confirm('Are you absolutely sure? Type "DELETE" to confirm.')) {
            return;
        }

        const confirmation = prompt('Type DELETE to confirm:');
        if (confirmation !== 'DELETE') {
            this.showToast('Data deletion cancelled', 'warning');
            return;
        }

        // Clear all data
        products = [];
        users = [];
        orders = [];
        selectedItems = [];
        
        // Clear local storage
        localStorage.removeItem('bxv_products');
        localStorage.removeItem('bxv_users');
        localStorage.removeItem('bxv_orders');
        localStorage.removeItem('bxv_stats');
        localStorage.removeItem('bxv_cart');
        localStorage.removeItem('bxv_wishlist');
        
        // Reset to defaults
        this.loadData();
        this.renderProductsTableBody();
        this.renderOrdersTableBody();
        this.renderUsersTableBody();
        this.updateStats();
        
        this.showToast('All data has been cleared', 'success');
    }

    resetSettings() {
        if (!confirm('Reset all settings to defaults?')) {
            return;
        }

        // Clear settings from localStorage
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('bxv_') && !key.includes('session') && !key.includes('cart') && !key.includes('wishlist')) {
                keysToRemove.push(key);
            }
        }
        
        keysToRemove.forEach(key => localStorage.removeItem(key));
        
        // Reload page
        location.reload();
    }

    exportAllData() {
        const allData = {
            products: products,
            users: users,
            orders: orders,
            stats: stats,
            config: ADMIN_CONFIG,
            exportedAt: new Date().toISOString()
        };
        
        const dataStr = JSON.stringify(allData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `bxv-all-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('All data exported successfully!', 'success');
    }

    // ===== BACKUP =====
    renderBackupInfo() {
        const container = document.getElementById('backupTab');
        if (!container) return;

        const lastBackup = localStorage.getItem('bxv_last_backup') || 'Never';
        const backupSize = this.calculateBackupSize();
        
        container.innerHTML = `
            <div class="backup-dashboard">
                <div class="backup-stats">
                    <div class="backup-stat-card">
                        <div class="backup-stat-icon">
                            <i class="fas fa-database"></i>
                        </div>
                        <div class="backup-stat-value">3</div>
                        <div class="backup-stat-label">Databases</div>
                    </div>
                    
                    <div class="backup-stat-card">
                        <div class="backup-stat-icon">
                            <i class="fas fa-hdd"></i>
                        </div>
                        <div class="backup-stat-value">${backupSize}</div>
                        <div class="backup-stat-label">Total Size</div>
                    </div>
                    
                    <div class="backup-stat-card">
                        <div class="backup-stat-icon">
                            <i class="fas fa-calendar-check"></i>
                        </div>
                        <div class="backup-stat-value">${lastBackup === 'Never' ? 'Never' : new Date(lastBackup).toLocaleDateString()}</div>
                        <div class="backup-stat-label">Last Backup</div>
                    </div>
                    
                    <div class="backup-stat-card">
                        <div class="backup-stat-icon">
                            <i class="fas fa-shield-alt"></i>
                        </div>
                        <div class="backup-stat-value">Auto</div>
                        <div class="backup-stat-label">Backup Mode</div>
                    </div>
                </div>
                
                <div class="backup-actions">
                    <div class="backup-action-card">
                        <div class="backup-action-icon icon-backup">
                            <i class="fas fa-save"></i>
                        </div>
                        <h3 class="backup-action-title">Create Backup</h3>
                        <p class="backup-action-description">
                            Create a manual backup of all store data including products, users, and orders.
                        </p>
                        <button class="btn btn-primary" onclick="admin.createBackup()">
                            <i class="fas fa-save"></i> Backup Now
                        </button>
                    </div>
                    
                    <div class="backup-action-card">
                        <div class="backup-action-icon icon-restore">
                            <i class="fas fa-undo"></i>
                        </div>
                        <h3 class="backup-action-title">Restore Backup</h3>
                        <p class="backup-action-description">
                            Restore store data from a previously created backup file.
                        </p>
                        <button class="btn btn-success" onclick="admin.restoreBackup()">
                            <i class="fas fa-undo"></i> Restore Backup
                        </button>
                    </div>
                </div>
                
                <div class="backup-schedule">
                    <h3 class="section-title">
                        <i class="fas fa-clock"></i> Backup Schedule
                    </h3>
                    
                    <div class="schedule-options">
                        <div class="schedule-option ${localStorage.getItem('bxv_backup_schedule') === 'daily' ? 'selected' : ''}">
                            <input type="radio" id="scheduleDaily" name="backupSchedule" value="daily" 
                                   ${localStorage.getItem('bxv_backup_schedule') === 'daily' ? 'checked' : ''}>
                            <label for="scheduleDaily">Daily</label>
                            <div class="schedule-desc">Backup once every day</div>
                        </div>
                        
                        <div class="schedule-option ${localStorage.getItem('bxv_backup_schedule') === 'weekly' ? 'selected' : ''}">
                            <input type="radio" id="scheduleWeekly" name="backupSchedule" value="weekly"
                                   ${localStorage.getItem('bxv_backup_schedule') === 'weekly' ? 'checked' : ''}>
                            <label for="scheduleWeekly">Weekly</label>
                            <div class="schedule-desc">Backup once every week</div>
                        </div>
                        
                        <div class="schedule-option ${localStorage.getItem('bxv_backup_schedule') === 'monthly' ? 'selected' : ''}">
                            <input type="radio" id="scheduleMonthly" name="backupSchedule" value="monthly"
                                   ${localStorage.getItem('bxv_backup_schedule') === 'monthly' ? 'checked' : ''}>
                            <label for="scheduleMonthly">Monthly</label>
                            <div class="schedule-desc">Backup once every month</div>
                        </div>
                        
                        <div class="schedule-option ${localStorage.getItem('bxv_backup_schedule') === 'manual' ? 'selected' : ''}">
                            <input type="radio" id="scheduleManual" name="backupSchedule" value="manual"
                                   ${localStorage.getItem('bxv_backup_schedule') === 'manual' || !localStorage.getItem('bxv_backup_schedule') ? 'checked' : ''}>
                            <label for="scheduleManual">Manual</label>
                            <div class="schedule-desc">Only backup manually</div>
                        </div>
                    </div>
                    
                    <button class="btn btn-primary" onclick="admin.saveBackupSchedule()" style="margin-top: 20px;">
                        <i class="fas fa-save"></i> Save Schedule
                    </button>
                </div>
            </div>
        `;
    }

    calculateBackupSize() {
        const productsSize = JSON.stringify(products).length;
        const usersSize = JSON.stringify(users).length;
        const ordersSize = JSON.stringify(orders).length;
        const totalSize = productsSize + usersSize + ordersSize;
        
        if (totalSize < 1024) {
            return totalSize + ' B';
        } else if (totalSize < 1024 * 1024) {
            return (totalSize / 1024).toFixed(2) + ' KB';
        } else {
            return (totalSize / (1024 * 1024)).toFixed(2) + ' MB';
        }
    }

    createBackup() {
        const backupData = {
            products: products,
            users: users,
            orders: orders,
            stats: stats,
            config: ADMIN_CONFIG,
            created: new Date().toISOString(),
            version: '2.0'
        };
        
        const dataStr = JSON.stringify(backupData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `bxv-backup-${new Date().toISOString().split('T')[0]}-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Save backup timestamp
        localStorage.setItem('bxv_last_backup', new Date().toISOString());
        
        this.showToast('Backup created successfully!', 'success');
        this.renderBackupInfo();
    }

    restoreBackup() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const backupData = JSON.parse(event.target.result);
                    
                    if (!confirm('This will overwrite all current data. Are you sure?')) {
                        return;
                    }
                    
                    // Restore data
                    if (backupData.products) {
                        products = backupData.products;
                        localStorage.setItem('bxv_products', JSON.stringify(products));
                    }
                    
                    if (backupData.users) {
                        users = backupData.users;
                        localStorage.setItem('bxv_users', JSON.stringify(users));
                    }
                    
                    if (backupData.orders) {
                        orders = backupData.orders;
                        localStorage.setItem('bxv_orders', JSON.stringify(orders));
                    }
                    
                    if (backupData.stats) {
                        stats = backupData.stats;
                        localStorage.setItem('bxv_stats', JSON.stringify(stats));
                    }
                    
                    // Update UI
                    this.renderProductsTableBody();
                    this.renderOrdersTableBody();
                    this.renderUsersTableBody();
                    this.updateStats();
                    
                    this.showToast('Backup restored successfully!', 'success');
                    this.renderBackupInfo();
                    
                } catch (error) {
                    this.showToast('Error restoring backup. Invalid file format.', 'error');
                }
            };
            reader.readAsText(file);
        };
        
        input.click();
    }

    saveBackupSchedule() {
        const selectedSchedule = document.querySelector('input[name="backupSchedule"]:checked');
        if (selectedSchedule) {
            localStorage.setItem('bxv_backup_schedule', selectedSchedule.value);
            this.showToast('Backup schedule saved successfully', 'success');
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

    updateStats() {
        stats = this.calculateStats();
        this.saveStats();
        this.updateDashboardStats();
    }

    updateDashboardStats() {
        const statsContainer = document.getElementById('adminStats');
        if (!statsContainer) return;

        statsContainer.innerHTML = `
            <div class="admin-stats-grid">
                <div class="admin-stat-card">
                    <div class="admin-stat-value">₹${stats.totalRevenue.toFixed(2)}</div>
                    <div class="admin-stat-label">Total Revenue</div>
                </div>
                <div class="admin-stat-card">
                    <div class="admin-stat-value">${stats.totalOrders}</div>
                    <div class="admin-stat-label">Total Orders</div>
                </div>
                <div class="admin-stat-card">
                    <div class="admin-stat-value">${stats.activeUsers}</div>
                    <div class="admin-stat-label">Active Users</div>
                </div>
                <div class="admin-stat-card">
                    <div class="admin-stat-value">${stats.totalProducts}</div>
                    <div class="admin-stat-label">Products</div>
                </div>
                <div class="admin-stat-card">
                    <div class="admin-stat-value">${stats.pendingOrders}</div>
                    <div class="admin-stat-label">Pending Orders</div>
                </div>
                <div class="admin-stat-card">
                    <div class="admin-stat-value">${stats.lowStockProducts}</div>
                    <div class="admin-stat-label">Low Stock</div>
                </div>
            </div>
        `;
    }

    updatePagination(type, totalItems) {
        const paginationContainer = document.getElementById(`${type}Pagination`);
        if (!paginationContainer || totalItems <= ADMIN_CONFIG.itemsPerPage) {
            if (paginationContainer) paginationContainer.innerHTML = '';
            return;
        }

        const totalPages = Math.ceil(totalItems / ADMIN_CONFIG.itemsPerPage);
        let paginationHTML = '';
        
        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) {
                paginationHTML += `<button class="pagination-btn ${i === 1 ? 'active' : ''}" 
                                         onclick="admin.goToPage('${type}', ${i}, ${totalItems})">${i}</button>`;
            }
        } else {
            paginationHTML = `
                <button class="pagination-btn ${1 === 1 ? 'active' : ''}" 
                        onclick="admin.goToPage('${type}', 1, ${totalItems})">1</button>
                <button class="pagination-btn" onclick="admin.goToPage('${type}', 2, ${totalItems})">2</button>
                <button class="pagination-btn" onclick="admin.goToPage('${type}', 3, ${totalItems})">3</button>
                <span class="pagination-ellipsis">...</span>
                <button class="pagination-btn" onclick="admin.goToPage('${type}', ${totalPages - 2}, ${totalItems})">${totalPages - 2}</button>
                <button class="pagination-btn" onclick="admin.goToPage('${type}', ${totalPages - 1}, ${totalItems})">${totalPages - 1}</button>
                <button class="pagination-btn" onclick="admin.goToPage('${type}', ${totalPages}, ${totalItems})">${totalPages}</button>
            `;
        }

        paginationContainer.innerHTML = paginationHTML;
    }

    goToPage(type, page, totalItems) {
        const itemsPerPage = ADMIN_CONFIG.itemsPerPage;
        const startIndex = (page - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
        
        // Update pagination buttons
        const paginationContainer = document.getElementById(`${type}Pagination`);
        if (paginationContainer) {
            const buttons = paginationContainer.querySelectorAll('.pagination-btn');
            buttons.forEach(btn => btn.classList.remove('active'));
            buttons.forEach(btn => {
                if (btn.textContent == page) {
                    btn.classList.add('active');
                }
            });
        }
        
        // TODO: Implement actual pagination for the table
        // For now, we're showing all items due to filtering
    }

    setupEventListeners() {
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + S to save
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                this.saveProducts();
                this.saveUsers();
                this.saveOrders();
                this.showToast('All data saved', 'success');
            }
            
            // Esc to close modals
            if (e.key === 'Escape') {
                const modal = document.querySelector('.modal.show');
                if (modal) modal.remove();
            }
            
            // Ctrl/Cmd + F to search
            if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
                e.preventDefault();
                const searchInput = document.querySelector(`#${currentTab}Search`);
                if (searchInput) searchInput.focus();
            }
        });

        // Auto-refresh stats every minute
        setInterval(() => {
            this.updateStats();
        }, 60000);
    }

    setupAutoSave() {
        setInterval(() => {
            this.saveProducts();
            this.saveUsers();
            this.saveOrders();
            console.log('Auto-save completed');
        }, ADMIN_CONFIG.autoSaveInterval);
    }

    // ===== INITIALIZATION =====
    static initialize() {
        // Wait for auth to be loaded
        if (window.auth && window.auth.sessionManager) {
            new AdminManager();
        } else {
            // Try again after 1 second
            setTimeout(() => AdminManager.initialize(), 1000);
        }
    }
}

// ===== GLOBAL PRODUCTS DATABASE (Fallback) =====
const PRODUCTS_DATABASE = window.PRODUCTS_DATABASE || [
    {
        id: 1,
        name: 'Discord Nitro 1 Month',
        category: 'discord',
        price: 299,
        stock: 50,
        sku: 'DISC-NITRO-1M',
        status: 'active'
    },
    {
        id: 2,
        name: 'Discord Server Boost',
        category: 'discord',
        price: 199,
        stock: 100,
        sku: 'DISC-BOOST-1',
        status: 'active'
    }
];

// ===== INITIALIZE ADMIN =====
document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on admin page
    if (window.location.pathname.includes('admin.html')) {
        AdminManager.initialize();
    }
});

// ===== GLOBAL ACCESS =====
window.admin = new AdminManager();

// For debugging
console.log('Admin.js loaded successfully');