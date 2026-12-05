const DISCORD_ID = "796676192047464469";

async function updateSpotify() {
  const card = document.getElementById("spotify-link");
  const statusEl = document.getElementById("spotify-status");
  const trackEl = document.getElementById("spotify-track");
  const artEl = document.getElementById("spotify-art");

  try {
    const res = await fetch(`https://api.lanyard.rest/v1/users/${DISCORD_ID}`);
    const json = await res.json();

    if (json.success && json.data.listening_to_spotify) {
      const sp = json.data.spotify;
      card.classList.remove("offline");
      card.href = `https://open.spotify.com/track/${sp.track_id}`;
      statusEl.textContent = "LISTENING ON SPOTIFY";
      trackEl.textContent = `${sp.song} — ${sp.artist}`;
      artEl.src = sp.album_art_url;
    } else {
      card.classList.add("offline");
      card.href = "https://open.spotify.com";
      statusEl.textContent = "SPOTIFY // IDLE";
      trackEl.textContent = "Not playing anything right now";
      artEl.src = "https://cdn.prydwen.gg/images/ww/characters/phr_icon.webp";
    }
  } catch (err) {
    console.error("Lanyard fetch failed:", err);
  }
}

updateSpotify();
setInterval(updateSpotify, 15000);