## Department Internship Portal

Name: Song Phengroth (p20240046)

## Problem

Software engineering students lose track of their local job applications, coding deadlines, and upcoming technical interviews. Meanwhile, the faculty lacks a centralized system to maintain a verified partner company directory, track which students have secured placements, and approve internships for academic credit.

## Users and roles

- **Student:** Selects companies from the shared directory, logs internship applications, updates personal application statuses, schedules interview stages and assessment deadlines, and tracks progress in a structured table.
- **Admin:** Registers new student accounts, manages the shared partner company directory (create, update, and remove companies), views a master table of all student applications, removes spam entries, and approves internships for academic credit.

## User stories

1. As a Student, I want to log a new job application by selecting a company from the shared directory so that I can track its current status.
   - **Accepted when:**
     - Submitting a valid `company_id` and `position` calls `POST /applications` and creates a row linked to the logged-in student's ID (`201 Created`).
     - A student can only view, edit, and delete their own applications; accessing another student's record returns `403 Forbidden`.
     - Missing or invalid fields return `400 Bad Request` with a clear JSON error message.

2. As a Student, I want to add an interview stage (e.g., Technical Test) to an application so I know when it is scheduled.

3. As a Student, I want to update my application status (e.g., to "Offer Received") so my progress is up to date.

4. As an Admin, I want to view an aggregated dashboard table of all student applications so I can track cohort success.

5. As an Admin, I want to update an application's credit status to "Approved" so the student knows it counts for graduation.
   - **Accepted when:**
     - Only a user with the `ADMIN` role can change `credit_status`; if a `STUDENT` attempts to update it, the API returns `403 Forbidden`.
     - Updating `credit_status` persists in PostgreSQL and displays `"Approved"` on both the Admin and Student dashboards after reload.
     - The Admin can view all student applications without altering the student's personal `Interview_Stage` dates.

6. As an Admin, I want to delete spam or inappropriate application entries to maintain database integrity.

7. As an Admin, I want to filter companies by industry and student applications by industry and application status so I can quickly review the cohort.

8. As a Student, I want to add a deadline assignment so I will not miss the submission date.

9. As a Student, I want to view my applications in a structured dashboard table filtered by status so I can track my daily progress.

10. As an Admin, I want to manage the shared partner company directory (add, edit, and remove companies) so students always apply against verified employers.
    - **Accepted when:**
      - An `ADMIN` can create, update (`company_name`, `industry`, `website_url`), and delete companies, and changes immediately reflect in the student application form dropdown.
      - A `STUDENT` can read and filter the company directory (`GET /companies`), but receives `403 Forbidden` when calling `POST`, `PATCH`, or `DELETE /companies`.

11. As an Admin, I want to register new student accounts so only verified department students can access the portal.
    - **Accepted when:**
      - Public self-registration (`POST /auth/register`) is disabled (`404 Not Found`), and calling `POST /users` returns `401` (unauthenticated) or `403` (`STUDENT`).
      - An `ADMIN` submitting valid `name`, `email`, and `password` to `POST /users` creates an `argon2`-hashed `STUDENT` account (`201 Created`) that omits `password` and can log in immediately via `POST /auth/login`.

12. As a Student, I want to request a new company to be added to the shared directory so I can log applications against employers not yet listed; as an Admin, I want to approve or reject those requests.
    - **Accepted when:**
      - Calling `POST /companies/request` as an authenticated user creates a `Company` with `status: "PENDING"` (`201 Created`) and records `requested_by_id` from the JWT.
      - Submitting a duplicate `company_name` matching an existing `APPROVED` or `PENDING` company (case-insensitive) returns `409 Conflict`.
      - `PENDING` companies are hidden from students in `GET /companies`, visible to the requester in `GET /companies/my-requests`, and rejected (`400 Bad Request`) if passed to `POST /applications`.
      - Calling `PATCH /companies/:id/approve` or `PATCH /companies/:id/reject` as a `STUDENT` returns `403 Forbidden`; as an `ADMIN`, approving changes `status` to `"APPROVED"` (`200 OK`) and immediately makes the company visible in `GET /companies`.

