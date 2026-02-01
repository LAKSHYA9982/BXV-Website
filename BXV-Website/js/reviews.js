/* ============================================
   BXV WEBSITE - REVIEWS SYSTEM
   File: reviews.js
   Version: 2.0 | Complete Product Reviews System
   ============================================ */

// ===== REVIEWS CONFIGURATION =====
const REVIEWS_CONFIG = {
    maxRating: 5,
    minReviewLength: 10,
    maxReviewLength: 1000,
    enableImages: true,
    maxImages: 3,
    enableVoting: true,
    enableReporting: true,
    requireVerification: false,
    autoApprove: true,
    reviewsPerPage: 10,
    sortOptions: {
        newest: 'Newest First',
        oldest: 'Oldest First',
        highest: 'Highest Rating',
        lowest: 'Lowest Rating',
        helpful: 'Most Helpful'
    }
};

// ===== REVIEWS CLASS =====
class ReviewsManager {
    constructor() {
        this.reviews = [];
        this.currentProductId = null;
        this.currentPage = 1;
        this.currentSort = 'newest';
        this.filterRating = 0;
        this.userVotes = {}; // Store user votes on reviews
        this.userReports = {}; // Store user reports
        this.init();
    }

    init() {
        this.loadReviews();
        this.loadUserData();
        this.setupEventListeners();
        
        // Initialize if on product page
        this.initializeProductPage();
        
        // Initialize if on reviews page
        this.initializeReviewsPage();
    }

    // ===== DATA MANAGEMENT =====
    loadReviews() {
        try {
            const reviewsData = localStorage.getItem('bxv_reviews');
            this.reviews = reviewsData ? JSON.parse(reviewsData) : this.getSampleReviews();
        } catch (error) {
            console.error('Error loading reviews:', error);
            this.reviews = this.getSampleReviews();
        }
    }

    saveReviews() {
        try {
            localStorage.setItem('bxv_reviews', JSON.stringify(this.reviews));
        } catch (error) {
            console.error('Error saving reviews:', error);
        }
    }

    loadUserData() {
        try {
            const votesData = localStorage.getItem('bxv_review_votes');
            this.userVotes = votesData ? JSON.parse(votesData) : {};
            
            const reportsData = localStorage.getItem('bxv_review_reports');
            this.userReports = reportsData ? JSON.parse(reportsData) : {};
        } catch (error) {
            console.error('Error loading user data:', error);
            this.userVotes = {};
            this.userReports = {};
        }
    }

    saveUserData() {
        try {
            localStorage.setItem('bxv_review_votes', JSON.stringify(this.userVotes));
            localStorage.setItem('bxv_review_reports', JSON.stringify(this.userReports));
        } catch (error) {
            console.error('Error saving user data:', error);
        }
    }

    getSampleReviews() {
        return [
            {
                id: 1,
                productId: 1,
                userId: 1,
                userName: 'JohnDoe',
                userAvatar: '👤',
                rating: 5,
                title: 'Excellent Service!',
                content: 'Discord Nitro worked perfectly. Got all premium features immediately after purchase. Highly recommended!',
                images: [],
                verifiedPurchase: true,
                helpfulCount: 12,
                unhelpfulCount: 1,
                reportCount: 0,
                status: 'approved',
                createdAt: '2024-01-15T10:30:00Z',
                updatedAt: '2024-01-15T10:30:00Z'
            },
            {
                id: 2,
                productId: 1,
                userId: 2,
                userName: 'GamerPro',
                userAvatar: '🎮',
                rating: 4,
                title: 'Good but expensive',
                content: 'The service is good, but I think it\'s a bit expensive compared to other options. Works as advertised though.',
                images: [],
                verifiedPurchase: true,
                helpfulCount: 8,
                unhelpfulCount: 3,
                reportCount: 0,
                status: 'approved',
                createdAt: '2024-01-20T14:45:00Z',
                updatedAt: '2024-01-20T14:45:00Z'
            },
            {
                id: 3,
                productId: 2,
                userId: 3,
                userName: 'ServerAdmin',
                userAvatar: '⚙️',
                rating: 5,
                title: 'Perfect for my community',
                content: 'Server boost improved our audio quality significantly. Members are happy with the extra emoji slots too!',
                images: [],
                verifiedPurchase: true,
                helpfulCount: 15,
                unhelpfulCount: 0,
                reportCount: 0,
                status: 'approved',
                createdAt: '2024-01-25T09:15:00Z',
                updatedAt: '2024-01-25T09:15:00Z'
            },
            {
                id: 4,
                productId: 3,
                userId: 4,
                userName: 'BotEnthusiast',
                userAvatar: '🤖',
                rating: 4,
                title: 'Powerful bot with great features',
                content: 'The bot has all the features we need for moderation and music. Setup was easy and documentation was clear.',
                images: [],
                verifiedPurchase: true,
                helpfulCount: 6,
                unhelpfulCount: 2,
                reportCount: 0,
                status: 'approved',
                createdAt: '2024-02-01T16:20:00Z',
                updatedAt: '2024-02-01T16:20:00Z'
            },
            {
                id: 5,
                productId: 1,
                userId: 5,
                userName: 'DiscordUser',
                userAvatar: '💬',
                rating: 3,
                title: 'Decent but could be better',
                content: 'It works but I expected more features for the price. The HD video is nice but upload size could be larger.',
                images: [],
                verifiedPurchase: true,
                helpfulCount: 4,
                unhelpfulCount: 5,
                reportCount: 0,
                status: 'approved',
                createdAt: '2024-02-05T11:10:00Z',
                updatedAt: '2024-02-05T11:10:00Z'
            },
            {
                id: 6,
                productId: 2,
                userId: 6,
                userName: 'CommunityLead',
                userAvatar: '👑',
                rating: 5,
                title: 'Worth every penny!',
                content: 'Our server engagement increased after getting the boost. Custom URL and server banner are great additions.',
                images: [],
                verifiedPurchase: true,
                helpfulCount: 10,
                unhelpfulCount: 1,
                reportCount: 0,
                status: 'approved',
                createdAt: '2024-02-10T13:45:00Z',
                updatedAt: '2024-02-10T13:45:00Z'
            },
            {
                id: 7,
                productId: 4,
                userId: 7,
                userName: 'Marketer',
                userAvatar: '📈',
                rating: 5,
                title: 'Saves so much time!',
                content: 'This digital marketing tool automates all my social media posting. Analytics are detailed and easy to understand.',
                images: [],
                verifiedPurchase: true,
                helpfulCount: 9,
                unhelpfulCount: 0,
                reportCount: 0,
                status: 'approved',
                createdAt: '2024-02-12T10:30:00Z',
                updatedAt: '2024-02-12T10:30:00Z'
            },
            {
                id: 8,
                productId: 5,
                userId: 8,
                userName: 'SEOExpert',
                userAvatar: '🔍',
                rating: 4,
                title: 'Great for keyword research',
                content: 'The SEO tool provides accurate keyword suggestions and competition analysis. Could use more backlink sources.',
                images: [],
                verifiedPurchase: true,
                helpfulCount: 7,
                unhelpfulCount: 2,
                reportCount: 0,
                status: 'approved',
                createdAt: '2024-02-15T15:20:00Z',
                updatedAt: '2024-02-15T15:20:00Z'
            }
        ];
    }

