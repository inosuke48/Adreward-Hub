// AdReward Hub - Admin Panel JavaScript

// Supabase Configuration
const SUPABASE_URL = 'https://fadntlqkrvmoqhpbtjuq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhZG50bHFrcnZtb3FocGJ0anVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcyMjE0ODksImV4cCI6MjA3Mjc5NzQ4OX0.N0TZVjsPXNP-FCY_iSH5zwJ2kjN3tyAu-UPnzIn5b38';

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Admin credentials (in production, these should be environment variables)
const ADMIN_CREDENTIALS = {
    email: 'admin@adreward.com',
    password: 'admin123'
};

// Global variables
let isAdminLoggedIn = false;
let ads = [];
let currentTab = 'ads';
let editingAdId = null;

// Initialize admin panel
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    setupEventListeners();
    
    // Only load data if admin is logged in
    if (localStorage.getItem('adminLoggedIn') === 'true') {
        loadAds();
        updateDashboardStats();
    }
});

// Check authentication status
function checkAuthStatus() {
    const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
    const loginForm = document.getElementById('login-form');
    const adminDashboard = document.getElementById('admin-dashboard');
    
    if (isLoggedIn) {
        isAdminLoggedIn = true;
        if (loginForm) loginForm.style.display = 'none';
        if (adminDashboard) adminDashboard.style.display = 'block';
    } else {
        isAdminLoggedIn = false;
        if (loginForm) loginForm.style.display = 'block';
        if (adminDashboard) adminDashboard.style.display = 'none';
    }
}

// Setup event listeners
function setupEventListeners() {
    // Login form
    const loginForm = document.getElementById('admin-login');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Add ad form
    const addAdForm = document.getElementById('new-ad-form');
    if (addAdForm) {
        addAdForm.addEventListener('submit', handleAddAd);
    }
    
    // Search and filter
    const searchInput = document.getElementById('search-ads');
    const filterSelect = document.getElementById('filter-category');
    
    if (searchInput) {
        searchInput.addEventListener('input', filterAds);
    }
    
    if (filterSelect) {
        filterSelect.addEventListener('change', filterAds);
    }
    
    // Settings forms
    const generalSettings = document.getElementById('general-settings');
    const securitySettings = document.getElementById('security-settings');
    
    if (generalSettings) {
        generalSettings.addEventListener('submit', handleGeneralSettings);
    }
    
    if (securitySettings) {
        securitySettings.addEventListener('submit', handleSecuritySettings);
    }
    
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        const editModal = document.getElementById('edit-ad-modal');
        if (event.target === editModal) {
            closeEditModal();
        }
    });
}

// Handle login
function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    // Check against admin credentials
    if (email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
        // Login successful
        isAdminLoggedIn = true;
        localStorage.setItem('adminLoggedIn', 'true');
        localStorage.setItem('adminUser', JSON.stringify({ 
            email: ADMIN_CREDENTIALS.email, 
            loginTime: new Date().toISOString() 
        }));
        
        checkAuthStatus();
        
        // Load data after successful login
        loadAds();
        updateDashboardStats();
        
        showNotification('Login successful!', 'success');
    } else {
        showNotification('Invalid credentials. Please try again.', 'error');
    }
}

// Handle logout
function logout() {
    localStorage.removeItem('adminLoggedIn');
    localStorage.removeItem('adminUser');
    isAdminLoggedIn = false;
    checkAuthStatus();
    showNotification('Logged out successfully.', 'info');
}

// Load ads from Supabase
async function loadAds() {
    try {
        const { data, error } = await supabase
            .from('ads')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error('Error loading ads:', error);
            showNotification('Error loading ads from database.', 'error');
            ads = [];
        } else {
            ads = data || [];
        }
        
        displayAdsTable();
        updateDashboardStats();
        
    } catch (error) {
        console.error('Error loading ads:', error);
        showNotification('Error loading ads from database.', 'error');
        ads = [];
        displayAdsTable();
    }
}


