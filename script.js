// AdReward Hub - Main JavaScript File

// Supabase Configuration
const SUPABASE_URL = 'https://fadntlqkrvmoqhpbtjuq.supabase.co'; // Replace with your Supabase URL
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhZG50bHFrcnZtb3FocGJ0anVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcyMjE0ODksImV4cCI6MjA3Mjc5NzQ4OX0.N0TZVjsPXNP-FCY_iSH5zwJ2kjN3tyAu-UPnzIn5b38'; // Replace with your Supabase anon key

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Global variables
let ads = [];
let currentAd = null;
let adTimer = null;
let timeRemaining = 0;
let userPoints = 0;
let adsWatched = 0;
let nextBonusAd = 0;
let currentUser = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    checkAuthStatus();
    loadAds();
});

// Initialize the application
function initializeApp() {
    // Setup smooth scrolling for navigation links
    setupSmoothScrolling();
    
    // Setup mobile menu
    setupMobileMenu();
    
    // Setup authentication forms
    setupAuthForms();
}

// Setup event listeners
function setupEventListeners() {
    // Mobile menu toggle
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            navMenu.classList.toggle('active');
            hamburger.classList.toggle('active');
        });
    }
    
    // Close mobile menu when clicking on a link
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            navMenu.classList.remove('active');
            hamburger.classList.remove('active');
        });
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        const modal = document.getElementById('ad-modal');
        if (event.target === modal) {
            closeAdModal();
        }
    });
}

// Load ads from Supabase
async function loadAds() {
    try {
        const { data, error } = await supabase
            .from('ads')
            .select('*')
            .eq('status', 'active')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error('Error loading ads:', error);
            ads = [];
            return;
        }
        
        if (data && data.length > 0) {
            ads = data;
        } else {
            ads = [];
        }
        
    } catch (error) {
        console.error('Error loading ads:', error);
        ads = [];
    }
}



// Display ads on the page
function displayAds() {
    const adsContainer = document.getElementById('ads-container');
    if (!adsContainer) return;
    
    const activeAds = ads.filter(ad => ad.status === 'active');
    
    if (activeAds.length === 0) {
        adsContainer.innerHTML = `
            <div class="loading">
                <i class="fas fa-exclamation-circle"></i>
                <p>No ads available at the moment. Check back later!</p>
            </div>
        `;
        return;
    }
    
    adsContainer.innerHTML = activeAds.map(ad => `
        <div class="ad-card" data-ad-id="${ad.id}">
            <div class="ad-header">
                <div>
                    <div class="ad-title">${ad.title}</div>
                    <div class="ad-category">${ad.category}</div>
                </div>
            </div>
            <div class="ad-description">${ad.description}</div>
            <div class="ad-meta">
                <div class="ad-reward">${ad.points} pt${ad.points > 1 ? 's' : ''}</div>
                <div class="ad-duration">${ad.duration}s</div>
            </div>
            <button class="watch-button" onclick="watchAd(${ad.id})">
                <i class="fas fa-play"></i>
                Watch Ad & Earn ${ad.points} pt${ad.points > 1 ? 's' : ''}
            </button>
        </div>
    `).join('');
}

// Watch an ad
function watchAd(adId) {
    const ad = ads.find(a => a.id === adId);
    if (!ad) return;
    
    currentAd = ad;
    timeRemaining = ad.duration;
    
    // Show the ad modal
    showAdModal(ad);
    
    // Start the timer
    startAdTimer();
    
    // Increment view count
    ad.views++;
    
    // Update view count in Supabase
    updateAdViews(ad.id);
}