    // ===== PRODUCT PAGE INITIALIZATION =====
    initializeProductPage() {
        // Check if we're on a product page
        const productId = this.getCurrentProductId();
        if (!productId) return;

        this.currentProductId = productId;
        
        // Render reviews section
        this.renderProductReviews();
        
        // Render review form
        this.renderReviewForm();
        
        // Render review summary
        this.renderReviewSummary();
    }

    initializeReviewsPage() {
        // Check if we're on the reviews page
        if (!window.location.pathname.includes('reviews.html')) return;

        // Get product ID from URL or global variable
        const urlParams = new URLSearchParams(window.location.search);
        const productId = urlParams.get('product') || window.currentProductId;
        
        if (productId) {
            this.currentProductId = parseInt(productId);
            this.renderReviewsPage();
        }
    }

    getCurrentProductId() {
        // Try different methods to get product ID
        if (window.currentProductId) {
            return window.currentProductId;
        }
        
        const urlParams = new URLSearchParams(window.location.search);
        const productId = urlParams.get('id') || urlParams.get('product');
        
        if (productId) {
            return parseInt(productId);
        }
        
        // Try to get from product page elements
        const productElement = document.querySelector('[data-product-id]');
        if (productElement) {
            return parseInt(productElement.dataset.productId);
        }
        
        return null;
    }

