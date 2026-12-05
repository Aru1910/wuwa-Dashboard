/* ==========================================================================
   1. CONFIGURATION
   ========================================================================== */
const GITHUB_USERNAME = "Aru1910";
const DISCORD_ID = "796676192047464469";
const WUWA_UID = "905644642";

let currentSpotify = null;

/* ==========================================================================
   2. GITHUB LIVE TELEMETRY
   ========================================================================== */
async function loadGitHubData() {
  const repoCountEl = document.getElementById("gh-repo-count");
  const repoListEl = document.getElementById("gh-repos-list");

  try {
    const userRes = await fetch(`https://api.github.com/users/${GITHUB_USERNAME}`);
    if (userRes.ok) {
      const userData = await userRes.json();
      repoCountEl.textContent = `REPOS: ${userData.public_repos}`;
    }

    const reposRes = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=2`
    );

    if (reposRes.ok) {
      const repos = await reposRes.json();
      if (repos.length > 0) {
        repoListEl.innerHTML = repos
          .map(
            (repo) => `
            <a href="${repo.html_url}" target="_blank" class="repo-item">
              <div class="repo-row">
                <span class="repo-name">${repo.name}</span>
                <span class="repo-lang">${repo.language || "CODE"}</span>
              </div>
              <span class="repo-desc">${repo.description || "Updated recently on GitHub"}</span>
            </a>
          `
          )
          .join("");
      }
    }
  } catch (error) {
    console.error("GitHub API fetch failed:", error);
  }
}

/* ==========================================================================
   3. DISCORD & SPOTIFY LIVE TELEMETRY (LANYARD API)
   ========================================================================== */
async function loadLanyardData() {
  const pillEl = document.getElementById("dc-status-pill");
  const titleEl = document.getElementById("dc-presence-title");
  const subEl = document.getElementById("dc-presence-sub");

  try {
    const res = await fetch(`https://api.lanyard.rest/v1/users/${DISCORD_ID}`);
    const json = await res.json();
    if (!json.success) return;

    const data = json.data;
    const status = data.discord_status;

    // Update Discord Status Pill
    pillEl.textContent = status.toUpperCase();
    pillEl.className = `status-pill status-${status}`;

    // Update Discord Activity Card
    const activeApp = data.activities.find((act) => act.type === 0);
    if (activeApp) {
      titleEl.textContent = `Playing ${activeApp.name}`;
      subEl.textContent = activeApp.details || activeApp.state || "In-game session active";
    } else if (data.listening_to_spotify) {
      titleEl.textContent = `Listening to ${data.spotify.song}`;
      subEl.textContent = `by ${data.spotify.artist}`;
    } else if (status === "offline") {
      titleEl.textContent = "Currently Offline";
      subEl.textContent = "Leave a DM or friend request";
    } else {
      titleEl.textContent = "Available on Discord";
      subEl.textContent = "Open for co-op & chat";
    }

    // Update Bottom Spotify Deck
    updateSpotifyDeck(data);
  } catch (error) {
    console.error("Lanyard fetch failed:", error);
  }
}

function updateSpotifyDeck(data) {
  const badgeEl = document.getElementById("deck-live-badge");
  const statusLabelEl = document.getElementById("deck-status-label");
  const songEl = document.getElementById("deck-song-title");
  const artistEl = document.getElementById("deck-artist-album");
  const artEl = document.getElementById("deck-art");
  const linkEl = document.getElementById("deck-open-link");

  if (data.listening_to_spotify && data.spotify) {
    currentSpotify = data.spotify;
    badgeEl.textContent = "LIVE FEED";
    badgeEl.className = "status-pill status-online";
    statusLabelEl.textContent = "LISTENING LIVE ON SPOTIFY";
    songEl.textContent = data.spotify.song;
    artistEl.textContent = `${data.spotify.artist} — ${data.spotify.album}`;
    artEl.src = data.spotify.album_art_url;
    linkEl.href = `https://open.spotify.com/track/${data.spotify.track_id}`;
    updateProgressBar();
  } else {
    currentSpotify = null;
    badgeEl.textContent = "IDLE";
    badgeEl.className = "status-pill status-offline";
    statusLabelEl.textContent = "SPOTIFY // STANDBY";
    songEl.textContent = "No active track streaming";
    artistEl.textContent = "Start playing on Spotify to sync live telemetry";
    artEl.src = "https://cdn.prydwen.gg/images/ww/characters/phr_icon.webp";
    linkEl.href = "https://open.spotify.com";
    document.getElementById("deck-progress-fill").style.width = "0%";
    document.getElementById("deck-time-elapsed").textContent = "0:00";
    document.getElementById("deck-time-total").textContent = "0:00";
  }
}

function formatTime(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function updateProgressBar() {
  if (!currentSpotify || !currentSpotify.timestamps) return;
  const { start, end } = currentSpotify.timestamps;
  const total = end - start;
  const elapsed = Math.min(total, Math.max(0, Date.now() - start));
  const percent = total > 0 ? (elapsed / total) * 100 : 0;

  document.getElementById("deck-progress-fill").style.width = `${percent}%`;
  document.getElementById("deck-time-elapsed").textContent = formatTime(elapsed);
  document.getElementById("deck-time-total").textContent = formatTime(total);
}

/* ==========================================================================
   4. INTERACTIVE BUTTONS (COPY, EMBED TOGGLE, MANUAL SYNC)
   ========================================================================== */
function setupControls() {
  const dcBtn = document.getElementById("copy-dc-btn");
  const uidBtn = document.querySelector(".copy-uid-btn");
  const liBtn = document.getElementById("copy-li-btn");
  const embedBtn = document.getElementById("toggle-embed-btn");
  const embedBox = document.getElementById("deck-embed-container");
  const syncBtn = document.getElementById("sync-spotify-btn");

  if (dcBtn) {
    dcBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(dcBtn.dataset.handle || "aru1910.");
      dcBtn.textContent = "COPIED!";
      setTimeout(() => (dcBtn.textContent = "COPY HANDLE"), 2000);
    });
  }

  if (uidBtn) {
    uidBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(WUWA_UID);
      uidBtn.textContent = "COPIED!";
      setTimeout(() => (uidBtn.textContent = "COPY UID"), 2000);
    });
  }

  if (liBtn) {
    liBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(liBtn.dataset.url);
      liBtn.textContent = "✓";
      setTimeout(() => (liBtn.textContent = "⧉"), 2000);
    });
  }

  if (embedBtn && embedBox) {
    embedBtn.addEventListener("click", () => {
      const isHidden = embedBox.classList.toggle("hidden");
      embedBtn.textContent = isHidden ? "LOAD EMBED" : "HIDE EMBED";
    });
  }

  if (syncBtn) {
    syncBtn.addEventListener("click", async () => {
      syncBtn.textContent = "SYNCING...";
      await loadLanyardData();
      setTimeout(() => (syncBtn.textContent = "↻ SYNC"), 600);
    });
  }
}

/* ==========================================================================
   5. INITIALIZE
   ========================================================================== */
loadGitHubData();
loadLanyardData();
setupControls();

setInterval(loadLanyardData, 15000);
setInterval(updateProgressBar, 1000);