# StaffDesk — Employee Management Backoffice

A responsive Angular Employee Management Backoffice application featuring hardcoded authentication, a sortable/paginated/multi-filter employee directory with 120 mock records, a validated employee creation form with a searchable group dropdown, and a formatted employee detail view that preserves search state.

---

## Environment

This project was built and verified with the following environment:

| Tool / Runtime | Version | Notes |
| --- | --- | --- |
| **Node.js** | `v22.12.0` | Angular 21 supports `^20.19.0 \|\| ^22.12.0 \|\| >=24.0.0` |
| **npm** | `11.8.0` | Package manager |
| **Angular** | `21.2.x` | Standalone components, Signals, Reactive Forms, Functional Route Guards |
| **Angular CLI** | `21.2.34` | `@angular/build:application` |
| **TypeScript** | `5.9.x` | Strict mode enabled |
| **Vitest** | `4.1.x` | Unit testing via `@angular/build:unit-test` |

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Run Development Server

```bash
npm start
```

Open your browser and navigate to:

```text
http://localhost:4200
```

### 3. Build for Production

```bash
npm run build
```

Production build output is generated in `dist/employee-backoffice`.

### 4. Run Unit Tests

```bash
npm test
```

---

## Demo Login Credentials

Use either of the hardcoded credentials below on the **Login Page** (`/login`), or click one of the credential chips on the login form to auto-fill:

| Username | Password | Role |
| --- | --- | --- |
| `admin` | `password123` | HR Backoffice Admin |
| `hr.lead` | `staffdesk2026` | People Operations Lead |

---

## Implemented Pages & Features

1. **Login Page (`/login`)**
   - Functional login validation against hardcoded credentials (`AuthService`) with `sessionStorage` session persistence.
   - Automatically seeds the **120 mock employee records** into `localStorage` (`staffdesk_employees_v1`) on first visit when storage is empty, so all added/edited employee data persists across page reloads without reverting.
   - Protected employee routes via `authGuard` (and `guestGuard` on `/login`).
   - Show/hide password toggle and clear validation/error states.

2. **Employee List Page (`/employees`)**
   - Preloaded with **120 deterministic mock employee records**.
   - **Multi-parameter `AND` search**: filters simultaneously by keyword (`name`, `username`, `email`), `group`, and `status`, with a collapsible filter drawer and quick inline `Clear filters` control.
   - **Column sorting** (ascending / descending / clear) across key attributes, automatically hiding mobile sort controls when fewer than 2 results exist.
   - **Smart pagination**: renders page controls when `totalPages > 1` (with configurable desktop rows per page `5`, `10`, `25`, `50`, `100` and a mobile `±1` page window + smooth scroll to top), plus a clean empty state with `Clear filters`.
   - **Row Action buttons (icon-only)**:
     - **View (eye icon)** navigates to the employee detail page (`/employees/:username`).
     - **Edit (pencil icon)** opens the Edit Employee Page (`/employees/:username/edit`).
     - **Delete (trash icon)** opens a confirmation dialog and, when confirmed, removes the record from the list (`localStorage`) with a **red** notification.
   - Responsive layout: structured table on desktop/tablet, compact 3-line cards with bottom navigation and header profile menu on mobile viewports.

3. **Add Employee Page (`/employees/add`)**
   - Reactive Form enforcing **all 9 employee attributes as mandatory**.
   - `birthDate`: custom `DatetimePickerComponent` validated not to exceed today.
   - `email`: email format validation.
   - `basicSalary`: numeric validation (> 0) with live `Rp. xx.xxx,xx` preview.
   - `group`: custom searchable dropdown (`SearchableSelectComponent`) featuring a search textbox above **10 dummy group names**.
   - `description`: custom `DatetimePickerComponent` preserving the `YYYY-MM-DDTHH:mm` datetime attribute.
   - Focused form layout on mobile (hidden bottom nav, `44 px` back icon button, sticky `Cancel` / `Save` bottom bar) with an unsaved-changes discard confirmation dialog (`Keep editing` / `Discard`).

4. **Edit Employee Page (`/employees/:username/edit`)**
   - Pre-populates all 9 attributes of the selected employee using the shared `EmployeeFormComponent` with the same mandatory, field validations, and unsaved-changes guard.
   - **Save Changes** updates the record in `EmployeeService`, displays a **yellow** update notification, and returns to `/employees` while keeping active filters intact.

5. **Employee Detail Page (`/employees/:username`)**
   - Displays all formatted employee details, including `basicSalary` formatted as **`Rp. xx.xxx,xx`** via `RupiahPipe` and readable datetimes via `DateDisplayPipe`.
   - **OK** button returns to `/employees` while preserving previous search queries, filters, sort order, page size, and current page via singleton Signal state in `EmployeeService`.
