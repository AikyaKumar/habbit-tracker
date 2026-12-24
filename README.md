# Day by day — Monthly Habit Tracker

Dr. Isil Berkun is an AI educator and strategist and the founder of DigiFab.AI. She brings nearly a decade of experience leading applied machine learning and deep learning projects at Intel.

This habit tracker builds on the base project structure provided with Dr. Berkun’s course, then extends it into a personal monthly tracker.

## My habit tracker

This is my personal, local-first habit tracker. The monthly calendar shows completed habits at a glance; choose a week to review and update daily details. Each habit has its own color, and streaks continue across month boundaries. A current streak counts through today or yesterday and resets after a missed day.

The tracker includes:

- **Drink water:** mark the habit complete and fill or empty eight individual glasses for each day.
- **Applications:** add a company, contact details, and direct application link. An application counts only when all three are provided, and the daily total updates automatically.
- **Deutsch lernen:** record Hören, Lesen, and Sprachbausteine scores as a Mock Test or Other Practice Books. For books, enter a separate test count and marks for each section. Mark class attendance, speaking practice, and whether I wrote a letter; saved scores, class, and speaking count toward the streak.
- **Walking and exercise:** mark each day complete and optionally record minutes.
- **Reading:** mark the habit complete for each day.

Check-ins and logs are saved in this browser’s local storage. They persist after a refresh but do not sync to other devices or browsers.

## Run locally

Build the static app:

```sh
npm run build
```

Serve the built files from the project directory:

```sh
python3 -m http.server 8000 --directory dist
```

Then open [http://localhost:8000](http://localhost:8000) in a browser. Stop the local server with `Ctrl+C`.

## Verify

Run the habit utility tests with:

```sh
npm test
```
