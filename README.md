# MoneyWise — Pocket Money & Savings Tracker

A responsive, browser-based personal finance tracker built for the IAIB 2026 screening project.

## Features
- Add income and expense records with date, category, amount and optional note.
- Persistent transaction history using browser `localStorage`.
- Edit and delete records; dashboard insights update immediately.
- Search transactions and filter by category or date range.
- Savings goal with target date, progress bar and daily savings calculation.
- Dynamic insights for daily savings needed and top spending category share.
- Seven-day income/expense chart and spending category chart.
- Responsive layout with an iOS-inspired frosted-glass visual treatment.

## Tech stack
- React 18 + Vite
- JavaScript
- Recharts
- Lucide React
- CSS (glassmorphism, responsive layouts)
- Browser localStorage

## Run locally
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
npm run preview
```

## Deployment
Deploy the repository to Netlify. Build command: `npm run build`. Publish directory: `dist`.

## Data and privacy
No account, backend or API key is required. Transactions and the savings goal are stored in the current browser's localStorage. Clearing browser site data will erase them. The starter app includes fictional sample transactions for demonstration; users can delete them.

## AI and tools disclosure
- ChatGPT — planning and code assistance.
- GitHub — source control and repository hosting.
- React, Vite, Recharts and Lucide React — application libraries.
- Netlify — intended hosting platform.

## Notes
This project is a starter implementation. Test all six required feature groups on both desktop and a small phone viewport before submission.