// ====== ENHANCED API CONFIGURATION ======
const TMDB_API_KEY = 'b6ecb5fa96d76a62587559063474abb2';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';

// Free Movie APIs with filters for released content only
const FREE_MOVIE_APIS = {
  trending: `${TMDB_BASE_URL}/trending/all/week?api_key=${TMDB_API_KEY}`,
  popularMovies: `${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}`,
  popularTV: `${TMDB_BASE_URL}/tv/popular?api_key=${TMDB_API_KEY}`,
  latestMovies: `${TMDB_BASE_URL}/movie/now_playing?api_key=${TMDB_API_KEY}`,
  latestSeries: `${TMDB_BASE_URL}/tv/on_the_air?api_key=${TMDB_API_KEY}`,
  hindiMovies: `${TMDB_BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&with_original_language=hi&sort_by=popularity.desc`
};

// Enhanced state management
const state = {
  currentTab: 'home',
  homeLoaded: false,
  movies: { items: [], currentPage: 1, totalPages: 1 },
  tv: { items: [], currentPage: 1, totalPages: 1 },
  searchResults: { items: [], currentPage: 1, totalPages: 1, query: '' },
  isSearching: false,
  searchSuggestions: [],
  searchTimeout: null,
  mobileSearchSuggestions: []
};

// Initialize the app
function init() {
  setupEventListeners();
  loadInitialData();
  setupDesktopNavigation();
  setupMobileNavigation();
}

// Setup desktop navigation tabs
function setupDesktopNavigation() {
  const navTabs = document.querySelectorAll('.nav-tab');
  const contentSections = document.querySelectorAll('.content-section');
  
  navTabs.forEach(button => {
    button.addEventListener('click', () => {
      const tabName = button.dataset.tab;
      
      // Don't do anything if already active
      if (button.classList.contains('active')) return;
      
      // Update active tab
      navTabs.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      
      // Show/hide content sections
      contentSections.forEach(section => {
        if (section.id === tabName) {
          section.classList.add('active');
          section.style.opacity = '0';
          section.style.transform = 'translateY(10px)';
          
          setTimeout(() => {
            section.style.opacity = '1';
            section.style.transform = 'translateY(0)';
            section.style.transition = 'all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1)';
          }, 50);
        } else {
          section.classList.remove('active');
        }
      });
      
      // Load data for the tab if not already loaded
      state.currentTab = tabName;
      if (tabName === 'home') {
        if (!state.homeLoaded) {
          loadHomepageData();
          state.homeLoaded = true;
        }
      } else if (tabName === 'movies') {
        loadMovies(1);
      } else if (tabName === 'tv') {
        loadSeries(1);
      }
      
      // Hide search results
      hideSearchResults();
    });
  });
}

// Setup mobile navigation
function setupMobileNavigation() {
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
  const mobileNav = document.getElementById('mobileNav');
  const hamburgerMenu = document.getElementById('hamburgerMenu');
  const closeMobileNav = document.getElementById('closeMobileNav');
  
  if (hamburgerMenu && mobileNav) {
    hamburgerMenu.addEventListener('click', () => {
      mobileNav.classList.add('active');
      document.body.style.overflow = 'hidden';
    });
  }
  
  if (closeMobileNav) {
    closeMobileNav.addEventListener('click', () => {
      mobileNav.classList.remove('active');
      document.body.style.overflow = '';
      hideMobileSearchSuggestions();
    });
  }
  
  mobileNavLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tabName = link.getAttribute('data-tab');
      
      // Update active link
      mobileNavLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      
      // Update desktop nav if visible
      const desktopTab = document.querySelector(`.nav-tab[data-tab="${tabName}"]`);
      if (desktopTab) {
        document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
        desktopTab.classList.add('active');
      }
      
      // Switch to the tab
      switchTab(tabName);
      
      // Close mobile menu
      mobileNav.classList.remove('active');
      document.body.style.overflow = '';
      hideMobileSearchSuggestions();
    });
  });
  
  // Mobile search form
  const mobileSearchForm = document.getElementById('mobileSearchForm');
  const mobileSearchInput = document.getElementById('mobileSearchInput');
  
  if (mobileSearchForm) {
    mobileSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = mobileSearchInput.value.trim();
      if (query) {
        searchContent(query, true);
        mobileNav.classList.remove('active');
        document.body.style.overflow = '';
        hideMobileSearchSuggestions();
      }
    });
  }
  
  if (mobileSearchInput) {
    mobileSearchInput.addEventListener('input', (e) => {
      const query = e.target.value.trim();
      if (query) {
        handleMobileSearchInput(query);
      } else {
        hideMobileSearchSuggestions();
      }
    });
    
    mobileSearchInput.addEventListener('blur', () => {
      setTimeout(() => {
        hideMobileSearchSuggestions();
      }, 200);
    });
  }
}

