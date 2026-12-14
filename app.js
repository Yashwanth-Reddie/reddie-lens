/*
  Yash Lens Flow — portfolio interactions
  Replace the sample Unsplash image URLs with your own photography when ready.
  To enable a film, add its public MP4 URL to the matching videoUrl below.
*/

const portfolioItems = [
  { title: "Swayambhu Movie Promotion", place: "Chennai", category: "Events", image: "assets/DSC00842.JPG", alt: "Evening event reception" },
  { title: "Cultural fest", place: "Chennai", category: "Events", image: "assets/DSC04101.JPG", alt: "Crowd at a live event" },
  { title: "Veera Dheera Sooran Audio Launch", place: "Chennai", category: "Events", image: "assets/DSC00315.JPG", alt: "Dinner table at a celebration" },
  { title: "Swayambhu Movie Promotion", place: "Chennai", category: "Events", image: "assets/DSC00665.JPG", alt: "Conference audience" },
  { title: "Cultural fest", place: "Chennai", category: "Events", image: "assets/IMG_2963.JPG", alt: "Wedding couple" },
  { title: "Swayambhu Movie Promotion", place: "Chennai", category: "Events", image: "assets/DSC00893.JPG", alt: "Couple after their wedding ceremony" },
  { title: "Cultural fest", place: "Chennai", category: "Events", image: "assets/IMG_9127.JPG", alt: "Wedding rings and details" },
  { title: "Live Concert", place: "Chennai", category: "Portraits", image: "assets/ONS09452.JPG", alt: "Couple portrait in a field" },
  { title: "DJ Night", place: "Chennai", category: "Events", image: "assets/2W7A0176.jpg", alt: "Bride in soft morning light" },
  { title: "Late Night Crowd", place: "Chennai", category: "Crowd", image: "assets/2W7A0279.jpg", alt: "Portrait in window light" },
  { title: "Live Concert", place: "Chennai", category: "Portraits", image: "assets/DSC01449.JPG", alt: "Low-key portrait of a man" },
  { title: "Veera Dheera Sooran Audio Launch", place: "Chennai", category: "Events", image: "assets/2W7A9266.jpg", alt: "Environmental portrait" },
  { title: "Village Culture", place: "Kerala", category: "Portraits", image: "assets/IMG_5491.JPG", alt: "Candid daylight portrait" },
  { title: "Village Culture", place: "Kerala", category: "Portraits", image: "assets/IMG_5493.JPG", alt: "Mountain ridge at sunrise" },
  { title: "Converting water", place: "Tamil Nadu", category: "Travel", image: "assets/IMG_5495.JPG", alt: "Lake and mountains" },
  { title: "Harvesting white gold.", place: "Tamil Nadu", category: "Travel", image: "assets/IMG_5497.PNG", alt: "Open road and landscape" },
];

const films = [
  {
    title: "Cultural Fest — Event Recap",
    type: "Event film",
    duration: "49 Sec",
    videoUrl: "videos/4.MP4",
    image: portfolioItems[3].image
  },
 {
    title: "Cultural Fest — Event Recap",
    type: "Event film",
    duration: "1 min",
    videoUrl: "videos/5.MP4",
    image: portfolioItems[10].image
  },
   {
    title: "Onam Fest",
    type: "Event Recap",
    duration: "34 Sec",
    videoUrl: "videos/1.MP4",
    image: portfolioItems[12].image
  }
];

const galleryGrid = document.getElementById("galleryGrid");
const filterButtons = document.querySelectorAll(".filter-button");
const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxCaption = document.getElementById("lightboxCaption");
let visibleItems = [...portfolioItems];
let currentLightboxIndex = 0;
let toastTimer;

function renderGallery(items) {
  visibleItems = items;
  galleryGrid.innerHTML = items.map((item, index) => `
    <article class="gallery-item">
      <button class="gallery-trigger" type="button" data-gallery-index="${index}" aria-label="Open ${escapeHTML(item.title)} photo">
        <img src="${item.image}" alt="${escapeHTML(item.alt)}" loading="lazy" />
      </button>
      <div class="gallery-meta">
        <span class="gallery-title">${escapeHTML(item.title)}${item.place ? ` — ${escapeHTML(item.place)}` : ""}</span>
        <span class="gallery-category">${escapeHTML(item.category)}</span>
      </div>
    </article>
  `).join("");

  galleryGrid.querySelectorAll(".gallery-trigger").forEach(button => {
    button.addEventListener("click", () => openLightbox(Number(button.dataset.galleryIndex)));
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    filterButtons.forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    renderGallery(filter === "All" ? portfolioItems : portfolioItems.filter(item => item.category === filter));
  });
});

