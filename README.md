<p align="center">
  <h1 align="center">💳 RupyaTrack</h1>
  <p align="center">
    A premium, offline-first personal finance app built with React Native & TypeScript
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_Native-0.85-61DAFB?style=flat-square&logo=react" alt="React Native" />
  <img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Firebase-Auth_+_Firestore-FFCA28?style=flat-square&logo=firebase" alt="Firebase" />
  <img src="https://img.shields.io/badge/Zustand-State_Mgmt-764ABC?style=flat-square" alt="Zustand" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License" />
</p>

---

## 📖 About

RupyaTrack is a high-fidelity, production-grade expense tracker inspired by modern fintech apps like **CRED** and **Google Pay**. It features custom SVG vector charts, real-time financial analytics, biometric security, and an offline-first architecture with automatic cloud sync.

> **Not a tutorial project** — this is a fully-featured financial management app with an advanced analytics engine, anomaly detection, and intelligent budgeting system.

---

## ✨ Key Features

### 📊 Smart Dashboard
- Net balance, income & expense tracking with animated glassmorphic stat cards
- **Gradient hero balance card** with decorative orb effects
- **Dynamic time-of-day greeting** (Good Morning / Afternoon / Evening)
- **Today's Spend** quick-stat chip for daily awareness
- Budget alert banners at 80% and 100% capacity thresholds

### 📈 Advanced Analytics Engine
- **Financial Health Score (0–100)** — weighted algorithm based on savings rate, budget compliance, emergency buffer, and logging consistency
- **Anomaly Detection** — flags transactions exceeding 2.2× the category standard deviation
- **Personalized Insights** — auto-generated financial tips based on spending patterns
- **Weekly & Yearly trend lines** with custom SVG path rendering
- **Doughnut chart** for category-wise expense distribution

### 💰 Budget Management
- Set monthly budget targets per category (Food, Travel, Shopping, Bills, Entertainment)
- Visual progress bars with color-coded status (safe / warning / exceeded)
- Real-time alert system on the home dashboard

### 🔐 Security & Authentication
- Firebase Authentication (email/password)
- **Biometric lock** (FaceID / Fingerprint) with animated scanner pulse
- Graceful offline fallback to local sandbox mode when Firebase is unavailable

### 📤 Reports & Export
- **CSV export** — RFC 4180-compliant spreadsheet reports
- **HTML statement** — beautifully formatted financial statements ready to share

### 🎨 Premium UI/UX
- Custom **dark & light themes** with mesh gradient backgrounds
- **Moti + Reanimated 3** spring/timing animations throughout
- Skeleton loaders for all data-heavy screens
- Custom SVG icon system (no icon library dependency)
- Advanced filter sheet with multi-category, date range, and amount filters

---

## 🛠️ Technology Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | React Native CLI (React 19, RN 0.85) |
| **Language** | TypeScript (strict mode) |
| **State** | Zustand (async actions, optimistic updates) |
| **Backend** | Firebase Auth + Cloud Firestore |
| **Animations** | Moti + React Native Reanimated 3 |
| **Charts** | React Native SVG (custom path rendering) |
| **Forms** | React Hook Form + Zod schema validation |
| **Storage** | AsyncStorage (offline cache + sync queue) |
| **Security** | react-native-biometrics |
| **Testing** | Jest + React Native Testing Library |

---

## 📁 Project Architecture

```text
src/
├── components/       # 18 reusable UI components
│   ├── StatCard        # Animated stat cards with gradient hero variant
│   ├── DoughnutChart   # SVG doughnut chart with animated segments
│   ├── TrendLineChart  # Weekly/yearly SVG trend lines with gradient fills
│   ├── HealthGauge     # Animated circular health score gauge
│   ├── CustomChart     # Grouped bar chart (income vs expense)
│   ├── FilterSheet     # Bottom sheet with advanced filter controls
│   ├── SkeletonLoader  # Shimmer loading placeholders
│   ├── EmptyState      # Illustrated empty states with SVG graphics
│   └── ...
├── screens/          # 7 application screens
│   ├── SplashScreen    # Animated logo with decorative orbs
│   ├── LoginScreen     # Form validation with spring animations
│   ├── SignupScreen    # Live password strength indicators
│   ├── HomeScreen      # Dashboard with search, filters & budget alerts
│   ├── AddTransaction  # Category grid, date picker, edit mode
│   ├── AnalyticsScreen # 4-tab analytics (Dashboard/Trends/Budget/Tips)
│   └── ProfileScreen   # Avatar picker, theme toggle, biometric settings
├── hooks/            # Custom React hooks
├── navigation/       # Stack + Bottom Tab navigators
├── services/         # Firebase client, AsyncStorage cache, sync queue
├── store/            # Zustand global state management
├── theme/            # Design tokens (colors, spacing, typography)
├── types/            # TypeScript interfaces & type definitions
└── utils/            # Analytics engine, date utils, export generators
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- React Native CLI environment ([Setup Guide](https://reactnative.dev/docs/set-up-your-environment))
- Android Studio / Xcode

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/RupyaTrack.git
cd RupyaTrack

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env and add your Firebase API key (optional — app works offline without it)

# 4. Run on Android
npm run android

# 5. Run on iOS
cd ios && bundle install && bundle exec pod install && cd ..
npm run ios
```

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `REACT_NATIVE_FIREBASE_API_KEY` | Optional | Firebase Web API key. If omitted, app runs in local sandbox mode. |

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage
```

Test suite covers:
- Analytics engine computations (health score, anomalies, insights)
- Analytics utility functions (category breakdown, metrics)
- Authentication service (sign in, sign up, sign out)
- Add Transaction screen (form validation, submission)

---

## 📱 App Screens

| Screen | Description |
|--------|-------------|
| **Splash** | Animated SVG logo with bounce-in spring animation |
| **Login / Signup** | Zod-validated forms with live password strength indicators |
| **Home Dashboard** | Balance cards, search, filters, budget alerts, transaction ledger |
| **Add Transaction** | Category selector grid, date picker, amount entry with edit mode |
| **Analytics** | 4-tab view: Health gauge, charts, budgets, anomalies & insights |
| **Profile** | Avatar customization, theme toggle, biometric lock, data export |

<p align="center">
  <img src="./screenshots/dashboard.jpg" width="30%" alt="Dashboard Screen" />
  <img src="./screenshots/dashboard-ledger.jpg" width="30%" alt="Dashboard Ledger" />
  <img src="./screenshots/analytics-home.jpg" width="30%" alt="Analytics Home" />
</p>
<p align="center">
  <img src="./screenshots/analytics-budget.jpg" width="30%" alt="Analytics Budget" />
  <img src="./screenshots/profile.jpg" width="30%" alt="Profile Settings" />
</p>---

## 🏗️ What Makes This Different

| Feature | Typical Expense App | RupyaTrack |
|---------|-------------------|------------|
| Charts | Third-party library | Custom SVG path rendering |
| Analytics | Basic totals | Health scoring + anomaly detection + AI-style insights |
| Offline | Crashes or shows errors | Graceful fallback with sync queue |
| Security | Password only | Biometric lock with animated scanner |
| Design | Basic Material UI | Custom glassmorphic design system with mesh gradients |
| Validation | Basic checks | Zod schemas + React Hook Form + live feedback |

---

## 📄 License

Distributed under the MIT License. See [LICENSE](./LICENSE) for more information.

---

<p align="center">
  Built with ❤️ using React Native
</p>
