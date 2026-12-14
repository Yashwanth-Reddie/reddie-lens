/* Local date-request calendar. It does not connect to Base44's booking database. */
const calendarMonth = document.getElementById("calendarMonth");
const calendarDays = document.getElementById("calendarDays");
const selectedDateLabel = document.getElementById("selectedDate");
const selectedDateInput = document.getElementById("selectedDateInput");
const prevMonthButton = document.getElementById("prevMonth");
const nextMonthButton = document.getElementById("nextMonth");
const bookingForm = document.getElementById("bookingForm");
const bookingSuccess = document.getElementById("bookingSuccess");
const params = new URLSearchParams(window.location.search);
const serviceParam = params.get("service");

const today = new Date();
today.setHours(0, 0, 0, 0);
let displayedMonth = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDate = null;

if (serviceParam) {
  const projectSelect = document.getElementById("projectType");
  const matchingOption = [...projectSelect.options].find(option => option.value.toLowerCase() === serviceParam.toLowerCase() || option.text.toLowerCase() === serviceParam.toLowerCase());
  if (matchingOption) projectSelect.value = matchingOption.value;
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
}

function renderCalendar() {
  calendarMonth.textContent = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(displayedMonth);
  calendarDays.innerHTML = "";

  const firstWeekday = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), 1).getDay();
  const daysInMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 0).getDate();
  const daysInPreviousMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), 0).getDate();

  for (let cell = 0; cell < 42; cell++) {
    let date;
    let isOutside = false;
    if (cell < firstWeekday) {
      date = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, daysInPreviousMonth - firstWeekday + cell + 1);
      isOutside = true;
    } else if (cell >= firstWeekday + daysInMonth) {
      date = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, cell - firstWeekday - daysInMonth + 1);
      isOutside = true;
    } else {
      date = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), cell - firstWeekday + 1);
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.textContent = date.getDate();
    button.setAttribute("aria-label", formatLongDate(date));
    if (isOutside) button.classList.add("outside");
    if (date < today) {
      button.disabled = true;
      button.title = "Past dates cannot be requested";
    }
    if (selectedDate && dateKey(date) === dateKey(selectedDate)) {
      button.classList.add("selected");
      button.setAttribute("aria-pressed", "true");
    } else {
      button.setAttribute("aria-pressed", "false");
    }
    button.addEventListener("click", () => {
      if (date < today) return;
      selectedDate = date;
      selectedDateLabel.textContent = formatLongDate(date);
      selectedDateInput.value = dateKey(date);
      bookingSuccess.classList.remove("show");
      renderCalendar();
    });
    calendarDays.appendChild(button);
  }

  const isCurrentMonth = displayedMonth.getFullYear() === today.getFullYear() && displayedMonth.getMonth() === today.getMonth();
  prevMonthButton.disabled = isCurrentMonth || displayedMonth < new Date(today.getFullYear(), today.getMonth(), 1);
  prevMonthButton.style.opacity = prevMonthButton.disabled ? ".35" : "1";
}

prevMonthButton.addEventListener("click", () => {
  displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, 1);
  renderCalendar();
});
nextMonthButton.addEventListener("click", () => {
  displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1);
  renderCalendar();
});

bookingForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!bookingForm.reportValidity()) return;

  if (!selectedDate) {
    bookingSuccess.textContent = "Please choose an event date on the calendar before sending your request.";
    bookingSuccess.classList.add("show");
    return;
  }

  const submitButton = bookingForm.querySelector('button[type="submit"]');
  const originalButtonText = submitButton.innerHTML;
  const payload = Object.fromEntries(new FormData(bookingForm).entries());

  submitButton.disabled = true;
  submitButton.textContent = "Sending...";
  bookingSuccess.textContent = "Submitting your date request securely...";
  bookingSuccess.classList.add("show");

  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Unable to submit your date request. Please try again.");

    bookingSuccess.textContent = "Thank you! Your date request has been saved. Your booking is not confirmed until Yashwanth contacts you.";
    bookingForm.reset();
    selectedDate = null;
    selectedDateInput.value = "";
    selectedDateLabel.textContent = "Choose a date on the calendar";
    renderCalendar();
  } catch (error) {
    bookingSuccess.textContent = error.message || "Unable to connect to the server. Please try again.";
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = originalButtonText;
  }
});

renderCalendar();