// Switch tab function
function switchTab(tabName) {
  const contentSections = document.querySelectorAll('.content-section');
  
  // Show/hide content sections
  contentSections.forEach(section => {
    if (section.id === tabName) {
      section.classList.add('active');
      section.style.opacity = '0';
      section.style.transform = 'translateY(10px)';
      
      setTimeout(() => {
        section.style.opacity = '1';
        section.style.transform = 'translateY(0)';
        section.style.transition = 'all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1)';
      }, 50);
    } else {
      section.classList.remove('active');
    }
  });
  
  // Load data for the tab if not already loaded
  state.currentTab = tabName;
  if (tabName === 'home') {
    if (!state.homeLoaded) {
      loadHomepageData();
      state.homeLoaded = true;
    }
  } else if (tabName === 'movies') {
    loadMovies(1);
  } else if (tabName === 'tv') {
    loadSeries(1);
  }
  
  // Hide search results
  hideSearchResults();
}

// Load initial data
async function loadInitialData() {
  try {
    document.getElementById('loading').style.display = 'block';
    await loadHomepageData();
    document.getElementById('loading').style.display = 'none';
    
  } catch (error) {
    console.error('Error loading initial data:', error);
    showError(error);
  }
}

// Load homepage data with all sections
async function loadHomepageData() {
  try {
    console.log('Loading homepage data...');
    
    // Show loading skeletons first
    showLoadingSkeletons();
    
    // Load all sections with 10 items each
    await Promise.all([
      loadSection('latest-movies-grid', FREE_MOVIE_APIS.latestMovies, 'movie', true, 10),
      loadSection('latest-series-grid', FREE_MOVIE_APIS.latestSeries, 'tv', true, 10),
      loadSection('popular-movies-grid', FREE_MOVIE_APIS.popularMovies, 'movie', true, 10),
      loadSection('popular-series-grid', FREE_MOVIE_APIS.popularTV, 'tv', true, 10),
      loadSection('hindi-movies-grid', FREE_MOVIE_APIS.hindiMovies, 'movie', true, 10)
    ]);
    
    console.log('Homepage data loaded successfully!');
    
    // Setup view all buttons
    setupViewAllButtons();
    
  } catch (error) {
    console.error('Error loading homepage data:', error);
    showError('Failed to load content. Please try again later.');
  }
}

// Setup view all buttons
function setupViewAllButtons() {
  const viewAllButtons = document.querySelectorAll('.view-all-btn');
  
  viewAllButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault();
      const category = button.getAttribute('data-category');
      
      if (category === 'movie') {
        // Switch to movies tab
        const moviesTab = document.querySelector('.nav-tab[data-tab="movies"]') || 
                         document.querySelector('.mobile-nav-link[data-tab="movies"]');
        if (moviesTab) {
          moviesTab.click();
        } else {
          switchTab('movies');
        }
      } else if (category === 'tv') {
        // Switch to tv tab
        const tvTab = document.querySelector('.nav-tab[data-tab="tv"]') || 
                     document.querySelector('.mobile-nav-link[data-tab="tv"]');
        if (tvTab) {
          tvTab.click();
        } else {
          switchTab('tv');
        }
      }
    });
  });
}

