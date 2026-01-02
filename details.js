const SERVERS = {
  videasy: {
    name: 'Upcloud Server',
    movieUrl: (tmdbId) => `https://soapy.to/embed/movies.php?tmdbid=${tmdbId}&player=romio`,
    seriesUrl: (tmdbId, season, episode) => `https://soapy.to/embed/series.php?id=${tmdbId}&season=${season}&episode=${episode}&player=romio`
  },
  hindi: {
    name: 'Hindi Server',
    movieUrl: (imdbId) => `https://seyki394bis.com/play/${imdbId}`,
    seriesUrl: (imdbId, season, episode) => `https://seyki394bis.com/play/${imdbId}/${season}/${episode}`
  }
};

const TMDB_API_KEY = 'b6ecb5fa96d76a62587559063474abb2';
const OMDB_API_KEY = 'c0826bfa'; // Using a free OMDB API key for IMDB ID lookup

const urlParams = new URLSearchParams(window.location.search);
const mediaId = urlParams.get('id');
const mediaType = urlParams.get('type') || 'movie';

let tvSeasons = [];
let currentSeason = 1;
let currentEpisode = 1;
let mediaData = null;
let imdbId = null;

async function initDetailsPage() {
  document.querySelector('.movie-title').textContent = 'Loading...';
  document.querySelector('.description').textContent = 'Please wait while we load the content...';

  setupServerSelection();

  try {
    console.log('Fetching media details...', { mediaId, mediaType });
    
    const response = await fetch(`https://api.themoviedb.org/3/${mediaType}/${mediaId}?api_key=${TMDB_API_KEY}&language=en-US&append_to_response=external_ids`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('TMDB API error:', response.status, errorText);
      throw new Error(`Failed to fetch content details: ${response.status}`);
    }
    
    mediaData = await response.json();
    console.log('Media data loaded:', mediaData);

    // Get IMDB ID from external_ids
    if (mediaData.external_ids && mediaData.external_ids.imdb_id) {
      imdbId = mediaData.external_ids.imdb_id;
      console.log('IMDB ID found:', imdbId);
    } else {
      // Try to get IMDB ID from OMDB API as fallback
      try {
        const title = encodeURIComponent(mediaData.title || mediaData.name);
        const year = mediaData.release_date ? new Date(mediaData.release_date).getFullYear() : 
                    mediaData.first_air_date ? new Date(mediaData.first_air_date).getFullYear() : '';
        
        const omdbUrl = `https://www.omdbapi.com/?apikey=${OMDB_API_KEY}&t=${title}${year ? `&y=${year}` : ''}&type=${mediaType === 'movie' ? 'movie' : 'series'}`;
        const omdbResponse = await fetch(omdbUrl);
        const omdbData = await omdbResponse.json();
        
        if (omdbData.imdbID && omdbData.imdbID.startsWith('tt')) {
          imdbId = omdbData.imdbID;
          console.log('IMDB ID from OMDB API:', imdbId);
        }
      } catch (omdbError) {
        console.warn('Failed to fetch IMDB ID from OMDB:', omdbError);
      }
    }

    // Check if content is released
    const releaseDate = mediaData.release_date || mediaData.first_air_date;
    const currentDate = new Date();
    const contentDate = releaseDate ? new Date(releaseDate) : null;
    
    if (contentDate && contentDate > currentDate) {
      showError('This content is not yet released. Please check back later.');
      return;
    }
    
    updatePageContent(mediaData);

    if (mediaType === 'tv' && mediaData.seasons) {
      tvSeasons = mediaData.seasons.filter(season => season.season_number > 0);
      setupTvShowSeasons();
    }

  } catch (error) {
    console.error('Error fetching details:', error);
    showError('Failed to load content details. Please try again.');
  }

  // Initialize video player
  initializePlayer();
}

// Update all page content with fetched data
function updatePageContent(data) {
  // Update title
  const title = data.title || data.name;
  document.querySelector('.movie-title').textContent = title;

  // Update overview
  document.querySelector('.description').textContent = data.overview || 'No description available.';

  // Update page title
  document.title = `${title} - Bolly4u`;
}

// Set up server selection
function setupServerSelection() {
  const serverButtons = document.querySelectorAll('.server-btn');
  const currentServerElement = document.getElementById('currentServer');

  // Set first server as active
  if (serverButtons.length > 0) {
    serverButtons[0].classList.add('active');
  }

  serverButtons.forEach(button => {
    button.addEventListener('click', () => {
      const server = button.dataset.server;
      
      // Don't switch if already on this server
      if (button.classList.contains('active')) return;

      // Update active server
      serverButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');

      // Update current server display
      if (currentServerElement) {
        currentServerElement.textContent = `Current: ${button.querySelector('.server-name').textContent}`;
      }

      // Reload player with new server
      updatePlayer();
    });
  });

  // Set initial server display
  if (currentServerElement && serverButtons.length > 0) {
    currentServerElement.textContent = `Current: ${serverButtons[0].querySelector('.server-name').textContent}`;
  }
}

