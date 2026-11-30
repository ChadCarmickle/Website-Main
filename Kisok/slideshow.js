/* =========================================================
   2. SLIDESHOW
   ========================================================= */

// Image paths for courses (Software Dev, Cybersecurity, Networking, etc.) 
const courseImages = [
  "courses/IvyTechCourseInfo_1.png"
];

// Event paths for events (Open House, Career Fair, etc.)
const eventImages = [
  "events/event_1.png",
  "events/event_2.png",
  "events/event_3.png",
  "events/event_4.png",
  "events/event_5.png",
  "events/event_6.png",
  "events/event_7.png",
  "events/event_8.png",
  "events/event_9.png",
  "events/event_10.png",
  "events/event_11.png",
  "events/event_12.png",

]

const departmentVideos = [
  "videos/video_2.mp4",
  "videos/video_3.mp4", 
  "videos/video_4.mp4"
  
];


let videoIndex = 0;
let videoQueue = [];       // videos waiting their turn — only played on an unattended (auto) advance
let currentVideoEl = null; // the department video currently inserted/playing in the slideshow, if any

// Set bar colors
document.getElementById("alert-bar-top").style.backgroundColor = NEWS_BANNER_Color;
document.getElementById("alert-bar-bot").style.backgroundColor = NEWS_BANNER_Color;

// Update every alert text
document.querySelectorAll(".AlertBar_Text").forEach(element => {
    element.textContent = NEWS_BANNER_Text;
});


// Updates the alert bar based on user settings. 
function updateAlertBars() {
  const alertBars = document.querySelectorAll(".alert-bar");
  alertBars.forEach((bar) => {
    bar.style.display = NEWS_BANNER ? "block" : "none";

  });
}

const slideshowEl = document.getElementById("slideshow");
let currentSlide = 0;
let allSlides = [];
let slideshowInterval = null;
let resumeTimeout = null;
let isPlaying = true;



// Cancels the video if prev or next is clicked. 
function cancelActiveVideo() {
    const video = currentVideoEl;
    if (!video) return;

    currentVideoEl = null;

    video.pause();
    video.remove();
    video.removeAttribute("src");
    video.load();
}

// Build the interleaved slideshow array
function buildInterleavedSlideshow() {
  allSlides = [];
  const totalBatches = Math.ceil(courseImages.length / COURSES_PER_BATCH);
  
  // Add initial events
  eventImages.forEach(src => allSlides.push(src));
  
  for (let i = 0; i < totalBatches; i++) {
    const start = i * COURSES_PER_BATCH;
    const batch = courseImages.slice(start, start + COURSES_PER_BATCH);
    allSlides.push(...batch);
    // Add event after each batch of courses
    if (i < totalBatches - 1) {
      eventImages.forEach(src => allSlides.push(src));
    }
  }
  
  // Add final events
  eventImages.forEach(src => allSlides.push(src));

  slideshowEl.innerHTML = '';
  
  allSlides.forEach((src, index) => {
    const img = document.createElement("img");
    img.src = src;
    img.alt = `Slide ${index + 1}`;
    if (index === 0) img.classList.add("active");
    slideshowEl.appendChild(img);
  });
  
  console.log("Built", allSlides.length, "slides");
}


let fadeTimeout = null;
let transitionVersion = 0;
const GAP_DURATION = 500;

function cancelSlideTransition() {
    transitionVersion++;

    if (fadeTimeout !== null) {
        clearTimeout(fadeTimeout);
        fadeTimeout = null;
    }
}

function showSlide(index) {
const slides = slideshowEl.querySelectorAll("img");
    if (slides.length === 0) return;

    cancelSlideTransition();
    cancelActiveVideo();

    currentSlide = ((index % slides.length)
        + slides.length) % slides.length;

    const nextImg = slides[currentSlide];
    const version = transitionVersion;

    slides.forEach(img => {
        img.classList.remove("active");
    });

    fadeTimeout = setTimeout(() => {

        if (version !== transitionVersion || currentVideoEl) return;

        fadeTimeout = null;

        slides.forEach(img => {
            img.classList.remove("active");
            img.style.visibility = "hidden";
        });

        nextImg.style.visibility = "visible";

        void nextImg.offsetWidth;

        nextImg.classList.add("active");

    }, GAP_DURATION);
}


function showNextSlide() {
  showSlide(currentSlide + 1);
}

function startAutoPlay() {
    stopAutoPlay();

    if (!isPlaying || currentVideoEl) return;

    slideshowInterval = setInterval(
        autoAdvance,
        SLIDE_INTERVAL_MS
    );
}