// Show loading skeletons
function showLoadingSkeletons() {
  const gridIds = [
    'latest-movies-grid',
    'latest-series-grid', 
    'popular-movies-grid',
    'popular-series-grid',
    'hindi-movies-grid'
  ];
  
  gridIds.forEach(gridId => {
    const grid = document.getElementById(gridId);
    if (grid) {
      grid.innerHTML = '';
      for (let i = 0; i < 10; i++) {
        const skeletonCard = document.createElement('div');
        skeletonCard.className = 'card skeleton-card';
        skeletonCard.innerHTML = `
          <div class="poster-wrap skeleton skeleton-poster"></div>
          <div class="meta">
            <div class="title skeleton skeleton-title"></div>
            <div class="release-date skeleton skeleton-year"></div>
          </div>
        `;
        grid.appendChild(skeletonCard);
      }
    }
  });
}

// Load individual section with released content filter
async function loadSection(gridId, apiUrl, mediaType, filterReleased = false, limit = 10) {
  try {
    console.log(`Loading section: ${gridId}`);
    
    const response = await fetch(apiUrl);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    let items = data.results ? data.results : [];
    
    // Filter out unreleased content and items without poster
    if (filterReleased) {
      items = items.filter(item => {
        // Check if poster exists
        if (!item.poster_path) return false;
        
        if (mediaType === 'movie') {
          // For movies, check if release date is in the past
          const releaseDate = item.release_date;
          if (!releaseDate) return false;
          return new Date(releaseDate) <= new Date();
        } else {
          // For TV shows, check if first air date is in the past
          const firstAirDate = item.first_air_date;
          if (!firstAirDate) return false;
          return new Date(firstAirDate) <= new Date();
        }
      });
    }
    
    // Take only first 'limit' items
    items = items.slice(0, limit);
    
    console.log(`Loaded ${items.length} items for ${gridId}`);
    
    // Add media_type to items
    const itemsWithType = items.map(item => ({
      ...item,
      media_type: mediaType
    }));
    
    renderSection(gridId, itemsWithType);
    
  } catch (error) {
    console.error(`Error loading ${gridId}:`, error);
    // Show error in the grid
    const grid = document.getElementById(gridId);
    if (grid) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px;">
          <h3>Failed to load content</h3>
          <p>Please try again later</p>
        </div>
      `;
    }
  }
}

// Render section with data
function renderSection(gridId, items) {
  const grid = document.getElementById(gridId);
  if (!grid) {
    console.error(`Grid element not found: ${gridId}`);
    return;
  }
  
  // Clear existing content
  grid.innerHTML = '';

  if (!items || items.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px;">
        <h3>No content available</h3>
        <p>Try refreshing the page</p>
      </div>
    `;
    return;
  }

  items.forEach((item, index) => {
    const card = createCard(item, index);
    grid.appendChild(card);
  });
}

// Create optimized card with different text for Movie/Series
function createCard(item, index = 0) {
  const isMovie = item.media_type === 'movie' || item.title;
  const title = isMovie ? item.title : item.name;
  const releaseDate = isMovie ? item.release_date : item.first_air_date;
  const year = releaseDate ? new Date(releaseDate).getFullYear() : 'TBA';
  const mediaTypeText = isMovie ? 'Movie' : 'Series';
  const mediaTypeClass = isMovie ? 'movie' : 'series';
  const posterPath = item.poster_path ? 
    `${TMDB_IMAGE_BASE_URL}${item.poster_path}` : 
    'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjQ1MCIgdmlld0JveD0iMCAwIDMwMCA0NTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIzMDAiIGhlaWdodD0iNDUwIiBmaWxsPSIjMjIyIi8+Cjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0iY2VudHJhbCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2ZmZiIgZm9udC1zaXplPSIxNCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIj5ObyBJbWFnZTwvdGV4dD4KPC9zdmc+';

  const card = document.createElement('div');
  card.className = 'card fade-in';
  card.style.animationDelay = `${index * 0.03}s`;
  card.setAttribute('data-id', item.id);
  card.setAttribute('data-type', isMovie ? 'movie' : 'tv');
  
  card.innerHTML = `
    <div class="poster-wrap">
      <img 
        class="poster" 
        src="${posterPath}" 
        alt="${title}"
        loading="lazy"
        width="300"
        height="450"
        onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjQ1MCIgdmlld0JveD0iMCAwIDMwMCA0NTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIzMDAiIGhlaWdodD0iNDUwIiBmaWxsPSIjMjIyIi8+Cjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0iY2VudHJhbCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2ZmZiIgZm9udC1zaXplPSIxNCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIj5ObyBJbWFnZTwvdGV4dD4KPC9zdmc+'"
      >
      <div class="badge media-type ${mediaTypeClass}">${mediaTypeText}</div>
      <div class="play-icon">
        <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
          <circle cx="30" cy="30" r="30" fill="rgba(0,0,0,0.7)"/>
          <path d="M25 20L40 30L25 40V20Z" fill="white"/>
        </svg>
      </div>
    </div>
    <div class="meta">
      <h3 class="title">${title}</h3>
      <p class="release-date">${year}</p>
    </div>
  `;
  
  card.addEventListener('click', () => {
    showDetailsPage(item);
  });
  
  return card;
}

