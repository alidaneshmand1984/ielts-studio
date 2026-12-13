# IELTS Studio — Interactive IELTS Speaking & Writing Coach (iOS & Android)

**IELTS Studio** is a cross-platform mobile application for **iPhone (iOS)**, **Android**, and **Web** built with **React Native, Expo, and TypeScript**. It focuses deeply on the two hardest productive IELTS modules — **Speaking** and **Writing** — combining the best pedagogical workflows from **IELTS Flex (British Council)**, **Stimuler AI**, and **Cambridge Write & Improve**.

---

## Key Features & Product Inspiration

### 1. Speaking Studio (Inspired by **Stimuler AI** + **IELTS Flex FlexCheck**)
- **Multiple Practice Formats**: 60-Second Fluency Sprints, Part 2 Cue Cards (with an authentic **60-second prep countdown & keyword notepad**), Part 3 Abstract Discussions, and a **Full 3-Part IELTS Speaking Simulation**.
- **Native Voice Recording & Playback**: Captures voice responses via `expo-audio` on iPhone and Android (plus live Web Speech API transcription when running in supported browsers) with an animated live waveform visualizer.
- **360° Speech Delivery Telemetry**: Instant feedback on **Speaking Pace (WPM)** with ideal IELTS range indicator (`110–168 WPM`), **Filler Word Radar** (`um`, `uh`, `like`, `basically`, `you know`) highlighted inline in your transcript, hesitation estimates, and lexical diversity.
- **FlexCheck Pronunciation Spotter**: Identifies tricky IELTS multi-syllabic words from your response, displays **UK & US IPA** transcriptions, syllable stress breakdowns, articulatory coaching tips, and **one-tap UK (`en-GB`) vs. US (`en-US`) native audio comparison**.
- **Official 4-Criterion Scoring**: Fluency & Coherence (`FC`), Lexical Resource (`LR`), Grammatical Range & Accuracy (`GRA`), and Pronunciation & Prosody (`PR`) using official IELTS `.0` / `.5` half-band rounding.

### 2. Writing Lab (Inspired by **Cambridge Write & Improve** + **IELTS Flex**)
- **Authentic Workbooks**: Academic Task 1 (with built-in interactive SVG **Multi-Series Bar Charts & Line Graphs**), General Training Task 1 Formal Letters, and Task 2 Essays.
- **Exam Realism**: Countdown exam timer (`20 min` / `40 min`), examiner checklist, tappable Band 8+ starters, and a live **Minimum Word Count Guard** (`150` / `250` words).
- **Sentence Heat-Bars & Inline Interactive Annotations**: Every sentence is color-coded (*Strong*, *Can Upgrade*, *Needs Attention*), and tappable spans highlight Grammar (articles, prepositions, subject–verb agreement, modals), Spelling, Informal Register/Contractions, and Band 8+ Lexical Upgrades.
- **Self-Discovery Hint Mode**: Inspired by Cambridge Write & Improve's formative pedagogy — surfaces the grammar/style clue first so you practice fixing errors independently, with optional **"Reveal Suggestion"** and **"Apply to Draft"**.
- **Iterative Draft Revision Loop (`Draft 1 → Draft 2 → Draft 3`)**: Resubmit revisions to see exact band deltas (`+1.5 Band`, `-6 alerts`) and an **Iteration Progress Chart**.
- **Band 7.0 vs. Band 8.5+ Model Comparisons**: Study annotated model answers explaining *why* Band 8.5 outperforms Band 7.0.

### 3. Progress Analytics Hub & 21-Day Mastery Roadmap
- **Overall, Speaking & Writing Band Gauges** with Target Band gap, CEFR level (`A2–C2`), exam countdown, and daily streak tracking.
- **Band Score Trajectory SVG Line Chart** plotting Speaking and Writing scores over time against your Target Band line.
- **8-Axis IELTS Criteria Radar Chart** visualizing all 4 Speaking and 4 Writing criteria side by side and spotlighting your highest-leverage **Focus Area**.
- **Recurring Error & Habit Log**: Automatically aggregates frequent issues (Articles, Prepositions, Fillers, Informal Register, Spelling, Missing Overview) with targeted remediation tips.
- **21-Day Mastery Roadmap & Word of the Day**: Daily structured drills linked directly to Speaking/Writing prompts plus a daily Band 8+ Academic word with UK/US audio playback.