// Display ads in table
function displayAdsTable() {
    const tableBody = document.getElementById('ads-list-content');
    if (!tableBody) return;
    
    if (ads.length === 0) {
        tableBody.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #64748b;">
                <i class="fas fa-ad" style="font-size: 3rem; margin-bottom: 20px; color: #6366f1;"></i>
                <p>No ads found. Click "Add New Ad" to create your first advertisement.</p>
            </div>
        `;
        return;
    }
    
    tableBody.innerHTML = ads.map(ad => `
        <div class="ad-row" data-ad-id="${ad.id}">
            <div class="col-title" data-label="Title">${ad.title}</div>
            <div class="col-category" data-label="Category">${ad.category}</div>
            <div class="col-reward" data-label="Points">${ad.points} pt${ad.points > 1 ? 's' : ''}</div>
            <div class="col-duration" data-label="Duration">${ad.duration}s</div>
            <div class="col-status ${ad.status}" data-label="Status">${ad.status}</div>
            <div class="col-views" data-label="Views">${ad.views || 0}</div>
            <div class="col-actions" data-label="Actions">
                <button class="action-button edit-button" onclick="editAd(${ad.id})">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="action-button delete-button" onclick="deleteAd(${ad.id})">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>
    `).join('');
}

// Show add ad form
function showAddAdForm() {
    const form = document.getElementById('add-ad-form');
    if (form) {
        form.style.display = 'block';
        form.scrollIntoView({ behavior: 'smooth' });
    }
}

// Hide add ad form
function hideAddAdForm() {
    const form = document.getElementById('add-ad-form');
    if (form) {
        form.style.display = 'none';
        document.getElementById('new-ad-form').reset();
    }
}

// Handle add ad form submission
function handleAddAd(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const newAd = {
        id: Date.now(), // Simple ID generation
        title: formData.get('title'),
        description: formData.get('description'),
        category: formData.get('category'),
        url: formData.get('url'),
        points: parseInt(formData.get('reward')),
        duration: parseInt(formData.get('duration')),
        status: formData.get('status'),
        views: 0,
        code: formData.get('code'),
        createdAt: new Date().toISOString()
    };
    
    // Validate required fields
    if (!newAd.title || !newAd.category || !newAd.url || !newAd.points || !newAd.duration) {
        showNotification('Please fill in all required fields.', 'error');
        return;
    }
    
    // Validate URL
    try {
        new URL(newAd.url);
    } catch {
        showNotification('Please enter a valid URL.', 'error');
        return;
    }
    
    // Validate points amount
    if (newAd.points <= 0 || newAd.points > 10) {
        showNotification('Points amount must be between 1 and 10.', 'error');
        return;
    }
    
    // Validate duration
    if (newAd.duration < 5 || newAd.duration > 300) {
        showNotification('Duration must be between 5 and 300 seconds.', 'error');
        return;
    }
    
    // Save ad to Supabase
    try {
        const { data, error } = await supabase
            .from('ads')
            .insert([newAd])
            .select()
            .single();
        
        if (error) {
            console.error('Error creating ad:', error);
            showNotification('Error creating ad. Please try again.', 'error');
            return;
        }
        
        // Add to local array
        ads.unshift(data);
        displayAdsTable();
        updateDashboardStats();
        
        // Hide form and show success message
        hideAddAdForm();
        showNotification('Ad created successfully!', 'success');
        
    } catch (error) {
        console.error('Error creating ad:', error);
        showNotification('Error creating ad. Please try again.', 'error');
    }
}

// Edit ad
function editAd(adId) {
    const ad = ads.find(a => a.id === adId);
    if (!ad) return;
    
    editingAdId = adId;
    
    // Populate edit form
    document.getElementById('edit-ad-id').value = ad.id;
    document.getElementById('edit-ad-title').value = ad.title;
    document.getElementById('edit-ad-description').value = ad.description;
    document.getElementById('edit-ad-category').value = ad.category;
    document.getElementById('edit-ad-url').value = ad.url;
    document.getElementById('edit-ad-reward').value = ad.points;
    document.getElementById('edit-ad-duration').value = ad.duration;
    document.getElementById('edit-ad-status').value = ad.status;
    document.getElementById('edit-ad-code').value = ad.code || '';
    
    // Show modal
    const modal = document.getElementById('edit-ad-modal');
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

// Save edited ad
function saveEditedAd() {
    const adId = parseInt(document.getElementById('edit-ad-id').value);
    const adIndex = ads.findIndex(a => a.id === adId);
    
    if (adIndex === -1) {
        showNotification('Ad not found.', 'error');
        return;
    }
    
    // Get form data
    const title = document.getElementById('edit-ad-title').value;
    const description = document.getElementById('edit-ad-description').value;
    const category = document.getElementById('edit-ad-category').value;
    const url = document.getElementById('edit-ad-url').value;
    const points = parseInt(document.getElementById('edit-ad-reward').value);
    const duration = parseInt(document.getElementById('edit-ad-duration').value);
    const status = document.getElementById('edit-ad-status').value;
    const code = document.getElementById('edit-ad-code').value;
    
    // Validate data
    if (!title || !category || !url || !points || !duration) {
        showNotification('Please fill in all required fields.', 'error');
        return;
    }
    
    try {
        new URL(url);
    } catch {
        showNotification('Please enter a valid URL.', 'error');
        return;
    }
    
    if (points <= 0 || points > 10) {
        showNotification('Points amount must be between 1 and 10.', 'error');
        return;
    }
    
    if (duration < 5 || duration > 300) {
        showNotification('Duration must be between 5 and 300 seconds.', 'error');
        return;
    }
    
    // Update ad in Supabase
    try {
        const { data, error } = await supabase
            .from('ads')
            .update({
                title,
                description,
                category,
                url,
                points,
                duration,
                status,
                code,
                updated_at: new Date().toISOString()
            })
            .eq('id', adId)
            .select()
            .single();
        
        if (error) {
            console.error('Error updating ad:', error);
            showNotification('Error updating ad. Please try again.', 'error');
            return;
        }
        
        // Update local array
        ads[adIndex] = data;
        displayAdsTable();
        updateDashboardStats();
        closeEditModal();
        showNotification('Ad updated successfully!', 'success');
        
    } catch (error) {
        console.error('Error updating ad:', error);
        showNotification('Error updating ad. Please try again.', 'error');
    }
}

// Close edit modal
function closeEditModal() {
    const modal = document.getElementById('edit-ad-modal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
    editingAdId = null;
}

// Delete ad
function deleteAd(adId) {
    if (!confirm('Are you sure you want to delete this ad? This action cannot be undone.')) {
        return;
    }
    
    const adIndex = ads.findIndex(a => a.id === adId);
    if (adIndex === -1) {
        showNotification('Ad not found.', 'error');
        return;
    }
    
    const adTitle = ads[adIndex].title;
    
    // Delete from Supabase
    try {
        const { error } = await supabase
            .from('ads')
            .delete()
            .eq('id', adId);
        
        if (error) {
            console.error('Error deleting ad:', error);
            showNotification('Error deleting ad. Please try again.', 'error');
            return;
        }
        
        // Remove from local array
        ads.splice(adIndex, 1);
        displayAdsTable();
        updateDashboardStats();
        showNotification(`Ad "${adTitle}" deleted successfully.`, 'success');
        
    } catch (error) {
        console.error('Error deleting ad:', error);
        showNotification('Error deleting ad. Please try again.', 'error');
    }
}

// Filter ads
function filterAds() {
    const searchTerm = document.getElementById('search-ads').value.toLowerCase();
    const categoryFilter = document.getElementById('filter-category').value;
    
    const filteredAds = ads.filter(ad => {
        const matchesSearch = ad.title.toLowerCase().includes(searchTerm) ||
                            ad.description.toLowerCase().includes(searchTerm);
        const matchesCategory = !categoryFilter || ad.category === categoryFilter;
        
        return matchesSearch && matchesCategory;
    });
    
    displayFilteredAds(filteredAds);
}

// Display filtered ads
function displayFilteredAds(filteredAds) {
    const tableBody = document.getElementById('ads-list-content');
    if (!tableBody) return;
    
    if (filteredAds.length === 0) {
        tableBody.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #64748b;">
                <i class="fas fa-search" style="font-size: 3rem; margin-bottom: 20px; color: #6366f1;"></i>
                <p>No ads match your search criteria.</p>
            </div>
        `;
        return;
    }
    
    tableBody.innerHTML = filteredAds.map(ad => `
        <div class="ad-row" data-ad-id="${ad.id}">
            <div class="col-title" data-label="Title">${ad.title}</div>
            <div class="col-category" data-label="Category">${ad.category}</div>
            <div class="col-reward" data-label="Points">${ad.points} pt${ad.points > 1 ? 's' : ''}</div>
            <div class="col-duration" data-label="Duration">${ad.duration}s</div>
            <div class="col-status ${ad.status}" data-label="Status">${ad.status}</div>
            <div class="col-views" data-label="Views">${ad.views || 0}</div>
            <div class="col-actions" data-label="Actions">
                <button class="action-button edit-button" onclick="editAd(${ad.id})">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="action-button delete-button" onclick="deleteAd(${ad.id})">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>
    `).join('');
}

