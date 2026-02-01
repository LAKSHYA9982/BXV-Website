/**
 * BXV Website - Advanced Animation System
 * Version: 2.1
 * Author: BXV Team
 * Description: Complete animation system with 30+ effects
 */

// ==================== CONFIGURATION ====================
const ANIMATION_CONFIG = {
    DEFAULT_DURATION: 1000,
    DEFAULT_EASING: 'easeOutCubic',
    PREFERS_REDUCED_MOTION: false,
    AUTO_SCROLL_ANIMATIONS: true,
    LAZY_LOAD_IMAGES: true,
    PARALLAX_INTENSITY: 0.3,
    SCROLL_OFFSET: 100,
    ANIMATION_THRESHOLD: 0.1
};

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    initializeAnimationSystem();
    checkMotionPreferences();
    setupIntersectionObserver();
    initializeParallax();
    initializeLazyLoading();
    initializeScrollAnimations();
    initializePageTransitions();
    initializeInteractiveAnimations();
});

// ==================== CORE ANIMATION SYSTEM ====================

/**
 * Initialize the animation system
 */
function initializeAnimationSystem() {
    console.log('🎬 Animation System Initialized');
    
    // Add animation-ready class to body
    document.body.classList.add('animations-ready');
    
    // Initialize GSAP if available
    if (typeof gsap !== 'undefined') {
        initGSAPAnimations();
    }
    
    // Initialize ScrollMagic if available
    if (typeof ScrollMagic !== 'undefined') {
        initScrollMagicAnimations();
    }
    
    // Dispatch initialization event
    document.dispatchEvent(new CustomEvent('animationsInitialized'));
}

/**
 * Check user's motion preferences
 */
function checkMotionPreferences() {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    ANIMATION_CONFIG.PREFERS_REDUCED_MOTION = mediaQuery.matches;
    
    mediaQuery.addEventListener('change', (e) => {
        ANIMATION_CONFIG.PREFERS_REDUCED_MOTION = e.matches;
        if (e.matches) {
            disableIntensiveAnimations();
        }
    });
    
    if (ANIMATION_CONFIG.PREFERS_REDUCED_MOTION) {
        disableIntensiveAnimations();
    }
}

/**
 * Disable intensive animations for reduced motion
 */
function disableIntensiveAnimations() {
    document.body.classList.add('reduced-motion');
    
    // Stop parallax effects
    const parallaxElements = document.querySelectorAll('[data-parallax]');
    parallaxElements.forEach(el => {
        el.style.transform = 'none';
    });
    
    // Stop auto-scrolling animations
    ANIMATION_CONFIG.AUTO_SCROLL_ANIMATIONS = false;
}

// ==================== ANIMATION PRESETS ====================

