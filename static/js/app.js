// BigQuery Release Notes Dashboard Application Logic

// State management
let allReleaseItems = [];
let currentFilter = 'all';
let currentSearchQuery = '';
let selectedItem = null;

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-button'),
    refreshIcon: document.getElementById('refresh-icon'),
    lastUpdatedText: document.getElementById('last-updated-text'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    filterPills: document.getElementById('filter-pills'),
    notesCountText: document.getElementById('notes-count-text'),
    skeletonLoader: document.getElementById('skeleton-loader'),
    errorContainer: document.getElementById('error-container'),
    errorMessageText: document.getElementById('error-message-text'),
    errorRetryBtn: document.getElementById('error-retry-btn'),
    emptyState: document.getElementById('empty-state'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    releaseNotesList: document.getElementById('release-notes-list'),
    
    // Modal Elements
    tweetModal: document.getElementById('tweet-modal'),
    modalTitle: document.getElementById('modal-title'),
    modalBadge: document.getElementById('modal-badge'),
    modalDate: document.getElementById('modal-date'),
    modalHtmlContent: document.getElementById('modal-html-content'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    tweetCharCount: document.getElementById('tweet-char-count'),
    tweetWarning: document.getElementById('tweet-warning'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    cancelTweetBtn: document.getElementById('cancel-tweet-btn'),
    submitTweetBtn: document.getElementById('submit-tweet-btn')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    fetchReleaseNotes(false);
});

// Setup Events
function setupEventListeners() {
    // Refresh action
    elements.refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
    elements.errorRetryBtn.addEventListener('click', () => fetchReleaseNotes(true));
    
    // Search actions
    elements.searchInput.addEventListener('input', (e) => {
        currentSearchQuery = e.target.value.trim().toLowerCase();
        toggleClearSearchButton();
        renderFilteredNotes();
    });
    
    elements.clearSearchBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        currentSearchQuery = '';
        toggleClearSearchButton();
        renderFilteredNotes();
        elements.searchInput.focus();
    });

    // Reset filters
    elements.resetFiltersBtn.addEventListener('click', resetFilters);
    
    // Filter pills selection
    elements.filterPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.pill');
        if (!pill) return;
        
        // Update active UI state
        elements.filterPills.querySelectorAll('.pill').forEach(btn => {
            btn.classList.remove('active');
            btn.setAttribute('aria-checked', 'false');
        });
        pill.classList.add('active');
        pill.setAttribute('aria-checked', 'true');
        
        currentFilter = pill.getAttribute('data-filter');
        renderFilteredNotes();
    });

    // Close Tweet Modal actions
    elements.closeModalBtn.addEventListener('click', closeTweetModal);
    elements.cancelTweetBtn.addEventListener('click', closeTweetModal);
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) {
            closeTweetModal();
        }
    });

    // Character counting in Tweet Composer
    elements.tweetTextarea.addEventListener('input', updateCharCount);
    
    // Submit Tweet (Open Twitter intent)
    elements.submitTweetBtn.addEventListener('click', submitTweet);
}

// Fetch Notes from API
async function fetchReleaseNotes(forceRefresh = false) {
    showLoadingState();
    
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            allReleaseItems = data.items;
            
            // Format Last Updated Text
            const fetchDate = new Date(data.last_fetched * 1000);
            const timeString = fetchDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            elements.lastUpdatedText.textContent = `Last updated: ${timeString}`;
            
            renderFilteredNotes();
            showContentState();
        } else {
            throw new Error(data.error || 'Failed to fetch release notes.');
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        elements.errorMessageText.textContent = error.message || 'There was an issue connecting to the release notes server.';
        showErrorState();
    }
}

// State display management
function showLoadingState() {
    elements.refreshIcon.classList.add('spinning');
    elements.refreshBtn.disabled = true;
    elements.skeletonLoader.style.display = 'block';
    elements.releaseNotesList.style.display = 'none';
    elements.errorContainer.style.display = 'none';
    elements.emptyState.style.display = 'none';
    elements.notesCountText.textContent = 'Fetching latest updates...';
}