### 4. Hybrid Offline + Cloud AI Architecture
- **Works 100% Out of the Box (Zero API Keys Required)**: Deterministic on-device IELTS rubric, linguistic annotation, filler radar, and pronunciation engine.
- **Optional Live Cloud AI Upgrade**: Configure your own **Google Gemini (`gemini-2.5-flash`)** or **OpenAI (`gpt-4o-mini`)** key in **Settings** (stored locally via `expo-secure-store`) for live examiner commentary, with automatic seamless fallback to the on-device engine if offline.

---

## Architecture

```text
ielts-studio/
├── App.tsx                             # Root SafeArea + AppStore + 5-tab mobile shell
├── app.json / eas.json                 # iOS & Android permissions & EAS Build profiles
├── src/
│   ├── types/ielts.ts                  # Core IELTS domain interfaces
│   ├── theme/tokens.ts                 # Editorial Light & Dark design system
│   ├── data/
│   │   ├── linguistics.ts              # AWL, idioms, fillers, upgrades, misspellings, UK/US IPA bank
│   │   ├── prompts.ts                  # Speaking sprints/mocks + Writing Task 1/2 + Band 7 vs 8.5 models
│   │   └── roadmap.ts                  # 21-Day IELTS Mastery Roadmap
│   ├── engine/
│   │   ├── bandMath.ts                 # Official IELTS .0/.5 half-band rounding & CEFR mapping
│   │   ├── writingAnalyzer.ts          # Cambridge-style sentence heat-bars, inline spans & 4-criterion rubric
│   │   ├── speakingAnalyzer.ts         # Stimuler WPM/filler radar + FlexCheck IPA spotter + 4-criterion rubric
│   │   ├── aiService.ts                # Hybrid On-Device + Gemini/OpenAI examiner orchestrator
│   │   └── analytics.ts                # Trend series, 8-axis radar, recurring error log & seeded demo journey
│   ├── services/
│   │   ├── storage.ts                  # AsyncStorage state + SecureStore API keys
│   │   └── speech.ts                   # Cross-platform UK/US TTS (expo-speech) + haptics
│   ├── hooks/
│   │   ├── useAudioRecorder.ts         # expo-audio voice capture/playback + Web Speech live dictation
│   │   └── useAppStore.tsx             # Persistent React Context store
│   ├── components/                     # BandRing, SVG Charts, AnnotatedEssayView, PronunciationCard, Waveform
│   └── screens/                        # Dashboard, Speaking, Writing, Progress, Settings
└── tests/                              # Vitest unit tests (bandMath, writingAnalyzer, speakingAnalyzer, analytics)
```

---

## Running on iPhone, Android & Web

### Instant Install on iPhone (PWA — No App Store Needed)
- **Live iPhone / Android PWA Link:** https://alidaneshmand1984.github.io/ielts-studio/
- **Install on iPhone**:
  1. Open https://alidaneshmand1984.github.io/ielts-studio/ in **Safari** on your iPhone.
  2. Tap the **Share** button (square with upward arrow) at the bottom of Safari.
  3. Tap **Add to Home Screen** → **Add**. It launches fullscreen with its own IELTS Studio icon and offline support.

### Local Development Prerequisites
- Node.js 20+ (`npm`)
- **Expo Go** installed on your iPhone (App Store) or Android phone (Google Play)

### Quick Start
```bash
git clone https://github.com/alidaneshmand1984/ielts-studio.git
cd ielts-studio
npm install
npx expo start
```
- **iPhone**: Scan the QR code with your iOS Camera app to open in **Expo Go**.
- **Android**: Scan the QR code directly inside the **Expo Go** app.
- **Web Preview**: Run `npm run web` to preview in your desktop or mobile browser.

### Building Native iOS (`.ipa`) & Android (`.apk` / `.aab`) Binaries with EAS
```bash
npm install -g eas-cli
eas login
# Android preview APK:
eas build --platform android --profile preview
# iOS Simulator build:
eas build --platform ios --profile preview
# Production App Store & Google Play builds:
eas build --platform all --profile production
```

---

## Quality Verification

```bash
npm run typecheck   # TypeScript strict verification
npm test            # Vitest suite covering IELTS math, Speaking & Writing engines, and Analytics
npm run build:web   # Production Expo Web bundle export
```

---

## License

MIT
