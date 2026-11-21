# Example project: Clinic Booking

Accepted by Laras on 19 Nov 2026 ("Looks good"). The example the app reads in the demo, the video and "Load Sample Data". Made up; not based on any real company.

**This is the sample's file** (21 Nov 2026): the browser tests check the key points written here (§4: the gaps and the field with another name; §5: the demo change and what it finds; docs/TESTS.md). The full matrix in §4 is a guide, not checked cell by cell: the AI may read a doc another way. The test plan names no sample. When Laras swaps the prepared docs, rewrite this file for the new sample, and keep the three things the golden path needs: a field called by another name in a doc nobody linked, at least one gap, and a demo change that touches that unlinked function.

**Created on the developer site 2026-11-19:** the space and Jira project below, 5 pages, CLINIC-1 to CLINIC-5, linked both ways (IDs in AGENTS.md). People are not real accounts, so the tickets are unassigned; the names live in the app's mock data.

## 1. The project

A small clinic lets patients book appointments online. Staff see the schedule. The clinic sends a reminder SMS the day before each appointment.

| Where | Name | Key |
| --- | --- | --- |
| Confluence space (the requirement pages) | Clinic Booking | CLINIC |
| Jira project (the tickets) | Clinic Booking | CLINIC |

## 2. The data (2 tables)

**Patient**

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| Full name | Text | Yes | |
| Date of birth | Date | Yes | |
| Phone number | Text | No (this changes in the demo) | |
| Email | Text | No | Must be unique if given |

**Appointment**

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| Patient | Link to Patient | Yes | |
| Doctor | Pick from a list | Yes | |
| Date and time | Date and time | Yes | 15-minute slots |
| Reason | Text | No | |
| Status | Booked / Cancelled | Yes | Starts as Booked |

## 3. The functions (one Confluence page and one Jira ticket each)

Every page follows the same simple shape: **Purpose**, **Steps**, **Field table** (when the function has a form), **Rules**. The Jira ticket is linked on the page.

| Ticket | Page (function) | What it does | Assignee |
| --- | --- | --- | --- |
| CLINIC-1 | Register patient | A new patient fills in the form and gets a patient record | Dita Pratama |
| CLINIC-2 | Edit patient profile | A patient changes their own details | Dita Pratama |
| CLINIC-3 | Book appointment | A patient picks a doctor and a free slot | Rudi Hartono |
| CLINIC-4 | Send reminder SMS | The day before, the system texts the patient | Bayu Santoso |
| CLINIC-5 | Cancel appointment | A patient or staff member cancels a booking | Rudi Hartono |

Tester (watcher on every ticket): Sari Wijaya. BA who writes the pages: Maya Lestari.

### What each page says (short)

**Register patient (CLINIC-1)**
- Steps: open the form → fill in the fields → Save → the patient record is created.
- Field table: Full name, Date of birth, Phone number (optional), Email (optional).
- Rules: email must be unique if given; date of birth can't be in the future.

**Edit patient profile (CLINIC-2)**
- Steps: open My Profile → the current details show → change them → Save.
- Field table: same fields as Register patient.
- Rules: full name and date of birth can't be emptied.

**Book appointment (CLINIC-3)**
- Steps: pick a doctor → pick a free 15-minute slot → add a reason → Confirm → the appointment is created as Booked.
- Shows the patient's full name and date of birth on the confirmation.
- Rules: one appointment per patient per day; no booking in the past.

**Send reminder SMS (CLINIC-4)**
- Steps: every day at 08:00, find tomorrow's Booked appointments → for each, text the **patient mobile** with the doctor, date and time.
- Rules: **skip the SMS if the patient has no mobile number**; don't text cancelled appointments.
- Note: this page says "patient mobile", not "Phone number", and is **not linked** to Register patient. Nobody would think of it when the phone field changes.

**Cancel appointment (CLINIC-5)**
- Steps: open the appointment → Cancel → its status becomes Cancelled.
- Rules: can't cancel less than 2 hours before.
- Note: cancelling **updates** the status; it doesn't delete the appointment.

## 4. The CRUD matrix the app should learn

Functions as rows, data as columns (the common layout, DESIGN.md §5 round 3).

| Function | Patient | Appointment |
| --- | --- | --- |
| Register patient | C | |
| Edit patient profile | R U | |
| Book appointment | R | C |
| Send reminder SMS | R | R |
| Cancel appointment | | U |
| **Missing** | **D** | **D** |

At field level, for the Phone number of a Patient:

| Function | Phone number |
| --- | --- |
| Register patient | C |
| Edit patient profile | R U |
| Send reminder SMS | R (as "patient mobile") |
| Book appointment | — (uses name and date of birth only) |

**The CRUD check finds:** "Nothing deletes a Patient or an Appointment." For a clinic that's a real question for the client: medical records may have to be kept for years, or patients may ask to be deleted. The app turns that gap into a question, not an error.

## 5. The change in the demo

The BA edits **Register patient**, version 1 → 2:

| What | Before | After |
| --- | --- | --- |
| Phone number, Required | No | Yes |
| Phone number, Format | Any text | Digits only, 10 to 15 |
| Error message | (none) | "Enter a phone number." |

**Why (Found in Testing):** the tester saw patients without a number never got a reminder, and missed appointments.

**What the app finds** *(updated 21 Nov, chat 08, to match See the Change in 3.84.0)*:

| Function | Ticket | How we know | What it may mean |
| --- | --- | --- | --- |
| Register patient | CLINIC-1 | Creates the phone number (the matrix) | The form can't save a patient without a phone number |
| Edit patient profile | CLINIC-2 | Updates the phone number (the matrix) | Editing must not let someone clear the phone number |
| Send reminder SMS | CLINIC-4 | Reads "patient mobile", which the AI linked to Phone number by itself; nobody linked this ticket | The rule "skip the SMS if there's no mobile" may not be needed anymore |

**Maybe Affected (The AI's Guess):** Book appointment, CLINIC-3. It reads the Patient but not the phone number, so it isn't told unless the BA clicks Add: patients saved before the change may have no phone number. That shows why field level matters, and how the AI thinks about the whole project.

## 6. The golden path with this example

See docs/PLAN.md §1 (one copy, updated 21 Nov to match the prototype).

## 7. Open questions for Laras

1. Are the 5 functions and 2 tables right for a believable clinic, or should something be added or removed?
2. Is "Found in Testing" the best reason for the demo, or "Client or Business Request" (the clinic owner asks)?
3. Learn order in the demo: all 5 pages, or only 3 to keep the video short?