// Show tab
function showTab(tabName) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => content.classList.remove('active'));
    
    // Remove active class from all tab buttons
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(button => button.classList.remove('active'));
    
    // Show selected tab content
    const selectedTab = document.getElementById(`${tabName}-tab`);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }
    
    // Add active class to selected tab button
    const selectedButton = document.querySelector(`[onclick="showTab('${tabName}')"]`);
    if (selectedButton) {
        selectedButton.classList.add('active');
    }
    
    currentTab = tabName;
    
    // Load tab-specific data
    if (tabName === 'analytics') {
        loadAnalytics();
    }
}

// Load analytics data
async function loadAnalytics() {
    try {
        // Get ads data
        const { data: adsData, error: adsError } = await supabase
            .from('ads')
            .select('*');
        
        if (adsError) {
            console.error('Error loading analytics data:', adsError);
            return;
        }
        
        // Get user profiles data
        const { data: usersData, error: usersError } = await supabase
            .from('user_profiles')
            .select('*');
        
        if (usersError) {
            console.error('Error loading user data:', usersError);
        }
        
        const totalAds = adsData.length;
        const activeAds = adsData.filter(ad => ad.status === 'active').length;
        const totalViews = adsData.reduce((sum, ad) => sum + (ad.views || 0), 0);
        const totalPoints = usersData ? usersData.reduce((sum, user) => sum + (user.points || 0), 0) : 0;
        const totalUsers = usersData ? usersData.length : 0;
        
        // Update analytics cards
        updateAnalyticsCard('total-ads-analytics', totalAds);
        updateAnalyticsCard('active-ads-analytics', activeAds);
        updateAnalyticsCard('total-views-analytics', totalViews);
        updateAnalyticsCard('total-revenue-analytics', `${totalPoints} pts`);
        updateAnalyticsCard('total-users-analytics', totalUsers);
        
        // Load top performing ads
        loadTopAds(adsData);
        
        // Load category distribution
        loadCategoryDistribution(adsData);
        
    } catch (error) {
        console.error('Error loading analytics:', error);
    }
}