// Show details page
function showDetailsPage(item) {
  const isMovie = item.media_type === 'movie' || item.title;
  const params = new URLSearchParams();
  params.append('id', item.id);
  params.append('type', isMovie ? 'movie' : 'tv');
  
  window.location.href = `watch.html?${params.toString()}`;
}

// Load movies for movies tab with pagination
async function loadMovies(page = 1) {
  const grid = document.getElementById('movies-grid');
  const pagination = document.getElementById('movies-pagination');
  
  if (!grid) return;
  
  grid.innerHTML = '<div class="loading"><div class="loading-spinner"></div><p>Loading movies...</p></div>';
  
  try {
    const response = await fetch(`${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}&page=${page}`);
    const data = await response.json();
    
    if (data.results) {
      // Filter out movies without poster and unreleased
      const releasedMovies = data.results.filter(movie => {
        if (!movie.poster_path) return false;
        const releaseDate = movie.release_date;
        if (!releaseDate) return false;
        return new Date(releaseDate) <= new Date();
      });
      
      const items = releasedMovies.map(item => ({ ...item, media_type: 'movie' }));
      renderMoviesGrid(items);
      state.movies.currentPage = page;
      state.movies.totalPages = Math.min(data.total_pages, 100); // Limit to 100 pages
      
      // Create pagination
      createPagination('movies-pagination', state.movies.currentPage, state.movies.totalPages, loadMovies);
    }
  } catch (error) {
    console.error('Error loading movies:', error);
    grid.innerHTML = '<div class="error">Failed to load movies. Please try again.</div>';
  }
}

// Load series for series tab with pagination
async function loadSeries(page = 1) {
  const grid = document.getElementById('series-grid');
  const pagination = document.getElementById('series-pagination');
  
  if (!grid) return;
  
  grid.innerHTML = '<div class="loading"><div class="loading-spinner"></div><p>Loading series...</p></div>';
  
  try {
    const response = await fetch(`${TMDB_BASE_URL}/tv/popular?api_key=${TMDB_API_KEY}&page=${page}`);
    const data = await response.json();
    
    if (data.results) {
      // Filter out series without poster and unreleased
      const releasedSeries = data.results.filter(series => {
        if (!series.poster_path) return false;
        const firstAirDate = series.first_air_date;
        if (!firstAirDate) return false;
        return new Date(firstAirDate) <= new Date();
      });
      
      const items = releasedSeries.map(item => ({ ...item, media_type: 'tv' }));
      renderSeriesGrid(items);
      state.tv.currentPage = page;
      state.tv.totalPages = Math.min(data.total_pages, 100); // Limit to 100 pages
      
      // Create pagination
      createPagination('series-pagination', state.tv.currentPage, state.tv.totalPages, loadSeries);
    }
  } catch (error) {
    console.error('Error loading series:', error);
    grid.innerHTML = '<div class="error">Failed to load series. Please try again.</div>';
  }
}

