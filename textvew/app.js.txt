// Global JavaScript functionality for YouTube Playlist Viewer

document.addEventListener('DOMContentLoaded', function() {
    // Initialize tooltips if Bootstrap is available
    if (typeof bootstrap !== 'undefined') {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        const tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }

    // Auto-dismiss alerts after 5 seconds
    const alerts = document.querySelectorAll('.alert:not(.alert-permanent)');
    alerts.forEach(function(alert) {
        setTimeout(function() {
            const bsAlert = new bootstrap.Alert(alert);
            bsAlert.close();
        }, 5000);
    });

    // Enhanced form validation for playlist input
    const playlistForm = document.querySelector('form[action*="search_playlist"]');
    if (playlistForm) {
        const playlistInput = playlistForm.querySelector('input[name="playlist_id"]');
        
        if (playlistInput) {
            // Real-time validation feedback
            playlistInput.addEventListener('input', function() {
                validatePlaylistInput(this);
            });

            // Form submission validation
            playlistForm.addEventListener('submit', function(e) {
                if (!validatePlaylistInput(playlistInput)) {
                    e.preventDefault();
                    playlistInput.focus();
                }
            });
        }
    }

    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Copy playlist ID functionality
    const copyButtons = document.querySelectorAll('.copy-playlist-id');
    copyButtons.forEach(button => {
        button.addEventListener('click', function() {
            const playlistId = this.dataset.playlistId;
            copyToClipboard(playlistId);
            showToast('Playlist ID copied to clipboard!', 'success');
        });
    });
});

/**
 * Validate playlist input (URL or ID)
 * @param {HTMLInputElement} input - The playlist input element
 * @returns {boolean} - Whether the input is valid
 */
function validatePlaylistInput(input) {
    const value = input.value.trim();
    let isValid = false;
    let message = '';

    if (!value) {
        message = 'Please enter a playlist ID or URL';
    } else if (isValidPlaylistId(value)) {
        isValid = true;
        message = 'Valid playlist ID';
    } else if (isValidPlaylistUrl(value)) {
        isValid = true;
        message = 'Valid playlist URL';
    } else {
        message = 'Invalid playlist ID or URL format';
    }

    // Update UI feedback
    updateInputFeedback(input, isValid, message);
    
    return isValid;
}

/**
 * Check if string is a valid playlist ID
 * @param {string} str - String to validate
 * @returns {boolean}
 */
function isValidPlaylistId(str) {
    return /^PL[a-zA-Z0-9_-]+$/.test(str);
}

/**
 * Check if string is a valid playlist URL
 * @param {string} str - String to validate
 * @returns {boolean}
 */
function isValidPlaylistUrl(str) {
    try {
        const url = new URL(str);
        return (url.hostname.includes('youtube.com') || url.hostname.includes('youtu.be')) &&
               (url.searchParams.has('list') || url.pathname.includes('/playlist'));
    } catch {
        return false;
    }
}

/**
 * Update input validation feedback
 * @param {HTMLInputElement} input - Input element
 * @param {boolean} isValid - Whether input is valid
 * @param {string} message - Feedback message
 */
function updateInputFeedback(input, isValid, message) {
    // Remove existing classes
    input.classList.remove('is-valid', 'is-invalid');
    
    // Remove existing feedback
    const existingFeedback = input.parentNode.querySelector('.valid-feedback, .invalid-feedback');
    if (existingFeedback) {
        existingFeedback.remove();
    }

    if (input.value.trim()) {
        // Add appropriate class
        input.classList.add(isValid ? 'is-valid' : 'is-invalid');
        
        // Add feedback message
        const feedback = document.createElement('div');
        feedback.className = isValid ? 'valid-feedback' : 'invalid-feedback';
        feedback.textContent = message;
        
        // Insert after input group or input
        const insertAfter = input.closest('.input-group') || input;
        insertAfter.parentNode.insertBefore(feedback, insertAfter.nextSibling);
    }
}

/**
 * Copy text to clipboard
 * @param {string} text - Text to copy
 */
function copyToClipboard(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).catch(err => {
            console.error('Failed to copy text: ', err);
            fallbackCopyTextToClipboard(text);
        });
    } else {
        fallbackCopyTextToClipboard(text);
    }
}

/**
 * Fallback copy method for older browsers
 * @param {string} text - Text to copy
 */
function fallbackCopyTextToClipboard(text) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-999999px";
    textArea.style.top = "-999999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        document.execCommand('copy');
    } catch (err) {
        console.error('Fallback: Could not copy text: ', err);
    }
    
    document.body.removeChild(textArea);
}

/**
 * Show toast notification
 * @param {string} message - Toast message
 * @param {string} type - Toast type (success, error, warning, info)
 */
function showToast(message, type = 'info') {
    // Create toast container if it doesn't exist
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
        toastContainer.style.zIndex = '1080';
        document.body.appendChild(toastContainer);
    }

    // Create toast element
    const toastId = 'toast-' + Date.now();
    const toastHtml = `
        <div id="${toastId}" class="toast" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="toast-header">
                <i class="fas fa-${getToastIcon(type)} me-2 text-${type}"></i>
                <strong class="me-auto">Notification</strong>
                <button type="button" class="btn-close" data-bs-dismiss="toast"></button>
            </div>
            <div class="toast-body">
                ${message}
            </div>
        </div>
    `;

    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    
    // Show toast
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement);
    toast.show();

    // Remove from DOM after hiding
    toastElement.addEventListener('hidden.bs.toast', function() {
        this.remove();
    });
}

/**
 * Get appropriate icon for toast type
 * @param {string} type - Toast type
 * @returns {string} - Font Awesome icon name
 */
function getToastIcon(type) {
    const icons = {
        'success': 'check-circle',
        'error': 'exclamation-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return icons[type] || icons['info'];
}

/**
 * Format duration from ISO 8601 format (PT4M13S) to readable format (4:13)
 * @param {string} duration - ISO 8601 duration string
 * @returns {string} - Formatted duration
 */
function formatDuration(duration) {
    if (!duration) return '';
    
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return duration;
    
    const hours = parseInt(match[1]) || 0;
    const minutes = parseInt(match[2]) || 0;
    const seconds = parseInt(match[3]) || 0;
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
}

/**
 * Debounce function to limit rapid function calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} - Debounced function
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

// Export functions for use in other scripts
window.YouTubePlaylistViewer = {
    validatePlaylistInput,
    isValidPlaylistId,
    isValidPlaylistUrl,
    copyToClipboard,
    showToast,
    formatDuration,
    debounce
};