// Update analytics card
function updateAnalyticsCard(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = value;
    }
}

// Load top performing ads
function loadTopAds(adsData = ads) {
    const topAdsList = document.getElementById('top-ads-list');
    if (!topAdsList) return;
    
    const topAds = adsData
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 5);
    
    if (topAds.length === 0) {
        topAdsList.innerHTML = '<p style="text-align: center; color: #64748b;">No data available</p>';
        return;
    }
    
    topAdsList.innerHTML = topAds.map(ad => `
        <div class="top-ad-item">
            <div class="ad-name">${ad.title}</div>
            <div class="ad-views">${ad.views || 0} views</div>
        </div>
    `).join('');
}

// Load category distribution
function loadCategoryDistribution(adsData = ads) {
    const categoryStats = {};
    adsData.forEach(ad => {
        categoryStats[ad.category] = (categoryStats[ad.category] || 0) + 1;
    });
    
    // This would typically be used to create a chart
    // For now, we'll just log the data
    console.log('Category distribution:', categoryStats);
}

// Update dashboard stats
async function updateDashboardStats() {
    const totalAds = ads.length;
    const totalViews = ads.reduce((sum, ad) => sum + (ad.views || 0), 0);
    const totalPoints = ads.reduce((sum, ad) => sum + (ad.points * (ad.views || 0)), 0);
    
    // Get total users count
    let totalUsers = 0;
    try {
        const { data: usersData, error } = await supabase
            .from('user_profiles')
            .select('id');
        
        if (!error && usersData) {
            totalUsers = usersData.length;
        }
    } catch (error) {
        console.error('Error getting users count:', error);
    }
    
    // Update stat cards
    const totalAdsElement = document.getElementById('total-ads');
    const totalViewsElement = document.getElementById('total-views');
    const totalRevenueElement = document.getElementById('total-revenue');
    const totalUsersElement = document.getElementById('total-users');
    
    if (totalAdsElement) totalAdsElement.textContent = totalAds;
    if (totalViewsElement) totalViewsElement.textContent = totalViews;
    if (totalRevenueElement) totalRevenueElement.textContent = `${totalPoints} pts`;
    if (totalUsersElement) totalUsersElement.textContent = totalUsers;
}

