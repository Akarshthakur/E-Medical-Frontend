# E-Medical: frontend

Next.js website for the E-Medical and Smart Healthcare Management System.
It runs in **demo mode**, so you do not need the backend yet.

## Run it in VS Code

1. Install **Node.js 20.9 or newer** (the LTS version) from https://nodejs.org
2. Unzip this folder. In VS Code: File > Open Folder > `e-medical-frontend`
3. Open the terminal (Terminal > New Terminal) and type:

```
npm install
npm run dev
```

4. Open http://localhost:3000

`npm install` downloads the libraries. You need it only the first time.
To stop the website, press Ctrl + C in the terminal.

## Demo logins (password for all: demo1234)

| Role | Email |
| --- | --- |
| Patient | patient@demo.in |
| Doctor | doctor@demo.in |
| Lab staff | lab@demo.in |
| Pharmacist | pharmacy@demo.in |
| Admin | admin@demo.in |

## Show this in your project demo

1. Login page: click **Reset demo data**. Today's queue is ready again.
2. Tab 1: log in as Patient. Token 5 is waiting.
3. Tab 2 (same browser): log in as Doctor. Finish the current visit and call the next patients. Tab 1 updates within 15 seconds.
4. Call in Riya (token 5). Prescribe Amoxicillin: the allergy warning appears. Change it to Paracetamol.
5. Order a lab test and finish the visit.
6. Lab staff uploads a PDF. Pharmacist gives the medicines. Patient downloads the report.

## Folders

```
src/app          pages. The folder name is the web address: app/patient/book -> /patient/book
src/components   shared parts: header, menu, chart, form fields
src/lib/api.js   the only file that talks to the server
src/lib/demo     pretend server and sample data (delete it when the backend is complete)
src/lib/hindi.js Hindi text
src/lib/config.js  hospital name
```

Good reading order for beginners:
`app/patient/bills/page.js` (small page) > `components/ui.js` > `lib/api.js` > `lib/demo/server.js`

## Payment is off

All services are free, so fees and bills are hidden. To show them, set
`NEXT_PUBLIC_PAYMENT_ENABLED=true` in `.env.local` and `PAYMENT_ENABLED=true` in the backend.

## Connect the real backend later

1. Copy `.env.example` and name the copy `.env.local`
2. Set `NEXT_PUBLIC_API_MODE=real`
3. Restart with `npm run dev`

The backend must allow requests from http://localhost:3000 (this is called CORS).
Errors must look like this: `{ "code": "SLOT_TAKEN", "message": "Slot already booked", "details": null }`

### Every API this website calls

All paths start with `/api/v1`. The exact rules are in `src/lib/demo/server.js`.

| Method | Path | Who |
| --- | --- | --- |
| POST | /auth/login | Everyone |
| POST | /auth/register | Everyone |
| GET | /departments | Everyone |
| GET | /blood-stock | Everyone |
| GET | /doctors | PATIENT |
| GET | /doctors/{id}/slots | PATIENT |
| GET | /doctors/{id}/queue | PATIENT, DOCTOR |
| GET | /doctors/me | DOCTOR |
| GET | /doctors/me/slots | DOCTOR |
| POST | /doctors/me/slots | DOCTOR |
| POST | /appointments | PATIENT |
| GET | /appointments/me | PATIENT, DOCTOR |
| GET | /appointments/{id} | PATIENT, DOCTOR |
| PATCH | /appointments/{id}/cancel | PATIENT |
| PATCH | /appointments/{id}/status | DOCTOR |
| GET | /patients/me | PATIENT |
| POST | /patients/me/allergies | PATIENT |
| GET | /patients/{id} | PATIENT, DOCTOR |
| GET | /patients/{id}/records | PATIENT, DOCTOR |
| GET | /patients/{id}/prescriptions | PATIENT, DOCTOR |
| GET | /patients/{id}/lab-orders | PATIENT, DOCTOR |
| GET | /patients/{id}/vitals | PATIENT, DOCTOR |
| POST | /records | PATIENT |
| GET | /records/{id}/file | PATIENT, DOCTOR |
| POST | /vitals | PATIENT |
| POST | /symptoms/check | PATIENT |
| GET | /medicines | DOCTOR, PHARMACIST, PATIENT |
| POST | /prescriptions | DOCTOR |
| GET | /prescriptions/{id} | PATIENT, DOCTOR |
| GET | /lab-tests | DOCTOR |
| POST | /lab-orders | DOCTOR |
| GET | /lab-orders | LAB |
| POST | /lab-orders/{id}/report | LAB |
| GET | /lab-orders/{id}/report | PATIENT, DOCTOR |
| GET | /pharmacy/prescriptions | PHARMACIST |
| POST | /pharmacy/prescriptions/{id}/dispense | PHARMACIST |
| PATCH | /pharmacy/medicines/{id}/stock | PHARMACIST |
| GET | /bills/me | PATIENT |
| POST | /bills/{id}/pay | PATIENT |
| GET | /admin/dashboard | ADMIN |
| GET | /admin/doctors | ADMIN |
| PATCH | /admin/doctors/{id}/verify | ADMIN |
| POST | /admin/departments | ADMIN |
| GET | /admin/staff | ADMIN |
| POST | /admin/staff | ADMIN |
| PATCH | /admin/users/{id}/enabled | ADMIN |
| POST | /admin/users/{id}/password | ADMIN |
| POST | /account/password | Everyone who is logged in |
| PATCH | /admin/blood-stock/{group} | ADMIN |
| GET | /admin/beds | ADMIN |
| POST | /admin/beds | ADMIN |
| PATCH | /admin/beds/{id}/in-service | ADMIN |
| GET | /admin/patients | ADMIN |
| POST | /admin/admissions | ADMIN |
| POST | /admin/admissions/{id}/discharge | ADMIN |
| GET | /admin/admissions/discharged | ADMIN |

Differences from the LLD (update your LLD to match):
- Some new read APIs, for example `/patients/me` and `/bills/me`.
- `/auth/register` also accepts doctors. They stay hidden until the admin verifies them.
- `bills` has a new column `paid_amount`, because medicines can be added after the patient has paid.
- The prescription PDF is made with the browser's print option, so `/prescriptions/{id}/pdf` is not needed.
- Stock is updated by adding the units received, not by typing the new total.

## Not done yet

- Real backend and database. Demo data stays in your own browser only.
- Email reminders (the backend must send them).
- Demo mode is not secure. Never enter real patient data.
- Vital limits, symptom words and the sentences the symptom checker learns from are examples. A doctor must review them before real use.
- `src/lib/demo/symptomExamples.js` is a copy of the backend's `examples.txt`. Change both together.

## Common problems

- `npm is not recognized`: install Node.js, then close and open VS Code again.
- PowerShell says scripts are disabled: use the Command Prompt terminal in VS Code.
- Port 3000 is busy: run `npm run dev -- -p 3001`
- Today's queue is empty: it was made on an earlier day. Click **Reset demo data** on the login page.