const ANIMATION_PRESETS = {
    // Entrance Animations
    fadeIn: {
        from: { opacity: 0 },
        to: { opacity: 1 },
        duration: 600
    },
    
    slideInUp: {
        from: { opacity: 0, transform: 'translateY(50px)' },
        to: { opacity: 1, transform: 'translateY(0)' },
        duration: 800
    },
    
    slideInLeft: {
        from: { opacity: 0, transform: 'translateX(-50px)' },
        to: { opacity: 1, transform: 'translateX(0)' },
        duration: 800
    },
    
    slideInRight: {
        from: { opacity: 0, transform: 'translateX(50px)' },
        to: { opacity: 1, transform: 'translateX(0)' },
        duration: 800
    },
    
    zoomIn: {
        from: { opacity: 0, transform: 'scale(0.8)' },
        to: { opacity: 1, transform: 'scale(1)' },
        duration: 700
    },
    
    bounceIn: {
        from: { opacity: 0, transform: 'scale(0.3)' },
        to: { opacity: 1, transform: 'scale(1)' },
        duration: 800,
        easing: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)'
    },
    
    flipInX: {
        from: { 
            opacity: 0,
            transform: 'perspective(400px) rotateX(90deg)'
        },
        to: { 
            opacity: 1,
            transform: 'perspective(400px) rotateX(0)'
        },
        duration: 800
    },
    
    // Exit Animations
    fadeOut: {
        from: { opacity: 1 },
        to: { opacity: 0 },
        duration: 600
    },
    
    slideOutDown: {
        from: { opacity: 1, transform: 'translateY(0)' },
        to: { opacity: 0, transform: 'translateY(50px)' },
        duration: 800
    },
    
    // Attention Seekers
    pulse: {
        from: { transform: 'scale(1)' },
        to: { transform: 'scale(1.05)' },
        duration: 500,
        direction: 'alternate',
        iterations: 2
    },
    
    bounce: {
        from: { transform: 'translateY(0)' },
        to: { transform: 'translateY(-20px)' },
        duration: 300,
        direction: 'alternate',
        iterations: 4
    },
    
    shake: {
        from: { transform: 'translateX(0)' },
        to: { transform: 'translateX(10px)' },
        duration: 100,
        direction: 'alternate',
        iterations: 5
    },
    
    // Hover Effects
    hoverLift: {
        from: { transform: 'translateY(0)' },
        to: { transform: 'translateY(-10px)' },
        duration: 300
    },
    
    hoverGrow: {
        from: { transform: 'scale(1)' },
        to: { transform: 'scale(1.05)' },
        duration: 300
    },
    
    hoverColor: {
        from: { backgroundColor: 'inherit' },
        to: { backgroundColor: 'var(--primary)' },
        duration: 300
    },
    
    // Special Effects
    typewriter: {
        duration: 1000,
        onStart: function(element) {
            const text = element.textContent;
            element.textContent = '';
            element.style.width = '0';
            element.style.overflow = 'hidden';
            element.style.whiteSpace = 'nowrap';
            
            let i = 0;
            const typeInterval = setInterval(() => {
                if (i <= text.length) {
                    element.textContent = text.substring(0, i);
                    element.style.width = (i / text.length * 100) + '%';
                    i++;
                } else {
                    clearInterval(typeInterval);
                    element.style.width = 'auto';
                    element.style.whiteSpace = 'normal';
                }
            }, 50);
        }
    },
    
    counter: {
        duration: 2000,
        onStart: function(element) {
            const target = parseInt(element.dataset.count || element.textContent);
            const start = 0;
            const duration = 2000;
            const increment = target / (duration / 16);
            let current = start;
            
            const timer = setInterval(() => {
                current += increment;
                if (current >= target) {
                    element.textContent = target.toLocaleString();
                    clearInterval(timer);
                } else {
                    element.textContent = Math.floor(current).toLocaleString();
                }
            }, 16);
        }
    },
    
    // Scroll Animations
    revealOnScroll: {
        threshold: 0.1,
        onVisible: function(element) {
            element.classList.add('revealed');
        }
    },
    
    parallaxScroll: {
        intensity: 0.3,
        onScroll: function(element, scrollY) {
            const speed = parseFloat(element.dataset.speed) || ANIMATION_CONFIG.PARALLAX_INTENSITY;
            const yPos = -(scrollY * speed);
            element.style.transform = `translateY(${yPos}px)`;
        }
    }
};

// ==================== ANIMATION FUNCTIONS ====================

/**
 * Animate an element with preset or custom animation
 * @param {HTMLElement} element - Element to animate
 * @param {string|object} animation - Animation preset name or config object
 * @param {object} options - Additional options
 */
function animateElement(element, animation, options = {}) {
    if (ANIMATION_CONFIG.PREFERS_REDUCED_MOTION && 
        options.ignoreReducedMotion !== true) {
        return;
    }
    
    // Get animation config
    let config;
    if (typeof animation === 'string') {
        config = ANIMATION_PRESETS[animation];
        if (!config) {
            console.warn(`Animation preset "${animation}" not found`);
            return;
        }
    } else {
        config = animation;
    }
    
    // Merge with options
    config = { ...config, ...options };
    
    // Reset element state
    element.style.willChange = 'transform, opacity';
    element.classList.add('animating');
    
    // Apply initial state
    if (config.from) {
        applyStyles(element, config.from);
    }
    
    // Start animation
    if (config.onStart) {
        config.onStart(element, config);
    }
    
    if (config.from && config.to) {
        performCSSAnimation(element, config);
    }
    
    // Cleanup
    const duration = config.duration || ANIMATION_CONFIG.DEFAULT_DURATION;
    setTimeout(() => {
        element.style.willChange = '';
        element.classList.remove('animating');
        element.classList.add('animated');
        
        if (config.onComplete) {
            config.onComplete(element);
        }
        
        // Dispatch animation end event
        element.dispatchEvent(new CustomEvent('animationComplete', {
            detail: { animation: config }
        }));
    }, duration);
    
    return element;
}