// Create pagination component
function createPagination(containerId, currentPage, totalPages, onPageChange) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  container.innerHTML = '';
  
  if (totalPages <= 1) return;
  
  const pagination = document.createElement('div');
  pagination.className = 'pagination';
  
  // Previous button
  const prevButton = document.createElement('button');
  prevButton.innerHTML = '‹';
  prevButton.disabled = currentPage === 1;
  prevButton.addEventListener('click', () => {
    if (currentPage > 1) onPageChange(currentPage - 1);
  });
  pagination.appendChild(prevButton);
  
  // Page numbers
  const startPage = Math.max(1, currentPage - 2);
  const endPage = Math.min(totalPages, currentPage + 2);
  
  if (startPage > 1) {
    const firstButton = document.createElement('button');
    firstButton.textContent = '1';
    firstButton.addEventListener('click', () => onPageChange(1));
    pagination.appendChild(firstButton);
    
    if (startPage > 2) {
      const dots = document.createElement('span');
      dots.className = 'pagination-dots';
      dots.textContent = '...';
      pagination.appendChild(dots);
    }
  }
  
  for (let i = startPage; i <= endPage; i++) {
    const pageButton = document.createElement('button');
    pageButton.textContent = i;
    pageButton.className = i === currentPage ? 'active' : '';
    pageButton.addEventListener('click', () => onPageChange(i));
    pagination.appendChild(pageButton);
  }
  
  if (endPage < totalPages) {
    if (endPage < totalPages - 1) {
      const dots = document.createElement('span');
      dots.className = 'pagination-dots';
      dots.textContent = '...';
      pagination.appendChild(dots);
    }
    
    const lastButton = document.createElement('button');
    lastButton.textContent = totalPages;
    lastButton.addEventListener('click', () => onPageChange(totalPages));
    pagination.appendChild(lastButton);
  }
  
  // Next button
  const nextButton = document.createElement('button');
  nextButton.innerHTML = '›';
  nextButton.disabled = currentPage === totalPages;
  nextButton.addEventListener('click', () => {
    if (currentPage < totalPages) onPageChange(currentPage + 1);
  });
  pagination.appendChild(nextButton);
  
  container.appendChild(pagination);
}

// Render movies grid
function renderMoviesGrid(items) {
  const grid = document.getElementById('movies-grid');
  if (!grid) return;
  
  grid.innerHTML = '';
  
  if (!items || items.length === 0) {
    grid.innerHTML = '<div class="error">No movies found.</div>';
    return;
  }
  
  items.forEach(movie => {
    const card = createCard(movie);
    grid.appendChild(card);
  });
}

// Render series grid
function renderSeriesGrid(items) {
  const grid = document.getElementById('series-grid');
  if (!grid) return;
  
  grid.innerHTML = '';
  
  if (!items || items.length === 0) {
    grid.innerHTML = '<div class="error">No series found.</div>';
    return;
  }
  
  items.forEach(series => {
    const card = createCard(series);
    grid.appendChild(card);
  });
}

// Search functionality
async function searchContent(query, showResults = true) {
  if (!query.trim()) {
    state.isSearching = false;
    hideSearchResults();
    hideMobileSearchSuggestions();
    return;
  }
  
  try {
    state.isSearching = true;
    state.searchResults.query = query;
    
    if (showResults) {
      showSearchResults();
      
      const searchGrid = document.getElementById('searchResultsGrid');
      if (searchGrid) {
        searchGrid.innerHTML = `
          <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px;">
            <div class="loading">Searching for "${query}"...</div>
          </div>
        `;
      }
    }
    
    // Search movies and TV shows
    const [movieResponse, tvResponse] = await Promise.all([
      fetch(`${TMDB_BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}`),
      fetch(`${TMDB_BASE_URL}/search/tv?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}`)
    ]);
    
    const movieData = await movieResponse.json();
    const tvData = await tvResponse.json();
    
    // Combine results and filter unreleased content and items without poster
    const allResults = [
      ...(movieData.results || []).filter(movie => {
        if (!movie.poster_path) return false;
        const releaseDate = movie.release_date;
        return releaseDate && new Date(releaseDate) <= new Date();
      }).map(item => ({ ...item, media_type: 'movie' })),
      ...(tvData.results || []).filter(series => {
        if (!series.poster_path) return false;
        const firstAirDate = series.first_air_date;
        return firstAirDate && new Date(firstAirDate) <= new Date();
      }).map(item => ({ ...item, media_type: 'tv' }))
    ];
    
    // Update search results
    state.searchResults.items = allResults;
    
    if (showResults) {
      renderSearchResults();
    } else {
      state.searchSuggestions = allResults.slice(0, 8);
      renderSearchSuggestions();
    }
    
  } catch (error) {
    console.error('Error searching content:', error);
    if (showResults) {
      showError(error);
    }
  }
}

