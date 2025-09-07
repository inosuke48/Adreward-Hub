// Dashboard JavaScript File

// Supabase Configuration (same as main site)
const SUPABASE_URL = 'https://fadntlqkrvmoqhpbtjuq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhZG50bHFrcnZtb3FocGJ0anVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcyMjE0ODksImV4cCI6MjA3Mjc5NzQ4OX0.N0TZVjsPXNP-FCY_iSH5zwJ2kjN3tyAu-UPnzIn5b38';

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
let mathProblemsSolved = 0;

// Initialize the dashboard
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    setupEventListeners();
    loadAds();
    generateMathProblems();
});

// Setup event listeners
function setupEventListeners() {
    // Sidebar navigation
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('data-section');
            showSection(section);
            updateActiveNav(this);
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

// Check authentication status
async function checkAuthStatus() {
    try {
        const { data: { user }, error } = await supabase.auth.getUser();
        
        if (error) {
            console.error('Error checking auth status:', error);
            redirectToHome();
            return;
        }
        
        if (user) {
            currentUser = user;
            updateUserInterface();
            await loadUserData();
        } else {
            redirectToHome();
        }
    } catch (error) {
        console.error('Error checking auth status:', error);
        redirectToHome();
    }
}

// Redirect to home page if not authenticated
function redirectToHome() {
    window.location.href = 'index.html';
}

// Update user interface
function updateUserInterface() {
    if (currentUser) {
        document.getElementById('user-name').textContent = currentUser.email.split('@')[0];
        document.getElementById('user-email').textContent = currentUser.email;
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
        
        if (error && error.code !== 'PGRST116') {
            console.error('Error loading user data:', error);
            return;
        }
        
        if (data) {
            userPoints = data.points || 0;
            adsWatched = data.ads_watched || 0;
            nextBonusAd = data.next_bonus_ad || Math.floor(Math.random() * 11) + 10;
            mathProblemsSolved = data.math_problems_solved || 0;
        } else {
            await createUserProfile();
        }
        
        updateDashboard();
        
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
                math_problems_solved: 0,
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
                math_problems_solved: mathProblemsSolved,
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

// Update dashboard display
function updateDashboard() {
    // Update header points
    document.getElementById('header-points').textContent = `${userPoints} pts`;
    
    // Update home section stats
    document.getElementById('total-points').textContent = userPoints;
    document.getElementById('ads-watched').textContent = adsWatched;
    document.getElementById('next-bonus').textContent = Math.max(0, nextBonusAd - adsWatched);
    
    // Update rewards progress
    updateRewardsProgress();
}

// Update rewards progress
function updateRewardsProgress() {
    // First Steps (1 ad)
    const firstStepsProgress = Math.min(100, (adsWatched / 1) * 100);
    document.getElementById('first-steps-progress').style.width = `${firstStepsProgress}%`;
    document.getElementById('first-steps-text').textContent = `${Math.min(adsWatched, 1)}/1`;
    
    // Ad Master (10 ads)
    const adMasterProgress = Math.min(100, (adsWatched / 10) * 100);
    document.getElementById('ad-master-progress').style.width = `${adMasterProgress}%`;
    document.getElementById('ad-master-text').textContent = `${Math.min(adsWatched, 10)}/10`;
    
    // Point Collector (100 points)
    const pointCollectorProgress = Math.min(100, (userPoints / 100) * 100);
    document.getElementById('point-collector-progress').style.width = `${pointCollectorProgress}%`;
    document.getElementById('point-collector-text').textContent = `${Math.min(userPoints, 100)}/100`;
    
    // Math Wizard (5 problems)
    const mathWizardProgress = Math.min(100, (mathProblemsSolved / 5) * 100);
    document.getElementById('math-wizard-progress').style.width = `${mathWizardProgress}%`;
    document.getElementById('math-wizard-text').textContent = `${Math.min(mathProblemsSolved, 5)}/5`;
}

// Show section
function showSection(sectionName) {
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => section.classList.remove('active'));
    
    // Show selected section
    const targetSection = document.getElementById(`${sectionName}-section`);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Update page title
    const titles = {
        'home': 'Home',
        'math': 'Math Challenges',
        'rewards': 'Rewards & Achievements'
    };
    document.getElementById('page-title').textContent = titles[sectionName] || 'Dashboard';
}

// Update active navigation
function updateActiveNav(activeLink) {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => link.classList.remove('active'));
    activeLink.classList.add('active');
}

// Toggle sidebar (for mobile)
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.toggle('collapsed');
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


// Start earning function
function startEarning() {
    const activeAds = ads.filter(ad => ad.status === 'active');
    if (activeAds.length === 0) {
        showNotification('No ads available at the moment. Please try again later.', 'error');
        return;
    }
    
    // Select a random ad
    const randomAd = activeAds[Math.floor(Math.random() * activeAds.length)];
    watchAd(randomAd.id);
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
                claimButton.innerHTML = '<i class="fas fa-star"></i> Claim Points';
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
        
        showNotification(`🎉 BONUS! You earned ${bonusPoints} extra points!`, 'success');
    }
    
    // Save to Supabase
    await saveUserData();
    
    // Update dashboard
    updateDashboard();
    
    // Show success message
    const message = bonusPoints > 0 ? 
        `Congratulations! You earned ${currentAd.points} point${currentAd.points > 1 ? 's' : ''} + ${bonusPoints} bonus points!` :
        `Congratulations! You earned ${currentAd.points} point${currentAd.points > 1 ? 's' : ''}!`;
    showNotification(message, 'success');
    
    // Add to activity
    addActivity(`Earned ${currentAd.points} point${currentAd.points > 1 ? 's' : ''}${bonusPoints > 0 ? ` + ${bonusPoints} bonus` : ''}`, 'earn');
    
    // Close modal
    closeAdModal();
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

// Generate math problems
function generateMathProblems() {
    // Easy math (addition)
    const num1 = Math.floor(Math.random() * 20) + 1;
    const num2 = Math.floor(Math.random() * 20) + 1;
    document.getElementById('num1').textContent = num1;
    document.getElementById('num2').textContent = num2;
    
    // Medium math (multiplication)
    const num1Medium = Math.floor(Math.random() * 12) + 1;
    const num2Medium = Math.floor(Math.random() * 12) + 1;
    document.getElementById('num1-medium').textContent = num1Medium;
    document.getElementById('num2-medium').textContent = num2Medium;
    
    // Hard math (order of operations)
    const num1Hard = Math.floor(Math.random() * 20) + 1;
    const num2Hard = Math.floor(Math.random() * 10) + 1;
    const num3Hard = Math.floor(Math.random() * 5) + 2;
    document.getElementById('num1-hard').textContent = num1Hard;
    document.getElementById('num2-hard').textContent = num2Hard;
    document.getElementById('num3-hard').textContent = num3Hard;
}

// Check math answers
function checkMathAnswer() {
    const num1 = parseInt(document.getElementById('num1').textContent);
    const num2 = parseInt(document.getElementById('num2').textContent);
    const answer = parseInt(document.getElementById('math-answer').value);
    const correctAnswer = num1 + num2;
    
    if (answer === correctAnswer) {
        userPoints += 5;
        mathProblemsSolved++;
        showNotification('Correct! You earned 5 points!', 'success');
        addActivity('Solved easy math problem (+5 pts)', 'math');
        document.getElementById('math-answer').value = '';
        generateMathProblems();
        saveUserData();
        updateDashboard();
    } else {
        showNotification('Incorrect answer. Try again!', 'error');
    }
}

function checkMathAnswerMedium() {
    const num1 = parseInt(document.getElementById('num1-medium').textContent);
    const num2 = parseInt(document.getElementById('num2-medium').textContent);
    const answer = parseInt(document.getElementById('math-answer-medium').value);
    const correctAnswer = num1 * num2;
    
    if (answer === correctAnswer) {
        userPoints += 10;
        mathProblemsSolved++;
        showNotification('Correct! You earned 10 points!', 'success');
        addActivity('Solved medium math problem (+10 pts)', 'math');
        document.getElementById('math-answer-medium').value = '';
        generateMathProblems();
        saveUserData();
        updateDashboard();
    } else {
        showNotification('Incorrect answer. Try again!', 'error');
    }
}

function checkMathAnswerHard() {
    const num1 = parseInt(document.getElementById('num1-hard').textContent);
    const num2 = parseInt(document.getElementById('num2-hard').textContent);
    const num3 = parseInt(document.getElementById('num3-hard').textContent);
    const answer = parseInt(document.getElementById('math-answer-hard').value);
    const correctAnswer = num1 + (num2 * num3);
    
    if (answer === correctAnswer) {
        userPoints += 20;
        mathProblemsSolved++;
        showNotification('Correct! You earned 20 points!', 'success');
        addActivity('Solved hard math problem (+20 pts)', 'math');
        document.getElementById('math-answer-hard').value = '';
        generateMathProblems();
        saveUserData();
        updateDashboard();
    } else {
        showNotification('Incorrect answer. Try again!', 'error');
    }
}

// Add activity to the list
function addActivity(title, type) {
    const activityList = document.getElementById('activity-list');
    const activityItem = document.createElement('div');
    activityItem.className = 'activity-item';
    
    const icon = type === 'earn' ? 'fas fa-star' : type === 'math' ? 'fas fa-calculator' : 'fas fa-info-circle';
    
    activityItem.innerHTML = `
        <div class="activity-icon">
            <i class="${icon}"></i>
        </div>
        <div class="activity-content">
            <div class="activity-title">${title}</div>
            <div class="activity-time">Just now</div>
        </div>
    `;
    
    activityList.insertBefore(activityItem, activityList.firstChild);
    
    // Keep only last 10 activities
    while (activityList.children.length > 10) {
        activityList.removeChild(activityList.lastChild);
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
        
        // Redirect to home page
        window.location.href = 'index.html';
        
    } catch (error) {
        showNotification('An error occurred during logout.', 'error');
        console.error('Logout error:', error);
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