/**
 * Perform CSS animation
 * @param {HTMLElement} element - Element to animate
 * @param {object} config - Animation configuration
 */
function performCSSAnimation(element, config) {
    const duration = config.duration || ANIMATION_CONFIG.DEFAULT_DURATION;
    const easing = config.easing || ANIMATION_CONFIG.DEFAULT_EASING;
    
    // Apply final styles with transition
    element.style.transition = `all ${duration}ms ${easing}`;
    
    // Force reflow
    element.offsetHeight;
    
    // Apply final styles
    applyStyles(element, config.to);
    
    // Clean up transition after animation
    setTimeout(() => {
        element.style.transition = '';
    }, duration);
}

/**
 * Apply multiple styles to element
 * @param {HTMLElement} element - Target element
 * @param {object} styles - Styles object
 */
function applyStyles(element, styles) {
    Object.keys(styles).forEach(property => {
        element.style[property] = styles[property];
    });
}

/**
 * Animate multiple elements sequentially
 * @param {Array|NodeList} elements - Elements to animate
 * @param {string} animation - Animation preset name
 * @param {object} options - Animation options
 */
function animateSequence(elements, animation, options = {}) {
    if (!elements || elements.length === 0) return;
    
    const delay = options.delay || 100;
    const stagger = options.stagger || delay;
    
    Array.from(elements).forEach((element, index) => {
        setTimeout(() => {
            animateElement(element, animation, options);
        }, index * stagger);
    });
}

/**
 * Animate multiple elements simultaneously
 * @param {Array|NodeList} elements - Elements to animate
 * @param {string} animation - Animation preset name
 * @param {object} options - Animation options
 */
function animateTogether(elements, animation, options = {}) {
    if (!elements || elements.length === 0) return;
    
    Array.from(elements).forEach(element => {
        animateElement(element, animation, options);
    });
}

// ==================== SCROLL ANIMATIONS ====================

/**
 * Initialize scroll-based animations
 */
function initializeScrollAnimations() {
    if (!ANIMATION_CONFIG.AUTO_SCROLL_ANIMATIONS) return;
    
    // Elements with data-animate attribute
    const animatedElements = document.querySelectorAll('[data-animate]');
    
    animatedElements.forEach(element => {
        const animationName = element.dataset.animate;
        const delay = parseInt(element.dataset.animateDelay) || 0;
        const threshold = parseFloat(element.dataset.animateThreshold) || ANIMATION_CONFIG.ANIMATION_THRESHOLD;
        
        // Create intersection observer
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setTimeout(() => {
                        animateElement(element, animationName);
                        observer.unobserve(element);
                    }, delay);
                }
            });
        }, { threshold });
        
        observer.observe(element);
    });
}

/**
 * Initialize parallax effects
 */
function initializeParallax() {
    if (ANIMATION_CONFIG.PREFERS_REDUCED_MOTION) return;
    
    const parallaxElements = document.querySelectorAll('[data-parallax]');
    
    if (parallaxElements.length === 0) return;
    
    window.addEventListener('scroll', () => {
        const scrollY = window.pageYOffset;
        
        parallaxElements.forEach(element => {
            const speed = parseFloat(element.dataset.parallaxSpeed) || ANIMATION_CONFIG.PARALLAX_INTENSITY;
            const direction = element.dataset.parallaxDirection || 'vertical';
            const limit = element.dataset.parallaxLimit || null;
            
            let transformValue;
            
            if (direction === 'vertical') {
                const yPos = -(scrollY * speed);
                transformValue = `translateY(${yPos}px)`;
            } else if (direction === 'horizontal') {
                const xPos = -(scrollY * speed);
                transformValue = `translateX(${xPos}px)`;
            } else if (direction === 'scale') {
                const scale = 1 + (scrollY * speed * 0.001);
                transformValue = `scale(${scale})`;
            }
            
            // Apply limit if specified
            if (limit) {
                const maxScroll = parseInt(limit);
                if (scrollY <= maxScroll) {
                    element.style.transform = transformValue;
                }
            } else {
                element.style.transform = transformValue;
            }
        });
    });
}