// Mobile search input handler
async function handleMobileSearchInput(query) {
  if (!query.trim()) {
    hideMobileSearchSuggestions();
    return;
  }
  
  if (state.searchTimeout) {
    clearTimeout(state.searchTimeout);
  }
  
  showMobileSearchSuggestionsLoading();
  
  state.searchTimeout = setTimeout(async () => {
    try {
      // Search movies and TV shows
      const [movieResponse, tvResponse] = await Promise.all([
        fetch(`${TMDB_BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}`),
        fetch(`${TMDB_BASE_URL}/search/tv?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}`)
      ]);
      
      const movieData = await movieResponse.json();
      const tvData = await tvResponse.json();
      
      // Combine results and filter
      const allResults = [
        ...(movieData.results || []).filter(movie => {
          if (!movie.poster_path) return false;
          const releaseDate = movie.release_date;
          return releaseDate && new Date(releaseDate) <= new Date();
        }).map(item => ({ ...item, media_type: 'movie' })),
        ...(tvData.results || []).filter(series => {
          if (!series.poster_path) return false;
          const firstAirDate = series.first_air_date;
          return firstAirDate && new Date(firstAirDate) <= new Date();
        }).map(item => ({ ...item, media_type: 'tv' }))
      ];
      
      state.mobileSearchSuggestions = allResults.slice(0, 8);
      renderMobileSearchSuggestions();
      
    } catch (error) {
      console.error('Error searching content:', error);
      hideMobileSearchSuggestions();
    }
  }, 300);
}

// Show search results section
function showSearchResults() {
  document.querySelectorAll('.content-section').forEach(section => {
    section.classList.remove('active');
  });
  
  const searchSection = document.getElementById('searchResultsSection');
  searchSection.classList.add('active');
  
  const resultsTitle = document.getElementById('searchResultsTitle');
  resultsTitle.textContent = `Search Results for "${state.searchResults.query}"`;
}

// Hide search results
function hideSearchResults() {
  const searchSection = document.getElementById('searchResultsSection');
  searchSection.classList.remove('active');
  
  const currentSection = document.getElementById(state.currentTab);
  if (currentSection) {
    currentSection.classList.add('active');
  }
}

