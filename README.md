# LABEL IQ — Family-Smart Label Reader (MVP)

> Stop reading tiny labels — just snap. Kid words for kids, clear words for seniors.

Interactive, single-file web MVP built for an international student competition.

## Features
- **Family Profile Criteria (`localStorage`)**: Save age, default tone (`Kid`, `Adult`, `Senior`), speech speed, allergies, sugar threshold, and washing machine type (`Front-load` vs `Top-load`).
- **Deterministic Traffic-Light Engine**:
  - **Green**: Safe to use based on visible label text and member criteria.
  - **Yellow (Split Safety Rules)**:
    - *Just a Little* for high sugar / saturated fat.
    - *Ask an Adult to Check* for shared-facility cross-contamination warnings or blurry labels (never guesses).
  - **Red**: Direct allergen match or child-hazard warning.
- **Audience-Tailored Explanations & Large Text**: Switch live between **For Kids**, **For Adults**, and **For Seniors (Large)**.
- **ElevenLabs Voice Generation (TTS)**:
  - Supports custom API key, model (`eleven_flash_v2_5`, `eleven_multilingual_v2`, `eleven_turbo_v2_5`), and separate Voice IDs per audience.
  - Caches generated MP3s in memory during the demo and includes **Save MP3**.
  - Falls back automatically to browser speech (`en-US`) when no key is set.
- **Optional Gemini Vision OCR**: Snap/upload a real product label and extract structured label JSON, or use **Manual Entry**.
- **Built-in Demo Props**: Crackers (15g), Choco Popcorn (70g), Laundry Detergent (3L), Peanut Crackers, and Fruit Gummies (Shared Line).

## Quick Start
Open [`index.html`](index.html) directly in any modern browser. No build step required.

## Safety & Privacy
- Traffic-light ratings can never be paid for or sponsored.
- Medications and supplements are intentionally excluded.
- API keys, profiles, and scan history stay only in your browser's `localStorage` and can be cleared anytime via **Clear Local Data**.
