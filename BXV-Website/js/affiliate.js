/* ============================================
   BXV WEBSITE - AFFILIATE SYSTEM
   File: affiliate.js
   Version: 2.0 | Complete Affiliate Marketing System
   ============================================ */

// ===== AFFILIATE CONFIGURATION =====
const AFFILIATE_CONFIG = {
    commissionRate: 0.15, // 15% commission
    minPayout: 500, // Minimum ₹500 for withdrawal
    cookieDuration: 30, // Cookie lasts 30 days
    referralBonus: 50, // ₹50 bonus for referrer when referee signs up
    refereeBonus: 25, // ₹25 bonus for new user when they sign up
    enableMultiLevel: true,
    levels: 3,
    levelCommissions: [0.15, 0.05, 0.02], // 15%, 5%, 2%
    enableBonuses: true,
    bonuses: {
        firstSale: 100, // ₹100 bonus for first sale
        monthlyTarget: 5000, // Monthly target for bonus
        monthlyBonus: 500 // ₹500 bonus for hitting target
    },
    enablePerformanceTiers: true,
    tiers: [
        { name: 'Bronze', minSales: 0, commission: 0.15, color: '#CD7F32' },
        { name: 'Silver', minSales: 10000, commission: 0.18, color: '#C0C0C0' },
        { name: 'Gold', minSales: 50000, commission: 0.20, color: '#FFD700' },
        { name: 'Platinum', minSales: 100000, commission: 0.25, color: '#E5E4E2' }
    ]
};

// ===== AFFILIATE CLASS =====
class AffiliateManager {
    constructor() {
        this.affiliates = [];
        this.referrals = [];
        this.commissions = [];
        this.payouts = [];
        this.currentAffiliate = null;
        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.checkAffiliateCookie();
        this.updateAffiliateStatus();
        
        // Initialize affiliate page if on affiliate page
        this.initializeAffiliatePage();
    }

    // ===== DATA MANAGEMENT =====
    loadData() {
        try {
            const affiliatesData = localStorage.getItem('bxv_affiliates');
            this.affiliates = affiliatesData ? JSON.parse(affiliatesData) : [];
            
            const referralsData = localStorage.getItem('bxv_referrals');
            this.referrals = referralsData ? JSON.parse(referralsData) : [];
            
            const commissionsData = localStorage.getItem('bxv_commissions');
            this.commissions = commissionsData ? JSON.parse(commissionsData) : [];
            
            const payoutsData = localStorage.getItem('bxv_payouts');
            this.payouts = payoutsData ? JSON.parse(payoutsData) : [];
        } catch (error) {
            console.error('Error loading affiliate data:', error);
            this.affiliates = [];
            this.referrals = [];
            this.commissions = [];
            this.payouts = [];
        }
    }

    saveData() {
        try {
            localStorage.setItem('bxv_affiliates', JSON.stringify(this.affiliates));
            localStorage.setItem('bxv_referrals', JSON.stringify(this.referrals));
            localStorage.setItem('bxv_commissions', JSON.stringify(this.commissions));
            localStorage.setItem('bxv_payouts', JSON.stringify(this.payouts));
        } catch (error) {
            console.error('Error saving affiliate data:', error);
        }
    }

    // ===== AFFILIATE REGISTRATION =====
    registerAffiliate(userId, userName, email) {
        // Check if already registered
        if (this.affiliates.some(aff => aff.userId === userId)) {
            return { success: false, message: 'You are already an affiliate' };
        }

        // Generate affiliate code
        const affiliateCode = this.generateAffiliateCode(userName);
        
        // Create affiliate account
        const affiliate = {
            id: this.affiliates.length + 1,
            userId: userId,
            userName: userName,
            email: email,
            affiliateCode: affiliateCode,
            referralLink: `${window.location.origin}/register.html?ref=${affiliateCode}`,
            joinDate: new Date().toISOString(),
            status: 'active',
            tier: 'Bronze',
            totalEarnings: 0,
            pendingEarnings: 0,
            paidEarnings: 0,
            totalReferrals: 0,
            activeReferrals: 0,
            conversionRate: 0,
            lastPayout: null,
            performance: {
                thisMonth: { referrals: 0, sales: 0, earnings: 0 },
                lastMonth: { referrals: 0, sales: 0, earnings: 0 },
                allTime: { referrals: 0, sales: 0, earnings: 0 }
            },
            settings: {
                autoPayout: false,
                payoutMethod: 'bank',
                payoutEmail: email,
                notifications: true
            }
        };

        this.affiliates.push(affiliate);
        this.saveData();
        
        // Set as current affiliate
        this.currentAffiliate = affiliate;
        
        return { 
            success: true, 
            message: 'Affiliate account created successfully!',
            data: affiliate
        };
    }

    generateAffiliateCode(userName) {
        const timestamp = Date.now().toString(36).substr(-4).toUpperCase();
        const random = Math.random().toString(36).substr(2, 4).toUpperCase();
        const namePart = userName.substring(0, 3).toUpperCase();
        return `${namePart}${timestamp}${random}`;
    }

    // ===== REFERRAL TRACKING =====
    trackReferral(affiliateCode, referredUserId, referredUserName) {
        // Find affiliate by code
        const affiliate = this.affiliates.find(aff => aff.affiliateCode === affiliateCode);
        if (!affiliate) {
            console.error('Affiliate not found for code:', affiliateCode);
            return false;
        }

        // Check if referral already exists
        const existingReferral = this.referrals.find(ref => 
            ref.referredUserId === referredUserId && ref.affiliateId === affiliate.id
        );

        if (existingReferral) {
            console.log('Referral already tracked');
            return false;
        }

        // Create referral record
        const referral = {
            id: this.referrals.length + 1,
            affiliateId: affiliate.id,
            affiliateName: affiliate.userName,
            referredUserId: referredUserId,
            referredUserName: referredUserName,
            referralDate: new Date().toISOString(),
            status: 'pending', // pending, active, converted, inactive
            conversionDate: null,
            totalSpent: 0,
            commissionEarned: 0,
            level: 1 // Direct referral
        };

        this.referrals.push(referral);
        
        // Update affiliate stats
        affiliate.totalReferrals++;
        affiliate.activeReferrals++;
        affiliate.performance.allTime.referrals++;
        affiliate.performance.thisMonth.referrals++;

        // Award referral bonus if enabled
        if (AFFILIATE_CONFIG.enableBonuses) {
            this.awardReferralBonus(affiliate.id, referral.id);
        }

        this.saveData();
        
        // Set referral cookie
        this.setReferralCookie(affiliateCode);
        
        return true;
    }

    setReferralCookie(affiliateCode) {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + AFFILIATE_CONFIG.cookieDuration);
        
        document.cookie = `affiliate_ref=${affiliateCode}; expires=${expiryDate.toUTCString()}; path=/; SameSite=Lax`;
        