    // ===== REVIEWS RENDERING =====
    renderProductReviews() {
        const container = document.getElementById('productReviews');
        if (!container) return;

        const productReviews = this.getProductReviews(this.currentProductId);
        const reviewStats = this.getReviewStats(this.currentProductId);

        container.innerHTML = `
            <div class="reviews-section">
                <div class="reviews-header">
                    <h3>
                        <i class="fas fa-star"></i> 
                        Customer Reviews
                        <span class="reviews-count">(${productReviews.length} reviews)</span>
                    </h3>
                    
                    <div class="reviews-actions">
                        <button class="btn btn-primary" onclick="reviews.showReviewForm()">
                            <i class="fas fa-pencil-alt"></i> Write a Review
                        </button>
                        
                        ${productReviews.length > 0 ? `
                            <a href="reviews.html?product=${this.currentProductId}" class="btn btn-secondary">
                                <i class="fas fa-list"></i> View All Reviews
                            </a>
                        ` : ''}
                    </div>
                </div>
                
                ${reviewStats.total > 0 ? `
                    <div class="review-summary">
                        <div class="overall-rating">
                            <div class="rating-score">${reviewStats.average.toFixed(1)}</div>
                            <div class="rating-stars">
                                ${this.generateStars(reviewStats.average, true)}
                            </div>
                            <div class="rating-count">${reviewStats.total} reviews</div>
                        </div>
                        
                        <div class="rating-distribution">
                            ${[5, 4, 3, 2, 1].map(rating => {
                                const count = reviewStats.distribution[rating] || 0;
                                const percentage = reviewStats.total > 0 ? (count / reviewStats.total * 100) : 0;
                                
                                return `
                                    <div class="rating-bar">
                                        <div class="rating-label">${rating} star</div>
                                        <div class="rating-progress">
                                            <div class="rating-fill" style="width: ${percentage}%"></div>
                                        </div>
                                        <div class="rating-count">${count}</div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                    
                    <div class="reviews-filters">
                        <div class="filter-rating">
                            <span>Filter by rating:</span>
                            <div class="rating-filter-buttons">
                                <button class="rating-filter-btn ${this.filterRating === 0 ? 'active' : ''}" 
                                        onclick="reviews.setRatingFilter(0)">
                                    All
                                </button>
                                ${[5, 4, 3, 2, 1].map(rating => `
                                    <button class="rating-filter-btn ${this.filterRating === rating ? 'active' : ''}" 
                                            onclick="reviews.setRatingFilter(${rating})">
                                        ${rating}★
                                    </button>
                                `).join('')}
                            </div>
                        </div>
                        
                        <div class="filter-sort">
                            <select class="dark-input" onchange="reviews.setSort(this.value)">
                                ${Object.entries(REVIEWS_CONFIG.sortOptions).map(([value, label]) => `
                                    <option value="${value}" ${this.currentSort === value ? 'selected' : ''}>
                                        ${label}
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                    </div>
                    
                    <div class="reviews-list" id="reviewsList">
                        ${this.renderReviewsList(productReviews.slice(0, 3))}
                    </div>
                    
                    ${productReviews.length > 3 ? `
                        <div class="reviews-footer">
                            <a href="reviews.html?product=${this.currentProductId}" class="btn btn-secondary">
                                <i class="fas fa-eye"></i> View All ${productReviews.length} Reviews
                            </a>
                        </div>
                    ` : ''}
                ` : `
                    <div class="no-reviews">
                        <div class="no-reviews-icon">
                            <i class="fas fa-comment-alt"></i>
                        </div>
                        <h4>No reviews yet</h4>
                        <p>Be the first to share your thoughts about this product!</p>
                        <button class="btn btn-primary" onclick="reviews.showReviewForm()">
                            <i class="fas fa-pencil-alt"></i> Write the First Review
                        </button>
                    </div>
                `}
            </div>
        `;
    }

    renderReviewsPage() {
        const container = document.getElementById('reviewsPage');
        if (!container) return;

        const productReviews = this.getProductReviews(this.currentProductId);
        const reviewStats = this.getReviewStats(this.currentProductId);
        const product = this.getProductInfo(this.currentProductId);

        container.innerHTML = `
            <div class="reviews-page">
                <div class="reviews-page-header">
                    <a href="store.html" class="back-link">
                        <i class="fas fa-arrow-left"></i> Back to Store
                    </a>
                    
                    <h1>
                        ${product ? `Reviews for ${product.name}` : 'Product Reviews'}
                    </h1>
                    
                    ${product ? `
                        <div class="product-info-review">
                            <div class="product-image-review">${product.image}</div>
                            <div class="product-details-review">
                                <h3>${product.name}</h3>
                                <div class="product-price-review">₹${product.price}</div>
                                <div class="product-rating-overview">
                                    <div class="overall-rating-large">
                                        <div class="rating-score-large">${reviewStats.average.toFixed(1)}</div>
                                        <div class="rating-stars-large">
                                            ${this.generateStars(reviewStats.average, true)}
                                        </div>
                                        <div class="rating-count-large">${reviewStats.total} reviews</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ` : ''}
                </div>
                
                <div class="reviews-page-content">
                    <div class="reviews-sidebar">
                        <div class="review-summary-card">
                            <h3>Review Summary</h3>
                            
                            <div class="summary-rating">
                                <div class="summary-score">${reviewStats.average.toFixed(1)}</div>
                                <div class="summary-stars">
                                    ${this.generateStars(reviewStats.average, true)}
                                </div>
                                <div class="summary-total">${reviewStats.total} reviews</div>
                            </div>
                            
                            <div class="summary-distribution">
                                ${[5, 4, 3, 2, 1].map(rating => {
                                    const count = reviewStats.distribution[rating] || 0;
                                    const percentage = reviewStats.total > 0 ? (count / reviewStats.total * 100) : 0;
                                    
                                    return `
                                        <div class="summary-bar">
                                            <div class="summary-label">${rating}★</div>
                                            <div class="summary-progress">
                                                <div class="summary-fill" style="width: ${percentage}%"></div>
                                            </div>
                                            <div class="summary-count">${count}</div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                            
                            <button class="btn btn-primary btn-block" onclick="reviews.showReviewForm()">
                                <i class="fas fa-pencil-alt"></i> Write a Review
                            </button>
                        </div>
                        
                        <div class="reviews-filters-card">
                            <h4>Filter Reviews</h4>
                            
                            <div class="filter-section">
                                <h5>By Rating</h5>
                                <div class="filter-rating-options">
                                    <label class="filter-option ${this.filterRating === 0 ? 'active' : ''}">
                                        <input type="radio" name="ratingFilter" value="0" 
                                               ${this.filterRating === 0 ? 'checked' : ''}
                                               onchange="reviews.setRatingFilter(0)">
                                        All Ratings
                                    </label>
                                    ${[5, 4, 3, 2, 1].map(rating => `
                                        <label class="filter-option ${this.filterRating === rating ? 'active' : ''}">
                                            <input type="radio" name="ratingFilter" value="${rating}" 
                                                   ${this.filterRating === rating ? 'checked' : ''}
                                                   onchange="reviews.setRatingFilter(${rating})">
                                            ${this.generateStars(rating, false)} & above
                                        </label>
                                    `).join('')}
                                </div>
                            </div>
                            
                            <div class="filter-section">
                                <h5>Sort By</h5>
                                <div class="filter-sort-options">
                                    ${Object.entries(REVIEWS_CONFIG.sortOptions).map(([value, label]) => `
                                        <label class="filter-option ${this.currentSort === value ? 'active' : ''}">
                                            <input type="radio" name="sortFilter" value="${value}" 
                                                   ${this.currentSort === value ? 'checked' : ''}
                                                   onchange="reviews.setSort('${value}')">
                                            ${label}
                                        </label>
                                    `).join('')}
                                </div>
                            </div>
                            
                            <div class="filter-section">
                                <h5>Only Show</h5>
                                <div class="filter-show-options">
                                    <label class="filter-option">
                                        <input type="checkbox" id="showVerified" 
                                               onchange="reviews.toggleVerifiedFilter()">
                                        Verified Purchases
                                    </label>
                                    <label class="filter-option">
                                        <input type="checkbox" id="showWithImages" 
                                               onchange="reviews.toggleImagesFilter()">
                                        With Images
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="reviews-main">
                        <div class="reviews-main-header">
                            <h2>Customer Reviews</h2>
                            <div class="reviews-stats">
                                Showing <span id="showingCount">${Math.min(productReviews.length, REVIEWS_CONFIG.reviewsPerPage)}</span> 
                                of ${productReviews.length} reviews
                            </div>
                        </div>
                        
                        <div class="reviews-list" id="reviewsList">
                            ${this.renderReviewsList(productReviews)}
                        </div>
                        
                        ${productReviews.length > REVIEWS_CONFIG.reviewsPerPage ? `
                            <div class="reviews-pagination" id="reviewsPagination">
                                ${this.renderPagination(productReviews.length)}
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    renderReviewsList(reviews) {
        if (reviews.length === 0) {
            return `
                <div class="no-reviews-filtered">
                    <div class="no-reviews-icon">
                        <i class="fas fa-search"></i>
                    </div>
                    <h4>No reviews found</h4>
                    <p>Try changing your filter criteria</p>
                    <button class="btn btn-secondary" onclick="reviews.resetFilters()">
                        <i class="fas fa-redo"></i> Reset Filters
                    </button>
                </div>
            `;
        }

        return reviews.map(review => this.renderReviewItem(review)).join('');
    }

    renderReviewItem(review) {
        const isVerified = review.verifiedPurchase;
        const hasImages = review.images && review.images.length > 0;
        const voteKey = `${review.id}_${review.userId}`;
        const userVote = this.userVotes[voteKey];
        const isHelpful = userVote === 'helpful';
        const isUnhelpful = userVote === 'unhelpful';
        const isReported = this.userReports[review.id];

        return `
            <div class="review-item" data-review-id="${review.id}" data-rating="${review.rating}">
                <div class="review-header">
                    <div class="reviewer-info">
                        <div class="reviewer-avatar">${review.userAvatar}</div>
                        <div class="reviewer-details">
                            <div class="reviewer-name">${review.userName}</div>
                            <div class="review-date">${this.formatDate(review.createdAt)}</div>
                        </div>
                    </div>
                    
                    <div class="review-rating">
                        <div class="review-stars">
                            ${this.generateStars(review.rating, false)}
                        </div>
                        ${isVerified ? `
                            <div class="review-verified">
                                <i class="fas fa-check-circle"></i>
                                <span>Verified Purchase</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
                
                <div class="review-content">
                    ${review.title ? `<h4 class="review-title">${review.title}</h4>` : ''}
                    <p class="review-text">${review.content}</p>
                    
                    ${hasImages ? `
                        <div class="review-images">
                            ${review.images.map((image, index) => `
                                <div class="review-image" onclick="reviews.viewImage('${image}', ${index})">
                                    <img src="${image}" alt="Review image ${index + 1}">
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
                
                <div class="review-footer">
                    <div class="review-helpful">
                        <span>Was this review helpful?</span>
                        <div class="helpful-buttons">
                            <button class="helpful-btn ${isHelpful ? 'active' : ''}" 
                                    onclick="reviews.voteHelpful(${review.id}, ${review.userId})">
                                <i class="fas fa-thumbs-up"></i>
                                <span>Yes (${review.helpfulCount})</span>
                            </button>
                            <button class="helpful-btn ${isUnhelpful ? 'active' : ''}" 
                                    onclick="reviews.voteUnhelpful(${review.id}, ${review.userId})">
                                <i class="fas fa-thumbs-down"></i>
                                <span>No (${review.unhelpfulCount})</span>
                            </button>
                        </div>
                    </div>
                    
                    <div class="review-actions">
                        ${REVIEWS_CONFIG.enableReporting && !isReported ? `
                            <button class="btn-icon" title="Report review" 
                                    onclick="reviews.reportReview(${review.id})">
                                <i class="fas fa-flag"></i> Report
                            </button>
                        ` : isReported ? `
                            <span class="reported-label">
                                <i class="fas fa-flag"></i> Reported
                            </span>
                        ` : ''}
                        
                        ${this.canEditReview(review) ? `
                            <button class="btn-icon" title="Edit review" 
                                    onclick="reviews.editReview(${review.id})">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    renderReviewForm() {
        const container = document.getElementById('reviewFormContainer');
        if (!container) return;

        container.innerHTML = `
            <div class="review-form-card" id="reviewFormCard" style="display: none;">
                <div class="review-form-header">
                    <h3><i class="fas fa-pencil-alt"></i> Write a Review</h3>
                    <button class="btn-icon" onclick="reviews.hideReviewForm()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <form id="reviewForm" onsubmit="reviews.submitReview(event)">
                    <div class="form-group">
                        <label for="reviewRating">Your Rating *</label>
                        <div class="rating-input" id="ratingInput">
                            ${[1, 2, 3, 4, 5].map(rating => `
                                <i class="far fa-star rating-star" 
                                   data-rating="${rating}" 
                                   onmouseover="reviews.hoverRating(${rating})" 
                                   onmouseout="reviews.resetRating()" 
                                   onclick="reviews.setRating(${rating})"></i>
                            `).join('')}
                        </div>
                        <div class="rating-labels">
                            <span class="rating-label">Poor</span>
                            <span class="rating-label">Excellent</span>
                        </div>
                        <input type="hidden" id="reviewRating" name="rating" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="reviewTitle">Review Title</label>
                        <input type="text" id="reviewTitle" class="dark-input" 
                               placeholder="Summarize your experience (optional)" 
                               maxlength="100">
                    </div>
                    
                    <div class="form-group">
                        <label for="reviewContent">Your Review *</label>
                        <textarea id="reviewContent" class="dark-textarea" 
                                  rows="5" 
                                  placeholder="Share your experience with this product. What did you like or dislike?"
                                  minlength="${REVIEWS_CONFIG.minReviewLength}"
                                  maxlength="${REVIEWS_CONFIG.maxReviewLength}"
                                  required></textarea>
                        <div class="char-counter">
                            <span id="charCount">0</span> / ${REVIEWS_CONFIG.maxReviewLength} characters
                        </div>
                    </div>
                    
                    ${REVIEWS_CONFIG.enableImages ? `
                        <div class="form-group">
                            <label for="reviewImages">Add Photos (Optional)</label>
                            <div class="image-upload-container">
                                <div class="image-upload-preview" id="imagePreview">
                                    <!-- Images will be previewed here -->
                                </div>
                                <div class="image-upload-actions">
                                    <label for="imageUpload" class="btn btn-secondary">
                                        <i class="fas fa-camera"></i> Upload Images
                                    </label>
                                    <input type="file" id="imageUpload" accept="image/*" 
                                           multiple style="display: none;"
                                           onchange="reviews.handleImageUpload(event)">
                                    <small>Max ${REVIEWS_CONFIG.maxImages} images • JPG, PNG, GIF</small>
                                </div>
                            </div>
                        </div>
                    ` : ''}
                    
                    <div class="form-group">
                        <label>
                            <input type="checkbox" id="verifiedPurchase" checked>
                            I confirm this is based on my own experience with the product
                        </label>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="reviews.hideReviewForm()">
                            Cancel
                        </button>
                        <button type="submit" class="btn btn-primary" id="submitReviewBtn">
                            <i class="fas fa-paper-plane"></i> Submit Review
                        </button>
                    </div>
                </form>
            </div>
        `;
    }

    renderReviewSummary() {
        const container = document.getElementById('reviewSummary');
        if (!container) return;

        const productReviews = this.getProductReviews(this.currentProductId);
        const reviewStats = this.getReviewStats(this.currentProductId);

        if (reviewStats.total === 0) {
            container.innerHTML = `
                <div class="review-summary-mini">
                    <div class="rating-stars">
                        ${this.generateStars(0, true)}
                    </div>
                    <div class="rating-text">No reviews yet</div>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="review-summary-mini">
                <div class="rating-score-mini">${reviewStats.average.toFixed(1)}</div>
                <div class="rating-stars">
                    ${this.generateStars(reviewStats.average, true)}
                </div>
                <div class="rating-count-mini">${reviewStats.total} reviews</div>
            </div>
        `;
    }

    // ===== REVIEWS MANAGEMENT =====
    getProductReviews(productId) {
        let filteredReviews = this.reviews.filter(review => 
            review.productId === productId && review.status === 'approved'
        );

        // Apply rating filter
        if (this.filterRating > 0) {
            filteredReviews = filteredReviews.filter(review => review.rating === this.filterRating);
        }

        // Apply sort
        filteredReviews = this.sortReviews(filteredReviews, this.currentSort);

        // Apply pagination
        const startIndex = (this.currentPage - 1) * REVIEWS_CONFIG.reviewsPerPage;
        const endIndex = startIndex + REVIEWS_CONFIG.reviewsPerPage;
        
        return filteredReviews.slice(startIndex, endIndex);
    }

    getAllProductReviews(productId) {
        return this.reviews.filter(review => 
            review.productId === productId && review.status === 'approved'
        );
    }

    sortReviews(reviews, sortType) {
        switch (sortType) {
            case 'newest':
                return [...reviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            
            case 'oldest':
                return [...reviews].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            
            case 'highest':
                return [...reviews].sort((a, b) => b.rating - a.rating);
            
            case 'lowest':
                return [...reviews].sort((a, b) => a.rating - b.rating);
            
            case 'helpful':
                return [...reviews].sort((a, b) => {
                    const aScore = a.helpfulCount - a.unhelpfulCount;
                    const bScore = b.helpfulCount - b.unhelpfulCount;
                    return bScore - aScore;
                });
            
            default:
                return reviews;
        }
    }

    getReviewStats(productId) {
        const productReviews = this.reviews.filter(review => 
            review.productId === productId && review.status === 'approved'
        );

        if (productReviews.length === 0) {
            return {
                total: 0,
                average: 0,
                distribution: {5: 0, 4: 0, 3: 0, 2: 0, 1: 0}
            };
        }

        const total = productReviews.length;
        const average = productReviews.reduce((sum, review) => sum + review.rating, 0) / total;
        
        const distribution = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};
        productReviews.forEach(review => {
            distribution[review.rating]++;
        });

        return {
            total,
            average,
            distribution
        };
    }

    getProductInfo(productId) {
        // Try to get product info from store if available
        if (typeof window.store !== 'undefined' && typeof window.store.getProduct === 'function') {
            return window.store.getProduct(productId);
        }

        // Fallback to sample products
        const sampleProducts = [
            {id: 1, name: 'Discord Nitro 1 Month', price: 299, image: '💎'},
            {id: 2, name: 'Discord Server Boost', price: 199, image: '🚀'},
            {id: 3, name: 'Premium Discord Bot', price: 599, image: '🤖'},
            {id: 4, name: 'Digital Marketing Tool', price: 899, image: '📈'},
            {id: 5, name: 'SEO Optimization Tool', price: 749, image: '🔍'}
        ];

        return sampleProducts.find(p => p.id === productId) || null;
    }

    // ===== REVIEW FORM HANDLING =====
    showReviewForm() {
        // Check if user is logged in
        if (!this.isUserLoggedIn()) {
            this.showToast('Please login to write a review', 'warning');
            
            // Save current page and redirect to login
            localStorage.setItem('bxv_review_redirect', window.location.href);
            
            setTimeout(() => {
                window.location.href = 'login.html?redirect=review';
            }, 1500);
            return;
        }

        // Check if user already reviewed this product
        if (this.hasUserReviewedProduct()) {
            this.showToast('You have already reviewed this product', 'info');
            return;
        }

        const formCard = document.getElementById('reviewFormCard');
        if (formCard) {
            formCard.style.display = 'block';
            formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    hideReviewForm() {
        const formCard = document.getElementById('reviewFormCard');
        if (formCard) {
            formCard.style.display = 'none';
        }
    }

    submitReview(event) {
        event.preventDefault();

        // Get form values
        const rating = parseInt(document.getElementById('reviewRating').value);
        const title = document.getElementById('reviewTitle').value.trim();
        const content = document.getElementById('reviewContent').value.trim();
        const verifiedPurchase = document.getElementById('verifiedPurchase').checked;

        // Validate rating
        if (!rating || rating < 1 || rating > 5) {
            this.showToast('Please select a rating', 'error');
            return;
        }

        // Validate content
        if (content.length < REVIEWS_CONFIG.minReviewLength) {
            this.showToast(`Review must be at least ${REVIEWS_CONFIG.minReviewLength} characters`, 'error');
            return;
        }

        if (content.length > REVIEWS_CONFIG.maxReviewLength) {
            this.showToast(`Review must not exceed ${REVIEWS_CONFIG.maxReviewLength} characters`, 'error');
            return;
        }

        // Get current user info
        const user = this.getCurrentUser();

        // Create new review
        const newReview = {
            id: this.reviews.length > 0 ? Math.max(...this.reviews.map(r => r.id)) + 1 : 1,
            productId: this.currentProductId,
            userId: user.id || Date.now(),
            userName: user.username || 'Anonymous',
            userAvatar: user.avatar || '👤',
            rating: rating,
            title: title,
            content: content,
            images: this.uploadedImages || [],
            verifiedPurchase: verifiedPurchase,
            helpfulCount: 0,
            unhelpfulCount: 0,
            reportCount: 0,
            status: REVIEWS_CONFIG.autoApprove ? 'approved' : 'pending',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Add to reviews
        this.reviews.push(newReview);
        this.saveReviews();

        // Clear form
        this.resetReviewForm();

        // Hide form
        this.hideReviewForm();

        // Show success message
        const message = REVIEWS_CONFIG.autoApprove ? 
            'Thank you for your review! It has been published.' :
            'Thank you for your review! It will be published after approval.';
        
        this.showToast(message, 'success');

        // Refresh reviews display
        setTimeout(() => {
            if (window.location.pathname.includes('reviews.html')) {
                this.renderReviewsPage();
            } else {
                this.renderProductReviews();
                this.renderReviewSummary();
            }
        }, 500);
    }

    resetReviewForm() {
        const form = document.getElementById('reviewForm');
        if (form) {
            form.reset();
        }

        // Reset rating stars
        this.resetRating();

        // Clear uploaded images
        this.uploadedImages = [];
        const imagePreview = document.getElementById('imagePreview');
        if (imagePreview) {
            imagePreview.innerHTML = '';
        }

        // Reset character counter
        const charCount = document.getElementById('charCount');
        if (charCount) {
            charCount.textContent = '0';
        }
    }

    // ===== RATING SYSTEM =====
    hoverRating(rating) {
        const stars = document.querySelectorAll('.rating-star');
        stars.forEach((star, index) => {
            if (index < rating) {
                star.classList.remove('far');
                star.classList.add('fas');
            } else {
                star.classList.remove('fas');
                star.classList.add('far');
            }
        });
    }

    resetRating() {
        const currentRating = parseInt(document.getElementById('reviewRating').value) || 0;
        const stars = document.querySelectorAll('.rating-star');
        
        stars.forEach((star, index) => {
            if (index < currentRating) {
                star.classList.remove('far');
                star.classList.add('fas');
            } else {
                star.classList.remove('fas');
                star.classList.add('far');
            }
        });
    }

    setRating(rating) {
        document.getElementById('reviewRating').value = rating;
        
        const stars = document.querySelectorAll('.rating-star');
        stars.forEach((star, index) => {
            if (index < rating) {
                star.classList.remove('far');
                star.classList.add('fas');
            } else {
                star.classList.remove('fas');
                star.classList.add('far');
            }
        });
    }

    generateStars(rating, showEmpty = false) {
        let stars = '';
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        
        for (let i = 1; i <= 5; i++) {
            if (i <= fullStars) {
                stars += '<i class="fas fa-star"></i>';
            } else if (i === fullStars + 1 && hasHalfStar) {
                stars += '<i class="fas fa-star-half-alt"></i>';
            } else if (showEmpty) {
                stars += '<i class="far fa-star"></i>';
            }
        }
        
        return stars;
    }

    // ===== VOTING SYSTEM =====
    voteHelpful(reviewId, reviewerId) {
        if (!this.isUserLoggedIn()) {
            this.showToast('Please login to vote', 'warning');
            return;
        }

        const voteKey = `${reviewId}_${reviewerId}`;
        const currentVote = this.userVotes[voteKey];
        
        const review = this.reviews.find(r => r.id === reviewId);
        if (!review) return;

        if (currentVote === 'helpful') {
            // Remove helpful vote
            review.helpfulCount = Math.max(0, review.helpfulCount - 1);
            delete this.userVotes[voteKey];
            this.showToast('Helpful vote removed', 'info');
        } else {
            // Add helpful vote
            if (currentVote === 'unhelpful') {
                // Remove previous unhelpful vote
                review.unhelpfulCount = Math.max(0, review.unhelpfulCount - 1);
            }
            
            review.helpfulCount++;
            this.userVotes[voteKey] = 'helpful';
            this.showToast('Marked as helpful', 'success');
        }

        this.saveReviews();
        this.saveUserData();
        this.updateReviewItem(reviewId);
    }

    voteUnhelpful(reviewId, reviewerId) {
        if (!this.isUserLoggedIn()) {
            this.showToast('Please login to vote', 'warning');
            return;
        }

        const voteKey = `${reviewId}_${reviewerId}`;
        const currentVote = this.userVotes[voteKey];
        
        const review = this.reviews.find(r => r.id === reviewId);
        if (!review) return;

        if (currentVote === 'unhelpful') {
            // Remove unhelpful vote
            review.unhelpfulCount = Math.max(0, review.unhelpfulCount - 1);
            delete this.userVotes[voteKey];
            this.showToast('Unhelpful vote removed', 'info');
        } else {
            // Add unhelpful vote
            if (currentVote === 'helpful') {
                // Remove previous helpful vote
                review.helpfulCount = Math.max(0, review.helpfulCount - 1);
            }
            
            review.unhelpfulCount++;
            this.userVotes[voteKey] = 'unhelpful';
            this.showToast('Marked as unhelpful', 'info');
        }

        this.saveReviews();
        this.saveUserData();
        this.updateReviewItem(reviewId);
    }

    reportReview(reviewId) {
        if (!this.isUserLoggedIn()) {
            this.showToast('Please login to report', 'warning');
            return;
        }

        if (this.userReports[reviewId]) {
            this.showToast('You have already reported this review', 'info');
            return;
        }

        if (confirm('Are you sure you want to report this review? It will be reviewed by our team.')) {
            const review = this.reviews.find(r => r.id === reviewId);
            if (review) {
                review.reportCount++;
                this.userReports[reviewId] = true;
                
                this.saveReviews();
                this.saveUserData();
                this.updateReviewItem(reviewId);
                
                this.showToast('Review reported successfully. Thank you for your feedback.', 'success');
            }
        }
    }

    // ===== REVIEW EDITING =====
    editReview(reviewId) {
        const review = this.reviews.find(r => r.id === reviewId);
        if (!review) return;

        if (!this.canEditReview(review)) {
            this.showToast('You cannot edit this review', 'error');
            return;
        }

        // Populate form with review data
        this.setRating(review.rating);
        document.getElementById('reviewRating').value = review.rating;
        document.getElementById('reviewTitle').value = review.title || '';
        document.getElementById('reviewContent').value = review.content;
        
        // Update character counter
        const charCount = document.getElementById('charCount');
        if (charCount) {
            charCount.textContent = review.content.length;
        }

        // Store editing state
        this.editingReviewId = reviewId;
        
        // Change form title and button
        const formHeader = document.querySelector('.review-form-header h3');
        const submitBtn = document.getElementById('submitReviewBtn');
        
        if (formHeader) formHeader.innerHTML = '<i class="fas fa-edit"></i> Edit Review';
        if (submitBtn) {
            submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Review';
            submitBtn.onclick = (e) => this.updateReview(e, reviewId);
        }

        // Show form
        this.showReviewForm();
    }

    updateReview(event, reviewId) {
        event.preventDefault();

        const review = this.reviews.find(r => r.id === reviewId);
        if (!review) return;

        // Get form values
        const rating = parseInt(document.getElementById('reviewRating').value);
        const title = document.getElementById('reviewTitle').value.trim();
        const content = document.getElementById('reviewContent').value.trim();

        // Validate
        if (!rating || rating < 1 || rating > 5) {
            this.showToast('Please select a rating', 'error');
            return;
        }

        if (content.length < REVIEWS_CONFIG.minReviewLength) {
            this.showToast(`Review must be at least ${REVIEWS_CONFIG.minReviewLength} characters`, 'error');
            return;
        }

        if (content.length > REVIEWS_CONFIG.maxReviewLength) {
            this.showToast(`Review must not exceed ${REVIEWS_CONFIG.maxReviewLength} characters`, 'error');
            return;
        }

        // Update review
        review.rating = rating;
        review.title = title;
        review.content = content;
        review.updatedAt = new Date().toISOString();

        this.saveReviews();
        this.resetReviewForm();
        this.hideReviewForm();
        
        // Reset editing state
        delete this.editingReviewId;

        this.showToast('Review updated successfully', 'success');

        // Refresh display
        setTimeout(() => {
            this.updateReviewItem(reviewId);
            this.renderReviewSummary();
        }, 500);
    }

    canEditReview(review) {
        if (!this.isUserLoggedIn()) return false;
        
        const user = this.getCurrentUser();
        return review.userId === user.id || (window.auth && window.auth.sessionManager.isAdmin());
    }

    hasUserReviewedProduct() {
        if (!this.currentProductId || !this.isUserLoggedIn()) return false;
        
        const user = this.getCurrentUser();
        return this.reviews.some(review => 
            review.productId === this.currentProductId && 
            review.userId === user.id &&
            review.status !== 'deleted'
        );
    }

    // ===== IMAGE UPLOAD =====
    handleImageUpload(event) {
        const files = event.target.files;
        if (!files || files.length === 0) return;

        // Check number of images
        const currentImages = this.uploadedImages ? this.uploadedImages.length : 0;
        if (currentImages + files.length > REVIEWS_CONFIG.maxImages) {
            this.showToast(`Maximum ${REVIEWS_CONFIG.maxImages} images allowed`, 'warning');
            return;
        }

        // Process each file
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            
            // Check file type
            if (!file.type.match('image.*')) {
                this.showToast('Only image files are allowed', 'error');
                continue;
            }

            // Check file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                this.showToast('Image size should be less than 5MB', 'error');
                continue;
            }

            // Preview image
            this.previewImage(file);
        }

        // Reset file input
        event.target.value = '';
    }

    previewImage(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            // Store image data
            if (!this.uploadedImages) this.uploadedImages = [];
            this.uploadedImages.push(e.target.result);

            // Display preview
            const previewContainer = document.getElementById('imagePreview');
            if (previewContainer) {
                const imageElement = document.createElement('div');
                imageElement.className = 'image-preview-item';
                imageElement.innerHTML = `
                    <img src="${e.target.result}" alt="Preview">
                    <button class="remove-image" onclick="reviews.removeImage('${e.target.result}')">
                        <i class="fas fa-times"></i>
                    </button>
                `;
                previewContainer.appendChild(imageElement);
            }
        };

        reader.readAsDataURL(file);
    }

    removeImage(imageData) {
        if (!this.uploadedImages) return;

        // Remove from array
        this.uploadedImages = this.uploadedImages.filter(img => img !== imageData);

        // Remove from preview
        const previewContainer = document.getElementById('imagePreview');
        if (previewContainer) {
            const imageElement = previewContainer.querySelector(`img[src="${imageData}"]`)?.closest('.image-preview-item');
            if (imageElement) {
                imageElement.remove();
            }
        }
    }

    viewImage(imageSrc, index) {
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px; background: transparent;">
                <div class="modal-header" style="background: transparent; border: none;">
                    <button class="modal-close" onclick="this.closest('.modal').remove()" 
                            style="color: white; background: rgba(0,0,0,0.5);">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body" style="padding: 0; text-align: center;">
                    <img src="${imageSrc}" alt="Review image ${index + 1}" 
                         style="max-width: 100%; max-height: 70vh; border-radius: 10px;">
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

    // ===== FILTERS & SORTING =====
    setRatingFilter(rating) {
        this.filterRating = rating;
        this.currentPage = 1;
        this.refreshReviewsDisplay();
    }

    setSort(sortType) {
        this.currentSort = sortType;
        this.refreshReviewsDisplay();
    }

    toggleVerifiedFilter() {
        // Implement verified filter
        this.refreshReviewsDisplay();
    }

    toggleImagesFilter() {
        // Implement images filter
        this.refreshReviewsDisplay();
    }

    resetFilters() {
        this.filterRating = 0;
        this.currentSort = 'newest';
        this.currentPage = 1;
        this.refreshReviewsDisplay();
        this.showToast('Filters reset', 'info');
    }

    refreshReviewsDisplay() {
        if (window.location.pathname.includes('reviews.html')) {
            this.renderReviewsPage();
        } else {
            this.renderProductReviews();
        }
    }

    // ===== PAGINATION =====
    renderPagination(totalItems) {
        const totalPages = Math.ceil(totalItems / REVIEWS_CONFIG.reviewsPerPage);
        if (totalPages <= 1) return '';

        let paginationHTML = '';
        
        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) {
                paginationHTML += `
                    <button class="pagination-btn ${i === this.currentPage ? 'active' : ''}" 
                            onclick="reviews.goToPage(${i})">${i}</button>
                `;
            }
        } else {
            paginationHTML = `
                <button class="pagination-btn ${1 === this.currentPage ? 'active' : ''}" 
                        onclick="reviews.goToPage(1)">1</button>
                ${this.currentPage > 4 ? '<span class="pagination-ellipsis">...</span>' : ''}
                
                ${this.getPaginationRange(totalPages).map(page => `
                    <button class="pagination-btn ${page === this.currentPage ? 'active' : ''}" 
                            onclick="reviews.goToPage(${page})">${page}</button>
                `).join('')}
                
                ${this.currentPage < totalPages - 3 ? '<span class="pagination-ellipsis">...</span>' : ''}
                <button class="pagination-btn ${totalPages === this.currentPage ? 'active' : ''}" 
                        onclick="reviews.goToPage(${totalPages})">${totalPages}</button>
            `;
        }

        // Add previous/next buttons
        paginationHTML = `
            <button class="pagination-btn prev" onclick="reviews.previousPage()" 
                    ${this.currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-chevron-left"></i> Previous
            </button>
            ${paginationHTML}
            <button class="pagination-btn next" onclick="reviews.nextPage(${totalPages})" 
                    ${this.currentPage === totalPages ? 'disabled' : ''}>
                Next <i class="fas fa-chevron-right"></i>
            </button>
        `;

        return paginationHTML;
    }

    getPaginationRange(totalPages) {
        const range = [];
        const delta = 2;
        
        for (let i = Math.max(2, this.currentPage - delta); i <= Math.min(totalPages - 1, this.currentPage + delta); i++) {
            range.push(i);
        }
        
        return range;
    }

    goToPage(page) {
        this.currentPage = page;
        this.refreshReviewsDisplay();
        
        // Scroll to top of reviews
        const reviewsList = document.getElementById('reviewsList');
        if (reviewsList) {
            reviewsList.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    previousPage() {
        if (this.currentPage > 1) {
            this.goToPage(this.currentPage - 1);
        }
    }

    nextPage(totalPages) {
        if (this.currentPage < totalPages) {
            this.goToPage(this.currentPage + 1);
        }
    }

    // ===== UTILITY FUNCTIONS =====
    updateReviewItem(reviewId) {
        const review = this.reviews.find(r => r.id === reviewId);
        if (!review) return;

        const reviewElement = document.querySelector(`.review-item[data-review-id="${reviewId}"]`);
        if (!reviewElement) return;

        // Update helpful/unhelpful counts
        const helpfulBtn = reviewElement.querySelector('.helpful-btn:first-child span');
        const unhelpfulBtn = reviewElement.querySelector('.helpful-btn:last-child span');
        
        if (helpfulBtn) {
            helpfulBtn.innerHTML = `Yes (${review.helpfulCount})`;
        }
        
        if (unhelpfulBtn) {
            unhelpfulBtn.innerHTML = `No (${review.unhelpfulCount})`;
        }

        // Update vote buttons active state
        const voteKey = `${reviewId}_${review.userId}`;
        const userVote = this.userVotes[voteKey];
        
        const helpfulButton = reviewElement.querySelector('.helpful-btn:first-child');
        const unhelpfulButton = reviewElement.querySelector('.helpful-btn:last-child');
        
        if (helpfulButton) {
            helpfulButton.classList.toggle('active', userVote === 'helpful');
        }
        
        if (unhelpfulButton) {
            unhelpfulButton.classList.toggle('active', userVote === 'unhelpful');
        }

        // Update reported status
        if (this.userReports[reviewId]) {
            const reportBtn = reviewElement.querySelector('.btn-icon[title="Report review"]');
            if (reportBtn) {
                reportBtn.outerHTML = `
                    <span class="reported-label">
                        <i class="fas fa-flag"></i> Reported
                    </span>
                `;
            }
        }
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

    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) {
            return 'Today';
        } else if (diffDays === 1) {
            return 'Yesterday';
        } else if (diffDays < 7) {
            return `${diffDays} days ago`;
        } else {
            return date.toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric' 
            });
        }
    }

    isUserLoggedIn() {
        if (typeof window.auth !== 'undefined' && 
            typeof window.auth.sessionManager !== 'undefined') {
            return window.auth.sessionManager.isLoggedIn();
        }
        return false;
    }

    getCurrentUser() {
        if (this.isUserLoggedIn() && window.auth.sessionManager.getUser) {
            return window.auth.sessionManager.getUser();
        }
        
        // Fallback for demo
        return {
            id: Date.now(),
            username: 'DemoUser',
            avatar: '👤'
        };
    }

    setupEventListeners() {
        // Character counter for review textarea
        document.addEventListener('input', (e) => {
            if (e.target.id === 'reviewContent') {
                const charCount = document.getElementById('charCount');
                if (charCount) {
                    charCount.textContent = e.target.value.length;
                    
                    // Change color if near limit
                    if (e.target.value.length > REVIEWS_CONFIG.maxReviewLength * 0.9) {
                        charCount.style.color = 'var(--warning)';
                    } else if (e.target.value.length > REVIEWS_CONFIG.maxReviewLength * 0.8) {
                        charCount.style.color = 'var(--text)';
                    } else {
                        charCount.style.color = 'var(--text-muted)';
                    }
                }
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Esc to close modals and review form
            if (e.key === 'Escape') {
                const modal = document.querySelector('.modal.show');
                if (modal) modal.remove();
                
                this.hideReviewForm();
            }
        });
    }
}

// ===== INITIALIZE REVIEWS SYSTEM =====
const reviews = new ReviewsManager();

// ===== GLOBAL FUNCTIONS =====
window.reviews = reviews;

// For backward compatibility
function submitReview(event) {
    return reviews.submitReview(event);
}

function showReviewForm() {
    return reviews.showReviewForm();
}

function hideReviewForm() {
    return reviews.hideReviewForm();
}

// ===== INTEGRATION WITH PRODUCT PAGES =====
if (typeof window.store !== 'undefined') {
    // When product quick view is opened, initialize reviews
    const originalQuickView = window.store.quickView;
    if (originalQuickView) {
        window.store.quickView = function(productId) {
            originalQuickView.call(this, productId);
            
            // Set current product ID for reviews
            window.currentProductId = productId;
            
            // Initialize reviews in quick view modal
            setTimeout(() => {
                const quickViewModal = document.querySelector('.modal.show');
                if (quickViewModal) {
                    const reviewsContainer = quickViewModal.querySelector('.product-reviews-section');
                    if (reviewsContainer) {
                        reviews.currentProductId = productId;
                        reviews.renderProductReviews();
                    }
                }
            }, 100);
        };
    }
}

// ===== PAGE INITIALIZATION =====
if (window.location.pathname.includes('reviews.html')) {
    document.addEventListener('DOMContentLoaded', function() {
        reviews.initializeReviewsPage();
    });
}

// For debugging
console.log('Reviews.js loaded successfully');
console.log('Total reviews:', reviews.reviews.length);