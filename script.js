/**
 * The Hair Blueprint Program - VSL Landing Page Script
 * Features:
 * - WebGL2 Animated Liquid Background (exact ported GLSL shader)
 * - Custom Interactive Mux Video Player (HLS streaming, preview loop, soundwave indicator, quality selector)
 * - Funnel CTA Button entrance animations and interactions
 */

document.addEventListener("DOMContentLoaded", () => {
  initLeadCapture();
  initLiquidBackground();
  initVideoPlayer();
  initFunnelButton();
  initCalendly();
});

/* ==========================================================================
   1. WebGL2 Animated Liquid Background
   ========================================================================== */
function initLiquidBackground() {
  const canvas = document.getElementById("liquid-canvas");
  if (!canvas) return;

  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) {
    console.warn("WebGL2 not supported, falling back to static gradient.");
    canvas.style.display = "none";
    return;
  }

  const vsSource = `#version 300 es
    in vec2 a_position;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  const fsSource = `#version 300 es
    precision highp float;

    uniform float u_time;
    uniform float u_pixelRatio;
    uniform vec2 u_resolution;

    uniform float u_scale;
    uniform float u_rotation;
    uniform vec4 u_color1;
    uniform vec4 u_color2;
    uniform vec4 u_color3;
    uniform float u_proportion;
    uniform float u_softness;
    uniform float u_shape;
    uniform float u_shapeScale;
    uniform float u_distortion;
    uniform float u_swirl;
    uniform float u_swirlIterations;

    out vec4 fragColor;

    #define TWO_PI 6.28318530718
    #define PI 3.14159265358979323846

    vec2 rotate(vec2 uv, float th) {
      return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
    }

    float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
    }

    float noise(vec2 st) {
      vec2 i = floor(st);
      vec2 f = fract(st);
      float a = random(i);
      float b = random(i + vec2(1.0, 0.0));
      float c = random(i + vec2(0.0, 1.0));
      float d = random(i + vec2(1.0, 1.0));

      vec2 u = f * f * (3.0 - 2.0 * f);
      float x1 = mix(a, b, u.x);
      float x2 = mix(c, d, u.x);
      return mix(x1, x2, u.y);
    }

    vec4 blend_colors(vec4 c1, vec4 c2, vec4 c3, float mixer, float edgesWidth, float edge_blur) {
      vec3 color1 = c1.rgb * c1.a;
      vec3 color2 = c2.rgb * c2.a;
      vec3 color3 = c3.rgb * c3.a;

      float r1 = smoothstep(.0 + .35 * edgesWidth, .7 - .35 * edgesWidth + .5 * edge_blur, mixer);
      float r2 = smoothstep(.3 + .35 * edgesWidth, 1. - .35 * edgesWidth + edge_blur, mixer);

      vec3 blended_color_2 = mix(color1, color2, r1);
      float blended_opacity_2 = mix(c1.a, c2.a, r1);

      vec3 c = mix(blended_color_2, color3, r2);
      float o = mix(blended_opacity_2, c3.a, r2);
      return vec4(c, o);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy;
      float t = .5 * u_time;
      float noise_scale = .0005 + .006 * u_scale;

      uv -= .5;
      uv *= (noise_scale * u_resolution);
      uv = rotate(uv, u_rotation * .5 * PI);
      uv /= u_pixelRatio;
      uv += .5;

      float n1 = noise(uv * 1. + t);
      float n2 = noise(uv * 2. - t);
      float angle = n1 * TWO_PI;
      uv.x += 4. * u_distortion * n2 * cos(angle);
      uv.y += 4. * u_distortion * n2 * sin(angle);

      float iterations_number = ceil(clamp(u_swirlIterations, 1., 30.));
      for (float i = 1.; i <= iterations_number; i++) {
        uv.x += clamp(u_swirl, 0., 2.) / i * cos(t + i * 1.5 * uv.y);
        uv.y += clamp(u_swirl, 0., 2.) / i * cos(t + i * 1. * uv.x);
      }

      float proportion = clamp(u_proportion, 0., 1.);
      float shape = 0.;
      float mixer = 0.;
      if (u_shape < .5) {
        vec2 checks_shape_uv = uv * (.5 + 3.5 * u_shapeScale);
        shape = .5 + .5 * sin(checks_shape_uv.x) * cos(checks_shape_uv.y);
        mixer = shape + .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
      } else if (u_shape < 1.5) {
        vec2 stripes_shape_uv = uv * (.25 + 3. * u_shapeScale);
        float f = fract(stripes_shape_uv.y);
        shape = smoothstep(.0, .55, f) * smoothstep(1., .45, f);
        mixer = shape + .48 * sign(proportion - .5) * pow(abs(proportion - .5), .5);
      } else {
        float sh = 1. - uv.y;
        sh -= .5;
        sh /= (noise_scale * u_resolution.y);
        sh += .5;
        float shape_scaling = .2 * (1. - u_shapeScale);
        shape = smoothstep(.45 - shape_scaling, .55 + shape_scaling, sh + .3 * (proportion - .5));
        mixer = shape;
      }

      vec4 color_mix = blend_colors(u_color1, u_color2, u_color3, mixer, 1. - clamp(u_softness, 0., 1.), .01 + .01 * u_scale);
      fragColor = vec4(color_mix.rgb, color_mix.a);
    }
  `;

  function createShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vsSource);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
  if (!vertexShader || !fragmentShader) return;

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return;
  }

  gl.useProgram(program);

  // Quad geometry
  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const aPositionLoc = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(aPositionLoc);
  gl.vertexAttribPointer(aPositionLoc, 2, gl.FLOAT, false, 0, 0);

  // Uniform locations
  const uTimeLoc = gl.getUniformLocation(program, "u_time");
  const uPixelRatioLoc = gl.getUniformLocation(program, "u_pixelRatio");
  const uResolutionLoc = gl.getUniformLocation(program, "u_resolution");
  const uScaleLoc = gl.getUniformLocation(program, "u_scale");
  const uRotationLoc = gl.getUniformLocation(program, "u_rotation");
  const uColor1Loc = gl.getUniformLocation(program, "u_color1");
  const uColor2Loc = gl.getUniformLocation(program, "u_color2");
  const uColor3Loc = gl.getUniformLocation(program, "u_color3");
  const uProportionLoc = gl.getUniformLocation(program, "u_proportion");
  const uSoftnessLoc = gl.getUniformLocation(program, "u_softness");
  const uShapeLoc = gl.getUniformLocation(program, "u_shape");
  const uShapeScaleLoc = gl.getUniformLocation(program, "u_shapeScale");
  const uDistortionLoc = gl.getUniformLocation(program, "u_distortion");
  const uSwirlLoc = gl.getUniformLocation(program, "u_swirl");
  const uSwirlIterLoc = gl.getUniformLocation(program, "u_swirlIterations");

  // Constant uniform values matching reference
  gl.uniform1f(uScaleLoc, 1.0);
  gl.uniform1f(uRotationLoc, 0.0);
  gl.uniform4f(uColor1Loc, 0.0, 0.0, 0.0, 1.0);
  gl.uniform4f(uColor2Loc, 1.0, 1.0, 1.0, 0.3);
  gl.uniform4f(uColor3Loc, 0.0, 0.0, 0.0, 1.0);
  gl.uniform1f(uProportionLoc, 0.35);
  gl.uniform1f(uSoftnessLoc, 1.0);
  gl.uniform1f(uShapeLoc, 0.0); // Checks shape
  gl.uniform1f(uShapeScaleLoc, 0.1);
  gl.uniform1f(uDistortionLoc, 0.12);
  gl.uniform1f(uSwirlLoc, 0.8);
  gl.uniform1f(uSwirlIterLoc, 10.0);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.parentElement.clientWidth;
    const height = canvas.parentElement.clientHeight;
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolutionLoc, canvas.width, canvas.height);
      gl.uniform1f(uPixelRatioLoc, dpr);
    }
  }

  window.addEventListener("resize", resize);
  resize();

  let startTime = performance.now();
  function render(time) {
    const elapsed = (time - startTime) * 0.001;
    // Speed factor 20 from reference
    gl.uniform1f(uTimeLoc, elapsed * 0.2);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

/* ==========================================================================
   2. Custom Interactive Mux Video Player
   ========================================================================== */
function initVideoPlayer() {
  const container = document.getElementById("video-container");
  const video = document.getElementById("main-video");
  const previewImg = document.getElementById("video-preview-img");
  const soundWavesBadge = document.getElementById("sound-waves-badge");
  const bigPlayBtn = document.getElementById("big-play-btn");
  const endScreen = document.getElementById("video-end-screen");
  const watchAgainBtn = document.getElementById("watch-again-btn");

  const soundToggleBtn = document.getElementById("sound-toggle-btn");
  const volumeSlider = document.getElementById("volume-slider");
  const settingsBtn = document.getElementById("settings-btn");
  const qualityMenu = document.getElementById("quality-menu");
  const qualityList = document.getElementById("quality-options-list");
  const fullscreenBtn = document.getElementById("fullscreen-btn");

  if (!container || !video) return;

  // Google Sheets watch-time tracking
  if (window.AIR) AIR.trackVideo(video, "VSL");

  // ===== VSL VIDEO SETTINGS =====
  // Paste your Mux Playback ID in place of YOUR_VSL_PLAYBACK_ID below.
  const streamUrl =
    "https://stream.mux.com/8l7h5lFKUbbOVXon4XRsTig00jE1b8LE31b6sQRV6bhA.m3u8";
  const LOCAL_FALLBACK = "assets/video.mp4"; // used only until the Playback ID is added
  const streamReady = !streamUrl.includes("YOUR_VSL_PLAYBACK_ID");
  if (
    !streamReady &&
    !video.querySelector("source") &&
    !video.getAttribute("src")
  ) {
    video.src = LOCAL_FALLBACK;
  }
  const hasSources = !streamReady;
  let hls = null;
  let isInitialized = false;
  let isPlaying = false;
  let hideControlsTimeout = null;

  if (hasSources) {
    populateMp4Quality();
  }

  // Initialize Hls.js stream (if using HLS URL)
  function setupHls() {
    if (Hls.isSupported()) {
      hls = new Hls({
        capLevelToPlayerSize: true,
        autoStartLoad: true,
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
        populateQualityLevels(data.levels);
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
        updateActiveQualityUI(data.level);
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Native Safari HLS
      video.src = streamUrl;
    }
  }

  function startPlayback(withSound = true) {
    if (!isInitialized) {
      if (streamReady) {
        setupHls();
      }
      isInitialized = true;
    }

    if (previewImg) previewImg.style.opacity = "0";
    if (soundWavesBadge) soundWavesBadge.style.display = "none";
    if (bigPlayBtn) bigPlayBtn.style.display = "none";
    if (endScreen) endScreen.style.display = "none";

    container.classList.add("playing");

    if (withSound) {
      video.muted = false;
      if (video.volume === 0) video.volume = 0.8;
      updateSoundIcons(false);
    }

    video
      .play()
      .then(() => {
        isPlaying = true;
        triggerFlashIndicator("play");
      })
      .catch((err) => {
        console.warn("Autoplay with sound prevented, muting first:", err);
        video.muted = true;
        video.play();
        isPlaying = true;
        updateSoundIcons(true);
      });
  }

  function togglePlayPause() {
    if (!isInitialized || video.paused || video.ended) {
      startPlayback(!video.muted);
    } else {
      video.pause();
      isPlaying = false;
      container.classList.remove("playing");
      if (bigPlayBtn) bigPlayBtn.style.display = "flex";
      triggerFlashIndicator("pause");
    }
  }

  // Flash indicator animation (ripple when play/pause clicked)
  function triggerFlashIndicator(type) {
    const old = container.querySelector(".flash-indicator");
    if (old) old.remove();

    const flash = document.createElement("div");
    flash.className = "flash-indicator";
    flash.innerHTML =
      type === "play"
        ? `<svg width="28" height="28" viewBox="0 0 24 24" fill="#ffffff"><path d="M8 5v14l11-7z"/></svg>`
        : `<svg width="28" height="28" viewBox="0 0 24 24" fill="#ffffff"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`;
    container.appendChild(flash);
    flash.addEventListener("animationend", () => flash.remove());
  }

  // Click handler on big play button & video container
  if (bigPlayBtn) {
    bigPlayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      startPlayback(true);
    });
  }

  container.addEventListener("click", (e) => {
    // If clicking on controls, ignore container toggle
    if (
      e.target.closest(".video-controls") ||
      e.target.closest(".video-end-screen")
    ) {
      return;
    }
    togglePlayPause();
  });

  // Sound Toggle & Volume Slider
  if (soundToggleBtn) {
    soundToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!isInitialized) {
        startPlayback(true);
        return;
      }
      video.muted = !video.muted;
      if (!video.muted && video.volume === 0) {
        video.volume = 0.7;
        if (volumeSlider) volumeSlider.value = 0.7;
      }
      updateSoundIcons(video.muted);
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", (e) => {
      e.stopPropagation();
      const val = parseFloat(e.target.value);
      video.volume = val;
      video.muted = val === 0;
      updateSoundIcons(video.muted);
    });
    volumeSlider.addEventListener("click", (e) => e.stopPropagation());
  }

  function updateSoundIcons(isMuted) {
    const volIcon = soundToggleBtn.querySelector(".volume-icon");
    const mutedIcon = soundToggleBtn.querySelector(".muted-icon");
    if (isMuted) {
      if (volIcon) volIcon.style.display = "none";
      if (mutedIcon) mutedIcon.style.display = "block";
    } else {
      if (volIcon) volIcon.style.display = "block";
      if (mutedIcon) mutedIcon.style.display = "none";
    }
  }

  // Settings Menu (Quality Renditions)
  if (settingsBtn && qualityMenu) {
    settingsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      qualityMenu.classList.toggle("show");
    });

    document.addEventListener("click", (e) => {
      if (!qualityMenu.contains(e.target) && e.target !== settingsBtn) {
        qualityMenu.classList.remove("show");
      }
    });
  }

  function populateQualityLevels(levels) {
    if (!qualityList || !levels || levels.length === 0) return;
    qualityList.innerHTML = "";

    // Add 'Auto'
    const autoBtn = document.createElement("button");
    autoBtn.type = "button";
    autoBtn.className = "quality-option active";
    autoBtn.dataset.level = "-1";
    autoBtn.innerHTML = `<span class="check-icon">✓</span> Auto`;
    autoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      hls.currentLevel = -1;
      updateActiveQualityUI(-1);
      qualityMenu.classList.remove("show");
    });
    qualityList.appendChild(autoBtn);

    // Sort descending by height
    const sorted = levels
      .map((lvl, idx) => ({ ...lvl, index: idx }))
      .sort((a, b) => b.height - a.height);
    sorted.forEach((lvl) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quality-option";
      btn.dataset.level = lvl.index;
      btn.innerHTML = `<span class="check-icon"></span> ${lvl.height}p`;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        hls.currentLevel = lvl.index;
        updateActiveQualityUI(lvl.index);
        qualityMenu.classList.remove("show");
      });
      qualityList.appendChild(btn);
    });
  }

  function updateActiveQualityUI(activeIndex) {
    if (!qualityList) return;
    const buttons = qualityList.querySelectorAll(".quality-option");
    buttons.forEach((btn) => {
      const isMatch = parseInt(btn.dataset.level, 10) === activeIndex;
      btn.classList.toggle("active", isMatch);
      const icon = btn.querySelector(".check-icon");
      if (icon) icon.textContent = isMatch ? "✓" : "";
    });
  }

  function populateMp4Quality() {
    if (!qualityList) return;
    qualityList.innerHTML = "";

    const hdBtn = document.createElement("button");
    hdBtn.type = "button";
    hdBtn.className = "quality-option active";
    hdBtn.dataset.level = "1080";
    hdBtn.innerHTML = `<span class="check-icon">✓</span> 1080p Full HD`;
    hdBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      updateMp4QualityUI("1080");
      qualityMenu.classList.remove("show");
    });
    qualityList.appendChild(hdBtn);

    const autoBtn = document.createElement("button");
    autoBtn.type = "button";
    autoBtn.className = "quality-option";
    autoBtn.dataset.level = "auto";
    autoBtn.innerHTML = `<span class="check-icon"></span> Auto`;
    autoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      updateMp4QualityUI("auto");
      qualityMenu.classList.remove("show");
    });
    qualityList.appendChild(autoBtn);
  }

  function updateMp4QualityUI(activeLevel) {
    if (!qualityList) return;
    const buttons = qualityList.querySelectorAll(".quality-option");
    buttons.forEach((btn) => {
      const isMatch = btn.dataset.level === activeLevel;
      btn.classList.toggle("active", isMatch);
      const icon = btn.querySelector(".check-icon");
      if (icon) icon.textContent = isMatch ? "✓" : "";
    });
  }

  // Fullscreen Toggle
  if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!document.fullscreenElement) {
        if (container.requestFullscreen) {
          container.requestFullscreen();
        } else if (container.webkitRequestFullscreen) {
          container.webkitRequestFullscreen();
        } else if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        }
      }
    });

    document.addEventListener("fullscreenchange", () => {
      const isFs = !!document.fullscreenElement;
      const fsIcon = fullscreenBtn.querySelector(".fs-icon");
      const exitFsIcon = fullscreenBtn.querySelector(".exit-fs-icon");
      if (fsIcon && exitFsIcon) {
        fsIcon.style.display = isFs ? "none" : "block";
        exitFsIcon.style.display = isFs ? "block" : "none";
      }
    });
  }

  // Controls Auto-Hide
  container.addEventListener("mousemove", () => {
    container.classList.add("show-controls");
    clearTimeout(hideControlsTimeout);
    hideControlsTimeout = setTimeout(() => {
      if (isPlaying) {
        container.classList.remove("show-controls");
      }
    }, 2500);
  });

  // Video Ended -> Show End Screen
  video.addEventListener("ended", () => {
    isPlaying = false;
    container.classList.remove("playing");
    if (endScreen) endScreen.style.display = "flex";
  });

  if (watchAgainBtn) {
    watchAgainBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (endScreen) endScreen.style.display = "none";
      video.currentTime = 0;
      video.play();
      isPlaying = true;
      container.classList.add("playing");
    });
  }
}

/* ==========================================================================
   3. Funnel CTA Button Entrance
   ========================================================================== */
function initFunnelButton() {
  const btn = document.querySelector(".funnel-button");
  if (!btn) return;

  setTimeout(() => {
    btn.classList.add("revealed");
  }, 150);
}

/* ==========================================================================
   4. Lead Capture Opt-In Modal Gate
   ========================================================================== */
function initLeadCapture() {
  const modalOverlay = document.getElementById("lead-modal-overlay");
  const form = document.getElementById("lead-capture-form");
  const nameInput = document.getElementById("lead-name");
  const phoneInput = document.getElementById("lead-phone");
  const emailInput = document.getElementById("lead-email");
  const submitBtn = document.getElementById("modal-submit-btn");

  if (!modalOverlay || !form) return;

  const LEAD_KEY = "airevolution_lead_captured";
  const hasCaptured = localStorage.getItem(LEAD_KEY) === "true";

  if (!hasCaptured) {
    document.body.classList.add("modal-active");
    setTimeout(() => {
      modalOverlay.classList.add("active");
    }, 100);
  } else {
    modalOverlay.style.display = "none";
  }

  // Field validation helper
  function validateField(input, condition) {
    const group = input.closest(".form-group");
    if (!condition) {
      group.classList.add("has-error");
      return false;
    } else {
      group.classList.remove("has-error");
      return true;
    }
  }

  nameInput.addEventListener("input", () => {
    validateField(nameInput, nameInput.value.trim().length >= 2);
  });

  phoneInput.addEventListener("input", () => {
    const digits = phoneInput.value.replace(/\D/g, "");
    validateField(phoneInput, digits.length >= 10);
  });

  emailInput.addEventListener("input", () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    validateField(emailInput, emailRegex.test(emailInput.value.trim()));
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const email = emailInput.value.trim();

    const isNameValid = validateField(nameInput, name.length >= 2);
    const digits = phone.replace(/\D/g, "");
    const isPhoneValid = validateField(phoneInput, digits.length >= 10);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isEmailValid = validateField(emailInput, emailRegex.test(email));

    if (!isNameValid || !isPhoneValid || !isEmailValid) {
      return;
    }

    // Show loading state
    submitBtn.classList.add("loading");
    submitBtn.disabled = true;

    const leadData = {
      leadId: window.AIR ? AIR.uid("L") : "L_" + Date.now(),
      name,
      phone,
      email,
      timestamp: new Date().toISOString(),
    };

    // Store in browser localStorage
    try {
      const storedLeads = JSON.parse(
        localStorage.getItem("airevolution_leads") || "[]",
      );
      storedLeads.push(leadData);
      localStorage.setItem("airevolution_leads", JSON.stringify(storedLeads));
      localStorage.setItem(LEAD_KEY, "true");
    } catch (err) {
      console.warn("Storage error:", err);
    }

    // Save to Google Sheet (queued + retried automatically if offline)
    try {
      if (window.AIR) await AIR.saveLead(leadData);
    } catch (netErr) {
      console.log("Lead queued for retry:", netErr);
    }

    // Polished unlocking animation
    setTimeout(() => {
      modalOverlay.classList.remove("active");
      modalOverlay.classList.add("closing");

      setTimeout(() => {
        modalOverlay.style.display = "none";
        document.body.classList.remove("modal-active");

        // Focus big play button so user can immediately watch
        const bigPlayBtn = document.getElementById("big-play-btn");
        if (bigPlayBtn) {
          bigPlayBtn.focus();
        }
      }, 400);
    }, 600);
  });

  // Global helper to reset lead capture anytime for testing in console
  window.resetLeadCapture = function () {
    localStorage.removeItem(LEAD_KEY);
    location.reload();
  };

  const resetGateBtn = document.getElementById("reset-gate-btn");
  if (resetGateBtn) {
    resetGateBtn.addEventListener("click", () => {
      window.resetLeadCapture();
    });
  }
}

/* ==========================================================================
   5. Calendly Appointment Booking & Thank-You Page Flow
   ========================================================================== */
const CALENDLY_CONFIG = {
  // Update this to your active Calendly URL whenever ready:
  url: "https://calendly.com/vivek-shyam/consulting",
  thankYouUrl: "thank-you.html",
  primaryColor: "e6a13b",
  textColor: "ffffff",
  backgroundColor: "0a0a0c",
};

function initCalendly() {
  const triggers = document.querySelectorAll(
    ".book-call-trigger, #funnel-cta, #end-cta-btn",
  );

  function getLatestLead() {
    try {
      const raw = localStorage.getItem("airevolution_leads");
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) {
          return list[list.length - 1];
        }
      }
    } catch (e) {
      console.warn("Could not read stored lead:", e);
    }
    return null;
  }

  function openCalendly() {
    const lead = getLatestLead();
    const name = lead && lead.name ? lead.name : "";
    const email = lead && lead.email ? lead.email : "";
    const phone = lead && lead.phone ? lead.phone : "";

    // If official Calendly widget script is loaded, launch dark themed popup
    if (
      window.Calendly &&
      typeof window.Calendly.initPopupWidget === "function"
    ) {
      window.Calendly.initPopupWidget({
        url: CALENDLY_CONFIG.url,
        prefill: {
          name: name,
          email: email,
          customAnswers: {
            a1: phone,
          },
        },
        pageSettings: {
          backgroundColor: CALENDLY_CONFIG.backgroundColor,
          hideEventTypeDetails: false,
          hideLandingPageDetails: false,
          primaryColor: CALENDLY_CONFIG.primaryColor,
          textColor: CALENDLY_CONFIG.textColor,
        },
      });
    } else {
      // Direct tab fallback with prefilled query parameters
      const params = new URLSearchParams();
      if (name) params.set("name", name);
      if (email) params.set("email", email);
      if (phone) params.set("a1", phone);

      const sep = CALENDLY_CONFIG.url.includes("?") ? "&" : "?";
      const fullUrl = CALENDLY_CONFIG.url + sep + params.toString();
      window.open(fullUrl, "_blank", "noopener,noreferrer");
    }
  }

  // Bind click handlers to all Book a Call triggers
  triggers.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openCalendly();
    });
  });

  // Listen for Calendly event scheduled message from widget
  window.addEventListener("message", (e) => {
    if (
      e.data &&
      (e.data.event === "calendly.event_scheduled" ||
        (e.data.action && e.data.action === "calendly.event_scheduled"))
    ) {
      console.log("Appointment confirmed! Redirecting to thank-you page...");
      try {
        localStorage.setItem(
          "airevolution_booking_confirmed",
          JSON.stringify({
            confirmedAt: new Date().toISOString(),
            lead: getLatestLead(),
          }),
        );
      } catch (err) {}

      // Smooth transition to thank-you page
      setTimeout(() => {
        window.location.href = CALENDLY_CONFIG.thankYouUrl;
      }, 600);
    }
  });

  // Expose helper to console for testing
  window.openCalendlyBooking = openCalendly;
  window.simulateBookingSuccess = function () {
    window.postMessage({ event: "calendly.event_scheduled" }, "*");
  };
}
