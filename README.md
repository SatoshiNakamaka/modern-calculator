# Modern Calculator Web Application

A production-quality calculator built with **React**, **TypeScript**, **Vite**, and **Firebase**, featuring user authentication, cross-device real-time calculation history (24-hour retention), a custom math parser (no `eval()`), keyboard support, dark/light themes, automated tests, and CI/CD deployment to GitHub Pages.

## Live Demo
https://satoshinakamaka.github.io/modern-calculator/

## Features
- **User Authentication (Sign Up & Login):**
  - Case-sensitive password authentication via Firebase Auth.
  - Strict password policy enforced on registration: minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, and 1 symbol, plus case-sensitive password confirmation.
  - Post-signup redirect to the Login page with accessible error handling for credential mismatches.
  - Consistent Light/Dark theme switching available on Login, Sign Up, and Calculator views.
- **Cross-Device Synced History (24-Hour Retention):**
  - Calculations are stored per authenticated user in Cloud Firestore (`users/{uid}/history`) and synced in real time across mobile and desktop devices.
  - Each record carries an `expiresAt` timestamp capped at 24 hours (`timestamp + 86400000 ms`) by Firestore Security Rules; expired items are filtered out and purged automatically.
- **Custom Math Engine (No `eval()`):** Tokenizer + Dijkstra's Shunting-Yard algorithm + RPN stack evaluator with IEEE-754 floating-point precision normalization.
- **Keyboard & Accessibility:** Full keyboard shortcuts (disabled automatically on auth forms), semantic landmarks, ARIA live alerts, and focus rings.

## Architecture
```text
src/
├── components/
│   ├── AuthPage.tsx           # Login & Sign Up views with theme toggle and live password checks
│   ├── Display.tsx            # Expression output, live preview, and error alerts
│   ├── HistoryPanel.tsx       # Synced 24-hour history panel with reuse & clear
│   ├── Keypad.tsx             # Accessible calculator keypad
│   └── ThemeToggle.tsx        # Dark/Light theme switch
├── hooks/
│   └── useLocalStorage.ts     # Type-safe localStorage hook for theme persistence
├── services/
│   ├── authService.ts         # Firebase Authentication wrapper and error mapping
│   └── historyService.ts      # Firestore real-time history sync and 24-hour cleanup
├── utils/
│   ├── authValidation.ts      # Pure email/password complexity & confirmation validators
│   ├── authValidation.test.ts # Unit tests for auth validation and 24h retention logic
│   ├── calculatorEngine.ts    # Pure tokenizer + Shunting-Yard + RPN evaluator
│   ├── calculatorEngine.test.ts
│   └── historyRetention.ts    # 24-hour TTL timestamp and active-filter utilities
├── firebase.ts                # Firebase App, Auth, and Firestore initialization
├── App.tsx                    # Auth gating, state orchestration, keyboard handling
└── App.test.tsx               # End-to-end component tests with mocked cloud services
