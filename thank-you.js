/**
 * Thank-You Page Logic - Confirmation Video Player & Personalization
 */

document.addEventListener("DOMContentLoaded", () => {
  initPersonalization();
  initThankYouVideo();
});

/* ==========================================================================
   1. Visitor Name Personalization
   ========================================================================== */
function initPersonalization() {
  const nameEl = document.getElementById("user-display-name");
  if (!nameEl) return;

  try {
    const raw = localStorage.getItem("airevolution_leads");
    if (raw) {
      const leads = JSON.parse(raw);
      if (Array.isArray(leads) && leads.length > 0) {
        const latest = leads[leads.length - 1];
        if (latest && latest.name) {
          // Extract first name
          const firstName = latest.name.trim().split(" ")[0];
          if (firstName) {
            nameEl.textContent = firstName;
          }
        }
      }
    }
  } catch (err) {
    console.log("Could not parse visitor name:", err);
  }
}

/* ==========================================================================
   2. Thank-You Video Player Controls
   ========================================================================== */
function initThankYouVideo() {
  const container = document.getElementById("thankyou-video-container");
  const video = document.getElementById("thankyou-video");
  const previewImg = document.getElementById("thankyou-preview-img");
  const soundBadge = document.getElementById("thankyou-sound-badge");
  const bigPlayBtn = document.getElementById("thankyou-play-btn");
  const playPauseBtn = document.getElementById("play-pause-btn");
  const timeDisplay = document.getElementById("time-display");
  const soundBtn = document.getElementById("thankyou-sound-btn");
  const volumeSlider = document.getElementById("thankyou-volume-slider");
  const fsBtn = document.getElementById("thankyou-fs-btn");

  if (!container || !video) return;

  // Google Sheets watch-time tracking
  if (window.AIR) AIR.trackVideo(video, "ThankYou");

  // ===== THANK-YOU VIDEO SETTINGS =====
  // Paste your Mux Playback ID in place of BlXX5fT01LV99UcVv6hUURrJz38amuJhHj00eGTtu00HiU below.
  const streamUrl =
    "https://stream.mux.com/BlXX5fT01LV99UcVv6hUURrJz38amuJhHj00eGTtu00HiU.m3u8";
  const LOCAL_FALLBACK = "assets/thankyou_video.mp4"; // used only until the Playback ID is added
  const streamReady = !streamUrl.includes("YOUR_THANKYOU_PLAYBACK_ID");
  let hls = null;

  if (streamReady && window.Hls && Hls.isSupported()) {
    hls = new Hls({ capLevelToPlayerSize: true });
    hls.loadSource(streamUrl);
    hls.attachMedia(video);
  } else if (
    streamReady &&
    video.canPlayType("application/vnd.apple.mpegurl")
  ) {
    video.src = streamUrl; // Safari / iPhone native HLS
  } else {
    video.src = LOCAL_FALLBACK;
  }

  let isPlaying = false;
  let hideControlsTimer = null;

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  }

  function startPlayback(withSound = true) {
    if (previewImg) previewImg.style.opacity = "0";
    if (soundBadge) soundBadge.style.display = "none";
    if (bigPlayBtn) bigPlayBtn.style.display = "none";

    container.classList.add("playing");

    if (withSound) {
      video.muted = false;
      if (video.volume === 0) video.volume = 0.85;
      updateSoundUI(false);
    }

    video
      .play()
      .then(() => {
        isPlaying = true;
        updatePlayPauseIcons(true);
      })
      .catch((err) => {
        console.warn("Autoplay with sound prevented, trying muted:", err);
        video.muted = true;
        video.play();
        isPlaying = true;
        updateSoundUI(true);
        updatePlayPauseIcons(true);
      });
  }

  function togglePlay() {
    if (video.paused || video.ended) {
      startPlayback(!video.muted);
    } else {
      video.pause();
      isPlaying = false;
      container.classList.remove("playing");
      if (bigPlayBtn) bigPlayBtn.style.display = "flex";
      updatePlayPauseIcons(false);
    }
  }

  function updatePlayPauseIcons(playing) {
    if (!playPauseBtn) return;
    const playIcon = playPauseBtn.querySelector(".play-icon");
    const pauseIcon = playPauseBtn.querySelector(".pause-icon");
    if (playIcon && pauseIcon) {
      playIcon.style.display = playing ? "none" : "block";
      pauseIcon.style.display = playing ? "block" : "none";
    }
  }

  function updateSoundUI(muted) {
    if (!soundBtn) return;
    const volIcon = soundBtn.querySelector(".volume-icon");
    const mutedIcon = soundBtn.querySelector(".muted-icon");
    if (volIcon && mutedIcon) {
      volIcon.style.display = muted ? "none" : "block";
      mutedIcon.style.display = muted ? "block" : "none";
    }
  }

  // Click Big Play Button
  if (bigPlayBtn) {
    bigPlayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      startPlayback(true);
    });
  }

  // Click Video Container (ignoring controls)
  container.addEventListener("click", (e) => {
    if (e.target.closest(".video-controls")) return;
    togglePlay();
  });

  // Play / Pause bottom button
  if (playPauseBtn) {
    playPauseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePlay();
    });
  }

  // Time & Duration updates
  video.addEventListener("timeupdate", () => {
    if (!timeDisplay) return;
    const cur = formatTime(video.currentTime || 0);
    const dur = formatTime(video.duration || 58);
    timeDisplay.textContent = `${cur} / ${dur}`;
  });

  // Sound Toggle & Volume Slider
  if (soundBtn) {
    soundBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      video.muted = !video.muted;
      if (!video.muted && video.volume === 0) {
        video.volume = 0.85;
        if (volumeSlider) volumeSlider.value = 0.85;
      }
      updateSoundUI(video.muted);
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", (e) => {
      e.stopPropagation();
      const val = parseFloat(e.target.value);
      video.volume = val;
      video.muted = val === 0;
      updateSoundUI(video.muted);
    });
    volumeSlider.addEventListener("click", (e) => e.stopPropagation());
  }

  // Fullscreen
  if (fsBtn) {
    fsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!document.fullscreenElement) {
        if (container.requestFullscreen) {
          container.requestFullscreen();
        } else if (container.webkitRequestFullscreen) {
          container.webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        }
      }
    });

    document.addEventListener("fullscreenchange", () => {
      const isFs = !!document.fullscreenElement;
      const fsIcon = fsBtn.querySelector(".fs-icon");
      const exitFsIcon = fsBtn.querySelector(".exit-fs-icon");
      if (fsIcon && exitFsIcon) {
        fsIcon.style.display = isFs ? "none" : "block";
        exitFsIcon.style.display = isFs ? "block" : "none";
      }
    });
  }

  // Video Ended
  video.addEventListener("ended", () => {
    isPlaying = false;
    container.classList.remove("playing");
    if (bigPlayBtn) bigPlayBtn.style.display = "flex";
    updatePlayPauseIcons(false);
  });

  // Auto-hide controls
  container.addEventListener("mousemove", () => {
    container.classList.add("show-controls");
    clearTimeout(hideControlsTimer);
    hideControlsTimer = setTimeout(() => {
      if (isPlaying) {
        container.classList.remove("show-controls");
      }
    }, 2500);
  });
}