// Render search results
function renderSearchResults() {
  const container = document.getElementById('searchResultsGrid');
  if (!container) return;
  
  container.innerHTML = '';
  
  const items = state.searchResults.items;
  
  if (items.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px;">
        <h3>No results found for "${state.searchResults.query}"</h3>
        <p>Try different keywords or check your spelling</p>
      </div>
    `;
    return;
  }
  
  items.forEach((item, index) => {
    const card = createCard(item, index);
    container.appendChild(card);
  });
}

// Search suggestions functionality
async function handleSearchInput(query) {
  if (!query.trim()) {
    hideSearchSuggestions();
    return;
  }
  
  if (state.searchTimeout) {
    clearTimeout(state.searchTimeout);
  }
  
  showSearchSuggestionsLoading();
  
  state.searchTimeout = setTimeout(async () => {
    await searchContent(query, false);
  }, 300);
}

// Show search suggestions
function showSearchSuggestions() {
  const suggestions = document.getElementById('searchSuggestions');
  if (suggestions) {
    suggestions.classList.add('active');
  }
}

// Hide search suggestions
function hideSearchSuggestions() {
  const suggestions = document.getElementById('searchSuggestions');
  if (suggestions) {
    suggestions.classList.remove('active');
  }
}

// Show mobile search suggestions
function showMobileSearchSuggestions() {
  const suggestions = document.getElementById('mobileSearchSuggestions');
  if (suggestions) {
    suggestions.classList.add('active');
  }
}

// Hide mobile search suggestions
function hideMobileSearchSuggestions() {
  const suggestions = document.getElementById('mobileSearchSuggestions');
  if (suggestions) {
    suggestions.classList.remove('active');
  }
}

// Show loading state for suggestions
function showSearchSuggestionsLoading() {
  const suggestionsList = document.getElementById('suggestionsList');
  if (suggestionsList) {
    suggestionsList.innerHTML = `
      <div class="suggestion-loading">
        <div class="loading-spinner" style="width: 20px; height: 20px; margin: 0 auto 0.5rem;"></div>
        <p>Searching...</p>
      </div>
    `;
    showSearchSuggestions();
  }
}

// Show loading state for mobile suggestions
function showMobileSearchSuggestionsLoading() {
  const suggestionsList = document.getElementById('mobileSuggestionsList');
  if (suggestionsList) {
    suggestionsList.innerHTML = `
      <div class="suggestion-loading">
        <div class="loading-spinner" style="width: 20px; height: 20px; margin: 0 auto 0.5rem;"></div>
        <p>Searching...</p>
      </div>
    `;
    showMobileSearchSuggestions();
  }
}

// Render search suggestions
function renderSearchSuggestions() {
  const suggestionsList = document.getElementById('suggestionsList');
  const tpl = document.getElementById('suggestionTemplate');
  
  if (!suggestionsList || !tpl) return;
  
  suggestionsList.innerHTML = '';
  
  const items = state.searchSuggestions;
  
  if (items.length === 0) {
    suggestionsList.innerHTML = `
      <div class="suggestion-empty">
        <p>No results found</p>
      </div>
    `;
    return;
  }
  
  items.forEach(item => {
    const node = tpl.content.firstElementChild.cloneNode(true);
    const img = node.querySelector('.suggestion-poster img');
    const title = node.querySelector('.suggestion-title');
    const year = node.querySelector('.suggestion-year');
    const type = node.querySelector('.suggestion-type');
    
    // Set poster image
    if (item.poster_path) {
      img.src = `${TMDB_IMAGE_BASE_URL}${item.poster_path}`;
    } else {
      img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA0MCA2MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjYwIiBmaWxsPSIjMjIyIi8+Cjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0iY2VudHJhbCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2ZmZiIgZm9udC1zaXplPSIxMCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIj5ObyBJbWFnZTwvdGV4dD4KPC9zdmc+';
    }
    
    img.alt = item.title || item.name;
    
    // Set title
    title.textContent = item.title || item.name;
    
    // Set year
    const releaseDate = item.release_date || item.first_air_date;
    year.textContent = releaseDate ? new Date(releaseDate).getFullYear() : '';
    
    // Set type
    type.textContent = item.media_type === 'movie' ? 'Movie' : 'TV Show';
    
    // Add click event
    node.addEventListener('click', () => {
      const searchInput = document.getElementById('headerSearchInput');
      if (searchInput) {
        searchInput.value = item.title || item.name;
        searchContent(item.title || item.name, true);
        hideSearchSuggestions();
      }
    });
    
    suggestionsList.appendChild(node);
  });
  
  showSearchSuggestions();
}

// Render mobile search suggestions
function renderMobileSearchSuggestions() {
  const suggestionsList = document.getElementById('mobileSuggestionsList');
  const tpl = document.getElementById('suggestionTemplate');
  
  if (!suggestionsList || !tpl) return;
  
  suggestionsList.innerHTML = '';
  
  const items = state.mobileSearchSuggestions;
  
  if (items.length === 0) {
    suggestionsList.innerHTML = `
      <div class="suggestion-empty">
        <p>No results found</p>
      </div>
    `;
    return;
  }
  
  items.forEach(item => {
    const node = tpl.content.firstElementChild.cloneNode(true);
    const img = node.querySelector('.suggestion-poster img');
    const title = node.querySelector('.suggestion-title');
    const year = node.querySelector('.suggestion-year');
    const type = node.querySelector('.suggestion-type');
    
    // Set poster image
    if (item.poster_path) {
      img.src = `${TMDB_IMAGE_BASE_URL}${item.poster_path}`;
    } else {
      img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA0MCA2MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjYwIiBmaWxsPSIjMjIyIi8+Cjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0iY2VudHJhbCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2ZmZiIgZm9udC1zaXplPSIxMCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIj5ObyBJbWFnZTwvdGV4dD4KPC9zdmc+';
    }
    
    img.alt = item.title || item.name;
    
    // Set title
    title.textContent = item.title || item.name;
    
    // Set year
    const releaseDate = item.release_date || item.first_air_date;
    year.textContent = releaseDate ? new Date(releaseDate).getFullYear() : '';
    
    // Set type
    type.textContent = item.media_type === 'movie' ? 'Movie' : 'TV Show';
    
    // Add click event
    node.addEventListener('click', () => {
      const searchInput = document.getElementById('mobileSearchInput');
      if (searchInput) {
        searchInput.value = item.title || item.name;
        searchContent(item.title || item.name, true);
        hideMobileSearchSuggestions();
      }
    });
    
    suggestionsList.appendChild(node);
  });
  
  showMobileSearchSuggestions();
}

// Clear search
function clearSearch() {
  const searchInput = document.getElementById('headerSearchInput');
  if (searchInput) {
    searchInput.value = '';
  }
  
  const mobileSearchInput = document.getElementById('mobileSearchInput');
  if (mobileSearchInput) {
    mobileSearchInput.value = '';
  }
  
  hideSearchResults();
  hideSearchSuggestions();
  hideMobileSearchSuggestions();
  
  const currentSection = document.getElementById(state.currentTab);
  if (currentSection) {
    currentSection.classList.add('active');
  }
}

// Show error message
function showError(error) {
  const loading = document.getElementById('loading');
  if (loading) {
    loading.innerHTML = `
      <div class="error">
        <h3>Error loading content</h3>
        <p>${error.message || 'Please check your connection and try again'}</p>
        <button onclick="location.reload()" style="margin-top: 1rem; padding: 0.8rem 1.5rem; background: var(--accent); color: black; border: none; border-radius: var(--radius); cursor: pointer; font-weight: 600;">
          Reload Page
        </button>
      </div>
    `;
  }
}

// Setup event listeners
function setupEventListeners() {
  // Desktop search form
  const headerSearchForm = document.getElementById('headerSearchForm');
  const headerSearchInput = document.getElementById('headerSearchInput');
  
  if (headerSearchForm) {
    headerSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = headerSearchInput.value.trim();
      if (query) {
        searchContent(query, true);
        hideSearchSuggestions();
      }
    });
  }
  
  if (headerSearchInput) {
    headerSearchInput.addEventListener('input', (e) => {
      const query = e.target.value.trim();
      if (query) {
        handleSearchInput(query);
      } else {
        hideSearchSuggestions();
        if (!state.isSearching) {
          hideSearchResults();
        }
      }
    });
    
    headerSearchInput.addEventListener('blur', () => {
      setTimeout(() => {
        hideSearchSuggestions();
      }, 200);
    });
  }
  
  // Clear search button
  const clearSearchBtn = document.getElementById('clearSearch');
  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', clearSearch);
  }
  
  // Close suggestions when clicking outside
  document.addEventListener('click', (e) => {
    const searchContainer = document.querySelector('.search-container');
    if (searchContainer && !searchContainer.contains(e.target)) {
      hideSearchSuggestions();
    }
    
    const mobileSearchContainer = document.querySelector('.mobile-search-container');
    if (mobileSearchContainer && !mobileSearchContainer.contains(e.target)) {
      hideMobileSearchSuggestions();
    }
  });
}

// Make functions available globally
window.searchContent = searchContent;
window.clearSearch = clearSearch;
window.loadHomepageData = loadHomepageData;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', init);