// Called only by the unattended autoplay timer (never by manual next/prev/swipe).
// If a video is queued and waiting, this is its moment to play; otherwise just
// advance to the next image like normal.
function autoAdvance() {
    if (!isPlaying || currentVideoEl) return;

    if (videoQueue.length > 0) {
        insertAndShowVideo(videoQueue.shift());
        return;
    }

    showNextSlide();
}
function finishActiveVideo(video) {
    if (currentVideoEl !== video) return;

    cancelActiveVideo();
    showNextSlide();

    if (isPlaying) startAutoPlay();
}

function resumeActiveVideo() {
    const video = currentVideoEl;
    if (!video) return;

    video.play().catch(error => {
        if (
            currentVideoEl !== video ||
            !isPlaying ||
            error.name === "AbortError"
        ) return;

        console.warn("[Slideshow] Video playback failed:", error);

        finishActiveVideo(video);
    });
}

function insertAndShowVideo(src) {
    stopAutoPlay();
    cancelSlideTransition();
    cancelActiveVideo();

    // Completely hide all slideshow images
    slideshowEl.querySelectorAll("img").forEach(img => {
        img.classList.remove("active");
        img.style.visibility = "hidden";
    });

    const videoEl = document.createElement("video");

    videoEl.src = src;
    videoEl.autoplay = true;
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.classList.add("active");

    currentVideoEl = videoEl;

    videoEl.addEventListener("playing", () => {
        if (currentVideoEl === videoEl) {
            videoEl.muted = false;
        }
    }, { once: true });

    videoEl.addEventListener("ended", () => {
        finishActiveVideo(videoEl);
    });

    videoEl.addEventListener("error", () => {
        if (currentVideoEl !== videoEl) return;

        console.warn("[Slideshow] Unable to load video:", src);

        finishActiveVideo(videoEl);
    });

    slideshowEl.appendChild(videoEl);
    resumeActiveVideo();
}

// Schedules a video to play — it's added to the queue and will only be
function playScheduledVideo() {
  if (departmentVideos.length === 0) return;
  if (videoQueue.length > 0 || currentVideoEl) return; // already have one waiting or playing
  const videoSrc = departmentVideos[videoIndex % departmentVideos.length];
  videoIndex++;
  videoQueue.push(videoSrc);
}

function stopAutoPlay() {
  if (slideshowInterval) {
    clearInterval(slideshowInterval);
    slideshowInterval = null;
  }
}

/* =========================================================
   FLOATING SLIDESHOW NOTIFICATION
   ========================================================= */

let notificationTimeout = null;

function showSlideshowNotification(message, position = "center") {

    const notification = document.getElementById(
        "slideshow-notification"
    );

    if (!notification) return;

    // Clear previous notification
    clearTimeout(notificationTimeout);

    // Reset animation and position
    notification.classList.remove(
        "visible", "previous", "next"
    );

    notification.textContent = message;

    // Set notification position
    if (position !== "center") {
        notification.classList.add(position);
    }

    // Restart animation
    void notification.offsetWidth;

    notification.classList.add("visible");

    // Remove notification after 4 seconds
    notificationTimeout = setTimeout(() => {
        notification.classList.remove(
            "visible", "previous", "next"
        );

        notification.textContent = "";
    }, 4000);
}



/* =========================================================
   AUTO-RESUME COUNTDOWN
   ========================================================= */
   
function scheduleAutoResume() {
  if (resumeTimeout) clearTimeout(resumeTimeout);
  if (resumeCountdownInterval) clearInterval(resumeCountdownInterval);

  resumeCountdown = AUTO_RESUME_DELAY / 1000;
  updateSlideshowCountdown();

  resumeCountdownInterval = setInterval(() => {
    resumeCountdown--;
    updateSlideshowCountdown();

    if (resumeCountdown <= 0) {
      clearInterval(resumeCountdownInterval);
    }
  }, 1000);

resumeTimeout = setTimeout(() => {
    isPlaying = true;
    const toggleBtn = document.getElementById("toggle-play");
    if (toggleBtn) {
      toggleBtn.childNodes[0].textContent = "❚❚";// update icon only, keep the countdown span intact
    }
    if (currentVideoEl) {
      resumeActiveVideo();// resume the video that was paused, rather than restarting image autoplay
    } else {
      startAutoPlay();
    }
    hideSlideshowCountdown();
  }, AUTO_RESUME_DELAY);
}

function updateSlideshowCountdown() {
  if (!slideshowCountdownEl) return;

  if (resumeCountdown <= 30 && resumeCountdown > 0) {
    slideshowCountdownEl.textContent = `(${resumeCountdown}s)`;
    slideshowCountdownEl.classList.remove("hidden");
  } else {
    slideshowCountdownEl.textContent = "";
    slideshowCountdownEl.classList.add("hidden");
  }
}