// Handle general settings
function handleGeneralSettings(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const siteTitle = formData.get('siteTitle');
    const defaultReward = parseInt(formData.get('defaultReward'));
    const defaultDuration = parseInt(formData.get('defaultDuration'));
    
    // Save settings to localStorage
    localStorage.setItem('siteTitle', siteTitle);
    localStorage.setItem('defaultReward', defaultReward.toString());
    localStorage.setItem('defaultDuration', defaultDuration.toString());
    
    showNotification('Settings saved successfully!', 'success');
}

// Handle security settings
function handleSecuritySettings(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const newUsername = formData.get('adminUsername');
    const newPassword = formData.get('adminPassword');
    
    if (newUsername) {
        localStorage.setItem('adminUsername', newUsername);
    }
    
    if (newPassword) {
        localStorage.setItem('adminPassword', newPassword);
    }
    
    showNotification('Security settings updated successfully!', 'success');
    
    // Clear password field
    document.getElementById('admin-password').value = '';
}

// Load settings
function loadSettings() {
    const siteTitle = localStorage.getItem('siteTitle') || 'AdReward Hub';
    const defaultReward = localStorage.getItem('defaultReward') || '1';
    const defaultDuration = localStorage.getItem('defaultDuration') || '30';
    const adminUsername = localStorage.getItem('adminUsername') || 'admin';
    
    // Populate settings forms
    const siteTitleInput = document.getElementById('site-title');
    const defaultRewardInput = document.getElementById('default-reward');
    const defaultDurationInput = document.getElementById('default-duration');
    const adminUsernameInput = document.getElementById('admin-username');
    
    if (siteTitleInput) siteTitleInput.value = siteTitle;
    if (defaultRewardInput) defaultRewardInput.value = defaultReward;
    if (defaultDurationInput) defaultDurationInput.value = defaultDuration;
    if (adminUsernameInput) adminUsernameInput.value = adminUsername;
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

// Load settings when settings tab is shown
document.addEventListener('DOMContentLoaded', function() {
    // Load settings after a short delay to ensure DOM is ready
    setTimeout(loadSettings, 100);
});

// Export functions for global access
window.AdminPanel = {
    showTab,
    showAddAdForm,
    hideAddAdForm,
    editAd,
    saveEditedAd,
    closeEditModal,
    deleteAd,
    logout,
    showNotification
};