function showContentState() {
    elements.refreshIcon.classList.remove('spinning');
    elements.refreshBtn.disabled = false;
    elements.skeletonLoader.style.display = 'none';
    elements.releaseNotesList.style.display = 'block';
}

function showErrorState() {
    elements.refreshIcon.classList.remove('spinning');
    elements.refreshBtn.disabled = false;
    elements.skeletonLoader.style.display = 'none';
    elements.releaseNotesList.style.display = 'none';
    elements.errorContainer.style.display = 'flex';
    elements.notesCountText.textContent = 'Connection failed';
}

// Toggle clear search button visibility
function toggleClearSearchButton() {
    if (currentSearchQuery.length > 0) {
        elements.clearSearchBtn.style.display = 'block';
    } else {
        elements.clearSearchBtn.style.display = 'none';
    }
}

// Reset Search & Filters
function resetFilters() {
    elements.searchInput.value = '';
    currentSearchQuery = '';
    toggleClearSearchButton();
    
    elements.filterPills.querySelectorAll('.pill').forEach(btn => {
        btn.classList.remove('active');
        btn.setAttribute('aria-checked', 'false');
    });
    const allPill = elements.filterPills.querySelector('[data-filter="all"]');
    allPill.classList.add('active');
    allPill.setAttribute('aria-checked', 'true');
    
    currentFilter = 'all';
    renderFilteredNotes();
}

// Filter and render notes
function renderFilteredNotes() {
    // 1. Apply Filters
    let filtered = allReleaseItems;
    
    // Filter by type
    if (currentFilter !== 'all') {
        filtered = filtered.filter(item => item.type.toLowerCase() === currentFilter.toLowerCase());
    }
    
    // Filter by search query
    if (currentSearchQuery.length > 0) {
        filtered = filtered.filter(item => {
            const dateMatch = item.date.toLowerCase().includes(currentSearchQuery);
            const typeMatch = item.type.toLowerCase().includes(currentSearchQuery);
            const contentMatch = item.content.toLowerCase().includes(currentSearchQuery);
            const textMatch = item.text_content.toLowerCase().includes(currentSearchQuery);
            return dateMatch || typeMatch || contentMatch || textMatch;
        });
    }
    
    // Update count display
    elements.notesCountText.textContent = `Showing ${filtered.length} of ${allReleaseItems.length} updates`;
    
    // 2. Check Empty State
    if (filtered.length === 0) {
        elements.releaseNotesList.style.display = 'none';
        elements.emptyState.style.display = 'flex';
        return;
    }
    
    elements.emptyState.style.display = 'none';
    elements.releaseNotesList.style.display = 'block';
    
    // 3. Group by Date
    const groups = {};
    filtered.forEach(item => {
        if (!groups[item.date]) {
            groups[item.date] = [];
        }
        groups[item.date].push(item);
    });
    
    // 4. Build HTML content
    elements.releaseNotesList.innerHTML = '';
    
    Object.keys(groups).forEach(date => {
        const dateGroupDiv = document.createElement('div');
        dateGroupDiv.className = 'date-group';
        
        // Date Header
        const dateHeader = document.createElement('h2');
        dateHeader.className = 'date-header';
        dateHeader.textContent = date;
        dateGroupDiv.appendChild(dateHeader);
        
        // Release Cards under this date
        groups[date].forEach(item => {
            const card = document.createElement('article');
            card.className = 'release-card';
            card.setAttribute('data-id', item.id);
            
            // Format Badge Class
            const typeClass = item.type.toLowerCase().replace(/\s+/g, '.');
            
            card.innerHTML = `
                <div class="card-header">
                    <div class="badge-row">
                        <span class="type-badge ${typeClass.split('.').join(' ')}">${item.type}</span>
                    </div>
                    ${item.link ? `
                    <a href="${item.link}" target="_blank" rel="noopener noreferrer" class="card-link" aria-label="Original Release Notes Link">
                        <svg class="card-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                    </a>
                    ` : ''}
                </div>
                <div class="card-content">
                    ${item.content}
                </div>
                <div class="card-actions">
                    <button class="btn btn-tweet" data-action="composer">
                        <svg class="x-icon" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        <span>Tweet Update</span>
                    </button>
                </div>
            `;
            
            // Add click listener to composer button
            const composerBtn = card.querySelector('[data-action="composer"]');
            composerBtn.addEventListener('click', () => openTweetModal(item));
            
            dateGroupDiv.appendChild(card);
        });
        
        elements.releaseNotesList.appendChild(dateGroupDiv);
    });
}

