"use strict";

const loginForm = document.getElementById("adminLoginForm");
const keyInput = document.getElementById("adminKey");
const message = document.getElementById("adminMessage");
const loginPanel = document.getElementById("loginPanel");
const submissionsPanel = document.getElementById("submissionsPanel");
const bookingsList = document.getElementById("bookingsList");
const enquiriesList = document.getElementById("enquiriesList");
const logoutButton = document.getElementById("logoutButton");
let adminKey = "";

function addText(parent, tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text || "—";
  if (className) element.className = className;
  parent.appendChild(element);
  return element;
}

function createLeadCard(record, isBooking) {
  const card = document.createElement("article");
  card.className = "lead";
  const title = isBooking ? `${record.date || "Date request"} · ${record.name}` : record.name;
  addText(card, "h3", title);
  addText(card, "p", `Mobile: ${record.mobile}`);
  addText(card, "p", `Project: ${record.project}`);
  if (record.venue) addText(card, "p", `Venue: ${record.venue}`);
  if (record.hours) addText(card, "p", `Hours: ${record.hours}`);
  if (record.budget) addText(card, "p", `Budget: ${record.budget}`);
  if (record.details) addText(card, "p", `Details: ${record.details}`);
  addText(card, "p", `Received: ${new Date(record.createdAt).toLocaleString("en-IN")}`, "lead-meta");
  if (record.status) addText(card, "p", `Status: ${record.status}`);
  return card;
}

function renderRecords(container, records, isBooking) {
  container.replaceChildren();
  if (!records.length) {
    addText(container, "p", "No submissions received yet.", "admin-empty");
    return;
  }
  records.forEach(record => container.appendChild(createLeadCard(record, isBooking)));
}

async function loadSubmissions(key) {
  message.textContent = "Checking admin key...";
  const response = await fetch("/api/admin/submissions", {
    headers: { "x-admin-key": key },
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Could not load submissions.");

  adminKey = key;
  renderRecords(bookingsList, data.bookings || [], true);
  renderRecords(enquiriesList, data.enquiries || [], false);
  loginPanel.hidden = true;
  submissionsPanel.hidden = false;
  document.getElementById("loadedMessage").textContent = `Loaded ${(data.bookings || []).length} booking request(s) and ${(data.enquiries || []).length} enquiry/enquiries.`;
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await loadSubmissions(keyInput.value.trim());
  } catch (error) {
    message.textContent = error.message;
  }
});

logoutButton.addEventListener("click", () => {
  adminKey = "";
  keyInput.value = "";
  submissionsPanel.hidden = true;
  loginPanel.hidden = false;
  message.textContent = "You have been logged out.";
});
