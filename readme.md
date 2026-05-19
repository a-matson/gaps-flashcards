# 🖇 GAPS

GAPS is a "Tinder-like" intelligent flashcard application powered by Chrome's Built-in AI. Instead of manually creating decks, you simply enter a topic, and the on-device AI generates a personalized curriculum of concepts, adapting the difficulty based on your swiping progress.

Check out [live demo](https://gaps-flashcards.vercel.app/)!

## ✨ Features

- **Tinder-Style Swiping:**
  - ➡️ **Swipe Right (Know It):** Mark a concept as mastered.
  - ⬅️ **Swipe Left (Review Later):** Mark a concept for future review.
  - ⬆️ **Swipe Up (Explain):** Ask the AI to generate a detailed explanation of the concept, specifically tailored to the knowledge you've already mastered.
- **Dynamic Curriculum:** The AI generates concepts on the fly. As you master more fundamental concepts, it scales the difficulty to Intermediate, Advanced, and Expert.
- **Context-Aware Explanations:** When you swipe up, the AI looks at the terms you've already swiped right on and uses them as analogies to explain new, complex topics.
- **Local Progress Tracking:** Your progress, known items, and review items are saved to `localStorage` so you can jump back into previous topics anytime.
- **Markdown Support:** Explanations are beautifully rendered with rich markdown styling.

## 🛠️ Tech Stack

- **Framework:** [React 19](https://react.dev/) & [Vite](https://vitejs.dev/)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Animations:** [Framer Motion](https://www.framer.com/motion/)
- **AI:** Chrome Built-in AI (`LanguageModel`)
- **Linting/Formatting:** [Oxc](https://oxc.rs/) (`oxlint`, `oxfmt`)

## ⚠️ Prerequisites (Chrome Built-in AI)

This application relies on the experimental built-in Gemini Nano model available in Google Chrome. To run this app, you must be using a compatible version of Chrome (Chrome Dev or Canary is recommended) and enable the following flags:

1. Open Chrome and navigate to `chrome://flags`
2. Search for **Prompt API for Gemini Nano** and set it to **Enabled**.
3. Search for **Enables optimization guide on device** and set it to **Enabled BypassPrefRequirement**.
4. Restart your browser.
5. *(Optional)* You may need to go to `chrome://components`, find **Optimization Guide On Device Model**, and click "Check for update" to download the model.

## 🚀 Setup

```bash
pnpm i && pnpm run dev
```