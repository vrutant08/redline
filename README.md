<div align="center">

  <!-- Header Banner -->
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,50:1e1b4b,100:0f172a&height=220&section=header&text=REDLINE&fontSize=64&fontColor=ef4444&animation=fadeIn&fontAlignY=35&desc=Fleet%20Operations%20%26%20Telemetry%20Console&descFontSize=20&descAlignY=62&descColor=cbd5e1" width="100%" alt="REDLINE Banner" />

  <!-- Animated Typing SVG -->
  <a href="https://github.com/vrutant08/redline">
    <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=22&pause=1000&color=F43F5E&center=true&vCenter=true&width=600&height=45&lines=Centralized+Transport+%26+Fleet+Operations;Real-time+GPS+Tracking+%26+Route+Telemetry;Trip+Lifecycle+Engine+%26+Resource+Locking;Automated+Fuel+%26+Maintenance+Analytics" alt="Typing SVG" />
  </a>

  <br/><br/>

  <!-- Badges -->
  <p align="center">
    <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16.2.6-black?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" /></a>
    <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" /></a>
    <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-Database%20%26%20Auth-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" /></a>
    <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-v4.2-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="https://www.framer.com/motion/"><img src="https://img.shields.io/badge/Framer_Motion-12.4-0055FF?style=for-the-badge&logo=framer&logoColor=white" alt="Framer Motion" /></a>
  </p>

</div>

---

## 🌟 Overview

**REDLINE** is an enterprise-grade, real-time transport operations and fleet intelligence console. Built to digitize heavy logistics operations, it replaces manual spreadsheets with a high-performance telemetry dashboard, automated resource locking, trip lifecycle management, and financial analytics.

<div align="center">
  <br/>
  <img width="100%" alt="REDLINE Dashboard Preview" src="https://github.com/user-attachments/assets/adb44fee-44a1-421a-b9b9-78fe49ea2565" style="border-radius: 12px; box-shadow: 0 12px 36px rgba(0,0,0,0.4);" />
  <br/><br/>
</div>

---

## ⚡ Core Capabilities

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🛰️ Real-Time Telemetry & Maps</h3>
      <ul>
        <li>Interactive route tracking powered by Leaflet & Geoapify API</li>
        <li>Live truck coordinate streaming & waypoint navigation</li>
        <li>Automated geofencing & ETA calculation</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🚛 Smart Fleet Management</h3>
      <ul>
        <li>Driver license validity checks & assignment caps</li>
        <li>Cargo capacity enforcement per vehicle class</li>
        <li>Prevent double-booking with atomic status locks</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🛣️ Trip Lifecycle Dispatcher</h3>
      <ul>
        <li>Multi-stage state engine: <code>Draft</code> ➔ <code>Dispatched</code> ➔ <code>In Transit</code> ➔ <code>Completed</code></li>
        <li>Automatic asset allocation on dispatch</li>
        <li>Instant trip completion audit logs</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>⛽ Cost & Financial Analytics</h3>
      <ul>
        <li>Detailed fuel consumption & expense logging</li>
        <li>Maintenance schedule tracking & cost breakdown</li>
        <li>Per-trip profitability & mileage ROI calculation</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🏗️ Architecture & Data Flow

```mermaid
graph TD
    A[🚛 Fleet Vehicles & Drivers] -->|Telemetry & Status| B(Supabase Realtime DB)
    C[👤 Dispatcher / Fleet Manager] -->|Management Actions| D[⚡ Next.js 16 App Router]
    D -->|SSR / Server Actions| B
    D -->|Geocoding & Route API| E[🗺️ Geoapify & Leaflet Engine]
    D -->|Real-time Metrics| F[📊 Recharts Analytics Engine]
    B -->|State Sync & Auth| D
```

---

## 🛠️ Tech Stack & Ecosystem

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) | Server-side rendering, React Server Components & API routes |
| **Frontend UI** | React 19 + TypeScript 5.7 | Type-safe UI components & reactive state management |
| **Styling** | Tailwind CSS v4 + Base UI | High-density dark mode styling & design system |
| **Animations** | Framer Motion + TW-Animate | Smooth micro-interactions & dynamic dashboard transitions |
| **Backend & Auth**| Supabase (`@supabase/ssr`) | Realtime database, authentication & PostgreSQL storage |
| **Mapping Engine**| Leaflet + Geoapify API | Interactive maps, geocoding & route planning |
| **Data Viz** | Recharts | Dynamic telemetry, expense & performance charts |

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: `v18.x` or higher
- **npm** or **pnpm**
- **Supabase Account** (for environment credentials)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/vrutant08/redline.git
cd redline
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_GEOAPIFY_API_KEY=your_geoapify_key
```

### 3. Database Schema Setup
Execute the SQL queries inside [`schema.sql`](file:///c:/Users/vruta/OneDrive/Desktop/Code/WebWorks/redline/schema.sql) in your Supabase SQL Editor to initialize tables, RLS policies, and triggers.

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to view the console.

---

## 📁 Project Directory Structure

```text
redline/
├── app/                  # Next.js 16 App Router pages
│   ├── console/          # Fleet operations dashboard
│   ├── drivers/          # Driver management & licensing
│   ├── expenses/         # Fuel & operational costs
│   ├── maintenance/      # Vehicle service logs
│   ├── reports/          # Analytics & profitability reports
│   ├── trips/            # Dispatch & trip lifecycle
│   └── vehicles/         # Fleet vehicle registry
├── components/           # Reusable UI & dashboard widgets
│   ├── dashboard/        # Interactive map & metric widgets
│   ├── shell/            # Navigation layout & sidebar
│   └── ui/               # Base UI & Radix components
├── lib/                  # Utility functions & Supabase clients
│   ├── supabase/         # Client, server & middleware helpers
│   └── data.ts           # Data fetchers & type definitions
├── schema.sql            # PostgreSQL database schema & RLS
└── public/               # Static assets & map markers
```

---

<div align="center">

  <!-- Footer Banner -->
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,50:1e1b4b,100:0f172a&height=120&section=footer" width="100%" alt="Footer Banner" />

  <p align="center">
    Built with ⚡ for high-performance logistics operations.
    <br/>
    <sub>© REDLINE Transport Console</sub>
  </p>

</div>
