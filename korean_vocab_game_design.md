# Korean Vocabulary Practice Website — Product Design Document

## Overview
This document defines the design for a simple, single-user web-based game for practicing Korean vocabulary. The application is intended for individual use and can be easily shared with classmates via a URL.

The system is frontend-only, requiring no backend or user accounts, and uses browser storage to persist user progress and scores between sessions.

---

## Goals
- Provide an interactive way to practice Korean vocabulary
- Support both Korean → English and English → Korean modes
- Include optional listening (audio) and image-based prompts
- Allow flexible vocabulary categorization
- Track personal scores across sessions
- Keep the system simple and easy to deploy/share

---

## Non-Goals (Version 1)
- User accounts
- Shared/global leaderboards
- Cloud sync across devices
- Multiplayer or classroom competition
- Advanced analytics or spaced repetition

---

## Architecture

### Type
Frontend-only static website

### Key Technologies
- React (UI framework)
- JSON (vocabulary data)
- Browser localStorage (user data persistence)
- Web Speech API (Korean text-to-speech)
- Hosting: Vercel or Netlify

---

## Data Model

### Category
```json
{
  "id": "ch1_l2",
  "name": "Chapter 1 Lesson 2"
}
```

### Vocabulary Item
```json
{
  "id": "word_001",
  "categoryIds": ["ch1_l2"],
  "korean": "학교",
  "english": "school",
  "image": "/images/school.png"
}
```

### Notes
- Words can belong to multiple categories
- Images are optional
- Audio is generated dynamically via text-to-speech

---

## User Data (localStorage)

### Score History
```json
{
  "scoreHistory": [
    {
      "date": "2026-03-28T14:15:00",
      "mode": "ko_to_en",
      "categories": ["ch1_l2"],
      "questionCount": 20,
      "correct": 17,
      "wrong": 3,
      "score": 1520,
      "avgTimeMs": 3100,
      "penaltyEnabled": true
    }
  ]
}
```

### Best Scores
```json
{
  "bestScores": {
    "ko_to_en|ch1_l2|20|penalty_on": 1520
  }
}
```

---

## Features

### 1. Category Selection
- Select one or more categories
- Option to select all categories

### 2. Game Modes
- Korean → English
- English → Korean
- Listening mode (audio prompt)

### 3. Prompt Types
- Text
- Image
- Text + Image
- Audio only

### 4. Gameplay
- Multiple choice (4 options)
- Randomized questions
- Randomized answer order
- Distractors drawn from selected categories

### 5. Scoring System
- Base points for correct answers
- Time-based bonus
- Optional wrong-answer penalty
- Optional streak bonus (future)

### 6. Results
- Final score
- Accuracy
- Average response time
- Personal best comparison

### 7. Score Persistence
- Stored in browser localStorage
- Persists between sessions on same device/browser

---

## Pages / UI Structure

### 1. Home Page
- Start Practice
- Manage Vocabulary (future)
- View Scores
- Settings

### 2. Practice Setup Page
- Category selection
- Mode selection
- Prompt type selection
- Toggle penalty
- Question count selection

### 3. Game Page
- Prompt display
- Answer choices
- Timer
- Score display
- Audio replay button

### 4. Results Page
- Score summary
- Performance stats
- Replay option

### 5. Scores Page
- List of past sessions
- Best scores

---

## Audio (Korean Read-Aloud)

### Implementation
Use browser speech synthesis:
```javascript
const utterance = new SpeechSynthesisUtterance("학교");
utterance.lang = "ko-KR";
speechSynthesis.speak(utterance);
```

### Notes
- No external API required
- Voice quality depends on browser/device

---

## Question Generation Logic

1. Select a word from chosen categories
2. Generate 4 incorrect options from same pool
3. Combine and shuffle answers
4. Present to user

---

## Deployment

### Build
```bash
npm run build
```

### Hosting Options
- Vercel
- Netlify

### Sharing
- Provide URL to classmates
- No installation required

---

## MVP Definition

Minimum viable version includes:
- Category-based vocabulary system
- Korean ↔ English modes
- Multiple choice gameplay
- Korean text-to-speech
- Optional image support
- Score tracking
- Local score persistence

---

## Future Enhancements

- Vocabulary editor UI
- Import/export (CSV)
- Typed answer mode
- Spaced repetition
- Shared leaderboard
- User accounts
- Cloud sync

---

## Summary

This project is a lightweight, browser-based vocabulary training tool designed for simplicity, flexibility, and ease of sharing. It prioritizes core learning functionality while avoiding unnecessary complexity, making it ideal for individual study and classroom use.

---

*Generated on 2026-03-28*
