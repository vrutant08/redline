# TransitOps — Masterplan
### Smart Transport Operations Platform | 8-Hour Hackathon Blueprint

---

## 1. App Overview & Objectives

TransitOps is a centralized web platform that digitizes transport operations management for logistics companies — replacing spreadsheets and manual logbooks with a single system covering the full lifecycle: vehicle registration, driver management, trip dispatching, maintenance tracking, fuel/expense logging, and operational analytics.

**Core objective:** Enforce business rules automatically (no double-booked vehicles, no expired-license drivers on trips, no overloaded cargo) while giving each stakeholder role real-time visibility into fleet health, costs, and utilization.

**Why it matters:** Manual tracking leads to scheduling conflicts, underused vehicles, missed maintenance, and poor cost visibility. TransitOps removes human error from the workflow by making the system — not spreadsheets — the source of truth.

---

## 2. Target Users

One shared, role-aware dashboard serves four personas:

| Role | Primary Concern |
|---|---|
| **Fleet Manager** | Fleet asset health, vehicle lifecycle, operational efficiency |
| **Driver** | Creating/viewing trips, vehicle & driver assignment, active delivery status |
| **Safety Officer** | License compliance, driver safety scores, suspension enforcement |
| **Financial Analyst** | Expense review, fuel cost, maintenance cost, profitability/ROI |

The UI adapts by role (showing/hiding relevant sections and actions) rather than using fully separate dashboards — this keeps the build fast while still demonstrating real RBAC.

---

## 3. Core Features & Functionality

**Mandatory:**
- Email/password authentication with Role-Based Access Control
- Dashboard with live KPIs (Active/Available/In-Maintenance Vehicles, Active/Pending Trips, Drivers On Duty, Fleet Utilization %) with filters by vehicle type, status, region
- Vehicle Registry (CRUD) — unique registration number, capacity, odometer, cost, status
- Driver Management (CRUD) — license tracking, safety score, status
- Trip Management with full lifecycle: Draft → Dispatched → Completed → Cancelled
- Maintenance workflow — auto status transitions
- Fuel & Expense logging with automatic cost roll-ups
- Reports & Analytics — Fuel Efficiency, Fleet Utilization, Operational Cost, Vehicle ROI, CSV export

**Bonus (in priority order, per spec):**
1. Charts & visual analytics
2. PDF export
3. Email reminders for expiring licenses
4. Vehicle document management
5. Search, filters & sorting
6. Dark mode

---

## 4. Business Rules Engine (Non-Negotiable Logic)

These rules must be enforced at the data/API layer, not just the UI:

- Vehicle registration number is unique
- Retired/In Shop vehicles never appear in dispatch selection
- Drivers with expired licenses or Suspended status cannot be assigned
- A vehicle/driver already On Trip cannot be assigned elsewhere
- Cargo weight must not exceed vehicle's max load capacity
- Dispatch → vehicle & driver become On Trip
- Complete → vehicle & driver return to Available
- Cancel (from Dispatched) → vehicle & driver restored to Available
- Active maintenance record → vehicle becomes In Shop
- Closing maintenance → vehicle returns to Available (unless Retired)

---

## 5. Technical Stack

| Layer | Choice | Why |
|---|---|---|
| **Frontend + Backend** | Next.js (App Router) | One team, one codebase — API routes/server actions eliminate a separate backend build, ideal for 8-hour scope |
| **Database** | Supabase (Postgres) | Team already has experience; relational model fits your entity relationships (Vehicles↔Trips↔Drivers) far better than NoSQL |
| **Auth & RBAC** | Supabase Auth + a `roles` table/claim | Built-in auth saves significant setup time; role stored on user profile, checked in middleware/server actions |
| **File/Document Storage** | Supabase Storage | Needed only if you build the "vehicle document management" bonus |
| **Styling** | Tailwind CSS | Fast to theme, makes dark mode (bonus) nearly free |
| **Charts** | Recharts or Chart.js | Lightweight, fast to wire to KPI data |
| **Email Reminders (bonus)** | Resend | Simple API, minimal setup — first bonus feature to cut if time runs short |
| **CSV/PDF Export** | Native CSV via JS; PDF via a lightweight library only if time allows | CSV is mandatory and cheap; PDF is explicitly optional/lowest ROI |

---

## 6. Conceptual Data Model

**Entities:** Users, Roles, Vehicles, Drivers, Trips, Maintenance Logs, Fuel Logs, Expenses

