# Open Ledger

An open-source, local-first expense tracker for capturing receipts, organizing business purchases, and exporting tax-time summaries. The interface is an independent project and is not affiliated with SimplyWise.

## Features

- Add expenses and attach a receipt photo from a file picker or mobile camera.
- Categorize purchases, mark business expenses, and add notes.
- Search and filter your records; remove expenses you no longer need.
- Review year-to-date totals, recent activity, category breakdowns, and monthly spending.
- Download all expenses or a selected tax year's deductible category totals as CSV.
- Store records and receipt images in this browser's local storage; no account or server is required.

## Run locally

Open `index.html` in a modern browser, or serve the project folder:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

The app uses sample purchases on first launch. Add a real expense to start a private local dataset. Use the browser's site-data controls to remove locally stored records. Receipt images are limited to 3 MB each.

## Public site

GitHub Pages deploys the `main` branch automatically after the Pages workflow is enabled for the repository. The site URL is <https://nami3x9.github.io/open-receipts/>.

## Privacy and tax note

Expenses and images stay in the current browser profile and are not synced or backed up. Clearing browser storage removes them, so export a CSV backup as needed. The tax report is a record-keeping aid, not tax advice; confirm deductions with a qualified professional.

## License

MIT