// ==================== INTERSECTION OBSERVER ====================

/**
 * Setup intersection observer for scroll animations
 */
function setupIntersectionObserver() {
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: Array.from({length: 101}, (_, i) => i * 0.01)
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const element = entry.target;
            
            // Add/remove visible class
            if (entry.isIntersecting) {
                element.classList.add('in-view');
                element.classList.remove('out-of-view');
                
                // Trigger data-animate-on-view
                if (element.dataset.animateOnView) {
                    animateElement(element, element.dataset.animateOnView);
                }
                
                // Dispatch custom event
                element.dispatchEvent(new CustomEvent('elementInView', {
                    detail: { intersectionRatio: entry.intersectionRatio }
                }));
            } else {
                element.classList.remove('in-view');
                element.classList.add('out-of-view');
            }
            
            // Update progress for progress-based animations
            if (element.dataset.animateProgress) {
                const progress = entry.intersectionRatio;
                element.style.setProperty('--view-progress', progress);
                
                // Dispatch progress event
                element.dispatchEvent(new CustomEvent('viewProgress', {
                    detail: { progress }
                }));
            }
        });
    }, observerOptions);
    
    // Observe all elements with data-observe attribute
    document.querySelectorAll('[data-observe]').forEach(element => {
        observer.observe(element);
    });
}

// ==================== LAZY LOADING ====================

/**
 * Initialize lazy loading for images and iframes
 */
function initializeLazyLoading() {
    if (!ANIMATION_CONFIG.LAZY_LOAD_IMAGES) return;
    
    const lazyMedia = document.querySelectorAll('[data-src], [data-srcset]');
    
    if ('IntersectionObserver' in window) {
        const lazyObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const element = entry.target;
                    loadLazyElement(element);
                    lazyObserver.unobserve(element);
                }
            });
        });
        
        lazyMedia.forEach(element => {
            lazyObserver.observe(element);
        });
    } else {
        // Fallback for older browsers
        lazyMedia.forEach(loadLazyElement);
    }
}

/**
 * Load lazy element with fade-in animation
 * @param {HTMLElement} element - Lazy element
 */
function loadLazyElement(element) {
    // Load image
    if (element.dataset.src) {
        element.src = element.dataset.src;
        delete element.dataset.src;
    }
    
    if (element.dataset.srcset) {
        element.srcset = element.dataset.srcset;
        delete element.dataset.srcset;
    }
    
    // Add loaded class for animation
    element.classList.add('lazy-loaded');
    
    // Animate fade-in
    animateElement(element, 'fadeIn', { duration: 600 });
}

// ==================== PAGE TRANSITIONS ====================

/**
 * Initialize page transition animations
 */
function initializePageTransitions() {
    // Add transition class to body
    document.body.classList.add('page-transitions-enabled');
    
    // Handle link clicks
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        
        if (link && link.href && !link.target && 
            link.href.startsWith(window.location.origin) &&
            !link.href.includes('#') &&
            !link.classList.contains('no-transition')) {
            
            e.preventDefault();
            
            // Start page leave animation
            animatePageLeave(link.href);
        }
    });
    
    // Handle browser back/forward
    window.addEventListener('popstate', () => {
        animatePageEnter();
    });
}

/**
 * Animate page leave
 * @param {string} nextUrl - Next page URL
 */
function animatePageLeave(nextUrl) {
    // Add leaving class
    document.body.classList.add('page-leaving');
    
    // Animate content out
    const mainContent = document.querySelector('main, .main-content');
    if (mainContent) {
        animateElement(mainContent, 'fadeOut', { duration: 300 });
    }
    
    // Navigate after animation
    setTimeout(() => {
        window.location.href = nextUrl;
    }, 400);
}

/**
 * Animate page enter
 */