- **User** → has one **Role** (Fleet Manager / Driver / Safety Officer / Financial Analyst)
- **Vehicle** → has many **Trips**, many **Maintenance Logs**, many **Fuel Logs**; has a **Status**
- **Driver** → has many **Trips**; has a **Status** and license fields
- **Trip** → belongs to one **Vehicle** + one **Driver**; has cargo weight, distance, lifecycle status
- **Maintenance Log** → belongs to one **Vehicle**; toggles vehicle status when opened/closed
- **Fuel Log / Expense** → belongs to one **Vehicle**; feeds cost roll-up calculations

This relational shape is exactly why Postgres/Supabase is the right structural fit — nearly every entity here has enforced foreign-key relationships and status dependencies.

---

## 7. UI/UX Design Principles

- **One dashboard, role-aware rendering** — same shell, different visible sections/actions per role
- **Status is always visible** — vehicle/driver status badges should be color-coded and omnipresent, since the whole app revolves around status transitions
- **Prevent invalid actions, don't just reject them** — e.g., gray out unavailable vehicles/drivers in trip creation rather than letting users pick them and fail
- **KPIs front and center** on the dashboard — this is the first impression for every role
- **Keep forms lean** — vehicle/driver/trip creation should be fast, single-screen where possible (hackathon judges reward speed and clarity of demo)

---

## 8. Security Considerations

- Enforce RBAC at the server/API layer, not just hidden UI elements (a Driver role should be structurally blocked from Financial Analyst data, not just UI-hidden from it)
- Use Supabase Row-Level Security (RLS) policies as a second enforcement layer tied to role
- Validate all business rules (capacity, license expiry, status conflicts) server-side, since client-side checks can be bypassed
- Only authenticated sessions can reach any application route

---

## 9. Development Phases (8-Hour Plan)

| Phase | Time | Focus |
|---|---|---|
| **1. Setup & Auth** | Hour 1 | Supabase project, schema/tables, RLS policies, auth + role assignment |
| **2. Core Registries** | Hours 2–3 | Vehicle CRUD, Driver CRUD, status enums |
| **3. Trip Engine** | Hours 3–4.5 | Trip creation + full lifecycle + all business rule validations |
| **4. Maintenance & Expenses** | Hours 4.5–5.5 | Maintenance workflow, fuel logs, expense entry, cost roll-ups |
| **5. Dashboard & Analytics** | Hours 5.5–6.5 | KPIs, filters, charts, ROI/efficiency calculations, CSV export |
| **6. Bonus Features** | Hours 6.5–7.5 | In priority order: charts polish → PDF export → email reminders → doc management → search/filter → dark mode |
| **7. Polish & Demo Prep** | Hours 7.5–8 | Bug fixes, seed demo data, walkthrough rehearsal |

### Suggested Team Split (4 people)
- **Person A** — Auth, RBAC, Supabase schema/RLS, project scaffolding
- **Person B** — Vehicle & Driver registries (CRUD + status logic)
- **Person C** — Trip lifecycle engine + all business rule validation (the trickiest logic — pair with A if blocked)
- **Person D** — Dashboard, KPIs, charts, reports/analytics, CSV export

Once core features are stable (~Hour 5–6), regroup and split bonus features across whoever finishes first.

---

## 10. Potential Challenges & Solutions

| Challenge | Solution |
|---|---|
| Business rule bugs (e.g., double-booking) | Centralize all status-transition logic in one server-side service/function per entity — don't scatter checks across UI components |
| Running out of time for bonus features | Priority order is already set (charts → PDF → email → docs → search → dark mode); cut from the bottom first |
| RLS policies blocking legitimate access mid-demo | Test RLS early (Hour 1) with real role accounts, not just as an afterthought |
| Cost calculations getting out of sync | Compute Operational Cost and ROI as derived values (query-time or trigger-based), not stored/duplicated fields |

---

## 11. Future Expansion Possibilities

*(Beyond hackathon scope, but worth mentioning if asked)*
- Real-time GPS tracking integration
- Mobile app for drivers (trip updates from the field)
- Predictive maintenance scheduling based on usage patterns
- Multi-tenant support for managing multiple fleet organizations
- Automated route optimization

---

## 12. Mandatory Deliverables Checklist (from spec)

- [ ] Responsive web interface
- [ ] Authentication with RBAC
- [ ] CRUD for Vehicles and Drivers
- [ ] Trip Management with validations
- [ ] Automatic status transitions
- [ ] Maintenance workflow
- [ ] Fuel & Expense tracking
- [ ] Dashboard with KPIs
- [ ] Charts and visual analytics
- [ ] CSV export (PDF optional)