// Show ad modal
function showAdModal(ad) {
    const modal = document.getElementById('ad-modal');
    const adContent = document.getElementById('ad-content');
    const timerText = document.getElementById('timer-text');
    const timerSeconds = document.getElementById('timer-seconds');
    const claimButton = document.getElementById('claim-reward');
    
    if (!modal || !adContent) return;
    
    // Display the ad content
    adContent.innerHTML = ad.code || `
        <div style="text-align: center; padding: 40px;">
            <h3>${ad.title}</h3>
            <p>${ad.description}</p>
            <a href="${ad.url}" target="_blank" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 20px;">
                Visit Website
            </a>
        </div>
    `;
    
    // Update timer display
    timerText.textContent = timeRemaining;
    timerSeconds.textContent = timeRemaining;
    
    // Disable claim button initially
    claimButton.disabled = true;
    claimButton.innerHTML = '<i class="fas fa-clock"></i> Please wait...';
    
    // Show modal
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// Start ad timer
function startAdTimer() {
    const timerText = document.getElementById('timer-text');
    const timerSeconds = document.getElementById('timer-seconds');
    const claimButton = document.getElementById('claim-reward');
    
    adTimer = setInterval(() => {
        timeRemaining--;
        
        if (timerText) timerText.textContent = timeRemaining;
        if (timerSeconds) timerSeconds.textContent = timeRemaining;
        
        if (timeRemaining <= 0) {
            clearInterval(adTimer);
            
            // Enable claim button
            if (claimButton) {
                claimButton.disabled = false;
                claimButton.innerHTML = '<i class="fas fa-gift"></i> Claim Reward';
            }
        }
    }, 1000);
}

// Claim reward
async function claimReward() {
    if (!currentAd) return;
    
    // Add points to user
    userPoints += currentAd.points;
    adsWatched++;
    
    // Check for bonus points
    let bonusPoints = 0;
    if (adsWatched >= nextBonusAd) {
        bonusPoints = Math.floor(Math.random() * 11) + 5; // Random bonus between 5-15 points
        userPoints += bonusPoints;
        
        // Set next bonus ad (random between 10-20 ads from now)
        nextBonusAd = adsWatched + Math.floor(Math.random() * 11) + 10;
        localStorage.setItem('nextBonusAd', nextBonusAd.toString());
        
        showNotification(`🎉 BONUS! You earned ${bonusPoints} extra points!`, 'success');
    }
    
    // Save to Supabase
    await saveUserData();
    
    // Update points display
    updatePointsDisplay();
    
    // Show success message
    const message = bonusPoints > 0 ? 
        `Congratulations! You earned ${currentAd.points} point${currentAd.points > 1 ? 's' : ''} + ${bonusPoints} bonus points!` :
        `Congratulations! You earned ${currentAd.points} point${currentAd.points > 1 ? 's' : ''}!`;
    showNotification(message, 'success');
    
    // Close modal
    closeAdModal();
    
    // Update stats
    updateUserStats();
}

// Close ad modal
function closeAdModal() {
    const modal = document.getElementById('ad-modal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
    
    // Clear timer
    if (adTimer) {
        clearInterval(adTimer);
        adTimer = null;
    }
    
    currentAd = null;
    timeRemaining = 0;
}

// Update points display
function updatePointsDisplay() {
    const pointsElements = document.querySelectorAll('.card-amount');
    pointsElements.forEach(element => {
        element.textContent = `${userPoints} pts`;
    });
}

// Update user stats
function updateUserStats() {
    // Update progress bar based on ads watched
    const progressFill = document.querySelector('.progress-fill');
    const progressText = document.querySelector('.card-progress span');
    
    if (progressFill && progressText) {
        const adsUntilBonus = nextBonusAd - adsWatched;
        const progress = Math.max(0, Math.min(100, ((nextBonusAd - adsUntilBonus) / nextBonusAd) * 100));
        progressFill.style.width = `${progress}%`;
        progressText.textContent = `Next bonus in ${adsUntilBonus} ads`;
    }
}

// Start earning function (CTA button) - Shows authentication or random ad popup
function startEarning() {
    if (!currentUser) {
        // Show authentication modal if user is not logged in
        showAuthModal();
        return;
    }
    
    const activeAds = ads.filter(ad => ad.status === 'active');
    if (activeAds.length === 0) {
        showNotification('No ads available at the moment. Please try again later.', 'error');
        return;
    }
    
    // Select a random ad
    const randomAd = activeAds[Math.floor(Math.random() * activeAds.length)];
    watchAd(randomAd.id);
}

// Setup smooth scrolling
function setupSmoothScrolling() {
    const links = document.querySelectorAll('a[href^="#"]');
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

// Setup mobile menu
function setupMobileMenu() {
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            this.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
    }
}

// Setup authentication forms
function setupAuthForms() {
    // Login form
    const loginForm = document.getElementById('login-form-element');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Register form
    const registerForm = document.getElementById('register-form-element');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
}

// Check authentication status
async function checkAuthStatus() {
    try {
        const { data: { user }, error } = await supabase.auth.getUser();
        
        if (error) {
            console.error('Error checking auth status:', error);
            return;
        }
        
        if (user) {
            currentUser = user;
            updateUserInterface();
            await loadUserData();
        } else {
            currentUser = null;
            updateUserInterface();
        }
    } catch (error) {
        console.error('Error checking auth status:', error);
    }
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password
        });
        
        if (error) {
            showNotification(error.message, 'error');
            return;
        }
        
        currentUser = data.user;
        updateUserInterface();
        closeAuthModal();
        await loadUserData();
        showNotification('Login successful! Redirecting to dashboard...', 'success');
        
        // Redirect to dashboard after a short delay
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);
        
    } catch (error) {
        showNotification('An error occurred during login.', 'error');
        console.error('Login error:', error);
    }
}

// Handle register
async function handleRegister(e) {
    e.preventDefault();
    
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;
    
    if (password !== confirmPassword) {
        showNotification('Passwords do not match.', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters long.', 'error');
        return;
    }
    
    try {
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password
        });
        
        if (error) {
            showNotification(error.message, 'error');
            return;
        }
        
        showNotification('Registration successful! Please check your email to verify your account.', 'success');
        document.getElementById('register-form-element').reset();
        showAuthTab('login');
        
        // If user is automatically signed in, redirect to dashboard
        if (data.user) {
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 2000);
        }
        
    } catch (error) {
        showNotification('An error occurred during registration.', 'error');
        console.error('Registration error:', error);
    }
}