// Set up TV show seasons and episodes
function setupTvShowSeasons() {
  const seasonsContainer = document.getElementById('seasonsContainer');
  const seasonDropdown = document.getElementById('seasonDropdown');

  if (!seasonsContainer || !seasonDropdown || tvSeasons.length === 0) return;

  // Show seasons container
  seasonsContainer.style.display = 'block';

  // Populate season dropdown
  seasonDropdown.innerHTML = '';
  tvSeasons.forEach(season => {
    const option = document.createElement('option');
    option.value = season.season_number;
    option.textContent = `Season ${season.season_number}`;
    seasonDropdown.appendChild(option);
  });

  // Set default season
  seasonDropdown.value = currentSeason;

  // Load episodes for the first season
  loadEpisodesForSeason(currentSeason);

  // Handle season change
  seasonDropdown.addEventListener('change', (e) => {
    currentSeason = parseInt(e.target.value);
    currentEpisode = 1;
    loadEpisodesForSeason(currentSeason);
    updatePlayer();
  });
}

// Load episodes for a specific season
async function loadEpisodesForSeason(seasonNumber) {
  try {
    const response = await fetch(`https://api.themoviedb.org/3/tv/${mediaId}/season/${seasonNumber}?api_key=${TMDB_API_KEY}&language=en-US`);
    
    if (!response.ok) {
      throw new Error(`Failed to load episodes: ${response.status}`);
    }
    
    const data = await response.json();

    const episodesGrid = document.getElementById('episodesGrid');
    if (!episodesGrid) return;

    episodesGrid.innerHTML = '';

    if (data.episodes && data.episodes.length > 0) {
      data.episodes.forEach(episode => {
        const episodeBtn = document.createElement('button');
        episodeBtn.className = 'episode-btn';
        if (episode.episode_number === currentEpisode) {
          episodeBtn.classList.add('active');
        }
        episodeBtn.textContent = episode.episode_number;
        episodeBtn.title = episode.name || `Episode ${episode.episode_number}`;
        
        episodeBtn.addEventListener('click', () => {
          // Remove active class from all buttons
          document.querySelectorAll('.episode-btn').forEach(btn => {
            btn.classList.remove('active');
          });

          // Add active class to clicked button
          episodeBtn.classList.add('active');

          // Update current episode and player
          currentEpisode = episode.episode_number;
          updatePlayer();
        });

        episodesGrid.appendChild(episodeBtn);
      });
    }
  } catch (error) {
    console.error('Error loading episodes:', error);
  }
}

// Initialize the video player
function initializePlayer() {
  updatePlayer();
}

// Update the video player based on current selections
function updatePlayer() {
  const playerIframe = document.getElementById('playerIframe');
  if (!playerIframe) return;

  const activeServerBtn = document.querySelector('.server-btn.active');
  if (!activeServerBtn) return;

  const serverType = activeServerBtn.dataset.server;
  let playerUrl = '';

  if (serverType === 'hindi') {
    // Use IMDB ID for Hindi server
    if (!imdbId) {
      showPlayerError('IMDB ID not available for this content. Trying alternative server...');
      // Fallback to TMDB ID if IMDB ID not available
      if (mediaType === 'movie') {
        playerUrl = SERVERS.videasy.movieUrl(mediaId);
      } else if (mediaType === 'tv') {
        playerUrl = SERVERS.videasy.seriesUrl(mediaId, currentSeason, currentEpisode);
      }
    } else {
      if (mediaType === 'movie') {
        playerUrl = SERVERS.hindi.movieUrl(imdbId);
      } else if (mediaType === 'tv') {
        playerUrl = SERVERS.hindi.seriesUrl(imdbId, currentSeason, currentEpisode);
      }
    }
  } else {
    // Use TMDB ID for other servers
    if (mediaType === 'movie') {
      playerUrl = SERVERS[serverType].movieUrl(mediaId);
    } else if (mediaType === 'tv') {
      playerUrl = SERVERS[serverType].seriesUrl(mediaId, currentSeason, currentEpisode);
    }
  }

  console.log(`Loading player from ${SERVERS[serverType].name}:`, playerUrl);
  
  playerIframe.src = playerUrl;
}

// Show player error
function showPlayerError(message) {
  console.warn(message);
  // You could show a notification to the user here
}

// Show error message
function showError(message) {
  const movieDetails = document.querySelector('.movie-details');
  if (movieDetails) {
    movieDetails.innerHTML = `
      <div class="error">
        <h3>Error loading content</h3>
        <p>${message}</p>
        <button onclick="location.reload()" style="margin-top: 1rem; padding: 0.8rem 1.5rem; background: var(--accent); color: black; border: none; border-radius: var(--radius); cursor: pointer; font-weight: 600;">
          Try Again
        </button>
      </div>
    `;
  }
}

// Initialize the details page when DOM is loaded
document.addEventListener('DOMContentLoaded', initDetailsPage);

// Add this script to your website
window.addEventListener("message", function (event) {
  console.log("Message received from the player: ", event.data);
});