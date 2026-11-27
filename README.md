# Paisa – Expense Tracker

A personal finance tracker built with plain **HTML, CSS and JavaScript**. No frameworks, no libraries, no build step.

**Live demo:** https://YOUR-USERNAME.github.io/paisa-tracker/

![Screenshot](screenshot.png)

## Features
- Add, edit and delete income and expenses with category, date and note
- Dashboard with total balance, monthly income and monthly spending
- Monthly budget with a progress bar that warns at 80% and 100%
- Charts drawn from scratch on `<canvas>`: spending by category (donut) and 6-month income vs spending (bars)
- Recurring monthly payments that are created automatically, without duplicates
- Live currency converter using the Frankfurter REST API, with error handling
- Search, filter by type, and month picker
- Export to CSV, dark mode, and sample data for a quick demo
- Data saved in the browser with `localStorage`

## Tech and concepts
- Semantic HTML, CSS custom properties (theming), CSS Grid and responsive layout
- DOM manipulation, event delegation, form validation
- State management in a single object persisted to `localStorage`
- Canvas 2D API with devicePixelRatio scaling for sharp charts
- `fetch` with `async/await` and `try/catch`
- Escaping user input to prevent HTML injection

## Run locally
Download or clone the repo and open `index.html` in a browser.

## Project structure
```
index.html   structure
style.css    layout, light and dark themes
script.js    state, rendering, charts, recurring logic, converter
```

## Future improvements
Per-category budgets, yearly reports, multi-currency accounts, and a backend with login.