function animatePageEnter() {
    document.body.classList.add('page-entering');
    
    // Animate content in
    const mainContent = document.querySelector('main, .main-content');
    if (mainContent) {
        animateElement(mainContent, 'fadeIn', { 
            duration: 400,
            delay: 100 
        });
    }
    
    // Remove entering class
    setTimeout(() => {
        document.body.classList.remove('page-entering');
    }, 500);
}

// ==================== INTERACTIVE ANIMATIONS ====================

/**
 * Initialize interactive animations (hover, click, etc.)
 */
function initializeInteractiveAnimations() {
    // Hover animations
    const hoverElements = document.querySelectorAll('[data-hover-animation]');
    hoverElements.forEach(element => {
        const animation = element.dataset.hoverAnimation;
        
        element.addEventListener('mouseenter', () => {
            animateElement(element, animation, { duration: 300 });
        });
        
        element.addEventListener('mouseleave', () => {
            // Optional: Add reverse animation
            if (element.dataset.hoverReverse) {
                animateElement(element, animation + 'Out', { duration: 300 });
            }
        });
    });
    
    // Click animations
    const clickElements = document.querySelectorAll('[data-click-animation]');
    clickElements.forEach(element => {
        const animation = element.dataset.clickAnimation;
        
        element.addEventListener('click', (e) => {
            e.preventDefault();
            animateElement(element, animation, { duration: 400 });
            
            // Handle link clicks after animation
            if (element.href && element.tagName === 'A') {
                setTimeout(() => {
                    window.location.href = element.href;
                }, 400);
            }
        });
    });
    
    // Scroll to top button
    const scrollTopBtn = document.getElementById('scrollTopBtn');
    if (scrollTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.pageYOffset > 300) {
                animateElement(scrollTopBtn, 'slideInUp', { duration: 300 });
                scrollTopBtn.style.display = 'block';
            } else {
                animateElement(scrollTopBtn, 'slideOutDown', { 
                    duration: 300,
                    onComplete: () => {
                        scrollTopBtn.style.display = 'none';
                    }
                });
            }
        });
        
        scrollTopBtn.addEventListener('click', () => {
            smoothScrollToTop();
        });
    }
    
    // Form input animations
    const formInputs = document.querySelectorAll('input, textarea, select');
    formInputs.forEach(input => {
        input.addEventListener('focus', () => {
            input.parentElement.classList.add('focused');
            animateElement(input, 'pulse', { duration: 300 });
        });
        
        input.addEventListener('blur', () => {
            input.parentElement.classList.remove('focused');
        });
    });
}

// ==================== UTILITY FUNCTIONS ====================

/**
 * Smooth scroll to top
 */
function smoothScrollToTop() {
    const startPosition = window.pageYOffset;
    const targetPosition = 0;
    const distance = targetPosition - startPosition;
    const duration = 1000;
    let start = null;
    
    function step(timestamp) {
        if (!start) start = timestamp;
        const progress = timestamp - start;
        const percentage = Math.min(progress / duration, 1);
        
        // Easing function
        const ease = 1 - Math.pow(1 - percentage, 3);
        
        window.scrollTo(0, startPosition + distance * ease);
        
        if (progress < duration) {
            window.requestAnimationFrame(step);
        }
    }
    
    window.requestAnimationFrame(step);
}

/**
 * Smooth scroll to element
 * @param {HTMLElement} element - Target element
 * @param {object} options - Scroll options
 */
function smoothScrollToElement(element, options = {}) {
    const offset = options.offset || 0;
    const duration = options.duration || 1000;
    const targetPosition = element.offsetTop - offset;
    const startPosition = window.pageYOffset;
    const distance = targetPosition - startPosition;
    let start = null;
    
    function step(timestamp) {
        if (!start) start = timestamp;
        const progress = timestamp - start;
        const percentage = Math.min(progress / duration, 1);
        
        // Easing function
        const ease = 1 - Math.pow(1 - percentage, 3);
        
        window.scrollTo(0, startPosition + distance * ease);
        
        if (progress < duration) {
            window.requestAnimationFrame(step);
        } else {
            // Dispatch completion event
            element.dispatchEvent(new CustomEvent('scrollComplete'));
        }
    }
    
    window.requestAnimationFrame(step);
}

/**
 * Create particle effect
 * @param {object} options - Particle options
 */
