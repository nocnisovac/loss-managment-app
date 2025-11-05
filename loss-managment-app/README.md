**Author:** Žarko Rvović

# 🧭 Loss Management Console – React Project

This project implements the **Elayne Take‑Home Challenge** – a single‑page **Loss Management Console** that displays and manages post‑loss workflow steps using a provided JSON dataset.

---

## 🚀 Features

- **Global Input Synchronization** – shared fields (e.g., `old-address`) auto‑sync across steps.
- **Completion Logic & Validation** – steps can be marked complete only when all required fields are filled.
- **Progress Tracking** – shows completed step count and percentage.
- **Responsive UI** – adapts for mobile and desktop layouts.
- **Category Filtering** – view steps by category (e.g., Insurance, Admin).
- **Auto‑Collapse** – steps collapse after successful completion.
- **Restart & Finish Modal** – appears when all steps are completed.
- **No Persistence** – refresh clears all inputs and states.

---

## 🛠️ Tech Stack

- **React 18** (with functional components & hooks)
- **TailwindCSS** for styling
- **Context API** for global state
- No external state management libraries required.

---

## ⚙️ Installation & Setup

### 1️⃣ Create a new React project

```bash
npx create-react-app loss-console
cd loss-console
```

Or with **Vite**:

```bash
npm create vite@latest loss-console -- --template react
cd loss-console
```

### 2️⃣ Replace `src/App.jsx` (or `App.js`)

Replace your default App file content with the provided component code.

### 3️⃣ Install dependencies

```bash
npm install
```

### 4️⃣ Install TailwindCSS (if not present)

Follow the [Tailwind Setup Guide](https://tailwindcss.com/docs/guides/create-react-app) to configure your project.

### 5️⃣ Start development server

```bash
npm start
```

Or for Vite:

```bash
npm run dev
```

---

## 📁 Project Structure

```
loss-management-console/
├── src/
    ├── data/steps.json # Data json file
│   ├── App.jsx        # Main component (LossManagementConsole)
│   ├── index.js       # Entry point
│   ├── index.css      # Tailwind imports
│   └── ...            # Other configuration
├── package.json
├── tailwind.config.js
└── README.md
```

---

## 🧩 Architecture Overview

### GlobalInputsProvider

Maintains synchronized values for shared input fields. Accessible via `useGlobalInputs()` hook.

### StepRow Component

Displays each step, validation state, expand/collapse behavior, and dropdown for “Mark as Complete” or “Reopen”.

### ConsoleBody Component

Controls filters, progress bar, modal, and tracks completion across all steps.

---

## 🧪 QA / Dev Testing

- **Validation Tests:** required fields must be filled.
- **Global Sync:** update one `old-address` → auto updates all others.
- **Responsive Behavior:** verify on mobile widths (<600px).
- **Restart Flow:** resets everything (no persistence).

---

## 📊 Future Enhancements

- Persist state in `localStorage`.
- Add optional input validation (numeric/email patterns).
- Include dropdowns (`select`) via extended JSON schema.
- Add toast notifications for completed steps.

---

## 🕒 Time Spent

Approx. **120 minutes**.

---

## 🧠 Notes

- Refresh resets the console to its default state.
- AI used as assistant

---
