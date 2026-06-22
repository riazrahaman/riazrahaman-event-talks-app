# BigQuery Release Notes Explorer

A premium, modern web application built using Python Flask and plain vanilla HTML, CSS, and JavaScript. It fetches the Google Cloud BigQuery release notes RSS feed, parses it into separate interactive update cards, and lets you search, filter, and tweet specific updates with a custom tweet composer.

## Features

- **Real-time Feed Fetching:** Downloads and parses Google's BigQuery Atom feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`).
- **Inteligent Content Parsing:** Extracts individual updates (e.g., Features, Announcements, Bug Fixes, Issues, Changes, Deprecations) from each daily grouped XML entry using a custom parser.
- **Caching Mechanism:** Cache feed responses for 5 minutes in memory to prevent rate limits and load notes instantly, while supporting manual refresh to skip the cache.
- **Modern Dark Interface:** Responsive grid design using Inter & Outfit typography, glassmorphism headers, glowing borders, custom scrollbars, and colored status badges.
- **Search & Filter:** Instant text-based search (across title, tags, description, and raw content) combined with radioactive filter pills for categories.
- **Skeleton Loading Screen:** Custom loading skeletons that mimic the shape of content cards for a fluid user experience.
- **Tweet Composer Modal:**
  - Automatically formats structured tweet copy.
  - Converts HTML anchor tags to readable plain-text hyperlinks: `text (URL)`.
  - Calculates length restrictions dynamically, ensuring the header, X link, hashtags, and description stay under 280 characters.
  - Character counter with warning colors (orange for near limit, red for over limit).
  - One-click launch to **X (Twitter) Web Intents** with pre-filled content.

## Directory Structure

```text
bq-release-notes/
├── app.py                   # Flask server and XML feed parser
├── requirements.txt         # Python project dependencies
├── README.md                # Project documentation
├── templates/
│   └── index.html           # Core HTML layout & Tweet Composer Modal
└── static/
    ├── css/
    │   └── style.css        # Premium styling system, badge configurations & responsive design
    └── js/
        └── app.js           # Client-side state manager, search, filtering, and modal dynamics
```

## How to Run Locally

### Prerequisites
- Python 3.3+

### Step-by-step Execution

1. **Activate the Virtual Environment:**
   ```bash
   source .venv/bin/activate
   ```

2. **Install Dependencies:**
   *(If not already completed by the agent)*
   ```bash
   pip install -r requirements.txt
   ```

3. **Start the Flask Application:**
   ```bash
   python3 app.py
   ```
   By default, the server will bind to `0.0.0.0` on port `5001`.

4. **Access the Web Dashboard:**
   Open [http://localhost:5001](http://localhost:5001) in your browser.

## Tech Stack Details
- **Backend:** Python 3 + Flask (lightweight server and HTTP parser)
- **Frontend:** Plain HTML5, Vanilla CSS3 (Custom Variables, Flexbox, Keyframe Animations, Backdrop Blurs), and Vanilla ES6 JavaScript (Fetch API, DOM Events, Regex, URL Intents)