function hideSlideshowCountdown() {
  if (slideshowCountdownEl) {
    slideshowCountdownEl.textContent = "";
    slideshowCountdownEl.classList.add("hidden");
  }
  if (resumeCountdownInterval) {
    clearInterval(resumeCountdownInterval);
    resumeCountdownInterval = null;
  }
  if (resumeTimeout) {
    clearTimeout(resumeTimeout);
    resumeTimeout = null;
  }
}



// Initialize the slideshow
buildInterleavedSlideshow();
startAutoPlay(); 
updateAlertBars();
setInterval(playScheduledVideo, VIDEO_INTERVAL_MS);


// === Slideshow Button Controls ===

document.getElementById("next-slide").addEventListener("click", () => {
    window.analytics.logEvent("slideshow_next");

    showSlideshowNotification("Viewing next slide", "next");

    cancelActiveVideo();
    showNextSlide();

    if (isPlaying) startAutoPlay();
});

document.getElementById("prev-slide").addEventListener("click", () => {
    window.analytics.logEvent("slideshow_prev");

    showSlideshowNotification("Viewing previous slide", "previous");

    cancelActiveVideo();
    showSlide(currentSlide - 1);

    if (isPlaying) startAutoPlay();
});

// Toggle play/pause functionality
const toggleBtn = document.getElementById("toggle-play");
toggleBtn.addEventListener("click", () => {
  isPlaying = !isPlaying;

  window.analytics.logEvent("slideshow_toggle", { 
    state: isPlaying ? "play" : "pause" 
  });
  
  if (isPlaying) {
    toggleBtn.childNodes[0].textContent = "❚❚ ";
    showSlideshowNotification("Slideshow resumed");
    if (currentVideoEl) {
      resumeActiveVideo(); // resume the paused video
    } else {
      cancelActiveVideo();
      stopAutoPlay();
      startAutoPlay();
    }
    hideSlideshowCountdown(); // clears timer + hides countdown on manual resume
  } else {
      toggleBtn.childNodes[0].textContent = "► ";
      showSlideshowNotification(
      `Slideshow paused for ${AUTO_RESUME_DELAY / 60000} mins`
      );
    if (currentVideoEl) {
      currentVideoEl.pause(); // pause the video in place instead of removing/resetting it
    } else {
      stopAutoPlay();
    }
    scheduleAutoResume();
  }
});




// =========================================================
// SWIPE GESTURE CONTROLS
// Lets a finger-swipe on the slideshow move to the next/previous
// slide, the same way the ❮ / ❯ buttons do.
// =========================================================
const slideshowContainer = document.getElementById("slideshow-container");
const SWIPE_THRESHOLD = 50; // minimum horizontal distance (px) to count as a swipe

let touchStartX = 0;
let touchStartY = 0;

slideshowContainer.addEventListener("touchstart", (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

slideshowContainer.addEventListener("touchend", (e) => {
  const touchEndX = e.changedTouches[0].clientX;
  const touchEndY = e.changedTouches[0].clientY;
  const deltaX = touchEndX - touchStartX;
  const deltaY = touchEndY - touchStartY;

  // Ignore swipes that are more vertical than horizontal (likely scrolling, not paging)
  if (Math.abs(deltaX) < Math.abs(deltaY)) return;
  if (Math.abs(deltaX) < SWIPE_THRESHOLD) return;

if (deltaX < 0) {

  // log data. 
  window.analytics.logEvent("swipe", { direction: "left" });
  // Swipe left = next slide
  cancelActiveVideo();
  flashSwipeArrow("left");
  showNextSlide();

} else {
  window.analytics.logEvent("swipe", { direction: "right" });
  // Swipe right = previous slide
  cancelActiveVideo();
  flashSwipeArrow("right");
  showSlide(currentSlide - 1);

}

  if (isPlaying) startAutoPlay(); // reset the autoplay timer, same as the button controls
}, { passive: true });


// =====================================================
// SWIPE VISUAL FEEDBACK
// Flashes the matching arrow button when a swipe occurs.
// =====================================================

function flashSwipeArrow(direction) {

  const button = direction === "left"
    ? document.getElementById("next-slide")
    : document.getElementById("prev-slide");

  if (!button) return;

  // Restart animation if triggered quickly multiple times
  button.classList.remove("swipe-feedback");

  void button.offsetWidth;

  button.classList.add("swipe-feedback");

  setTimeout(() => {
    button.classList.remove("swipe-feedback");
  }, 400);
}