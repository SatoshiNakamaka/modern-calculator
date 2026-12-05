# modern-calculator
# Modern Calculator Web Application

A production-quality calculator built with **React**, **TypeScript**, and **Vite**, featuring a custom mathematical expression parser (no `eval()`), keyboard support, persistent calculation history, light/dark themes, automated testing, and CI/CD deployment to GitHub Pages.

## Live Demo
https://<your-username>.github.io/modern-calculator/

## Features
- **Custom Math Engine (No `eval()`)**: Uses a tokenizer, Dijkstra's Shunting-Yard algorithm, and a Reverse Polish Notation (RPN) stack evaluator for accurate operator precedence, parentheses, unary negatives, percentages, and implicit multiplication.
- **Floating-Point Precision Handling**: Resolves IEEE-754 artifacts (e.g., `0.1 + 0.2 = 0.3`).
- **Edge Case Protection**: Gracefully handles division by zero, mismatched or empty parentheses, duplicate decimals, and malformed expressions.
- **Full Keyboard Support**: Digits (`0–9`), operators (`+`, `-`, `*`, `/`, `%`, `(`, `)`), `Enter`/`=` to evaluate, `Backspace` to delete, and `Escape`/`Delete` to clear.
- **Persistent History & Theme**: Calculation history (up to 50 items, click to reuse) and Dark/Light theme preferences are persisted via `localStorage`.
- **Responsive & Accessible**: Semantic HTML (`<main>`, `<section>`, `<aside>`, `<output>`), ARIA live regions, descriptive button labels, and responsive desktop/mobile grid layout.

## Architecture
```text
src/
├── components/
│   ├── Display.tsx          # Expression output, live preview, and error alerts
│   ├── HistoryPanel.tsx     # Persistent history list with reuse and clear controls
│   ├── Keypad.tsx           # Reusable accessible button grid
│   └── ThemeToggle.tsx      # Dark/Light theme switch
├── hooks/
│   └── useLocalStorage.ts   # Generic type-safe localStorage persistence hook
├── utils/
│   ├── calculatorEngine.ts  # Pure TypeScript tokenizer + Shunting-Yard + RPN evaluator
│   └── calculatorEngine.test.ts
├── App.tsx                  # State orchestration and keyboard event handling
└── App.test.tsx             # Component and integration tests