function createParticleEffect(options = {}) {
    const defaultOptions = {
        count: 30,
        element: document.body,
        colors: ['#00cfff', '#ff0066', '#00ff88', '#ffaa00'],
        size: { min: 2, max: 8 },
        speed: { min: 1, max: 3 },
        lifetime: 1000
    };
    
    const config = { ...defaultOptions, ...options };
    
    for (let i = 0; i < config.count; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        // Random properties
        const size = randomBetween(config.size.min, config.size.max);
        const color = config.colors[Math.floor(Math.random() * config.colors.length)];
        const speed = randomBetween(config.speed.min, config.speed.max);
        const angle = Math.random() * Math.PI * 2;
        
        // Style particle
        particle.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            background: ${color};
            border-radius: 50%;
            pointer-events: none;
            z-index: 9999;
            left: ${config.x || window.innerWidth / 2}px;
            top: ${config.y || window.innerHeight / 2}px;
            transform: translate(-50%, -50%);
        `;
        
        config.element.appendChild(particle);
        
        // Animate particle
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        
        let opacity = 1;
        const particleInterval = setInterval(() => {
            const rect = particle.getBoundingClientRect();
            particle.style.left = (rect.left + vx) + 'px';
            particle.style.top = (rect.top + vy) + 'px';
            particle.style.opacity = opacity;
            
            opacity -= 16 / config.lifetime;
            
            if (opacity <= 0 || 
                rect.left < -100 || rect.left > window.innerWidth + 100 ||
                rect.top < -100 || rect.top > window.innerHeight + 100) {
                clearInterval(particleInterval);
                particle.remove();
            }
        }, 16);
    }
}

/**
 * Generate random number between min and max
 */
function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
}

/**
 * Debounce function for scroll/resize events
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ==================== GSAP INTEGRATION ====================

/**
 * Initialize GSAP animations if available
 */
function initGSAPAnimations() {
    console.log('✨ GSAP animations enabled');
    
    // Register GSAP plugins if available
    if (gsap.registerPlugin) {
        // Register common plugins
        try {
            if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
            if (TextPlugin) gsap.registerPlugin(TextPlugin);
            if (EasePack) gsap.registerPlugin(EasePack);
        } catch (e) {
            console.log('GSAP plugins not available');
        }
    }
    
    // Add GSAP animation presets
    ANIMATION_PRESETS.gsapFadeIn = {
        duration: 1000,
        onStart: function(element) {
            gsap.from(element, {
                opacity: 0,
                y: 50,
                duration: 1,
                ease: "power2.out"
            });
        }
    };
    
    ANIMATION_PRESETS.gsapStagger = {
        duration: 1500,
        onStart: function(element) {
            gsap.from(element.children, {
                opacity: 0,
                y: 30,
                stagger: 0.1,
                duration: 0.8,
                ease: "back.out(1.7)"
            });
        }
    };
}

// ==================== SCROLLMAGIC INTEGRATION ====================

/**
 * Initialize ScrollMagic animations if available
 */
function initScrollMagicAnimations() {
    console.log('🎯 ScrollMagic animations enabled');
    
    // Create controller
    const controller = new ScrollMagic.Controller();
    
    // Animate elements with data-scroll-animate
    document.querySelectorAll('[data-scroll-animate]').forEach(element => {
        const scene = new ScrollMagic.Scene({
            triggerElement: element,
            triggerHook: 0.8,
            reverse: false
        })
        .setClassToggle(element, 'animated')
        .addTo(controller);
    });
}

// ==================== EXPORT FUNCTIONS ====================

// Make animation functions globally available
window.animateElement = animateElement;
window.animateSequence = animateSequence;
window.animateTogether = animateTogether;
window.smoothScrollToElement = smoothScrollToElement;
window.smoothScrollToTop = smoothScrollToTop;
window.createParticleEffect = createParticleEffect;

// Animation shortcuts
window.fadeIn = (element) => animateElement(element, 'fadeIn');
window.slideInUp = (element) => animateElement(element, 'slideInUp');
window.bounceIn = (element) => animateElement(element, 'bounceIn');
window.pulse = (element) => animateElement(element, 'pulse');

console.log('✅ Animations.js loaded successfully!');