        // Also store in localStorage for easier access
        localStorage.setItem('affiliate_referral', affiliateCode);
    }

    checkAffiliateCookie() {
        const cookies = document.cookie.split(';');
        for (let cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === 'affiliate_ref' && value) {
                // Store in global variable for use on registration
                window.affiliateReferralCode = value;
                return value;
            }
        }
        
        // Check localStorage
        const storedRef = localStorage.getItem('affiliate_referral');
        if (storedRef) {
            window.affiliateReferralCode = storedRef;
            return storedRef;
        }
        
        return null;
    }

    awardReferralBonus(affiliateId, referralId) {
        const affiliate = this.affiliates.find(aff => aff.id === affiliateId);
        if (!affiliate) return;

        // Add bonus commission
        const bonusCommission = {
            id: this.commissions.length + 1,
            affiliateId: affiliateId,
            referralId: referralId,
            type: 'signup_bonus',
            amount: AFFILIATE_CONFIG.referralBonus,
            description: 'Referral signup bonus',
            date: new Date().toISOString(),
            status: 'pending'
        };

        this.commissions.push(bonusCommission);
        
        // Update affiliate earnings
        affiliate.pendingEarnings += AFFILIATE_CONFIG.referralBonus;
        affiliate.totalEarnings += AFFILIATE_CONFIG.referralBonus;
        affiliate.performance.thisMonth.earnings += AFFILIATE_CONFIG.referralBonus;
        affiliate.performance.allTime.earnings += AFFILIATE_CONFIG.referralBonus;
    }

    // ===== COMMISSION TRACKING =====
    trackSale(orderId, userId, userName, amount, items) {
        // Check if user was referred
        const referral = this.referrals.find(ref => 
            ref.referredUserId === userId && ref.status === 'active'
        );

        if (!referral) {
            console.log('No referral found for user:', userId);
            return;
        }

        const affiliate = this.affiliates.find(aff => aff.id === referral.affiliateId);
        if (!affiliate) {
            console.error('Affiliate not found for referral:', referral.affiliateId);
            return;
        }

        // Calculate commission based on tier
        const commissionRate = this.getCommissionRate(affiliate);
        const commissionAmount = amount * commissionRate;

        // Create commission record for direct referral
        const commission = {
            id: this.commissions.length + 1,
            affiliateId: affiliate.id,
            referralId: referral.id,
            orderId: orderId,
            userId: userId,
            userName: userName,
            type: 'sale',
            amount: commissionAmount,
            orderAmount: amount,
            commissionRate: commissionRate,
            description: `Commission from sale #${orderId}`,
            date: new Date().toISOString(),
            status: 'pending',
            level: 1
        };

        this.commissions.push(commission);

        // Update referral stats
        referral.status = 'converted';
        referral.conversionDate = new Date().toISOString();
        referral.totalSpent += amount;
        referral.commissionEarned += commissionAmount;

        // Update affiliate stats
        affiliate.performance.allTime.sales++;
        affiliate.performance.thisMonth.sales++;
        affiliate.performance.allTime.earnings += commissionAmount;
        affiliate.performance.thisMonth.earnings += commissionAmount;
        affiliate.totalEarnings += commissionAmount;
        affiliate.pendingEarnings += commissionAmount;
        
        // Update conversion rate
        affiliate.conversionRate = (affiliate.performance.allTime.sales / affiliate.totalReferrals * 100).toFixed(2);

        // Check for first sale bonus
        if (AFFILIATE_CONFIG.enableBonuses && affiliate.performance.allTime.sales === 1) {
            this.awardFirstSaleBonus(affiliate.id, orderId);
        }

        // Check for multi-level commissions
        if (AFFILIATE_CONFIG.enableMultiLevel) {
            this.calculateMultiLevelCommissions(affiliate.id, userId, amount, orderId, 2);
        }

        // Check for tier upgrade
        this.checkTierUpgrade(affiliate);

        // Check for monthly bonus
        this.checkMonthlyBonus(affiliate);

        this.saveData();
        
        return commission;
    }

    calculateMultiLevelCommissions(originalAffiliateId, userId, amount, orderId, level) {
        if (level > AFFILIATE_CONFIG.levels) return;

        // Find the referrer of the original affiliate (upline)
        const originalAffiliate = this.affiliates.find(aff => aff.id === originalAffiliateId);
        if (!originalAffiliate) return;

        // In a real system, you would track upline/downline relationships
        // For this demo, we'll simulate by finding who referred the original affiliate
        const uplineReferral = this.referrals.find(ref => 
            ref.referredUserId === originalAffiliate.userId && ref.status === 'converted'
        );

        if (!uplineReferral) return;

        const uplineAffiliate = this.affiliates.find(aff => aff.id === uplineReferral.affiliateId);
        if (!uplineAffiliate) return;

        // Calculate commission for this level
        const commissionRate = AFFILIATE_CONFIG.levelCommissions[level - 1] || 0;
        const commissionAmount = amount * commissionRate;

        if (commissionAmount <= 0) return;

        // Create commission record for upline
        const commission = {
            id: this.commissions.length + 1,
            affiliateId: uplineAffiliate.id,
            referralId: uplineReferral.id,
            orderId: orderId,
            userId: userId,
            userName: 'Multi-level referral',
            type: 'multi_level',
            amount: commissionAmount,
            orderAmount: amount,
            commissionRate: commissionRate,
            description: `Level ${level} commission from sale #${orderId}`,
            date: new Date().toISOString(),
            status: 'pending',
            level: level
        };

        this.commissions.push(commission);

        // Update upline affiliate stats
        uplineAffiliate.performance.allTime.earnings += commissionAmount;
        uplineAffiliate.performance.thisMonth.earnings += commissionAmount;
        uplineAffiliate.totalEarnings += commissionAmount;
        uplineAffiliate.pendingEarnings += commissionAmount;

        // Recursively calculate for next level
        this.calculateMultiLevelCommissions(uplineAffiliate.id, userId, amount, orderId, level + 1);
    }

    getCommissionRate(affiliate) {
        if (!AFFILIATE_CONFIG.enablePerformanceTiers) {
            return AFFILIATE_CONFIG.commissionRate;
        }

        const tier = AFFILIATE_CONFIG.tiers.find(t => t.name === affiliate.tier);
        return tier ? tier.commission : AFFILIATE_CONFIG.commissionRate;
    }

    awardFirstSaleBonus(affiliateId, orderId) {
        const affiliate = this.affiliates.find(aff => aff.id === affiliateId);
        if (!affiliate) return;

        const bonusCommission = {
            id: this.commissions.length + 1,
            affiliateId: affiliateId,
            referralId: null,
            orderId: orderId,
            type: 'first_sale_bonus',
            amount: AFFILIATE_CONFIG.bonuses.firstSale,
            description: 'First sale bonus',
            date: new Date().toISOString(),
            status: 'pending'
        };

        this.commissions.push(bonusCommission);
        
        affiliate.pendingEarnings += AFFILIATE_CONFIG.bonuses.firstSale;
        affiliate.totalEarnings += AFFILIATE_CONFIG.bonuses.firstSale;
        affiliate.performance.thisMonth.earnings += AFFILIATE_CONFIG.bonuses.firstSale;
        affiliate.performance.allTime.earnings += AFFILIATE_CONFIG.bonuses.firstSale;
    }

    checkTierUpgrade(affiliate) {
        if (!AFFILIATE_CONFIG.enablePerformanceTiers) return;

        const currentTierIndex = AFFILIATE_CONFIG.tiers.findIndex(t => t.name === affiliate.tier);
        if (currentTierIndex === -1 || currentTierIndex >= AFFILIATE_CONFIG.tiers.length - 1) return;

        const nextTier = AFFILIATE_CONFIG.tiers[currentTierIndex + 1];
        const totalSales = affiliate.performance.allTime.sales * 100; // Assuming average order value of ₹100

        if (totalSales >= nextTier.minSales) {
            affiliate.tier = nextTier.name;
            this.showToast(`Congratulations! You've been upgraded to ${nextTier.name} tier!`, 'success');
        }
    }

    checkMonthlyBonus(affiliate) {
        if (!AFFILIATE_CONFIG.enableBonuses) return;

        const currentMonthEarnings = affiliate.performance.thisMonth.earnings;
        
        if (currentMonthEarnings >= AFFILIATE_CONFIG.bonuses.monthlyTarget) {
            // Check if bonus already awarded this month
            const currentMonth = new Date().getMonth();
            const currentYear = new Date().getFullYear();
            
            const alreadyAwarded = this.commissions.some(comm => 
                comm.affiliateId === affiliate.id && 
                comm.type === 'monthly_bonus' &&
                new Date(comm.date).getMonth() === currentMonth &&
                new Date(comm.date).getFullYear() === currentYear
            );

            if (!alreadyAwarded) {
                const bonusCommission = {
                    id: this.commissions.length + 1,
                    affiliateId: affiliate.id,
                    type: 'monthly_bonus',
                    amount: AFFILIATE_CONFIG.bonuses.monthlyBonus,
                    description: 'Monthly target bonus',
                    date: new Date().toISOString(),
                    status: 'pending'
                };

                this.commissions.push(bonusCommission);
                
                affiliate.pendingEarnings += AFFILIATE_CONFIG.bonuses.monthlyBonus;
                affiliate.totalEarnings += AFFILIATE_CONFIG.bonuses.monthlyBonus;
                affiliate.performance.thisMonth.earnings += AFFILIATE_CONFIG.bonuses.monthlyBonus;
                affiliate.performance.allTime.earnings += AFFILIATE_CONFIG.bonuses.monthlyBonus;

                this.showToast(`Congratulations! You've earned a monthly bonus of ₹${AFFILIATE_CONFIG.bonuses.monthlyBonus}!`, 'success');
            }
        }
    }

    // ===== PAYOUT SYSTEM =====
    requestPayout(affiliateId, amount, method = 'bank') {
        const affiliate = this.affiliates.find(aff => aff.id === affiliateId);
        if (!affiliate) {
            return { success: false, message: 'Affiliate not found' };
        }

        // Check minimum payout
        if (amount < AFFILIATE_CONFIG.minPayout) {
            return { 
                success: false, 
                message: `Minimum payout amount is ₹${AFFILIATE_CONFIG.minPayout}` 
            };
        }

        // Check available balance
        if (amount > affiliate.pendingEarnings) {
            return { 
                success: false, 
                message: `Insufficient balance. Available: ₹${affiliate.pendingEarnings}` 
            };
        }

        // Create payout request
        const payout = {
            id: this.payouts.length + 1,
            affiliateId: affiliateId,
            affiliateName: affiliate.userName,
            amount: amount,
            method: method,
            status: 'pending', // pending, processing, completed, rejected
            requestDate: new Date().toISOString(),
            processDate: null,
            completedDate: null,
            notes: ''
        };

        this.payouts.push(payout);
        
        // Update affiliate balance
        affiliate.pendingEarnings -= amount;
        affiliate.paidEarnings += amount;
        affiliate.lastPayout = new Date().toISOString();

        // Update commission status
        this.updateCommissionsForPayout(affiliateId, amount);

        this.saveData();

        return { 
            success: true, 
            message: 'Payout request submitted successfully',
            payoutId: payout.id
        };
    }

    updateCommissionsForPayout(affiliateId, payoutAmount) {
        let remainingAmount = payoutAmount;
        
        // Update oldest pending commissions first
        const pendingCommissions = this.commissions
            .filter(comm => comm.affiliateId === affiliateId && comm.status === 'pending')
            .sort((a, b) => new Date(a.date) - new Date(b.date));

        for (const commission of pendingCommissions) {
            if (remainingAmount <= 0) break;
            
            if (commission.amount <= remainingAmount) {
                commission.status = 'paid';
                commission.paidDate = new Date().toISOString();
                remainingAmount -= commission.amount;
            } else {
                // Partial payment (shouldn't happen in this simple system)
                commission.status = 'partially_paid';
                commission.paidAmount = remainingAmount;
                commission.paidDate = new Date().toISOString();
                remainingAmount = 0;
            }
        }
    }

    // ===== AFFILIATE DASHBOARD =====
    initializeAffiliatePage() {
        if (!window.location.pathname.includes('affiliate.html')) return;

        this.updateAffiliateStatus();
        
        // Check if user is logged in
        if (!this.isUserLoggedIn()) {
            this.renderLoginRequired();
            return;
        }

        // Check if user is an affiliate
        const user = this.getCurrentUser();
        if (!user) {
            this.renderLoginRequired();
            return;
        }

        // Find affiliate account
        this.currentAffiliate = this.affiliates.find(aff => aff.userId === user.id);
        
        if (!this.currentAffiliate) {
            this.renderRegistrationForm();
        } else {
            this.renderAffiliateDashboard();
        }
    }

    renderLoginRequired() {
        const container = document.getElementById('affiliateContainer');
        if (!container) return;

        container.innerHTML = `
            <div class="affiliate-login-required">
                <div class="login-required-icon">
                    <i class="fas fa-user-lock"></i>
                </div>
                <h2>Affiliate Program Login Required</h2>
                <p>Please login to access the affiliate dashboard or join our affiliate program.</p>
                <div class="login-required-actions">
                    <a href="login.html?redirect=affiliate" class="btn btn-primary">
                        <i class="fas fa-sign-in-alt"></i> Login
                    </a>
                    <a href="register.html" class="btn btn-secondary">
                        <i class="fas fa-user-plus"></i> Register
                    </a>
                </div>
                <div class="login-required-info">
                    <h4>Why join our affiliate program?</h4>
                    <ul>
                        <li><i class="fas fa-check"></i> Earn up to 25% commission on every sale</li>
                        <li><i class="fas fa-check"></i> Recurring commissions from customer purchases</li>
                        <li><i class="fas fa-check"></i> Multi-level referral bonuses</li>
                        <li><i class="fas fa-check"></i> Performance-based tier upgrades</li>
                        <li><i class="fas fa-check"></i> Monthly bonuses and rewards</li>
                    </ul>
                </div>
            </div>
        `;
    }

    renderRegistrationForm() {
        const container = document.getElementById('affiliateContainer');
        if (!container) return;

        const user = this.getCurrentUser();
        if (!user) return;

        container.innerHTML = `
            <div class="affiliate-registration">
                <div class="registration-header">
                    <h1><i class="fas fa-handshake"></i> Join Our Affiliate Program</h1>
                    <p class="registration-subtitle">Start earning commissions by promoting our products</p>
                </div>
                
                <div class="registration-steps">
                    <div class="step active">
                        <div class="step-number">1</div>
                        <div class="step-content">
                            <h4>Sign Up</h4>
                            <p>Create your affiliate account</p>
                        </div>
                    </div>
                    <div class="step">
                        <div class="step-number">2</div>
                        <div class="step-content">
                            <h4>Get Your Links</h4>
                            <p>Generate referral links</p>
                        </div>
                    </div>
                    <div class="step">
                        <div class="step-number">3</div>
                        <div class="step-content">
                            <h4>Start Earning</h4>
                            <p>Share links and earn commissions</p>
                        </div>
                    </div>
                </div>
                
                <div class="registration-form-card">
                    <div class="registration-info">
                        <h3>Affiliate Program Details</h3>
                        <div class="program-features">
                            <div class="feature">
                                <div class="feature-icon" style="color: var(--success);">
                                    <i class="fas fa-percentage"></i>
                                </div>
                                <div class="feature-content">
                                    <h5>High Commission Rates</h5>
                                    <p>Earn up to ${(AFFILIATE_CONFIG.commissionRate * 100)}% on every sale</p>
                                </div>
                            </div>
                            <div class="feature">
                                <div class="feature-icon" style="color: var(--purple);">
                                    <i class="fas fa-layer-group"></i>
                                </div>
                                <div class="feature-content">
                                    <h5>Multi-level Commissions</h5>
                                    <p>Earn from your referrals' referrals (${AFFILIATE_CONFIG.levels} levels deep)</p>
                                </div>
                            </div>
                            <div class="feature">
                                <div class="feature-icon" style="color: var(--warning);">
                                    <i class="fas fa-trophy"></i>
                                </div>
                                <div class="feature-content">
                                    <h5>Performance Tiers</h5>
                                    <p>Increase your commission rate as you refer more customers</p>
                                </div>
                            </div>
                            <div class="feature">
                                <div class="feature-icon" style="color: var(--p);">
                                    <i class="fas fa-gift"></i>
                                </div>
                                <div class="feature-content">
                                    <h5>Bonuses & Rewards</h5>
                                    <p>Earn signup bonuses, monthly bonuses, and special rewards</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="registration-form">
                        <h3>Create Your Affiliate Account</h3>
                        
                        <div class="user-info-summary">
                            <div class="user-avatar">${user.avatar || '👤'}</div>
                            <div class="user-details">
                                <h4>${user.username}</h4>
                                <p>${user.email || 'Email not provided'}</p>
                            </div>
                        </div>
                        
                        <div class="terms-agreement">
                            <h4>Affiliate Program Terms</h4>
                            <div class="terms-content">
                                <p>By joining our affiliate program, you agree to:</p>
                                <ul>
                                    <li>Promote our products ethically and legally</li>
                                    <li>Not use spam or deceptive marketing practices</li>
                                    <li>Not bid on our brand keywords in PPC campaigns</li>
                                    <li>Abide by our commission structure and payment terms</li>
                                    <li>Maintain accurate and up-to-date payment information</li>
                                </ul>
                                <p><strong>Commission Details:</strong></p>
                                <ul>
                                    <li>Commission rate: ${(AFFILIATE_CONFIG.commissionRate * 100)}% per sale</li>
                                    <li>Cookie duration: ${AFFILIATE_CONFIG.cookieDuration} days</li>
                                    <li>Minimum payout: ₹${AFFILIATE_CONFIG.minPayout}</li>
                                    <li>Payout method: Bank transfer, PayPal, or crypto</li>
                                </ul>
                            </div>
                            
                            <label class="terms-checkbox">
                                <input type="checkbox" id="agreeTerms" required>
                                <span>I have read and agree to the affiliate program terms and conditions</span>
                            </label>
                        </div>
                        
                        <button class="btn btn-primary btn-block" onclick="affiliate.register()">
                            <i class="fas fa-check-circle"></i> Join Affiliate Program
                        </button>
                        
                        <div class="registration-note">
                            <i class="fas fa-info-circle"></i>
                            <p>Your affiliate account will be activated immediately. You can start sharing your referral links right away!</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderAffiliateDashboard() {
        if (!this.currentAffiliate) return;

        const container = document.getElementById('affiliateContainer');
        if (!container) return;

        const stats = this.getAffiliateStats(this.currentAffiliate.id);
        const recentCommissions = this.getRecentCommissions(this.currentAffiliate.id, 5);
        const recentReferrals = this.getRecentReferrals(this.currentAffiliate.id, 5);

        container.innerHTML = `
            <div class="affiliate-dashboard">
                <!-- Header -->
                <div class="dashboard-header">
                    <div class="header-content">
                        <h1><i class="fas fa-chart-line"></i> Affiliate Dashboard</h1>
                        <p class="welcome-message">Welcome back, ${this.currentAffiliate.userName}!</p>
                    </div>
                    <div class="header-actions">
                        <div class="tier-badge tier-${this.currentAffiliate.tier.toLowerCase()}">
                            <i class="fas fa-crown"></i> ${this.currentAffiliate.tier} Tier
                        </div>
                        <button class="btn btn-primary" onclick="affiliate.requestPayoutModal()">
                            <i class="fas fa-money-bill-wave"></i> Request Payout
                        </button>
                    </div>
                </div>
                
                <!-- Stats Overview -->
                <div class="stats-overview">
                    <div class="stat-card">
                        <div class="stat-icon" style="background: rgba(0, 207, 255, 0.1); color: var(--p);">
                            <i class="fas fa-wallet"></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">₹${this.currentAffiliate.pendingEarnings.toFixed(2)}</div>
                            <div class="stat-label">Available Balance</div>
                            <div class="stat-trend">
                                <i class="fas fa-arrow-up"></i>
                                <span>Ready for withdrawal</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="stat-card">
                        <div class="stat-icon" style="background: rgba(0, 255, 136, 0.1); color: var(--success);">
                            <i class="fas fa-money-check-alt"></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">₹${this.currentAffiliate.totalEarnings.toFixed(2)}</div>
                            <div class="stat-label">Total Earnings</div>
                            <div class="stat-trend">
                                <i class="fas fa-chart-line"></i>
                                <span>All time earnings</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="stat-card">
                        <div class="stat-icon" style="background: rgba(138, 63, 252, 0.1); color: var(--purple);">
                            <i class="fas fa-users"></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">${this.currentAffiliate.totalReferrals}</div>
                            <div class="stat-label">Total Referrals</div>
                            <div class="stat-trend">
                                <i class="fas fa-user-plus"></i>
                                <span>${this.currentAffiliate.activeReferrals} active</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="stat-card">
                        <div class="stat-icon" style="background: rgba(255, 170, 0, 0.1); color: var(--warning);">
                            <i class="fas fa-shopping-cart"></i>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">${this.currentAffiliate.performance.allTime.sales}</div>
                            <div class="stat-label">Total Sales</div>
                            <div class="stat-trend">
                                <i class="fas fa-percentage"></i>
                                <span>${this.currentAffiliate.conversionRate}% conversion</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Main Content -->
                <div class="dashboard-content">
                    <!-- Left Column -->
                    <div class="dashboard-left">
                        <!-- Referral Links -->
                        <div class="dashboard-card">
                            <div class="card-header">
                                <h3><i class="fas fa-link"></i> Your Referral Links</h3>
                                <button class="btn-icon" onclick="affiliate.copyAllLinks()" title="Copy all links">
                                    <i class="fas fa-copy"></i>
                                </button>
                            </div>
                            <div class="card-body">
                                <div class="referral-link-box">
                                    <div class="link-header">
                                        <h4>Main Referral Link</h4>
                                        <span class="link-clicks">${stats.linkClicks || 0} clicks</span>
                                    </div>
                                    <div class="link-input-group">
                                        <input type="text" id="mainReferralLink" 
                                               value="${this.currentAffiliate.referralLink}" 
                                               readonly class="dark-input">
                                        <button class="btn btn-primary" onclick="affiliate.copyLink('mainReferralLink')">
                                            <i class="fas fa-copy"></i> Copy
                                        </button>
                                    </div>
                                    <div class="link-share-buttons">
                                        <button class="share-btn" onclick="affiliate.shareOnFacebook()">
                                            <i class="fab fa-facebook"></i> Facebook
                                        </button>
                                        <button class="share-btn" onclick="affiliate.shareOnTwitter()">
                                            <i class="fab fa-twitter"></i> Twitter
                                        </button>
                                        <button class="share-btn" onclick="affiliate.shareOnWhatsApp()">
                                            <i class="fab fa-whatsapp"></i> WhatsApp
                                        </button>
                                        <button class="share-btn" onclick="affiliate.shareViaEmail()">
                                            <i class="fas fa-envelope"></i> Email
                                        </button>
                                    </div>
                                </div>
                                
                                <div class="product-links">
                                    <h4>Product Specific Links</h4>
                                    <div class="product-links-list">
                                        ${this.generateProductLinks().slice(0, 3).map(link => `
                                            <div class="product-link-item">
                                                <div class="product-link-info">
                                                    <div class="product-link-name">${link.name}</div>
                                                    <div class="product-link-url">${link.url}</div>
                                                </div>
                                                <button class="btn-icon" onclick="affiliate.copyLink('${link.id}')" title="Copy link">
                                                    <i class="fas fa-copy"></i>
                                                </button>
                                            </div>
                                        `).join('')}
                                    </div>
                                    <button class="btn btn-secondary btn-sm" onclick="affiliate.showAllProductLinks()">
                                        <i class="fas fa-list"></i> View All Product Links
                                    </button>
                                </div>
                                
                                <div class="referral-banner">
                                    <h4>Promotional Banners</h4>
                                    <div class="banner-grid">
                                        <div class="banner-item">
                                            <div class="banner-preview" style="background: linear-gradient(135deg, var(--p), var(--purple));">
                                                <div class="banner-text">BXV Store<br>Earn 15% Commission</div>
                                            </div>
                                            <button class="btn btn-sm" onclick="affiliate.copyBannerCode(1)">
                                                <i class="fas fa-code"></i> Get Code
                                            </button>
                                        </div>
                                        <div class="banner-item">
                                            <div class="banner-preview" style="background: linear-gradient(135deg, var(--success), var(--p));">
                                                <div class="banner-text">Join Now<br>Start Earning Today</div>
                                            </div>
                                            <button class="btn btn-sm" onclick="affiliate.copyBannerCode(2)">
                                                <i class="fas fa-code"></i> Get Code
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Recent Referrals -->
                        <div class="dashboard-card">
                            <div class="card-header">
                                <h3><i class="fas fa-user-friends"></i> Recent Referrals</h3>
                                <a href="#referrals" class="btn-link">View All</a>
                            </div>
                            <div class="card-body">
                                ${recentReferrals.length > 0 ? `
                                    <div class="referrals-list">
                                        ${recentReferrals.map(ref => `
                                            <div class="referral-item">
                                                <div class="referral-avatar">${ref.avatar || '👤'}</div>
                                                <div class="referral-info">
                                                    <div class="referral-name">${ref.name}</div>
                                                    <div class="referral-date">${this.formatDate(ref.date)}</div>
                                                </div>
                                                <div class="referral-status">
                                                    <span class="status-badge status-${ref.status}">${ref.status}</span>
                                                </div>
                                                <div class="referral-earnings">
                                                    ₹${ref.earned || '0.00'}
                                                </div>
                                            </div>
                                        `).join('')}
                                    </div>
                                ` : `
                                    <div class="empty-state">
                                        <div class="empty-icon">
                                            <i class="fas fa-user-plus"></i>
                                        </div>
                                        <p>No referrals yet. Share your link to start earning!</p>
                                    </div>
                                `}
                            </div>
                        </div>
                    </div>
                    
                    <!-- Right Column -->
                    <div class="dashboard-right">
                        <!-- Performance Chart -->
                        <div class="dashboard-card">
                            <div class="card-header">
                                <h3><i class="fas fa-chart-bar"></i> Performance Overview</h3>
                                <div class="chart-period">
                                    <select class="dark-input" onchange="affiliate.changeChartPeriod(this.value)">
                                        <option value="week">This Week</option>
                                        <option value="month" selected>This Month</option>
                                        <option value="quarter">This Quarter</option>
                                        <option value="year">This Year</option>
                                    </select>
                                </div>
                            </div>
                            <div class="card-body">
                                <div class="performance-chart" id="performanceChart">
                                    ${this.renderPerformanceChart()}
                                </div>
                                <div class="chart-stats">
                                    <div class="chart-stat">
                                        <div class="stat-label">This Month Earnings</div>
                                        <div class="stat-value">₹${this.currentAffiliate.performance.thisMonth.earnings.toFixed(2)}</div>
                                    </div>
                                    <div class="chart-stat">
                                        <div class="stat-label">Monthly Target</div>
                                        <div class="stat-value">₹${AFFILIATE_CONFIG.bonuses.monthlyTarget}</div>
                                        <div class="progress-bar">
                                            <div class="progress-fill" style="width: ${Math.min(100, (this.currentAffiliate.performance.thisMonth.earnings / AFFILIATE_CONFIG.bonuses.monthlyTarget * 100))}%"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Recent Commissions -->
                        <div class="dashboard-card">
                            <div class="card-header">
                                <h3><i class="fas fa-coins"></i> Recent Commissions</h3>
                                <a href="#commissions" class="btn-link">View All</a>
                            </div>
                            <div class="card-body">
                                ${recentCommissions.length > 0 ? `
                                    <div class="commissions-list">
                                        ${recentCommissions.map(comm => `
                                            <div class="commission-item">
                                                <div class="commission-icon">
                                                    <i class="fas fa-${comm.type === 'sale' ? 'shopping-cart' : 'gift'}"></i>
                                                </div>
                                                <div class="commission-info">
                                                    <div class="commission-desc">${comm.description}</div>
                                                    <div class="commission-date">${this.formatDate(comm.date)}</div>
                                                </div>
                                                <div class="commission-amount ${comm.amount > 0 ? 'positive' : 'negative'}">
                                                    +₹${comm.amount.toFixed(2)}
                                                </div>
                                            </div>
                                        `).join('')}
                                    </div>
                                ` : `
                                    <div class="empty-state">
                                        <div class="empty-icon">
                                            <i class="fas fa-coins"></i>
                                        </div>
                                        <p>No commissions yet. Your first commission will appear here!</p>
                                    </div>
                                `}
                            </div>
                        </div>
                        
                        <!-- Quick Stats -->
                        <div class="dashboard-card">
                            <div class="card-header">
                                <h3><i class="fas fa-tachometer-alt"></i> Quick Stats</h3>
                            </div>
                            <div class="card-body">
                                <div class="quick-stats">
                                    <div class="quick-stat">
                                        <div class="quick-stat-value">${stats.conversionRate}%</div>
                                        <div class="quick-stat-label">Conversion Rate</div>
                                    </div>
                                    <div class="quick-stat">
                                        <div class="quick-stat-value">₹${stats.avgCommission.toFixed(2)}</div>
                                        <div class="quick-stat-label">Avg. Commission</div>
                                    </div>
                                    <div class="quick-stat">
                                        <div class="quick-stat-value">${stats.pendingPayouts}</div>
                                        <div class="quick-stat-label">Pending Payouts</div>
                                    </div>
                                    <div class="quick-stat">
                                        <div class="quick-stat-value">${this.currentAffiliate.tier}</div>
                                        <div class="quick-stat-label">Current Tier</div>
                                    </div>
                                </div>
                                
                                <div class="tier-progress">
                                    <h4>Next Tier: ${this.getNextTierName()}</h4>
                                    <div class="progress-bar">
                                        <div class="progress-fill" style="width: ${this.getTierProgress()}%"></div>
                                    </div>
                                    <div class="tier-requirements">
                                        ₹${this.getNextTierRequirement()} more to reach ${this.getNextTierName()}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Tabs Navigation -->
                <div class="dashboard-tabs">
                    <div class="tabs-header">
                        <button class="tab-btn active" data-tab="commissions">
                            <i class="fas fa-money-bill"></i> Commissions
                        </button>
                        <button class="tab-btn" data-tab="referrals">
                            <i class="fas fa-users"></i> Referrals
                        </button>
                        <button class="tab-btn" data-tab="payouts">
                            <i class="fas fa-wallet"></i> Payouts
                        </button>
                        <button class="tab-btn" data-tab="analytics">
                            <i class="fas fa-chart-pie"></i> Analytics
                        </button>
                        <button class="tab-btn" data-tab="settings">
                            <i class="fas fa-cog"></i> Settings
                        </button>
                    </div>
                    
                    <div class="tabs-content">
                        <!-- Commissions Tab -->
                        <div class="tab-pane active" id="commissionsTab">
                            ${this.renderCommissionsTab()}
                        </div>
                        
                        <!-- Referrals Tab -->
                        <div class="tab-pane" id="referralsTab">
                            ${this.renderReferralsTab()}
                        </div>
                        
                        <!-- Payouts Tab -->
                        <div class="tab-pane" id="payoutsTab">
                            ${this.renderPayoutsTab()}
                        </div>
                        
                        <!-- Analytics Tab -->
                        <div class="tab-pane" id="analyticsTab">
                            ${this.renderAnalyticsTab()}
                        </div>
                        
                        <!-- Settings Tab -->
                        <div class="tab-pane" id="settingsTab">
                            ${this.renderSettingsTab()}
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Setup tab switching
        this.setupTabSwitching();
    }

    // ===== TAB CONTENT RENDERERS =====
    renderCommissionsTab() {
        if (!this.currentAffiliate) return '';

        const allCommissions = this.commissions
            .filter(comm => comm.affiliateId === this.currentAffiliate.id)
            .sort((a, b) => new Date(b.date) - new Date(a.date));

        const pendingCommissions = allCommissions.filter(comm => comm.status === 'pending');
        const paidCommissions = allCommissions.filter(comm => comm.status === 'paid');

        return `
            <div class="tab-content-header">
                <h3>Commission History</h3>
                <div class="tab-actions">
                    <button class="btn btn-secondary" onclick="affiliate.exportCommissions()">
                        <i class="fas fa-download"></i> Export CSV
                    </button>
                </div>
            </div>
            
            <div class="commission-filters">
                <div class="filter-group">
                    <label>Status:</label>
                    <select class="dark-input" onchange="affiliate.filterCommissions(this.value)">
                        <option value="all">All Commissions</option>
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>Type:</label>
                    <select class="dark-input" onchange="affiliate.filterCommissionType(this.value)">
                        <option value="all">All Types</option>
                        <option value="sale">Sales</option>
                        <option value="signup_bonus">Signup Bonuses</option>
                        <option value="monthly_bonus">Monthly Bonuses</option>
                        <option value="first_sale_bonus">First Sale Bonuses</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>Date Range:</label>
                    <input type="date" class="dark-input" id="dateFrom">
                    <span>to</span>
                    <input type="date" class="dark-input" id="dateTo">
                </div>
            </div>
            
            <div class="commission-summary">
                <div class="summary-card">
                    <div class="summary-value">₹${pendingCommissions.reduce((sum, comm) => sum + comm.amount, 0).toFixed(2)}</div>
                    <div class="summary-label">Pending Balance</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">₹${paidCommissions.reduce((sum, comm) => sum + comm.amount, 0).toFixed(2)}</div>
                    <div class="summary-label">Paid Out</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${allCommissions.length}</div>
                    <div class="summary-label">Total Commissions</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">₹${(pendingCommissions.reduce((sum, comm) => sum + comm.amount, 0) + paidCommissions.reduce((sum, comm) => sum + comm.amount, 0)).toFixed(2)}</div>
                    <div class="summary-label">Total Earned</div>
                </div>
            </div>
            
            <div class="commissions-table">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Description</th>
                            <th>Type</th>
                            <th>Level</th>
                            <th>Order Amount</th>
                            <th>Commission Rate</th>
                            <th>Commission</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allCommissions.slice(0, 10).map(comm => `
                            <tr>
                                <td>${this.formatDate(comm.date)}</td>
                                <td>${comm.description}</td>
                                <td>
                                    <span class="type-badge type-${comm.type}">
                                        ${comm.type.replace(/_/g, ' ')}
                                    </span>
                                </td>
                                <td>${comm.level || 'N/A'}</td>
                                <td>${comm.orderAmount ? '₹' + comm.orderAmount.toFixed(2) : 'N/A'}</td>
                                <td>${(comm.commissionRate * 100).toFixed(1)}%</td>
                                <td>
                                    <span class="amount ${comm.amount > 0 ? 'positive' : 'negative'}">
                                        ₹${comm.amount.toFixed(2)}
                                    </span>
                                </td>
                                <td>
                                    <span class="status-badge status-${comm.status}">
                                        ${comm.status}
                                    </span>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                
                ${allCommissions.length > 10 ? `
                    <div class="table-footer">
                        <button class="btn btn-secondary" onclick="affiliate.loadMoreCommissions()">
                            Load More
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    }

    renderReferralsTab() {
        if (!this.currentAffiliate) return '';

        const allReferrals = this.referrals
            .filter(ref => ref.affiliateId === this.currentAffiliate.id)
            .sort((a, b) => new Date(b.referralDate) - new Date(a.referralDate));

        const activeReferrals = allReferrals.filter(ref => ref.status === 'active');
        const convertedReferrals = allReferrals.filter(ref => ref.status === 'converted');

        return `
            <div class="tab-content-header">
                <h3>Referral Network</h3>
                <div class="tab-actions">
                    <button class="btn btn-primary" onclick="affiliate.inviteReferrals()">
                        <i class="fas fa-envelope"></i> Invite Friends
                    </button>
                </div>
            </div>
            
            <div class="referral-stats">
                <div class="stat-grid">
                    <div class="stat-item">
                        <div class="stat-value">${allReferrals.length}</div>
                        <div class="stat-label">Total Referrals</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${activeReferrals.length}</div>
                        <div class="stat-label">Active Referrals</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${convertedReferrals.length}</div>
                        <div class="stat-label">Converted Sales</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${allReferrals.length > 0 ? ((convertedReferrals.length / allReferrals.length) * 100).toFixed(1) : 0}%</div>
                        <div class="stat-label">Conversion Rate</div>
                    </div>
                </div>
            </div>
            
            <div class="referrals-table">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Referred User</th>
                            <th>Join Date</th>
                            <th>Status</th>
                            <th>Total Spent</th>
                            <th>Commission Earned</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allReferrals.slice(0, 10).map(ref => `
                            <tr>
                                <td>
                                    <div class="user-cell">
                                        <div class="user-avatar">${ref.avatar || '👤'}</div>
                                        <div class="user-info">
                                            <div class="user-name">${ref.referredUserName}</div>
                                            <div class="user-id">ID: ${ref.referredUserId}</div>
                                        </div>
                                    </div>
                                </td>
                                <td>${this.formatDate(ref.referralDate)}</td>
                                <td>
                                    <span class="status-badge status-${ref.status}">
                                        ${ref.status}
                                    </span>
                                </td>
                                <td>₹${ref.totalSpent.toFixed(2)}</td>
                                <td>
                                    <span class="amount positive">
                                        ₹${ref.commissionEarned.toFixed(2)}
                                    </span>
                                </td>
                                <td>
                                    <div class="action-buttons">
                                        <button class="btn-icon" title="View Details" onclick="affiliate.viewReferralDetails(${ref.id})">
                                            <i class="fas fa-eye"></i>
                                        </button>
                                        <button class="btn-icon" title="Send Message" onclick="affiliate.messageReferral(${ref.id})">
                                            <i class="fas fa-envelope"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            
            ${AFFILIATE_CONFIG.enableMultiLevel ? `
                <div class="multi-level-section">
                    <h4>Multi-level Network</h4>
                    <div class="level-stats">
                        ${[1, 2, 3].map(level => {
                            const levelReferrals = allReferrals.filter(ref => ref.level === level);
                            const levelCommissions = this.commissions
                                .filter(comm => comm.affiliateId === this.currentAffiliate.id && comm.level === level)
                                .reduce((sum, comm) => sum + comm.amount, 0);
                            
                            return `
                                <div class="level-card">
                                    <div class="level-header">
                                        <h5>Level ${level}</h5>
                                        <span class="commission-rate">${(AFFILIATE_CONFIG.levelCommissions[level - 1] * 100).toFixed(1)}%</span>
                                    </div>
                                    <div class="level-body">
                                        <div class="level-stat">
                                            <span>Referrals:</span>
                                            <strong>${levelReferrals.length}</strong>
                                        </div>
                                        <div class="level-stat">
                                            <span>Earnings:</span>
                                            <strong>₹${levelCommissions.toFixed(2)}</strong>
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            ` : ''}
        `;
    }

    renderPayoutsTab() {
        if (!this.currentAffiliate) return '';

        const affiliatePayouts = this.payouts
            .filter(p => p.affiliateId === this.currentAffiliate.id)
            .sort((a, b) => new Date(b.requestDate) - new Date(a.requestDate));

        return `
            <div class="tab-content-header">
                <h3>Payout History</h3>
                <div class="tab-actions">
                    <button class="btn btn-primary" onclick="affiliate.requestPayoutModal()">
                        <i class="fas fa-money-bill-wave"></i> Request Payout
                    </button>
                </div>
            </div>
            
            <div class="payout-summary">
                <div class="summary-card">
                    <div class="summary-value">₹${this.currentAffiliate.pendingEarnings.toFixed(2)}</div>
                    <div class="summary-label">Available for Payout</div>
                    <div class="summary-note">
                        Minimum payout: ₹${AFFILIATE_CONFIG.minPayout}
                    </div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">₹${this.currentAffiliate.paidEarnings.toFixed(2)}</div>
                    <div class="summary-label">Total Paid Out</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${affiliatePayouts.filter(p => p.status === 'pending').length}</div>
                    <div class="summary-label">Pending Requests</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">
                        ${this.currentAffiliate.lastPayout ? this.formatDate(this.currentAffiliate.lastPayout) : 'Never'}
                    </div>
                    <div class="summary-label">Last Payout</div>
                </div>
            </div>
            
            <div class="payout-methods">
                <h4>Payout Methods</h4>
                <div class="method-cards">
                    <div class="method-card ${this.currentAffiliate.settings.payoutMethod === 'bank' ? 'active' : ''}">
                        <div class="method-icon">
                            <i class="fas fa-university"></i>
                        </div>
                        <div class="method-content">
                            <h5>Bank Transfer</h5>
                            <p>Direct transfer to your bank account</p>
                            <small>Processing: 3-5 business days</small>
                        </div>
                        <button class="btn btn-sm" onclick="affiliate.setPayoutMethod('bank')">
                            ${this.currentAffiliate.settings.payoutMethod === 'bank' ? 'Selected' : 'Select'}
                        </button>
                    </div>
                    
                    <div class="method-card ${this.currentAffiliate.settings.payoutMethod === 'paypal' ? 'active' : ''}">
                        <div class="method-icon">
                            <i class="fab fa-paypal"></i>
                        </div>
                        <div class="method-content">
                            <h5>PayPal</h5>
                            <p>Transfer to your PayPal account</p>
                            <small>Processing: 1-2 business days</small>
                        </div>
                        <button class="btn btn-sm" onclick="affiliate.setPayoutMethod('paypal')">
                            ${this.currentAffiliate.settings.payoutMethod === 'paypal' ? 'Selected' : 'Select'}
                        </button>
                    </div>
                    
                    <div class="method-card ${this.currentAffiliate.settings.payoutMethod === 'crypto' ? 'active' : ''}">
                        <div class="method-icon">
                            <i class="fab fa-bitcoin"></i>
                        </div>
                        <div class="method-content">
                            <h5>Cryptocurrency</h5>
                            <p>Bitcoin, Ethereum, or USDT</p>
                            <small>Processing: Instant</small>
                        </div>
                        <button class="btn btn-sm" onclick="affiliate.setPayoutMethod('crypto')">
                            ${this.currentAffiliate.settings.payoutMethod === 'crypto' ? 'Selected' : 'Select'}
                        </button>
                    </div>
                </div>
            </div>
            
            <div class="payouts-table">
                <h4>Payout History</h4>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Request Date</th>
                            <th>Payout ID</th>
                            <th>Amount</th>
                            <th>Method</th>
                            <th>Status</th>
                            <th>Completed Date</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${affiliatePayouts.slice(0, 10).map(payout => `
                            <tr>
                                <td>${this.formatDate(payout.requestDate)}</td>
                                <td>PAY${payout.id.toString().padStart(6, '0')}</td>
                                <td>
                                    <span class="amount positive">
                                        ₹${payout.amount.toFixed(2)}
                                    </span>
                                </td>
                                <td>${payout.method}</td>
                                <td>
                                    <span class="status-badge status-${payout.status}">
                                        ${payout.status}
                                    </span>
                                </td>
                                <td>${payout.completedDate ? this.formatDate(payout.completedDate) : 'Pending'}</td>
                                <td>
                                    <div class="action-buttons">
                                        <button class="btn-icon" title="View Details" onclick="affiliate.viewPayoutDetails(${payout.id})">
                                            <i class="fas fa-eye"></i>
                                        </button>
                                        ${payout.status === 'pending' ? `
                                            <button class="btn-icon" title="Cancel Request" onclick="affiliate.cancelPayout(${payout.id})">
                                                <i class="fas fa-times"></i>
                                            </button>
                                        ` : ''}
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    renderAnalyticsTab() {
        if (!this.currentAffiliate) return '';

        const stats = this.getAffiliateStats(this.currentAffiliate.id);

        return `
            <div class="tab-content-header">
                <h3>Performance Analytics</h3>
                <div class="tab-actions">
                    <button class="btn btn-secondary" onclick="affiliate.exportAnalytics()">
                        <i class="fas fa-download"></i> Export Report
                    </button>
                </div>
            </div>
            
            <div class="analytics-grid">
                <div class="analytics-card">
                    <div class="analytics-card-header">
                        <h4><i class="fas fa-chart-line"></i> Earnings Trend</h4>
                    </div>
                    <div class="analytics-card-body">
                        <div class="earnings-chart" id="earningsChart">
                            ${this.renderEarningsChart()}
                        </div>
                    </div>
                </div>
                
                <div class="analytics-card">
                    <div class="analytics-card-header">
                        <h4><i class="fas fa-chart-pie"></i> Commission Breakdown</h4>
                    </div>
                    <div class="analytics-card-body">
                        <div class="commission-breakdown">
                            ${this.renderCommissionBreakdown()}
                        </div>
                    </div>
                </div>
                
                <div class="analytics-card">
                    <div class="analytics-card-header">
                        <h4><i class="fas fa-chart-bar"></i> Referral Sources</h4>
                    </div>
                    <div class="analytics-card-body">
                        <div class="sources-chart" id="sourcesChart">
                            ${this.renderSourcesChart()}
                        </div>
                    </div>
                </div>
                
                <div class="analytics-card">
                    <div class="analytics-card-header">
                        <h4><i class="fas fa-calendar-alt"></i> Performance Metrics</h4>
                    </div>
                    <div class="analytics-card-body">
                        <div class="metrics-grid">
                            <div class="metric">
                                <div class="metric-value">${stats.conversionRate}%</div>
                                <div class="metric-label">Conversion Rate</div>
                            </div>
                            <div class="metric">
                                <div class="metric-value">₹${stats.avgOrderValue.toFixed(2)}</div>
                                <div class="metric-label">Avg. Order Value</div>
                            </div>
                            <div class="metric">
                                <div class="metric-value">₹${stats.avgCommission.toFixed(2)}</div>
                                <div class="metric-label">Avg. Commission</div>
                            </div>
                            <div class="metric">
                                <div class="metric-value">${stats.repeatCustomers}</div>
                                <div class="metric-label">Repeat Customers</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="analytics-table">
                <h4>Top Performing Products</h4>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Referrals</th>
                            <th>Sales</th>
                            <th>Revenue</th>
                            <th>Commission</th>
                            <th>Conversion</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.getTopProducts().slice(0, 5).map(product => `
                            <tr>
                                <td>
                                    <div class="product-cell">
                                        <div class="product-image">${product.image}</div>
                                        <div class="product-name">${product.name}</div>
                                    </div>
                                </td>
                                <td>${product.referrals}</td>
                                <td>${product.sales}</td>
                                <td>₹${product.revenue.toFixed(2)}</td>
                                <td>₹${product.commission.toFixed(2)}</td>
                                <td>
                                    <div class="conversion-bar">
                                        <div class="bar-fill" style="width: ${product.conversion}%"></div>
                                        <span class="bar-text">${product.conversion}%</span>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    renderSettingsTab() {
        if (!this.currentAffiliate) return '';

        return `
            <div class="tab-content-header">
                <h3>Affiliate Settings</h3>
                <div class="tab-actions">
                    <button class="btn btn-primary" onclick="affiliate.saveSettings()">
                        <i class="fas fa-save"></i> Save Changes
                    </button>
                </div>
            </div>
            
            <div class="settings-grid">
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h4><i class="fas fa-user-cog"></i> Account Settings</h4>
                    </div>
                    <div class="settings-card-body">
                        <form id="affiliateSettingsForm">
                            <div class="form-group">
                                <label for="payoutEmail">Payout Email</label>
                                <input type="email" id="payoutEmail" class="dark-input" 
                                       value="${this.currentAffiliate.settings.payoutEmail}" 
                                       placeholder="Your email for payout notifications">
                            </div>
                            
                            <div class="form-group">
                                <label for="payoutMethod">Preferred Payout Method</label>
                                <select id="payoutMethod" class="dark-input">
                                    <option value="bank" ${this.currentAffiliate.settings.payoutMethod === 'bank' ? 'selected' : ''}>Bank Transfer</option>
                                    <option value="paypal" ${this.currentAffiliate.settings.payoutMethod === 'paypal' ? 'selected' : ''}>PayPal</option>
                                    <option value="crypto" ${this.currentAffiliate.settings.payoutMethod === 'crypto' ? 'selected' : ''}>Cryptocurrency</option>
                                </select>
                            </div>
                            
                            <div class="form-group">
                                <label>
                                    <input type="checkbox" id="autoPayout" ${this.currentAffiliate.settings.autoPayout ? 'checked' : ''}>
                                    Auto Payout (When balance reaches ₹${AFFILIATE_CONFIG.minPayout})
                                </label>
                            </div>
                            
                            <div class="form-group">
                                <label>
                                    <input type="checkbox" id="notifications" ${this.currentAffiliate.settings.notifications ? 'checked' : ''}>
                                    Receive email notifications
                                </label>
                            </div>
                        </form>
                    </div>
                </div>
                
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h4><i class="fas fa-shield-alt"></i> Security</h4>
                    </div>
                    <div class="settings-card-body">
                        <div class="security-info">
                            <div class="security-item">
                                <div class="security-icon">
                                    <i class="fas fa-key"></i>
                                </div>
                                <div class="security-content">
                                    <h5>Affiliate Code</h5>
                                    <p>${this.currentAffiliate.affiliateCode}</p>
                                    <small>This is your unique referral code</small>
                                </div>
                            </div>
                            
                            <div class="security-item">
                                <div class="security-icon">
                                    <i class="fas fa-link"></i>
                                </div>
                                <div class="security-content">
                                    <h5>API Access</h5>
                                    <p>Generate API keys for advanced integration</p>
                                    <button class="btn btn-sm" onclick="affiliate.generateApiKey()">
                                        Generate API Key
                                    </button>
                                </div>
                            </div>
                            
                            <div class="security-item">
                                <div class="security-icon">
                                    <i class="fas fa-history"></i>
                                </div>
                                <div class="security-content">
                                    <h5>Login History</h5>
                                    <p>View your recent login activity</p>
                                    <button class="btn btn-sm" onclick="affiliate.viewLoginHistory()">
                                        View History
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h4><i class="fas fa-chart-line"></i> Performance Goals</h4>
                    </div>
                    <div class="settings-card-body">
                        <div class="goals-list">
                            <div class="goal-item">
                                <div class="goal-progress">
                                    <div class="progress-circle" style="--progress: ${this.getTierProgress()}">
                                        <span class="progress-text">${this.getTierProgress()}%</span>
                                    </div>
                                </div>
                                <div class="goal-content">
                                    <h5>Next Tier: ${this.getNextTierName()}</h5>
                                    <p>₹${this.getNextTierRequirement()} more to reach ${this.getNextTierName()} tier</p>
                                </div>
                            </div>
                            
                            <div class="goal-item">
                                <div class="goal-progress">
                                    <div class="progress-circle" style="--progress: ${Math.min(100, (this.currentAffiliate.performance.thisMonth.earnings / AFFILIATE_CONFIG.bonuses.monthlyTarget * 100))}">
                                        <span class="progress-text">${Math.min(100, Math.round((this.currentAffiliate.performance.thisMonth.earnings / AFFILIATE_CONFIG.bonuses.monthlyTarget * 100)))}%</span>
                                    </div>
                                </div>
                                <div class="goal-content">
                                    <h5>Monthly Bonus Target</h5>
                                    <p>₹${Math.max(0, AFFILIATE_CONFIG.bonuses.monthlyTarget - this.currentAffiliate.performance.thisMonth.earnings).toFixed(2)} more for ₹${AFFILIATE_CONFIG.bonuses.monthlyBonus} bonus</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="settings-card danger-zone">
                    <div class="settings-card-header">
                        <h4 style="color: var(--danger);">
                            <i class="fas fa-exclamation-triangle"></i> Danger Zone
                        </h4>
                    </div>
                    <div class="settings-card-body">
                        <div class="danger-actions">
                            <button class="btn btn-danger" onclick="affiliate.resetAffiliateStats()">
                                <i class="fas fa-redo"></i> Reset Statistics
                            </button>
                            <button class="btn btn-danger" onclick="affiliate.deactivateAccount()">
                                <i class="fas fa-user-slash"></i> Deactivate Account
                            </button>
                        </div>
                        <p class="danger-note">
                            <i class="fas fa-info-circle"></i>
                            These actions are irreversible. Please proceed with caution.
                        </p>
                    </div>
                </div>
            </div>
        `;
    }

    // ===== UTILITY FUNCTIONS =====
    setupTabSwitching() {
        const tabButtons = document.querySelectorAll('.tab-btn');
        const tabPanes = document.querySelectorAll('.tab-pane');

        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tabId = button.dataset.tab;
                
                // Remove active class from all buttons and panes
                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabPanes.forEach(pane => pane.classList.remove('active'));
                
                // Add active class to clicked button
                button.classList.add('active');
                
                // Show corresponding tab pane
                const tabPane = document.getElementById(`${tabId}Tab`);
                if (tabPane) {
                    tabPane.classList.add('active');
                }
            });
        });
    }

    getAffiliateStats(affiliateId) {
        const affiliate = this.affiliates.find(aff => aff.id === affiliateId);
        if (!affiliate) return {};

        const affiliateCommissions = this.commissions.filter(comm => comm.affiliateId === affiliateId);
        const affiliateReferrals = this.referrals.filter(ref => ref.affiliateId === affiliateId);

        const totalSales = affiliate.performance.allTime.sales;
        const totalEarnings = affiliate.totalEarnings;
        const avgCommission = totalSales > 0 ? totalEarnings / totalSales : 0;
        
        const convertedReferrals = affiliateReferrals.filter(ref => ref.status === 'converted');
        const conversionRate = affiliateReferrals.length > 0 ? 
            (convertedReferrals.length / affiliateReferrals.length * 100).toFixed(1) : 0;
        
        const totalOrderValue = convertedReferrals.reduce((sum, ref) => sum + ref.totalSpent, 0);
        const avgOrderValue = convertedReferrals.length > 0 ? totalOrderValue / convertedReferrals.length : 0;

        return {
            conversionRate,
            avgOrderValue,
            avgCommission,
            totalSales,
            totalEarnings,
            linkClicks: Math.floor(Math.random() * 1000) + 100, // Simulated
            pendingPayouts: this.payouts.filter(p => p.affiliateId === affiliateId && p.status === 'pending').length,
            repeatCustomers: Math.floor(convertedReferrals.length * 0.3) // Simulated
        };
    }

    getRecentCommissions(affiliateId, limit = 5) {
        return this.commissions
            .filter(comm => comm.affiliateId === affiliateId)
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, limit)
            .map(comm => ({
                ...comm,
                formattedDate: this.formatDate(comm.date)
            }));
    }

    getRecentReferrals(affiliateId, limit = 5) {
        return this.referrals
            .filter(ref => ref.affiliateId === affiliateId)
            .sort((a, b) => new Date(b.referralDate) - new Date(a.referralDate))
            .slice(0, limit)
            .map(ref => ({
                ...ref,
                avatar: this.getUserAvatar(ref.referredUserId),
                name: ref.referredUserName,
                date: ref.referralDate,
                earned: ref.commissionEarned,
                formattedDate: this.formatDate(ref.referralDate)
            }));
    }

    getUserAvatar(userId) {
        // Simple avatar generator based on user ID
        const avatars = ['👤', '👨', '👩', '🧑', '👨‍💻', '👩‍💻', '🧑‍💻', '🎮', '🤖', '🐱', '🐶', '🦊'];
        const index = userId % avatars.length;
        return avatars[index];
    }

    generateProductLinks() {
        // Generate sample product links
        const products = [
            { id: 1, name: 'Discord Nitro 1 Month', price: 299 },
            { id: 2, name: 'Discord Server Boost', price: 199 },
            { id: 3, name: 'Premium Discord Bot', price: 599 },
            { id: 4, name: 'Digital Marketing Tool', price: 899 },
            { id: 5, name: 'SEO Optimization Tool', price: 749 }
        ];

        if (!this.currentAffiliate) return [];

        return products.map(product => ({
            id: `productLink${product.id}`,
            name: product.name,
            url: `${window.location.origin}/store.html?product=${product.id}&ref=${this.currentAffiliate.affiliateCode}`
        }));
    }

    getTopProducts() {
        // Simulate top products data
        return [
            { id: 1, name: 'Discord Nitro', image: '💎', referrals: 45, sales: 12, revenue: 3588, commission: 538.2, conversion: 26.7 },
            { id: 2, name: 'Server Boost', image: '🚀', referrals: 38, sales: 8, revenue: 1592, commission: 238.8, conversion: 21.1 },
            { id: 3, name: 'Premium Bot', image: '🤖', referrals: 22, sales: 5, revenue: 2995, commission: 449.25, conversion: 22.7 },
            { id: 4, name: 'Marketing Tool', image: '📈', referrals: 15, sales: 3, revenue: 2697, commission: 404.55, conversion: 20.0 },
            { id: 5, name: 'SEO Tool', image: '🔍', referrals: 12, sales: 2, revenue: 1498, commission: 224.7, conversion: 16.7 }
        ];
    }

    getNextTierName() {
        if (!this.currentAffiliate || !AFFILIATE_CONFIG.enablePerformanceTiers) return '';

        const currentTierIndex = AFFILIATE_CONFIG.tiers.findIndex(t => t.name === this.currentAffiliate.tier);
        if (currentTierIndex >= AFFILIATE_CONFIG.tiers.length - 1) return 'Max Tier';

        return AFFILIATE_CONFIG.tiers[currentTierIndex + 1].name;
    }

    getNextTierRequirement() {
        if (!this.currentAffiliate || !AFFILIATE_CONFIG.enablePerformanceTiers) return 0;

        const currentTierIndex = AFFILIATE_CONFIG.tiers.findIndex(t => t.name === this.currentAffiliate.tier);
        if (currentTierIndex >= AFFILIATE_CONFIG.tiers.length - 1) return 0;

        const nextTier = AFFILIATE_CONFIG.tiers[currentTierIndex + 1];
        const currentSales = this.currentAffiliate.performance.allTime.sales * 100; // Simulated sales value
        return Math.max(0, nextTier.minSales - currentSales);
    }

    getTierProgress() {
        if (!this.currentAffiliate || !AFFILIATE_CONFIG.enablePerformanceTiers) return 0;

        const currentTierIndex = AFFILIATE_CONFIG.tiers.findIndex(t => t.name === this.currentAffiliate.tier);
        if (currentTierIndex >= AFFILIATE_CONFIG.tiers.length - 1) return 100;

        const currentTier = AFFILIATE_CONFIG.tiers[currentTierIndex];
        const nextTier = AFFILIATE_CONFIG.tiers[currentTierIndex + 1];
        
        const currentSales = this.currentAffiliate.performance.allTime.sales * 100; // Simulated sales value
        const progress = ((currentSales - currentTier.minSales) / (nextTier.minSales - currentTier.minSales)) * 100;
        
        return Math.min(100, Math.max(0, progress));
    }

    // ===== CHART RENDERERS =====
    renderPerformanceChart() {
        // Simple CSS-based chart for demo
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
        const earnings = [1500, 2200, 1800, 3000, 2500, 4000]; // Simulated data
        
        const maxEarnings = Math.max(...earnings);
        
        return `
            <div class="simple-chart">
                ${months.map((month, index) => {
                    const height = (earnings[index] / maxEarnings * 100) + '%';
                    return `
                        <div class="chart-bar">
                            <div class="bar-value" style="height: ${height}" title="₹${earnings[index]}"></div>
                            <div class="bar-label">${month}</div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    renderEarningsChart() {
        // Another simple chart
        return `
            <div class="earnings-trend">
                <div class="trend-line" style="height: 80%"></div>
                <div class="trend-points">
                    <div class="point" style="left: 0%;" title="Jan: ₹1500"></div>
                    <div class="point" style="left: 20%;" title="Feb: ₹2200"></div>
                    <div class="point" style="left: 40%;" title="Mar: ₹1800"></div>
                    <div class="point" style="left: 60%;" title="Apr: ₹3000"></div>
                    <div class="point" style="left: 80%;" title="May: ₹2500"></div>
                    <div class="point" style="left: 100%;" title="Jun: ₹4000"></div>
                </div>
            </div>
        `;
    }

    renderCommissionBreakdown() {
        const types = [
            { name: 'Sales', value: 65, color: 'var(--success)' },
            { name: 'Signup Bonus', value: 15, color: 'var(--p)' },
            { name: 'Monthly Bonus', value: 10, color: 'var(--warning)' },
            { name: 'Multi-level', value: 10, color: 'var(--purple)' }
        ];

        return `
            <div class="breakdown-chart">
                <div class="breakdown-bars">
                    ${types.map(type => `
                        <div class="breakdown-bar">
                            <div class="bar-fill" style="width: ${type.value}%; background: ${type.color};"></div>
                            <div class="bar-label">${type.name}</div>
                            <div class="bar-value">${type.value}%</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    renderSourcesChart() {
        const sources = [
            { name: 'Social Media', value: 40, color: '#4267B2' },
            { name: 'Direct Link', value: 30, color: 'var(--p)' },
            { name: 'Email', value: 20, color: 'var(--success)' },
            { name: 'Forum/Blog', value: 10, color: 'var(--warning)' }
        ];

        return `
            <div class="sources-pie">
                <div class="pie-chart">
                    <div class="pie-segment" style="--value: ${sources[0].value}; --color: ${sources[0].color};"></div>
                    <div class="pie-segment" style="--value: ${sources[1].value}; --color: ${sources[1].color};"></div>
                    <div class="pie-segment" style="--value: ${sources[2].value}; --color: ${sources[2].color};"></div>
                    <div class="pie-segment" style="--value: ${sources[3].value}; --color: ${sources[3].color};"></div>
                </div>
                <div class="pie-legend">
                    ${sources.map(source => `
                        <div class="legend-item">
                            <span class="legend-color" style="background: ${source.color};"></span>
                            <span class="legend-label">${source.name}</span>
                            <span class="legend-value">${source.value}%</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // ===== PUBLIC API METHODS =====
    register() {
        const user = this.getCurrentUser();
        if (!user) {
            this.showToast('Please login first', 'error');
            return;
        }

        const termsAgreed = document.getElementById('agreeTerms');
        if (!termsAgreed || !termsAgreed.checked) {
            this.showToast('Please agree to the terms and conditions', 'error');
            return;
        }

        const result = this.registerAffiliate(user.id, user.username, user.email || '');
        
        if (result.success) {
            this.showToast('Welcome to the affiliate program!', 'success');
            setTimeout(() => {
                this.renderAffiliateDashboard();
            }, 1000);
        } else {
            this.showToast(result.message, 'error');
        }
    }

    copyLink(elementId) {
        const element = document.getElementById(elementId);
        if (!element) return;

        element.select();
        element.setSelectionRange(0, 99999);
        
        try {
            navigator.clipboard.writeText(element.value);
            this.showToast('Link copied to clipboard!', 'success');
        } catch (error) {
            // Fallback for older browsers
            document.execCommand('copy');
            this.showToast('Link copied to clipboard!', 'success');
        }
    }

    copyAllLinks() {
        const links = [
            this.currentAffiliate?.referralLink,
            ...this.generateProductLinks().map(link => link.url)
        ].filter(link => link);

        const text = links.join('\n\n');
        
        try {
            navigator.clipboard.writeText(text);
            this.showToast('All links copied to clipboard!', 'success');
        } catch (error) {
            // Fallback
            const textarea = document.createElement('textarea');
            textarea.value = text;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            this.showToast('All links copied to clipboard!', 'success');
        }
    }

    copyBannerCode(bannerId) {
        const bannerCodes = {
            1: `<a href="${this.currentAffiliate?.referralLink}"><img src="https://bxv.com/banners/728x90.gif" alt="BXV Store"></a>`,
            2: `<a href="${this.currentAffiliate?.referralLink}"><img src="https://bxv.com/banners/300x250.gif" alt="Join BXV Affiliate"></a>`
        };

        const code = bannerCodes[bannerId];
        if (!code) return;

        try {
            navigator.clipboard.writeText(code);
            this.showToast('Banner code copied to clipboard!', 'success');
        } catch (error) {
            const textarea = document.createElement('textarea');
            textarea.value = code;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            this.showToast('Banner code copied to clipboard!', 'success');
        }
    }

    shareOnFacebook() {
        const url = encodeURIComponent(this.currentAffiliate?.referralLink || '');
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
    }

    shareOnTwitter() {
        const url = encodeURIComponent(this.currentAffiliate?.referralLink || '');
        const text = encodeURIComponent('Check out BXV Store! Earn commissions by sharing this link.');
        window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, '_blank');
    }

    shareOnWhatsApp() {
        const url = encodeURIComponent(this.currentAffiliate?.referralLink || '');
        const text = encodeURIComponent('Check out BXV Store! ' + url);
        window.open(`https://wa.me/?text=${text}`, '_blank');
    }

    shareViaEmail() {
        const url = this.currentAffiliate?.referralLink || '';
        const subject = encodeURIComponent('Check out BXV Store!');
        const body = encodeURIComponent(`I thought you might be interested in BXV Store. You can check it out here: ${url}\n\nYou can also join their affiliate program to earn commissions!`);
        window.location.href = `mailto:?subject=${subject}&body=${body}`;
    }

    requestPayoutModal() {
        if (!this.currentAffiliate) return;

        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header">
                    <h3 class="modal-title">
                        <i class="fas fa-money-bill-wave"></i> Request Payout
                    </h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="payout-info">
                        <div class="balance-info">
                            <div class="balance-label">Available Balance:</div>
                            <div class="balance-amount">₹${this.currentAffiliate.pendingEarnings.toFixed(2)}</div>
                        </div>
                        
                        <div class="min-payout">
                            <i class="fas fa-info-circle"></i>
                            Minimum payout amount: ₹${AFFILIATE_CONFIG.minPayout}
                        </div>
                        
                        <form id="payoutRequestForm" onsubmit="affiliate.submitPayoutRequest(event)">
                            <div class="form-group">
                                <label for="payoutAmount">Payout Amount (₹)</label>
                                <input type="number" id="payoutAmount" class="dark-input" 
                                       min="${AFFILIATE_CONFIG.minPayout}" 
                                       max="${this.currentAffiliate.pendingEarnings}"
                                       value="${Math.max(AFFILIATE_CONFIG.minPayout, this.currentAffiliate.pendingEarnings).toFixed(2)}"
                                       step="0.01" required>
                                <div class="input-hint">
                                    Available: ₹${this.currentAffiliate.pendingEarnings.toFixed(2)}
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label for="payoutMethodSelect">Payout Method</label>
                                <select id="payoutMethodSelect" class="dark-input" required>
                                    <option value="bank" ${this.currentAffiliate.settings.payoutMethod === 'bank' ? 'selected' : ''}>Bank Transfer</option>
                                    <option value="paypal" ${this.currentAffiliate.settings.payoutMethod === 'paypal' ? 'selected' : ''}>PayPal</option>
                                    <option value="crypto" ${this.currentAffiliate.settings.payoutMethod === 'crypto' ? 'selected' : ''}>Cryptocurrency</option>
                                </select>
                            </div>
                            
                            ${this.currentAffiliate.settings.payoutMethod === 'bank' ? `
                                <div class="form-group">
                                    <label for="bankDetails">Bank Account Details</label>
                                    <textarea id="bankDetails" class="dark-textarea" rows="3" 
                                              placeholder="Account name, number, IFSC code, etc." required></textarea>
                                </div>
                            ` : ''}
                            
                            <div class="payout-summary">
                                <h4>Payout Summary</h4>
                                <div class="summary-row">
                                    <span>Payout Amount:</span>
                                    <span id="summaryAmount">₹0.00</span>
                                </div>
                                <div class="summary-row">
                                    <span>Processing Fee:</span>
                                    <span id="summaryFee">₹0.00</span>
                                </div>
                                <div class="summary-row total">
                                    <span>You'll Receive:</span>
                                    <span id="summaryTotal">₹0.00</span>
                                </div>
                            </div>
                            
                            <button type="submit" class="btn btn-primary btn-block">
                                <i class="fas fa-paper-plane"></i> Submit Payout Request
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        
        // Calculate and update summary
        const updateSummary = () => {
            const amount = parseFloat(document.getElementById('payoutAmount').value) || 0;
            const fee = amount * 0.02; // 2% processing fee
            const total = amount - fee;
            
            document.getElementById('summaryAmount').textContent = `₹${amount.toFixed(2)}`;
            document.getElementById('summaryFee').textContent = `₹${fee.toFixed(2)}`;
            document.getElementById('summaryTotal').textContent = `₹${total.toFixed(2)}`;
        };
        
        document.getElementById('payoutAmount').addEventListener('input', updateSummary);
        updateSummary();
        
        // Close modal on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
                document.body.style.overflow = '';
            }
        });
    }

    submitPayoutRequest(event) {
        event.preventDefault();
        
        const amount = parseFloat(document.getElementById('payoutAmount').value);
        const method = document.getElementById('payoutMethodSelect').value;
        
        const result = this.requestPayout(this.currentAffiliate.id, amount, method);
        
        if (result.success) {
            this.showToast('Payout request submitted successfully!', 'success');
            
            // Close modal
            const modal = document.querySelector('.modal.show');
            if (modal) modal.remove();
            document.body.style.overflow = '';
            
            // Refresh dashboard
            setTimeout(() => {
                this.renderAffiliateDashboard();
            }, 500);
        } else {
            this.showToast(result.message, 'error');
        }
    }

    setPayoutMethod(method) {
        if (!this.currentAffiliate) return;
        
        this.currentAffiliate.settings.payoutMethod = method;
        this.saveData();
        this.showToast(`Payout method set to ${method}`, 'success');
        
        // Refresh settings tab
        const settingsTab = document.getElementById('settingsTab');
        if (settingsTab) {
            this.renderSettingsTab();
        }
    }

    saveSettings() {
        if (!this.currentAffiliate) return;

        const form = document.getElementById('affiliateSettingsForm');
        if (!form) return;

        this.currentAffiliate.settings.payoutEmail = document.getElementById('payoutEmail').value;
        this.currentAffiliate.settings.payoutMethod = document.getElementById('payoutMethod').value;
        this.currentAffiliate.settings.autoPayout = document.getElementById('autoPayout').checked;
        this.currentAffiliate.settings.notifications = document.getElementById('notifications').checked;

        this.saveData();
        this.showToast('Settings saved successfully!', 'success');
    }

    // ===== HELPER METHODS =====
    updateAffiliateStatus() {
        // Check if current user is an affiliate
        if (this.isUserLoggedIn()) {
            const user = this.getCurrentUser();
            if (user) {
                this.currentAffiliate = this.affiliates.find(aff => aff.userId === user.id);
            }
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
            id: 1,
            username: 'DemoUser',
            email: 'demo@example.com',
            avatar: '👤'
        };
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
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

    setupEventListeners() {
        // Handle referral tracking on registration
        if (window.location.pathname.includes('register.html')) {
            const referralCode = this.checkAffiliateCookie();
            if (referralCode) {
                console.log('Tracking referral from cookie:', referralCode);
                // In a real implementation, you would store this and use it when user registers
            }
        }
    }

    // ===== DEMO METHODS =====
    viewReferralDetails(referralId) {
        this.showToast(`Viewing referral #${referralId} details`, 'info');
    }

    messageReferral(referralId) {
        this.showToast(`Message feature coming soon for referral #${referralId}`, 'info');
    }

    viewPayoutDetails(payoutId) {
        this.showToast(`Viewing payout #${payoutId} details`, 'info');
    }

    cancelPayout(payoutId) {
        if (confirm('Are you sure you want to cancel this payout request?')) {
            const payout = this.payouts.find(p => p.id === payoutId);
            if (payout && payout.status === 'pending') {
                payout.status = 'cancelled';
                this.saveData();
                this.showToast('Payout request cancelled', 'success');
                this.renderAffiliateDashboard();
            }
        }
    }

    inviteReferrals() {
        this.showToast('Invite feature coming soon!', 'info');
    }

    exportCommissions() {
        this.showToast('Export feature coming soon!', 'info');
    }

    exportAnalytics() {
        this.showToast('Export feature coming soon!', 'info');
    }

    generateApiKey() {
        this.showToast('API key generation coming soon!', 'info');
    }

    viewLoginHistory() {
        this.showToast('Login history feature coming soon!', 'info');
    }

    resetAffiliateStats() {
        if (confirm('Are you sure you want to reset your statistics? This cannot be undone.')) {
            this.showToast('Statistics reset feature coming soon!', 'info');
        }
    }

    deactivateAccount() {
        if (confirm('Are you sure you want to deactivate your affiliate account? You will lose all your data.')) {
            if (confirm('This is permanent. Type "DEACTIVATE" to confirm.')) {
                const confirmation = prompt('Type DEACTIVATE to confirm:');
                if (confirmation === 'DEACTIVATE') {
                    this.showToast('Account deactivation feature coming soon!', 'info');
                }
            }
        }
    }

    filterCommissions(status) {
        this.showToast(`Filtering commissions by: ${status}`, 'info');
    }

    filterCommissionType(type) {
        this.showToast(`Filtering commissions by type: ${type}`, 'info');
    }

    loadMoreCommissions() {
        this.showToast('Loading more commissions...', 'info');
    }

    changeChartPeriod(period) {
        this.showToast(`Chart period changed to: ${period}`, 'info');
    }

    showAllProductLinks() {
        this.showToast('Showing all product links...', 'info');
    }
}

// ===== INITIALIZE AFFILIATE SYSTEM =====
const affiliate = new AffiliateManager();

// ===== GLOBAL FUNCTIONS =====
window.affiliate = affiliate;

// For backward compatibility
function registerAffiliate() {
    return affiliate.register();
}

function trackReferral(affiliateCode, userId, userName) {
    return affiliate.trackReferral(affiliateCode, userId, userName);
}

function trackSale(orderId, userId, userName, amount, items) {
    return affiliate.trackSale(orderId, userId, userName, amount, items);
}

// ===== INTEGRATION WITH OTHER SYSTEMS =====
// Integrate with auth system for user tracking
if (typeof window.auth !== 'undefined') {
    // Track referrals on user registration
    const originalRegister = window.auth.register;
    if (originalRegister) {
        window.auth.register = function(userData) {
            const result = originalRegister.call(this, userData);
            
            // Check for affiliate referral
            const referralCode = window.affiliateReferralCode;
            if (referralCode && result && result.success) {
                // Simulate user ID (in real app, this would come from backend)
                const userId = Date.now();
                affiliate.trackReferral(referralCode, userId, userData.username);
            }
            
            return result;
        };
    }
}

// Integrate with cart system for sales tracking
if (typeof window.cart !== 'undefined') {
    // Track sales on checkout
    const originalCreateOrder = window.cart.createOrder;
    if (originalCreateOrder) {
        window.cart.createOrder = function() {
            const order = originalCreateOrder.call(this);
            
            if (order && window.auth && window.auth.sessionManager) {
                const user = window.auth.sessionManager.getUser();
                if (user) {
                    affiliate.trackSale(
                        order.id,
                        user.id,
                        user.username,
                        order.total,
                        order.items
                    );
                }
            }
            
            return order;
        };
    }
}

// ===== PAGE INITIALIZATION =====
if (window.location.pathname.includes('affiliate.html')) {
    document.addEventListener('DOMContentLoaded', function() {
        affiliate.initializeAffiliatePage();
    });
}

// For debugging
console.log('Affiliate.js loaded successfully');
console.log('Total affiliates:', affiliate.affiliates.length);
console.log('Total referrals:', affiliate.referrals.length);
console.log('Total commissions:', affiliate.commissions.length);