13. As a logged-in User, I want to change my own password; as an Admin, I want to reset a student's password if they forget it.
    - **Accepted when:**
      - Calling `PATCH /auth/change-password` with an incorrect `currentPassword` returns `400 Bad Request` (not `401`, so the active session is preserved).
      - Calling `PATCH /auth/change-password` with the correct `currentPassword` and a valid `newPassword` (≥ 6 characters) hashes the new password with `argon2`, returns `200 OK`, and allows login with the new password.
      - Calling `PATCH /users/:id/reset-password` as a `STUDENT` returns `403 Forbidden`; as an `ADMIN`, it updates the student's `argon2`-hashed password (`200 OK`, never returning `password`) and allows the student to log in with the reset password.

## MVP scope

- **Story 1 (Create Application):** Build a Vue form selecting a `Company` and calling `POST /applications`, saving the row linked to the logged-in student's ID.
- **Story 2 (Interview Stages):** Add a Vue modal/button calling `POST /interview-stages` to save a scheduled stage referencing the parent application's ID.
- **Story 3 (Update Status):** Add a status dropdown calling `PATCH /applications/:id` to update the application's `status` column.
- **Story 4 (Admin Dashboard):** Build an Admin table page fetching `GET /applications`, guarded so `ADMIN` sees all rows while students see only their own.
- **Story 5 (Admin Approval):** Add a toggle on the Admin dashboard calling a role-guarded `PATCH /applications/:id` endpoint to set `credit_status` to `"Approved"`.
- **Story 8 (Deadline Assignment):** Reuse Story 2's form and `POST /interview-stages`, passing `"Coding Assessment"` as `stage_name` and the deadline as `scheduled_date`.
- **Story 10 (Company Directory):** Build a shared directory backed by `GET /companies` (all authenticated users) and `POST/PATCH/DELETE /companies` (`ADMIN` only).
- **Story 11 (Admin-Only Registration):** Remove public sign-up and add an Admin-only form calling `POST /users` so only coordinators can create student accounts.
- **Story 12 (Company Requests & Approval):** Add `POST /companies/request`, `GET /companies/my-requests`, and admin-only `PATCH /companies/:id/approve` & `reject` endpoints with Student request/tracking UI and Admin review tabs.
- **Story 13 (Password Management):** Add `PATCH /auth/change-password` for all logged-in users and admin-only `PATCH /users/:id/reset-password` with navbar and Admin Dashboard modals.
- **Must have:** Stories 1, 2, 3, 4, 5, 8, 10, 11, 12, and 13 — user authentication, password management, admin-only student registration, CRUD for companies (with student requests & approval), applications, and interview stages, plus role-based ownership guards.
- **Nice to have:** Stories 6, 7, and 9 — spam deletion, industry and application status filters, status-filtered dashboard table, and an analytics chart showing offer percentage.

## Entities

| Entity          | Main attributes                                                                       | Relations                                                                |
| --------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| User            | name, email, role, password                                                           | has many Applications, has many requested Companies                      |
| Company         | company_name, industry, website_url, status, requested_by_id                          | has many Applications, optionally requested by User (shared/admin-owned) |
| Application     | position, status, credit_status, academic_term, duration (optional), user_id, company_id | belongs to User and Company, has many Interview_Stages                |
| Interview_Stage | stage_name, scheduled_date, application_id                                            | belongs to Application                                                   |

## Stretch feature

Scheduled task
What it does in this app: A background cron job runs daily at 8:00 AM to check the database for any `Interview_Stage` scheduled within the next 24 hours and flags them on the student's dashboard (or logs an automated reminder).

## Repository

https://github.com/Roth-SE/internship-portal

---

## Appendix: Non-Functional Requirements (SRS Additions)

- **Security:** Passwords must be hashed (`argon2`) and never stored in plain text. API endpoints must enforce role-based ownership checks to prevent unauthorized data mutation.
- **Validation:** Client-side form feedback and server-side DTOs with validation pipes must be implemented. Invalid requests must return a `400` status with a clear JSON message.
- **Technology Stack:** Frontend built in Vue 3 (Vite, TypeScript, Pinia), Backend in NestJS (REST API), Database in PostgreSQL using Prisma ORM.