function openLightbox(index) {
  currentLightboxIndex = index;
  const item = visibleItems[currentLightboxIndex];
  lightboxImage.src = item.image;
  lightboxImage.alt = item.alt;
  lightboxCaption.textContent = `${item.title}${item.place ? ` — ${item.place}` : ""}`;
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
}

function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
}

function moveLightbox(direction) {
  if (!visibleItems.length) return;
  currentLightboxIndex = (currentLightboxIndex + direction + visibleItems.length) % visibleItems.length;
  openLightbox(currentLightboxIndex);
}

document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
document.getElementById("lightboxPrev").addEventListener("click", () => moveLightbox(-1));
document.getElementById("lightboxNext").addEventListener("click", () => moveLightbox(1));
lightbox.addEventListener("click", event => { if (event.target === lightbox) closeLightbox(); });

function renderFilms() {
  const grid = document.getElementById("filmsGrid");
  grid.innerHTML = films.map((film, index) => `
    <button class="film-card" type="button" data-film-index="${index}" aria-label="Play ${escapeHTML(film.title)}">
      <div class="film-image">
        <img src="${film.image}" alt="${escapeHTML(film.title)} poster" loading="lazy" />
        <span class="play-icon" aria-hidden="true">▶</span>
      </div>
      <div class="film-meta">
        <div><div class="film-title">${escapeHTML(film.title)}</div><div class="film-type">${escapeHTML(film.type)}</div></div>
        <span class="film-duration">${escapeHTML(film.duration)}</span>
      </div>
    </button>
  `).join("");
  grid.querySelectorAll(".film-card").forEach(button => {
    button.addEventListener("click", () => openFilm(films[Number(button.dataset.filmIndex)]));
  });
}

function openFilm(film) {
  const modal = document.getElementById("videoModal");
  const content = document.getElementById("videoModalContent");
  if (film.videoUrl) {
    content.innerHTML = `<h2>${escapeHTML(film.title)}</h2><video controls autoplay playsinline src="${film.videoUrl}"></video>`;
  } else {
    content.innerHTML = `<div class="eyebrow light-eyebrow" style="justify-content:center">FILM PREVIEW</div><h2 style="font-family:var(--serif);font-weight:400">${escapeHTML(film.title)}</h2><p>The original page's video file is not included in the public page details. Add your MP4 link to this film's <code>videoUrl</code> in <code>app.js</code> to play it here.</p>`;
  }
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");
}

function closeFilm() {
  const modal = document.getElementById("videoModal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  const video = modal.querySelector("video");
  if (video) video.pause();
  document.body.classList.remove("no-scroll");
}
document.getElementById("videoClose").addEventListener("click", closeFilm);
document.getElementById("videoModal").addEventListener("click", event => { if (event.target.id === "videoModal") closeFilm(); });

// Mobile navigation
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

// Enquiry form: submit to the Node.js backend and save the request on the server.
const enquiryForm = document.getElementById("enquiryForm");
const formMessage = document.getElementById("formMessage");

enquiryForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!enquiryForm.reportValidity()) return;

  const submitButton = enquiryForm.querySelector('button[type="submit"]');
  const originalButtonText = submitButton.innerHTML;
  const formData = new FormData(enquiryForm);
  const payload = Object.fromEntries(formData.entries());

  submitButton.disabled = true;
  submitButton.textContent = "Sending...";
  formMessage.textContent = "Submitting your enquiry securely...";

  try {
    const response = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Unable to submit your enquiry. Please try again.");

    formMessage.textContent = "Thank you! Your enquiry has been received. Yashwanth will contact you soon.";
    formMessage.classList.add("success-message");
    enquiryForm.reset();
  } catch (error) {
    formMessage.textContent = error.message || "Unable to connect to the server. Please try again.";
    formMessage.classList.remove("success-message");
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = originalButtonText;
  }
});

// Shared toast helper used by the booking page if needed.
window.showYashToast = function(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
};

document.getElementById("year").textContent = new Date().getFullYear();
renderGallery(portfolioItems);
renderFilms();

document.addEventListener("keydown", event => {
  if (event.key === "Escape") { closeLightbox(); closeFilm(); }
  if (lightbox.classList.contains("open") && event.key === "ArrowLeft") moveLightbox(-1);
  if (lightbox.classList.contains("open") && event.key === "ArrowRight") moveLightbox(1);
});
