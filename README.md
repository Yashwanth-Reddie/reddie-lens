# Yash Lens Flow — VS Code project with backend

A responsive photography portfolio recreation with a Node.js backend for storing enquiries and booking requests.

## Project files

- `index.html` — portfolio homepage and general enquiry form
- `booking.html` — date request page and booking form
- `style.css` — responsive visual design
- `app.js` — gallery, filters, lightbox, films and enquiry form submission
- `booking.js` — date calendar and booking form submission
- `server.js` — Node.js HTTP server, API validation, rate limit and JSONL storage
- `admin.html` / `admin.js` — password-protected submissions viewer
- `package.json` — start command (no external npm dependencies)
- `.env.example` — admin-key configuration template

## Requirements

Install Node.js 18 or newer. No database server or `npm install` is needed for this starter backend.

## Run it in VS Code

1. Extract the ZIP and open this folder in VS Code.
2. Copy `.env.example` to a new file named `.env`.
3. Open `.env` and replace `ADMIN_KEY` with a long private password. Do not share or upload this file.
4. Open the VS Code terminal in this folder.
5. Run:

   ```bash
   npm start
   ```

6. Open `http://localhost:3000` in your browser. Do not use Live Server for the backend-connected forms; use the Node server URL.
7. Open `http://localhost:3000/admin.html`, enter the `ADMIN_KEY` value from `.env`, and view incoming enquiries and booking requests.

## API routes

- `GET /api/health` — confirms the server is running
- `POST /api/enquiries` — receives the homepage enquiry form
- `POST /api/bookings` — receives a date request
- `GET /api/admin/submissions` — returns submissions only when the correct `x-admin-key` header is provided

## Where submissions are stored

The server automatically creates a private `data/` folder and appends submissions to:

- `data/enquiries.jsonl`
- `data/bookings.jsonl`

Each line is one JSON record. Back up these files regularly. The admin page displays the most recent 500 records from each file.

## Important deployment notes

- This backend is separate from Base44. It does not read or write Base44's private database or calendar.
- Locally, data is stored on your computer. When deploying, choose a Node.js host with persistent storage or replace the JSONL storage with a managed database (PostgreSQL, MongoDB, etc.). Some free hosting services erase local files when the app restarts or redeploys.
- The forms save submissions to the backend, but this starter does not send SMS or email notifications. You can review submissions in `/admin.html`; email/SMS notification can be added with a mail/SMS provider and private server-side credentials.
- Keep `.env` private. Never put your admin key in `app.js`, `booking.js`, or any frontend HTML/JavaScript.
- Booking submissions are requests only. They do not reserve a date automatically or guarantee calendar availability.
- The public portfolio uses sample Unsplash photos. Replace them with your original photography.

## Test the API

With the server running, open a second terminal and run:

```bash
curl http://localhost:3000/api/health
```

Then submit forms through the website. Valid entries are written to the `data/` directory.

## Java vs JavaScript

This project uses JavaScript in the browser and Node.js on the server. Java is a different language and is not required for this project.
