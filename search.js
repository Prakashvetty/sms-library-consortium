document.addEventListener('DOMContentLoaded', () => {
  // Inject Search Modal HTML into body if not already present
  if (!document.getElementById('search-modal')) {
    const modalHTML = `
      <div id="search-modal" class="search-modal-overlay">
        <div class="search-modal-container">
          <div class="search-modal-header">
            <div class="search-modal-title-area">
              <svg class="search-modal-icon" viewBox="0 0 24 24" width="24" height="24">
                <path fill="currentColor" d="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z"/>
              </svg>
              <h3>Search Consortium PDFs</h3>
            </div>
            <button id="search-modal-close" class="search-modal-close-btn" aria-label="Close search">
              <svg viewBox="0 0 24 24" width="24" height="24">
                <path fill="currentColor" d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/>
              </svg>
            </button>
          </div>
          <div class="search-modal-body">
            <div class="search-input-wrapper">
              <input type="text" id="search-modal-input" placeholder="Type to search PDF content (e.g. Liturgy, Ethics, Hermeneutics)..." autocomplete="off">
              <button id="search-modal-clear" class="search-clear-btn" style="display: none;">&times;</button>
            </div>
            <div class="search-stats" id="search-stats">Type something to search the PDF archives...</div>
            <div class="search-results-list" id="search-results-list"></div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
  }

  const searchModal = document.getElementById('search-modal');
  const modalInput = document.getElementById('search-modal-input');
  const resultsList = document.getElementById('search-results-list');
  const statsDiv = document.getElementById('search-stats');
  const closeBtn = document.getElementById('search-modal-close');
  const clearBtn = document.getElementById('search-modal-clear');

  // Open modal function
  function openSearchModal(initialQuery = '') {
    searchModal.classList.add('active');
    document.body.style.overflow = 'hidden'; // Disable background scrolling
    modalInput.value = initialQuery;
    modalInput.focus();
    performSearch(initialQuery);
    if (initialQuery) {
      clearBtn.style.display = 'block';
    } else {
      clearBtn.style.display = 'none';
    }
  }

  // Close modal function
  function closeSearchModal() {
    searchModal.classList.remove('active');
    document.body.style.overflow = ''; // Restore background scrolling
  }

  // Bind close buttons
  closeBtn.addEventListener('click', closeSearchModal);
  searchModal.addEventListener('click', (e) => {
    if (e.target === searchModal) {
      closeSearchModal();
    }
  });

  // ESC key to close
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && searchModal.classList.contains('active')) {
      closeSearchModal();
    }
  });

  // Clear search input
  clearBtn.addEventListener('click', () => {
    modalInput.value = '';
    clearBtn.style.display = 'none';
    modalInput.focus();
    performSearch('');
  });

  // Search logic
  function performSearch(query) {
    query = query.trim().toLowerCase();
    
    if (!query) {
      statsDiv.textContent = 'Type something to search the PDF archives...';
      statsDiv.className = 'search-stats';
      resultsList.innerHTML = '';
      return;
    }

    if (typeof PDF_INDEX === 'undefined') {
      statsDiv.textContent = 'Error: PDF index is not loaded.';
      statsDiv.className = 'search-stats error';
      return;
    }

    const matches = [];

    PDF_INDEX.forEach(pdf => {
      let score = 0;
      let matchLocations = [];
      
      const inTitle = pdf.title.toLowerCase().includes(query);
      const inDesc = pdf.description.toLowerCase().includes(query);
      const inContent = pdf.content.toLowerCase().includes(query);

      if (inTitle) score += 10;
      if (inDesc) score += 5;
      if (inContent) score += 2;

      if (inTitle || inDesc || inContent) {
        // Find snippets in content
        let snippet = '';
        const idx = pdf.content.toLowerCase().indexOf(query);
        if (idx !== -1) {
          const start = Math.max(0, idx - 60);
          const end = Math.min(pdf.content.length, idx + query.length + 80);
          snippet = '...' + pdf.content.substring(start, end) + '...';
        } else {
          // If match was in title/description but not in content, show start of content
          snippet = pdf.content.substring(0, 140) + '...';
        }

        matches.push({
          pdf: pdf,
          score: score,
          snippet: snippet
        });
      }
    });

    // Sort matches by relevance score
    matches.sort((a, b) => b.score - a.score);

    // Display stats
    if (matches.length === 0) {
      statsDiv.textContent = `No matches found for "${query}". Try another search term.`;
      statsDiv.className = 'search-stats no-results';
      resultsList.innerHTML = '';
    } else {
      statsDiv.textContent = `Found ${matches.length} matching PDF document(s) for "${query}":`;
      statsDiv.className = 'search-stats success';
      
      // Highlight function
      function highlightText(text, searchWord) {
        if (!searchWord) return text;
        const escapedSearch = searchWord.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(`(${escapedSearch})`, 'gi');
        return text.replace(regex, '<mark class="search-highlight">$1</mark>');
      }

      resultsList.innerHTML = matches.map(match => {
        const highlightedTitle = highlightText(match.pdf.title, query);
        const highlightedDesc = highlightText(match.pdf.description, query);
        const highlightedSnippet = highlightText(match.snippet, query);

        return `
          <div class="search-result-card">
            <div class="search-result-icon-area">
              <svg class="pdf-card-icon" viewBox="0 0 24 24" width="36" height="36">
                <path fill="#ef4444" d="M19,2H8C6.9,2 6,2.9 6,4V16C6,17.1 6.9,18 8,18H20C21.1,18 22,17.1 22,16V5L19,2M19,16H8V4H18V6H19V16M4,6H2V20C2,21.1 2.9,22 4,22H18V20H4V6M16.5,8.5C16.5,9.3 15.8,10 15,10H13.5V11.5H12V7H15C15.8,7 16.5,7.7 16.5,8.5M15,8.5V8H13.5V9H15V8.5M10.5,10.5C10.5,11.3 9.8,12 9,12H7.5V7H9C9.8,7 10.5,7.7 10.5,8.5V10.5M9,10.5V8.5H9V10.5H9.5V8.5H9V10.5H9M7.5,10.5H9V8.5H7.5V10.5M12,11.5V13H10.5V11.5H12M14,13V11.5H15.5V13H14M16.5,13V11.5H18V13H16.5M20.5,9.5C20.5,10.3 19.8,11 19,11H17.5V7H19C19.8,7 20.5,7.7 20.5,8.5V9.5M19,9.5V8H17.5V10H19V9.5Z"/>
              </svg>
            </div>
            <div class="search-result-info">
              <h4 class="search-result-title">${highlightedTitle}</h4>
              <p class="search-result-desc">${highlightedDesc}</p>
              <div class="search-result-snippet">${highlightedSnippet}</div>
            </div>
            <div class="search-result-action">
              <a href="${match.pdf.path}" target="_blank" class="search-download-btn">
                <svg viewBox="0 0 24 24" width="16" height="16" style="margin-right: 6px;">
                  <path fill="currentColor" d="M5,20H19V18H5V20M19,9H15V3H9V9H5L12,16L19,9Z"/>
                </svg>
                Open PDF
              </a>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // Monitor typing in modal search input
  modalInput.addEventListener('input', (e) => {
    const val = e.target.value;
    if (val) {
      clearBtn.style.display = 'block';
    } else {
      clearBtn.style.display = 'none';
    }
    performSearch(val);
  });

  // Bind to ALL inputs on the page that function as search bars
  // Search inputs can be typed inside, and as soon as typing begins, they open the modal
  const searchInputs = document.querySelectorAll('input[type="text"].search-bar-input, input.search-input, .search-box input');
  
  searchInputs.forEach(input => {
    // If the input is in a form, intercept submits
    const form = input.closest('form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        openSearchModal(input.value);
      });
    }

    // Direct event listener for enter key
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        openSearchModal(input.value);
      }
    });

    // Opening on input/focus to make it interactive
    input.addEventListener('input', () => {
      const val = input.value;
      input.value = ''; // Clear the input on-page to prevent clutter
      openSearchModal(val);
    });

    // If there is a search button next to the input
    const btn = input.parentElement.querySelector('button.search-btn, button[type="submit"], .search-icon-btn');
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openSearchModal(input.value);
      });
    }
  });

  // Hamburger Menu Logic (for responsive mobile view)
  const menuToggle = document.getElementById('mobile-menu-toggle');
  const navMenu = document.getElementById('nav-menu');

  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isActive = navMenu.classList.toggle('active');
      menuToggle.classList.toggle('active');
      
      if (isActive) {
        menuToggle.innerHTML = `
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        `;
      } else {
        menuToggle.innerHTML = `
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 6H20M4 12H20M4 18H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        `;
      }
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!navMenu.contains(e.target) && e.target !== menuToggle) {
        if (navMenu.classList.contains('active')) {
          navMenu.classList.remove('active');
          menuToggle.classList.remove('active');
          menuToggle.innerHTML = `
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M4 6H20M4 12H20M4 18H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          `;
        }
      }
    });

    // Close menu when clicking a link
    navMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('active');
        menuToggle.classList.remove('active');
        menuToggle.innerHTML = `
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 6H20M4 12H20M4 18H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        `;
      });
    });
  }
});