// Open Tweet Composer Modal
function openTweetModal(item) {
    selectedItem = item;
    
    // Set static details
    const badgeClass = item.type.toLowerCase().replace(/\s+/g, '.');
    elements.modalBadge.className = `type-badge ${badgeClass.split('.').join(' ')}`;
    elements.modalBadge.textContent = item.type;
    elements.modalDate.textContent = item.date;
    elements.modalHtmlContent.innerHTML = item.content;
    
    // Generate draft text
    const draftText = formatTweetDraft(item);
    elements.tweetTextarea.value = draftText;
    
    // Update modal display and count character
    updateCharCount();
    
    // Show Modal
    elements.tweetModal.style.display = 'flex';
    document.body.style.overflow = 'hidden'; // Lock background scroll
    elements.tweetTextarea.focus();
}

// Close Tweet Composer Modal
function closeTweetModal() {
    elements.tweetModal.style.display = 'none';
    document.body.style.overflow = ''; // Unlock background scroll
    selectedItem = null;
}

// Format the Tweet Draft text dynamically
function formatTweetDraft(item) {
    const prefix = `🚀 BigQuery ${item.type} (${item.date}):\n`;
    const suffix = `\n\n#BigQuery #GoogleCloud`;
    
    // Standard GCP release note links can be long. Twitter wraps URLs as 23 characters, 
    // but in plain textarea length counting we use the actual URL length unless we design it carefully.
    // To be perfectly safe, let's treat the URL as 23 characters for Twitter's API, but inside the
    // browser text box, we'll count the actual characters.
    const linkText = item.link ? `\nLink: ${item.link}` : '';
    
    // Calculate size constraints
    const staticTextLength = prefix.length + linkText.length + suffix.length;
    const maxBodyLength = 280 - staticTextLength;
    
    let body = item.text_content;
    
    if (body.length > maxBodyLength) {
        body = body.substring(0, maxBodyLength - 3) + '...';
    }
    
    return `${prefix}${body}${linkText}${suffix}`;
}

// Update Character count UI
function updateCharCount() {
    const text = elements.tweetTextarea.value;
    const count = text.length;
    
    elements.tweetCharCount.textContent = `${count} / 280`;
    
    // Styles based on count
    if (count > 280) {
        elements.tweetCharCount.className = 'char-count danger';
        elements.tweetWarning.style.display = 'inline';
        elements.submitTweetBtn.disabled = true;
    } else if (count >= 250) {
        elements.tweetCharCount.className = 'char-count warning';
        elements.tweetWarning.style.display = 'none';
        elements.submitTweetBtn.disabled = false;
    } else {
        elements.tweetCharCount.className = 'char-count';
        elements.tweetWarning.style.display = 'none';
        elements.submitTweetBtn.disabled = false;
    }
}

// Open Tweet on Twitter (X) Web Intent
function submitTweet() {
    const text = elements.tweetTextarea.value;
    if (text.length > 280 || text.length === 0) {
        return;
    }
    
    const encodedText = encodeURIComponent(text);
    const twitterUrl = `https://x.com/intent/tweet?text=${encodedText}`;
    
    window.open(twitterUrl, '_blank', 'noopener,noreferrer');
    closeTweetModal();
}