// Handle logout
async function logout() {
    try {
        const { error } = await supabase.auth.signOut();
        
        if (error) {
            showNotification('Error logging out.', 'error');
            return;
        }
        
        currentUser = null;
        userPoints = 0;
        adsWatched = 0;
        nextBonusAd = 0;
        updateUserInterface();
        updatePointsDisplay();
        showNotification('Logged out successfully.', 'success');
        
    } catch (error) {
        showNotification('An error occurred during logout.', 'error');
        console.error('Logout error:', error);
    }
}

// Update user interface based on auth status
function updateUserInterface() {
    const userMenu = document.getElementById('user-menu');
    const userEmail = document.getElementById('user-email');
    const logoutBtn = document.getElementById('logout-btn');
    
    if (currentUser) {
        if (userMenu) userMenu.style.display = 'flex';
        if (userEmail) userEmail.textContent = currentUser.email;
        if (logoutBtn) logoutBtn.style.display = 'flex';
    } else {
        if (userMenu) userMenu.style.display = 'none';
        if (logoutBtn) logoutBtn.style.display = 'none';
    }
}

// Load user data from Supabase
async function loadUserData() {
    if (!currentUser) return;
    
    try {
        const { data, error } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('user_id', currentUser.id)
            .single();
        
        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
            console.error('Error loading user data:', error);
            return;
        }
        
        if (data) {
            userPoints = data.points || 0;
            adsWatched = data.ads_watched || 0;
            nextBonusAd = data.next_bonus_ad || Math.floor(Math.random() * 11) + 10;
        } else {
            // Create new user profile
            await createUserProfile();
        }
        
        updatePointsDisplay();
        updateUserStats();
        
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

// Create user profile
async function createUserProfile() {
    if (!currentUser) return;
    
    try {
        const { error } = await supabase
            .from('user_profiles')
            .insert({
                user_id: currentUser.id,
                email: currentUser.email,
                points: 0,
                ads_watched: 0,
                next_bonus_ad: Math.floor(Math.random() * 11) + 10,
                created_at: new Date().toISOString()
            });
        
        if (error) {
            console.error('Error creating user profile:', error);
        }
        
    } catch (error) {
        console.error('Error creating user profile:', error);
    }
}

// Save user data to Supabase
async function saveUserData() {
    if (!currentUser) return;
    
    try {
        const { error } = await supabase
            .from('user_profiles')
            .update({
                points: userPoints,
                ads_watched: adsWatched,
                next_bonus_ad: nextBonusAd,
                updated_at: new Date().toISOString()
            })
            .eq('user_id', currentUser.id);
        
        if (error) {
            console.error('Error saving user data:', error);
        }
        
    } catch (error) {
        console.error('Error saving user data:', error);
    }
}

// Update ad views in Supabase
async function updateAdViews(adId) {
    try {
        const { error } = await supabase
            .from('ads')
            .update({
                views: supabase.raw('views + 1'),
                updated_at: new Date().toISOString()
            })
            .eq('id', adId);
        
        if (error) {
            console.error('Error updating ad views:', error);
        }
        
    } catch (error) {
        console.error('Error updating ad views:', error);
    }
}

// Show authentication modal
function showAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

// Close authentication modal
function closeAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// Show auth tab
function showAuthTab(tabName) {
    // Hide all auth forms
    const authForms = document.querySelectorAll('.auth-form');
    authForms.forEach(form => form.classList.remove('active'));
    
    // Remove active class from all tab buttons
    const tabButtons = document.querySelectorAll('.auth-tab-button');
    tabButtons.forEach(button => button.classList.remove('active'));
    
    // Show selected form
    const selectedForm = document.getElementById(`${tabName}-form`);
    if (selectedForm) {
        selectedForm.classList.add('active');
    }
    
    // Add active class to selected tab button
    const selectedButton = document.querySelector(`[onclick="showAuthTab('${tabName}')"]`);
    if (selectedButton) {
        selectedButton.classList.add('active');
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
            <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 3000;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#6366f1'};
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        animation: slideInRight 0.3s ease;
        max-width: 400px;
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Add CSS for notification animation
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .notification-close {
        background: none;
        border: none;
        color: white;
        cursor: pointer;
        padding: 5px;
        border-radius: 50%;
        transition: background-color 0.3s ease;
    }
    
    .notification-close:hover {
        background: rgba(255, 255, 255, 0.2);
    }
`;
document.head.appendChild(notificationStyles);

// Utility functions
function formatPoints(points) {
    return `${points} point${points !== 1 ? 's' : ''}`;
}

function formatNumber(num) {
    return new Intl.NumberFormat('en-US').format(num);
}

// Export functions for use in other files
window.AdRewardHub = {
    loadAds,
    saveAds,
    displayAds,
    watchAd,
    claimReward,
    closeAdModal,
    showNotification,
    formatPoints,
    formatNumber
};