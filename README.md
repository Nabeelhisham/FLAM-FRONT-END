# SmartStudy AI - Interactive Study Assistant

SmartStudy AI is a modern React application that turns free-form notes, textbook clippings, or topics into structured, interactive study sets. It generates flashcards and multiple-choice quizzes, offering complete study workflows like tracking card mastery and re-testing incorrectly answered quiz questions.

To prevent API key leakage in the browser, the frontend calls are proxied through a lightweight Node/Express backend that interfaces securely with the Gemini AI model.

---

## Features

- **Interactive Flashcards:** 3D card-flip animations with keyboard support (Left/Right to navigate, Space/Up/Down to flip). Users can mark cards as "Mastered" or "Needs Review" and filter them to study focus areas.
- **Practice Quizzes:** Instant scoring, color-coded success/failure feedback, explanation dialogs, and a **"Re-test Wrong Answers"** mode that lets users filter quizzes to target weak areas.
- **Refinement Loop:** Refinement input allows follow-up prompts (e.g., "translate to Spanish", "add 3 cards about X") to update the active deck while preserving context.
- **Saved History:** Sessions are cached automatically in the browser's `localStorage` for offline recall, loading, inline renaming, and deletion.
- **API Key settings:** Users can configure their Gemini API Key in the UI settings pane (saved locally in their browser, never stored on the server), or system administrators can set it globally on the backend.
- **Sleek Premium Theme:** Supports high-fidelity togglable Dark/Light modes with fluid animations and responsive glassmorphic layouts.

---

## Technical Stack & Architecture

- **Frontend:** React 19 (functional hooks), Vite 8.
- **Backend:** Node.js, Express.js.
- **AI Integration:** Google Generative AI Node SDK (`@google/generative-ai`), querying `gemini-1.5-flash`.
- **Styling:** Vanilla CSS variables, responsive grid/flex layout, and CSS keyframe animations.
- **Development Tooling:** Concurrently (to launch both clients with a single command), dotenv, and nodemon.

---

## Reliability & AI Failure Handling

Handling AI failures is a core pillar of this application:
1. **Strict JSON Schema Enforcement:** The backend leverages Gemini's `responseMimeType: "application/json"` and specifies an OpenAPI `responseSchema`. This guarantees the model outputs structurally valid JSON matching our internal TypeScript/JS interface, eliminating typical parse crashes.
2. **Safe JSON Normalization:** Even with strict schemas, the backend sanitizes the output. It verifies that required keys (like `title`, `cards`, and `questions`) exist and defaults missing fields to clean empty states rather than throwing errors.
3. **Timeout Safeguards:** Express endpoints feature a 25-second server-side timeout. If Gemini takes too long to respond (e.g., due to congestion or huge note payloads), the connection is closed cleanly, and the client displays a "Request Timeout" card with a retry handler.
4. **Stale Request Protection (Race Conditions):** When a user clicks "Generate" or "Refine" multiple times, the frontend invokes `AbortController.abort()` on the previous request. This ensures slow, stale responses are cancelled before they can overwrite a newer generated deck.
5. **Detailed Client-Side Recovery:** All API failures (missing keys, bad network, rate limits) are mapped to user-friendly cards explaining *why* it failed, paired with a one-click **"Try Again"** retry button that resubmits the exact payload.

---

## Setup & Installation

### Prerequisites
- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)

### 1. Install Dependencies
In the root directory, run:
```bash
npm install; npm --prefix server install
```
This single command installs packages for both the Vite frontend and Express backend.

### 2. Configure your Gemini API Key
You can configure the key in **one of two ways**:
- **Option A (System Environment):** Create a `.env` file inside the `server/` directory and add your key:
  ```env
  GEMINI_API_KEY=your_gemini_api_key_here
  ```
- **Option B (In-App Settings):** Start the app, click the Gear icon (⚙️) in the top-right header, paste your API key, and hit save. This saves the key inside your browser's local cache.

### 3. Run the Development Server
In the root directory, run:
```bash
npm run dev
```
This starts:
- The Express backend at `http://localhost:3001`
- The Vite frontend development server at `http://localhost:5173` (proxies `/api` requests to port 3001 automatically)

---

## AI-Usage Note

The Express backend prompts `gemini-1.5-flash` using custom instructions and system commands. 
- For fresh generations, the notes/topic is injected along with an instruction payload detailing formatting rules, item counts, and target difficulty.
- For refinements, the prompt feeds the *existing* deck JSON along with the user's refinement guidelines, instructing the AI to modify only the specified components while preserving formatting schemas.

---

## Known Limitations

- **Browser Storage Quota:** Since sessions are saved in `localStorage`, the storage is limited to ~5MB (usually enough for hundreds of text decks).
- **Gemini Free Tier Rate Limits:** The free tier of Gemini has RPM (requests per minute) limits. If reached, the app returns a rate-limit error card where the user must wait a minute before clicking "Try Again".

---

## Time Spent
- **Total Time:** ~3.5 hours
  - *Planning, Architecture, and API Schemas design:* 30 mins
  - *Backend Express Proxy & Gemini API Integration:* 1 hour
  - *React Components development (Input, Flashcards, Quiz, Sidebar):* 1.5 hours
  - *UI Styling, Light/Dark themes, & Animations:* 30 mins
