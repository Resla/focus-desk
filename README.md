# Focus Desk

A minimal Pomodoro timer with daily session tracking. Built for showing up — one focus block at a time.

## Features

- **Custom focus & break durations** — configure intervals in settings (default 25 / 5 min)
- **Task labels** — tag each focus block with what you're working on
- **Start, pause, and reset** with a circular progress ring
- **Accurate timing** — timestamp-based countdown that stays correct when the tab is backgrounded
- **Browser notifications** — get alerted when a block finishes (optional)
- **Auto-start break** — optionally begin your break timer automatically after focus
- **Daily stats** — total focus time and sessions completed today
- **Session history** — recent blocks saved in your browser
- **Dark mode** — follows system preference or toggle manually
- **Completion chime** — subtle audio when a block finishes
- **No backend** — runs entirely in the browser via `localStorage`

## Live demo

After enabling GitHub Pages, your demo will be at:

```
https://<your-username>.github.io/focus-desk/
```

## Run locally

No build step required. Open `index.html` in any modern browser, or serve the folder:

```bash
# Python
python -m http.server 8080

# Node (npx)
npx serve .
```

Then visit `http://localhost:8080`.

## Deploy to GitHub Pages

1. Create a new public repo on GitHub named `focus-desk`
2. Push this project:

```bash
git init
git add .
git commit -m "Initial commit: Focus Desk Pomodoro timer"
git branch -M main
git remote add origin https://github.com/<your-username>/focus-desk.git
git push -u origin main
```

3. Go to **Settings → Pages → Build and deployment**
4. Set **Source** to **Deploy from a branch**
5. Choose **main** branch, **/ (root)** folder
6. Save — your site will be live in ~1 minute

## Tech stack

- Vanilla HTML, CSS, JavaScript
- [DM Sans](https://fonts.google.com/specimen/DM+Sans) via Google Fonts
- `localStorage` for sessions and settings
- Web Notifications API for completion alerts

## License

MIT
