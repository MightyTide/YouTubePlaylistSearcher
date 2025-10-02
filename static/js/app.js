// Global JavaScript functionality for YouTube Playlist Viewer

document.addEventListener('DOMContentLoaded', function() {

    // --- НАЧАЛО: Логика сохранения API-ключа в браузере ---

    const apiKeyInput = document.getElementById('api_key');
    const playlistForm = document.querySelector('form[action*="search_playlist"]');
    const clearApiKeyButton = document.getElementById('clearApiKey'); // Для опциональной кнопки очистки

    // 1. При загрузке страницы: проверяем, есть ли сохраненный ключ, и вставляем его в поле
    if (apiKeyInput && localStorage.getItem('user_api_key')) {
        apiKeyInput.value = localStorage.getItem('user_api_key');
    }

    // 2. При отправке формы: сохраняем ключ из поля в локальное хранилище
    if (playlistForm && apiKeyInput) {
        playlistForm.addEventListener('submit', function() {
            const apiKeyToSave = apiKeyInput.value.trim();
            if (apiKeyToSave) {
                // Сохраняем ключ, чтобы он был доступен при следующем визите
                localStorage.setItem('user_api_key', apiKeyToSave);
            }
        });
    }
    
    // 3. (Опционально) При нажатии на кнопку "очистить": удаляем ключ
    if (clearApiKeyButton && apiKeyInput) {
        clearApiKeyButton.addEventListener('click', function() {
            if (confirm('Вы уверены, что хотите удалить сохраненный API ключ из этого браузера?')) {
                localStorage.removeItem('user_api_key');
                apiKeyInput.value = '';
                // Можно использовать вашу функцию showToast, если она доступна глобально
                // showToast('Сохраненный ключ удален.', 'info'); 
                alert('Ключ удален.');
            }
        });
    }

    // --- КОНЕЦ: Логика сохранения API-ключа ---


    // --- СТАРАЯ ФУНКЦИОНАЛЬНОСТЬ (ОСТАЕТСЯ) ---

    // Initialize tooltips if Bootstrap is available
    if (typeof bootstrap !== 'undefined') {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }

    // Auto-dismiss alerts after 5 seconds
    const alerts = document.querySelectorAll('.alert:not(.alert-permanent)');
    alerts.forEach(function(alert) {
        setTimeout(function() {
            if (alert) {
                const bsAlert = new bootstrap.Alert(alert);
                bsAlert.close();
            }
        }, 5000);
    });

    // Enhanced form validation for playlist input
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
        message = 'Пожалуйста, введите ID плейлиста или URL';
    } else if (isValidPlaylistId(value)) {
        isValid = true;
        message = 'Корректный ID плейлиста';
    } else if (isValidPlaylistUrl(value)) {
        isValid = true;
        message = 'Корректный URL плейлиста';
    } else {
        message = 'Неверный формат ID или URL плейлиста';
    }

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
    input.classList.remove('is-valid', 'is-invalid');
    
    const existingFeedback = input.parentNode.querySelector('.valid-feedback, .invalid-feedback');
    if (existingFeedback) {
        existingFeedback.remove();
    }

    if (input.value.trim()) {
        input.classList.add(isValid ? 'is-valid' : 'is-invalid');
        
        const feedback = document.createElement('div');
        feedback.className = isValid ? 'valid-feedback' : 'invalid-feedback';
        feedback.textContent = message;
        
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
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
        toastContainer.style.zIndex = '1080';
        document.body.appendChild(toastContainer);
    }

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
    
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement);
    toast.show();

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