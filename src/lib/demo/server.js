// A pretend server for demo mode.
// It has the same paths and the same rules as the LLD, so your group can read
// each route here and write the same logic in a Spring Boot service.
import { ApiError } from "../errors";
import { dayKey } from "../format";
import { createSlots, loadDb, newUhid, nextId, saveDb } from "./db";
import { getFile, putFile, samplePdf } from "./files";
import { NOT_A_SYMPTOM, normal, readExamples, train } from "./symptomModel";

const routes = [];
// roles: null means anyone, even without login
function route(method, pattern, roles, run) {
  const names = [];
  const regex = new RegExp("^" + pattern.replace(/\{(\w+)\}/g, (_, name) => (names.push(name), "([^/]+)")) + "$");
  routes.push({ method, regex, names, roles, run });
}
const bad = (message) => new ApiError(400, "BAD_REQUEST", message);
const forbidden = () => new ApiError(403, "FORBIDDEN", "You are not allowed to see this.");
const missing = (what) => new ApiError(404, "NOT_FOUND", `${what} not found.`);
const conflict = (code, message, details) => new ApiError(409, code, message, details);

// Every request starts here
export async function handle(method, fullPath, { body = {}, file, token } = {}) {
  await new Promise((done) => setTimeout(done, 120)); // feels like a real network
  const [path, query] = fullPath.split("?");

  const work = async () => {
    for (const r of routes) {
      const match = r.method === method && path.match(r.regex);
      if (!match) continue;
      const db = loadDb();
      const user = db.users.find((u) => token === `demo-${u.id}` && !u.disabled);
      if (r.roles && !user) throw new ApiError(401, "LOGIN_NEEDED", "Log in first.");
      if (r.roles && !r.roles.includes(user.role)) throw forbidden();
      const params = Object.fromEntries(r.names.map((name, i) => [name, decodeURIComponent(match[i + 1])]));
      const result = await r.run({ db, user, params, body, file, query: new URLSearchParams(query) });
      if (method !== "GET") saveDb(db); // saved only when no rule was broken
      return result;
    }
    throw missing("Page");
  };
  // A lock makes requests from different tabs wait for each other, like a database transaction
  return navigator.locks ? navigator.locks.request("emedical-db", work) : work();
}

/* ---------- small helpers ---------- */
const byId = (table, id) => table.find((row) => row.id === Number(id));
const myPatient = (db, user) => db.patients.find((p) => p.userId === user.id);
const myDoctor = (db, user) => db.doctors.find((d) => d.userId === user.id);
const isDisabled = (db, doctor) => Boolean(byId(db.users, doctor.userId).disabled);
const audit = (db, user, action, entity, entityId) =>
  db.auditLogs.push({ id: nextId(db), userId: user.id, action, entity, entityId, createdAt: new Date().toISOString() });

function doctorView(db, doctor) {
  return {
    id: doctor.id, fullName: byId(db.users, doctor.userId).fullName, qualification: doctor.qualification,
    fee: doctor.fee, verified: doctor.verified, departmentId: doctor.departmentId,
    department: byId(db.departments, doctor.departmentId).name,
  };
}
function patientView(db, patient) {
  const { fullName, phone } = byId(db.users, patient.userId);
  return { ...patient, fullName, phone, allergies: db.patientAllergies.filter((a) => a.patientId === patient.id) };
}
function visitView(db, visit) {
  const slot = byId(db.doctorSlots, visit.slotId);
  const patient = byId(db.patients, visit.patientId);
  const paper = db.prescriptions.find((p) => p.appointmentId === visit.id);
  return {
    ...visit, tokenNo: slot.tokenNo, slotDate: slot.slotDate, startTime: slot.startTime,
    doctor: doctorView(db, byId(db.doctors, slot.doctorId)),
    patientName: byId(db.users, patient.userId).fullName, uhid: patient.uhid,
    prescriptionId: paper?.id ?? null,
  };
}
function paperView(db, paper) {
  const visit = visitView(db, byId(db.appointments, paper.appointmentId));
  const items = db.prescriptionItems
    .filter((i) => i.prescriptionId === paper.id)
    .map((i) => {
      const medicine = byId(db.medicines, i.medicineId);
      return { ...i, medicineName: medicine.name, unitPrice: medicine.unitPrice, stock: medicine.stock };
    });
  return { ...paper, visit, items };
}
function orderView(db, order) {
  const visit = visitView(db, byId(db.appointments, order.appointmentId));
  return { ...order, testName: byId(db.labTests, order.labTestId).name, patientName: visit.patientName, uhid: visit.uhid, patientId: visit.patientId, doctorName: visit.doctor.fullName };
}
// A patient sees their own data. A doctor needs a visit with the patient that is not cancelled.
function checkAccess(db, user, patientId) {
  const id = Number(patientId);
  if (user.role === "PATIENT" && myPatient(db, user).id === id) return;
  if (user.role === "DOCTOR") {
    const doctor = myDoctor(db, user);
    const shared = db.appointments.some(
      (a) => a.patientId === id && a.status !== "CANCELLED" && byId(db.doctorSlots, a.slotId).doctorId === doctor.id
    );
    if (shared) return;
  }
  throw forbidden();
}
function checkFile(file, types) {
  if (!file) throw bad("Choose a file first.");
  if (!types.includes(file.type)) throw bad(types.length === 1 ? "Upload a PDF file." : "Upload a PDF, JPG or PNG file.");
  if (file.size > 5 * 1024 * 1024) throw bad("The file is bigger than 5 MB. Choose a smaller one.");
}

/* ---------- login ---------- */
route("POST", "/auth/login", null, ({ db, body }) => {
  const email = (body.email || "").trim().toLowerCase();
  const user = db.users.find((u) => u.email === email && u.password === body.password && !u.disabled);
  // Same message for both mistakes, so nobody can find out which emails exist
  if (!user) throw new ApiError(401, "WRONG_LOGIN", "Email or password is wrong.");
  return { token: `demo-${user.id}`, user: { id: user.id, fullName: user.fullName, role: user.role } };
});
route("POST", "/auth/register", null, ({ db, body }) => {
  const email = (body.email || "").trim().toLowerCase();
  if (!body.fullName?.trim() || !/^\S+@\S+\.\S+$/.test(email)) throw bad("Enter your name and a correct email.");
  if ((body.password || "").length < 8) throw bad("Use a password with at least 8 characters.");
  if (db.users.some((u) => u.email === email)) throw conflict("EMAIL_USED", "This email already has an account. Log in instead.");
  const role = body.role === "DOCTOR" ? "DOCTOR" : "PATIENT"; // nobody can register as admin
  const user = { id: nextId(db), email, fullName: body.fullName.trim(), phone: body.phone || "", role, password: body.password };
  if (role === "DOCTOR") {
    if (!byId(db.departments, body.departmentId) || !body.qualification?.trim() || !(Number(body.fee) >= 0)) throw bad("Fill in department, qualification and fee.");
    db.doctors.push({ id: nextId(db), userId: user.id, departmentId: Number(body.departmentId), qualification: body.qualification.trim(), fee: Number(body.fee), verified: false });
  } else {
    if (!body.dateOfBirth || body.dateOfBirth > dayKey()) throw bad("Enter a correct date of birth.");
    db.patients.push({ id: nextId(db), userId: user.id, uhid: newUhid(db), dateOfBirth: body.dateOfBirth, gender: body.gender || "", bloodGroup: body.bloodGroup || "", emergencyContact: "" });
  }
  db.users.push(user);
  return { token: `demo-${user.id}`, user: { id: user.id, fullName: user.fullName, role } };
});

// The real backend also ends the other logins of this account
route("POST", "/account/password", ["PATIENT", "DOCTOR", "LAB", "PHARMACIST", "ADMIN"], ({ user, body }) => {
  if (user.password !== body.currentPassword) throw new ApiError(400, "WRONG_PASSWORD", "Your current password is wrong.");
  if ((body.newPassword || "").length < 8) throw bad("Use a password with at least 8 characters.");
  if (body.newPassword === body.currentPassword) throw bad("Choose a password that is different from the current one.");
  user.password = body.newPassword;
  return { token: `demo-${user.id}`, user: { id: user.id, fullName: user.fullName, role: user.role } };
});

/* ---------- public lists ---------- */
route("GET", "/departments", null, ({ db }) => db.departments);
route("GET", "/blood-stock", null, ({ db }) => db.bloodStock);

/* ---------- doctors and slots ---------- */
route("GET", "/doctors", ["PATIENT"], ({ db, query }) => {
  const name = (query.get("name") || "").toLowerCase();
  const department = query.get("departmentId");
  const maxFee = query.get("maxFee");
  return db.doctors
    .filter((d) => d.verified && !isDisabled(db, d) && (!department || d.departmentId === Number(department)) && (!maxFee || d.fee <= Number(maxFee)))
    .map((d) => doctorView(db, d))
    .filter((d) => d.fullName.toLowerCase().includes(name));
});
route("GET", "/doctors/{id}/slots", ["PATIENT"], ({ db, params, query }) => {
  const doctor = byId(db.doctors, params.id);
  if (!doctor?.verified || isDisabled(db, doctor)) return [];
  const taken = new Set(db.appointments.filter((a) => a.status !== "CANCELLED").map((a) => a.slotId));
  return db.doctorSlots
    .filter((s) => s.doctorId === Number(params.id) && s.slotDate === query.get("date") && !taken.has(s.id) && Date.parse(s.startTime) > Date.now())
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
});
// Token numbers only. Names and reasons are never sent.
route("GET", "/doctors/{id}/queue", ["PATIENT", "DOCTOR"], ({ db, params, query }) => {
  const visits = db.appointments
    .map((a) => ({ status: a.status, slot: byId(db.doctorSlots, a.slotId) }))
    .filter((v) => v.slot.doctorId === Number(params.id) && v.slot.slotDate === query.get("date"));
  const tokens = (status) => visits.filter((v) => v.status === status).map((v) => v.slot.tokenNo).sort((a, b) => a - b);
  return { nowServing: tokens("IN_CONSULTATION")[0] ?? null, waiting: tokens("BOOKED"), done: tokens("COMPLETED") };
});
route("GET", "/doctors/me", ["DOCTOR"], ({ db, user }) => doctorView(db, myDoctor(db, user)));
route("GET", "/doctors/me/slots", ["DOCTOR"], ({ db, user, query }) => {
  const doctor = myDoctor(db, user);
  const taken = new Set(db.appointments.filter((a) => a.status !== "CANCELLED").map((a) => a.slotId));
  return db.doctorSlots
    .filter((s) => s.doctorId === doctor.id && s.slotDate === query.get("date"))
    .map((s) => ({ ...s, booked: taken.has(s.id) }))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
});
route("POST", "/doctors/me/slots", ["DOCTOR"], ({ db, user, body }) => {
  const minutes = Number(body.minutes);
  if (!body.date || body.date < dayKey()) throw bad("Choose today or a later date.");
  if (!body.from || !body.to || body.from >= body.to) throw bad("The end time must be after the start time.");
  if (!(minutes >= 5 && minutes <= 120)) throw bad("Each visit must be 5 to 120 minutes long.");
  const made = createSlots(db, myDoctor(db, user).id, body.date, body.from, body.to, minutes);
  if (!made.length) throw conflict("SLOTS_EXIST", "You already have slots at this time.");
  return made;
});

/* ---------- appointments ---------- */
route("POST", "/appointments", ["PATIENT"], ({ db, user, body }) => {
  const slot = byId(db.doctorSlots, body.slotId);
  if (!slot) throw missing("Slot");
  if (Date.parse(slot.startTime) <= Date.now() || !byId(db.doctors, slot.doctorId).verified || isDisabled(db, byId(db.doctors, slot.doctorId))) throw bad("This slot is not available. Choose another.");
  if (!body.reason?.trim()) throw bad("Write the reason for your visit.");
  // The backend does this with the unique index "one_active_booking"
  if (db.appointments.some((a) => a.slotId === slot.id && a.status !== "CANCELLED")) throw conflict("SLOT_TAKEN", "Slot already booked. Choose another.");
  const visit = { id: nextId(db), slotId: slot.id, patientId: myPatient(db, user).id, reason: body.reason.trim(), status: "BOOKED", createdAt: new Date().toISOString() };
  db.appointments.push(visit);
  return visitView(db, visit);
});
route("GET", "/appointments/me", ["PATIENT", "DOCTOR"], ({ db, user, query }) => {
  const date = query.get("date");
  const views = db.appointments.map((a) => visitView(db, a));
  const mine = user.role === "PATIENT"
    ? views.filter((v) => v.patientId === myPatient(db, user).id)
    : views.filter((v) => v.doctor.id === myDoctor(db, user).id);
  return mine.filter((v) => !date || v.slotDate === date).sort((a, b) => a.startTime.localeCompare(b.startTime));
});
function ownVisit(db, user, id) {
  const visit = byId(db.appointments, id);
  if (!visit) throw missing("Visit");
  const mine = user.role === "PATIENT"
    ? visit.patientId === myPatient(db, user).id
    : byId(db.doctorSlots, visit.slotId).doctorId === myDoctor(db, user).id;
  if (!mine) throw forbidden();
  return visit;
}
route("GET", "/appointments/{id}", ["PATIENT", "DOCTOR"], ({ db, user, params }) => visitView(db, ownVisit(db, user, params.id)));
route("PATCH", "/appointments/{id}/cancel", ["PATIENT"], ({ db, user, params }) => {
  const visit = ownVisit(db, user, params.id);
  if (visit.status !== "BOOKED") throw conflict("WRONG_STATE", "Only a booked visit can be cancelled.");
  if (Date.parse(byId(db.doctorSlots, visit.slotId).startTime) - Date.now() < 2 * 3600000) throw conflict("TOO_LATE", "You can cancel only up to 2 hours before the visit.");
  visit.status = "CANCELLED";
  return visitView(db, visit);
});
// Allowed changes, same as the state diagram in the LLD
const NEXT = { BOOKED: ["IN_CONSULTATION", "NO_SHOW"], IN_CONSULTATION: ["COMPLETED"] };
route("PATCH", "/appointments/{id}/status", ["DOCTOR"], ({ db, user, params, body }) => {
  const visit = ownVisit(db, user, params.id);
  const slot = byId(db.doctorSlots, visit.slotId);
  if (!NEXT[visit.status]?.includes(body.status)) throw conflict("WRONG_STATE", "This change is not allowed for this visit.");
  if (slot.slotDate > dayKey()) throw conflict("TOO_EARLY", "This visit is on a later day.");
  if (body.status === "IN_CONSULTATION") {
    const busy = db.appointments.some((a) => a.status === "IN_CONSULTATION" && byId(db.doctorSlots, a.slotId).doctorId === slot.doctorId);
    if (busy) throw conflict("DOCTOR_BUSY", "Finish the current visit before you call the next patient.");
  }
  visit.status = body.status;
  if (body.status === "COMPLETED") {
    const consultationFee = byId(db.doctors, slot.doctorId).fee;
    const labTotal = db.labOrders.filter((o) => o.appointmentId === visit.id).reduce((sum, o) => sum + byId(db.labTests, o.labTestId).price, 0);
    db.bills.push({ id: nextId(db), appointmentId: visit.id, consultationFee, labTotal, medicineTotal: 0, total: consultationFee + labTotal, paidAmount: 0, status: "UNPAID" });
  }
  return visitView(db, visit);
});

/* ---------- patient profile, records, vitals ---------- */
route("GET", "/patients/me", ["PATIENT"], ({ db, user }) => patientView(db, myPatient(db, user)));
route("POST", "/patients/me/allergies", ["PATIENT"], ({ db, user, body }) => {
  const name = (body.genericName || "").trim();
  const patient = myPatient(db, user);
  if (!name) throw bad("Write the medicine name.");
  if (db.patientAllergies.some((a) => a.patientId === patient.id && a.genericName.toLowerCase() === name.toLowerCase())) throw conflict("ALREADY_ADDED", "This allergy is already in your list.");
  db.patientAllergies.push({ id: nextId(db), patientId: patient.id, genericName: name });
  return patientView(db, patient);
});
// Everything a doctor needs to know about a patient, on one page
route("GET", "/patients/{id}", ["PATIENT", "DOCTOR"], ({ db, user, params }) => {
  checkAccess(db, user, params.id);
  return patientView(db, byId(db.patients, params.id));
});
route("GET", "/patients/{id}/records", ["PATIENT", "DOCTOR"], ({ db, user, params }) => {
  checkAccess(db, user, params.id);
  audit(db, user, "VIEW", "medical_records", Number(params.id));
  saveDb(db); // a view must be written to the audit log too
  return db.medicalRecords.filter((r) => r.patientId === Number(params.id)).reverse();
});
route("GET", "/patients/{id}/prescriptions", ["PATIENT", "DOCTOR"], ({ db, user, params }) => {
  checkAccess(db, user, params.id);
  return db.prescriptions.map((p) => paperView(db, p)).filter((p) => p.visit.patientId === Number(params.id)).reverse();
});
route("GET", "/patients/{id}/lab-orders", ["PATIENT", "DOCTOR"], ({ db, user, params }) => {
  checkAccess(db, user, params.id);
  return db.labOrders.map((o) => orderView(db, o)).filter((o) => o.patientId === Number(params.id)).reverse();
});
route("GET", "/patients/{id}/vitals", ["PATIENT", "DOCTOR"], ({ db, user, params }) => {
  checkAccess(db, user, params.id);
  return db.vitals.filter((v) => v.patientId === Number(params.id));
});
route("POST", "/records", ["PATIENT"], async ({ db, user, body, file }) => {
  checkFile(file, ["application/pdf", "image/jpeg", "image/png"]);
  const id = nextId(db);
  await putFile(`record-${id}`, file);
  const record = { id, patientId: myPatient(db, user).id, type: body.type || "Other", fileName: file.name, filePath: `record-${id}`, uploadedAt: new Date().toISOString() };
  db.medicalRecords.push(record);
  audit(db, user, "UPLOAD", "medical_records", id);
  return record;
});
route("GET", "/records/{id}/file", ["PATIENT", "DOCTOR"], async ({ db, user, params }) => {
  const record = byId(db.medicalRecords, params.id);
  if (!record) throw missing("File");
  checkAccess(db, user, record.patientId);
  const file = await getFile(record.filePath);
  if (!file) throw missing("File");
  return file;
});

// Example limits for the demo only. A qualified doctor must review them before real use.
const VITAL_LIMITS = { BP_SYSTOLIC: [90, 140], BP_DIASTOLIC: [60, 90], PULSE: [60, 100], OXYGEN: [95, 100], TEMPERATURE: [36, 37.8] };
const POSSIBLE = { BP_SYSTOLIC: [40, 300], BP_DIASTOLIC: [20, 200], PULSE: [20, 250], OXYGEN: [40, 100], TEMPERATURE: [30, 45] };
route("POST", "/vitals", ["PATIENT"], ({ db, user, body }) => {
  const readings = body.readings || [];
  if (!readings.length) throw bad("Enter at least one reading.");
  const patientId = myPatient(db, user).id;
  const recordedAt = new Date().toISOString();
  const alerts = [];
  for (const { type, value } of readings) {
    const range = POSSIBLE[type];
    if (!range || !(value >= range[0] && value <= range[1])) throw bad("Check the numbers. One of them does not look right.");
    db.vitals.push({ id: nextId(db), patientId, type, value, recordedAt });
    const [low, high] = VITAL_LIMITS[type];
    if (value < low || value > high) alerts.push({ type, value, low, high });
  }
  return { alerts };
});

/* ---------- symptom checker ---------- */
// Learns only when somebody opens the symptom checker, and only once
let model;
async function guessDepartments(text) {
  if (!model) {
    const { EXAMPLES } = await import("./symptomExamples");
    model = train(readExamples(EXAMPLES));
  }
  return model(text);
}
route("POST", "/symptoms/check", ["PATIENT"], async ({ db, body }) => {
  // 1. small letters, no punctuation
  const text = ` ${normal(body.text || "")} `;
  if (text.trim().length < 2) throw bad("Write how you feel first.");
  const found = db.symptomRules.filter((r) => {
    const word = r.keyword.normalize("NFC");
    return text.includes(` ${word} `) || text.includes(` ${word}s `) || text.includes(` ${word}es `);
  });
  // 2. an emergency comes only from the fixed words. The model can never hide it.
  const emergency = found.some((r) => r.emergency);
  // 3. the chance from the model, plus up to 0.5 from the word rules
  const scores = new Map((await guessDepartments(text)).map((g) => [g.label, g.chance]));
  const matches = found.filter((r) => !r.emergency);
  const allPoints = matches.reduce((sum, r) => sum + r.weight, 0);
  for (const r of matches) {
    const { name } = byId(db.departments, r.departmentId);
    scores.set(name, (scores.get(name) || 0) + (0.5 * r.weight) / allPoints);
  }
  const ranked = [...scores].sort((a, b) => b[1] - a[1]);
  // 4. keep the best three, 5. not sure or not a symptom: start with General Medicine
  const sure = ranked[0][0] !== NOT_A_SYMPTOM && ranked[0][1] >= 0.3;
  const departments = sure ? ranked.filter(([, score]) => score >= 0.1).map(([name]) => db.departments.find((d) => d.name === name)).filter(Boolean).slice(0, 3) : [];
  if (!departments.length) return { emergency, matched: emergency, departments: [db.departments[0]] };
  return { emergency, matched: true, departments };
});

/* ---------- prescriptions ---------- */
route("GET", "/medicines", ["DOCTOR", "PHARMACIST", "PATIENT"], ({ db, user }) =>
  user.role === "PATIENT" ? db.medicines.map(({ id, genericName }) => ({ id, genericName })) : db.medicines);
route("POST", "/prescriptions", ["DOCTOR"], ({ db, user, body }) => {
  const visit = ownVisit(db, user, body.appointmentId);
  if (visit.status !== "IN_CONSULTATION") throw conflict("WRONG_STATE", "Start the visit before you write a prescription.");
  if (db.prescriptions.some((p) => p.appointmentId === visit.id)) throw conflict("ALREADY_WRITTEN", "This visit already has a prescription.");
  if (!body.diagnosis?.trim()) throw bad("Write the diagnosis.");
  const items = body.items || [];
  if (!items.length) throw bad("Add at least one medicine.");
  for (const item of items) {
    if (!byId(db.medicines, item.medicineId) || !item.dosage?.trim() || !(Number.isInteger(item.days) && item.days > 0) || !(Number.isInteger(item.quantity) && item.quantity > 0)) throw bad("Fill in medicine, dosage, days and quantity in every row.");
  }
  // Allergy check: a Set makes each lookup O(1)
  const allergies = new Set(db.patientAllergies.filter((a) => a.patientId === visit.patientId).map((a) => a.genericName.toLowerCase()));
  const clashes = items.map((i) => byId(db.medicines, i.medicineId)).filter((m) => allergies.has(m.genericName.toLowerCase())).map((m) => m.name);
  const reason = body.allergyOverrideReason?.trim() || null;
  if (clashes.length && !reason) throw conflict("ALLERGY", `The patient is allergic to: ${clashes.join(", ")}.`, clashes);
  const paper = { id: nextId(db), appointmentId: visit.id, diagnosis: body.diagnosis.trim(), advice: body.advice?.trim() || "", allergyOverrideReason: clashes.length ? reason : null, status: "ISSUED", createdAt: new Date().toISOString() };
  db.prescriptions.push(paper);
  for (const { medicineId, dosage, days, quantity } of items) db.prescriptionItems.push({ id: nextId(db), prescriptionId: paper.id, medicineId: Number(medicineId), dosage: dosage.trim(), days, quantity });
  audit(db, user, "CREATE", "prescriptions", paper.id);
  return paperView(db, paper);
});
route("GET", "/prescriptions/{id}", ["PATIENT", "DOCTOR"], ({ db, user, params }) => {
  const paper = byId(db.prescriptions, params.id);
  if (!paper) throw missing("Prescription");
  const view = paperView(db, paper);
  checkAccess(db, user, view.visit.patientId);
  return view;
});

/* ---------- lab ---------- */
route("GET", "/lab-tests", ["DOCTOR"], ({ db }) => db.labTests);
route("POST", "/lab-orders", ["DOCTOR"], ({ db, user, body }) => {
  const visit = ownVisit(db, user, body.appointmentId);
  if (visit.status !== "IN_CONSULTATION") throw conflict("WRONG_STATE", "Start the visit before you order a test.");
  if (!byId(db.labTests, body.labTestId)) throw bad("Choose a test.");
  if (db.labOrders.some((o) => o.appointmentId === visit.id && o.labTestId === Number(body.labTestId))) throw conflict("ALREADY_ORDERED", "This test is already ordered.");
  const order = { id: nextId(db), appointmentId: visit.id, labTestId: Number(body.labTestId), status: "ORDERED", fileName: null, reportPath: null, createdAt: new Date().toISOString() };
  db.labOrders.push(order);
  return orderView(db, order);
});
route("GET", "/lab-orders", ["LAB"], ({ db, query }) => {
  const status = query.get("status");
  return db.labOrders.filter((o) => !status || o.status === status).map((o) => orderView(db, o));
});
route("POST", "/lab-orders/{id}/report", ["LAB"], async ({ db, user, params, file }) => {
  const order = byId(db.labOrders, params.id);
  if (!order) throw missing("Test order");
  if (order.status !== "ORDERED") throw conflict("ALREADY_REPORTED", "This test already has a report.");
  checkFile(file, ["application/pdf"]);
  await putFile(`lab-${order.id}`, file);
  Object.assign(order, { status: "REPORTED", fileName: file.name, reportPath: `lab-${order.id}`, uploadedBy: user.id });
  audit(db, user, "UPLOAD", "lab_orders", order.id);
  return orderView(db, order);
});
route("GET", "/lab-orders/{id}/report", ["PATIENT", "DOCTOR"], async ({ db, user, params }) => {
  const order = byId(db.labOrders, params.id);
  if (!order || order.status !== "REPORTED") throw missing("Report");
  const view = orderView(db, order);
  checkAccess(db, user, view.patientId);
  if (order.reportPath === "sample") return samplePdf(["Sample lab report", `Test: ${view.testName}`, `Patient: ${view.patientName}   UHID: ${view.uhid}`, "This is demo data, not a real medical result."]);
  const file = await getFile(order.reportPath);
  if (!file) throw missing("Report");
  return file;
});

/* ---------- pharmacy ---------- */
route("GET", "/pharmacy/prescriptions", ["PHARMACIST"], ({ db, query }) =>
  db.prescriptions.filter((p) => p.status === (query.get("status") || "ISSUED")).map((p) => {
    // The pharmacist does not need the diagnosis, so it is removed
    const { diagnosis, ...view } = paperView(db, p);
    return view;
  }));
route("POST", "/pharmacy/prescriptions/{id}/dispense", ["PHARMACIST"], ({ db, params }) => {
  const paper = byId(db.prescriptions, params.id);
  if (!paper) throw missing("Prescription");
  if (paper.status !== "ISSUED") throw conflict("ALREADY_GIVEN", "These medicines were already given.");
  const bill = db.bills.find((b) => b.appointmentId === paper.appointmentId);
  if (!bill) throw conflict("VISIT_OPEN", "The doctor has not finished this visit yet.");
  const items = db.prescriptionItems.filter((i) => i.prescriptionId === paper.id);
  let total = 0;
  for (const item of items) {
    const medicine = byId(db.medicines, item.medicineId);
    // Any error stops everything, and nothing is saved
    if (medicine.stock < item.quantity) throw conflict("LOW_STOCK", `Not enough ${medicine.name}. In stock: ${medicine.stock}, needed: ${item.quantity}.`);
    medicine.stock -= item.quantity;
    total += medicine.unitPrice * item.quantity;
  }
  paper.status = "DISPENSED";
  bill.medicineTotal = Math.round(total * 100) / 100;
  bill.total = bill.consultationFee + bill.labTotal + bill.medicineTotal;
  bill.status = bill.paidAmount >= bill.total ? "PAID" : "UNPAID";
  return { ok: true };
});
route("PATCH", "/pharmacy/medicines/{id}/stock", ["PHARMACIST"], ({ db, params, body }) => {
  const medicine = byId(db.medicines, params.id);
  if (!medicine) throw missing("Medicine");
  if (!Number.isInteger(body.add) || body.add < 1 || body.add > 100000) throw bad("Enter how many units you received.");
  medicine.stock += body.add; // adding is safer than replacing when two people work together
  return medicine;
});

/* ---------- bills ---------- */
route("GET", "/bills/me", ["PATIENT"], ({ db, user }) => {
  const patient = myPatient(db, user);
  return db.bills.map((b) => ({ ...b, visit: visitView(db, byId(db.appointments, b.appointmentId)) })).filter((b) => b.visit.patientId === patient.id).reverse();
});
route("POST", "/bills/{id}/pay", ["PATIENT"], ({ db, user, params }) => {
  const bill = byId(db.bills, params.id);
  if (!bill) throw missing("Bill");
  ownVisit(db, user, bill.appointmentId);
  if (bill.status === "PAID") throw conflict("ALREADY_PAID", "This bill is already paid.");
  bill.paidAmount = bill.total;
  bill.status = "PAID";
  return bill;
});

/* ---------- admin ---------- */
route("GET", "/admin/dashboard", ["ADMIN"], ({ db }) => {
  const today = dayKey();
  const visits = db.appointments.map((a) => visitView(db, a));
  const todays = visits.filter((v) => v.slotDate === today && v.status !== "CANCELLED");
  const active = visits.filter((v) => v.status !== "CANCELLED");
  return {
    todayVisits: todays.length,
    waiting: todays.filter((v) => v.status === "BOOKED").length,
    income: db.bills.reduce((sum, b) => sum + b.paidAmount, 0),
    patients: db.patients.length,
    doctorsToVerify: db.doctors.filter((d) => !d.verified).length,
    lowStock: db.medicines.filter((m) => m.stock <= m.reorderLevel),
    byDepartment: db.departments.map((d) => ({ name: d.name, count: active.filter((v) => v.doctor.departmentId === d.id).length })).sort((a, b) => b.count - a.count),
  };
});
route("GET", "/admin/doctors", ["ADMIN"], ({ db }) => db.doctors.map((d) => ({ ...doctorView(db, d), userId: d.userId, email: byId(db.users, d.userId).email, enabled: !isDisabled(db, d) })));
route("PATCH", "/admin/doctors/{id}/verify", ["ADMIN"], ({ db, user, params }) => {
  const doctor = byId(db.doctors, params.id);
  if (!doctor) throw missing("Doctor");
  doctor.verified = true;
  audit(db, user, "VERIFY", "doctors", doctor.id);
  return doctorView(db, doctor);
});
route("POST", "/admin/departments", ["ADMIN"], ({ db, body }) => {
  const name = (body.name || "").trim();
  if (!name) throw bad("Write the department name.");
  if (db.departments.some((d) => d.name.toLowerCase() === name.toLowerCase())) throw conflict("ALREADY_ADDED", "This department already exists.");
  const department = { id: nextId(db), name };
  db.departments.push(department);
  return department;
});
// Lab staff, pharmacists and admins cannot register themselves. An admin creates their accounts.
const STAFF = ["LAB", "PHARMACIST", "ADMIN"];
const staffView = ({ id, fullName, email, role, disabled }) => ({ id, fullName, email, role, enabled: !disabled }); // never send the password
route("GET", "/admin/staff", ["ADMIN"], ({ db }) => db.users.filter((u) => STAFF.includes(u.role)).map(staffView));
route("POST", "/admin/staff", ["ADMIN"], ({ db, user, body }) => {
  const email = (body.email || "").trim().toLowerCase();
  if (!STAFF.includes(body.role)) throw bad("Choose lab, pharmacist or admin.");
  if (!body.fullName?.trim()) throw bad("Enter the full name.");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw bad("Enter a correct email.");
  if ((body.password || "").length < 8) throw bad("Use a password with at least 8 characters.");
  if (db.users.some((u) => u.email === email)) throw conflict("EMAIL_USED", "This email already has an account.");
  const account = { id: nextId(db), email, fullName: body.fullName.trim(), phone: (body.phone || "").trim(), role: body.role, password: body.password };
  db.users.push(account);
  audit(db, user, "CREATE", "users", account.id);
  return staffView(account);
});
route("PATCH", "/admin/users/{id}/enabled", ["ADMIN"], ({ db, user, params, body }) => {
  const account = byId(db.users, params.id);
  if (typeof body.enabled !== "boolean") throw bad("Choose enabled or disabled.");
  if (!account) throw missing("User");
  if (account.id === user.id) throw conflict("OWN_ACCOUNT", "You cannot disable your own account.");
  if (account.role === "PATIENT") throw bad("Admins can change only staff and doctor accounts.");
  account.disabled = !body.enabled;
  audit(db, user, body.enabled ? "ENABLE" : "DISABLE", "users", account.id);
  return { enabled: body.enabled };
});
route("POST", "/admin/users/{id}/password", ["ADMIN"], ({ db, user, params, body }) => {
  const account = byId(db.users, params.id);
  if ((body.password || "").length < 8) throw bad("Use a password with at least 8 characters.");
  if (!account) throw missing("User");
  if (account.id === user.id) throw conflict("OWN_ACCOUNT", "Use the change password page for your own account.");
  if (account.role === "PATIENT") throw bad("Admins can change only staff and doctor accounts.");
  account.password = body.password;
  audit(db, user, "RESET_PASSWORD", "users", account.id);
  return null;
});
route("PATCH", "/admin/blood-stock/{group}", ["ADMIN"], ({ db, params, body }) => {
  const row = db.bloodStock.find((b) => b.bloodGroup === params.group);
  if (!row) throw missing("Blood group");
  if (!Number.isInteger(body.units) || body.units < 0 || body.units > 9999) throw bad("Units must be 0 or more.");
  row.units = body.units;
  row.updatedAt = new Date().toISOString();
  return row;
});

/* ---------- ward beds ---------- */
const inBed = (db, bedId) => db.admissions.find((a) => a.bedId === bedId && !a.dischargedAt);
const isAdmitted = (db, patientId) => db.admissions.some((a) => a.patientId === patientId && !a.dischargedAt);
function admissionView(db, a) {
  const bed = byId(db.beds, a.bedId);
  const patient = byId(db.patients, a.patientId);
  return {
    id: a.id, bedId: bed.id, ward: bed.ward, bedNo: bed.bedNo, patientName: byId(db.users, patient.userId).fullName, uhid: patient.uhid,
    doctorName: doctorView(db, byId(db.doctors, a.doctorId)).fullName, reason: a.reason, admittedAt: a.admittedAt, dischargedAt: a.dischargedAt,
  };
}
function bedView(db, bed) {
  const stay = inBed(db, bed.id);
  return { ...bed, admission: stay ? admissionView(db, stay) : null };
}
route("GET", "/admin/beds", ["ADMIN"], ({ db }) => db.beds.map((b) => bedView(db, b)));
route("POST", "/admin/beds", ["ADMIN"], ({ db, user, body }) => {
  const typed = (body.ward || "").trim();
  const bedNo = (body.bedNo || "").trim();
  if (!typed) throw bad("Write the ward name.");
  if (!bedNo) throw bad("Write the bed number.");
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const ward = db.beds.find((b) => same(b.ward, typed))?.ward ?? typed; // "icu" joins the ward "ICU"
  if (db.beds.some((b) => b.ward === ward && same(b.bedNo, bedNo))) throw conflict("ALREADY_ADDED", "This ward already has a bed with this number.");
  const bed = { id: nextId(db), ward, bedNo, inService: true };
  db.beds.push(bed);
  audit(db, user, "CREATE", "beds", bed.id);
  return bedView(db, bed);
});
route("PATCH", "/admin/beds/{id}/in-service", ["ADMIN"], ({ db, user, params, body }) => {
  const bed = byId(db.beds, params.id);
  if (typeof body.inService !== "boolean") throw bad("Choose in use or out of use.");
  if (!bed) throw missing("Bed");
  if (inBed(db, bed.id)) throw conflict("BED_TAKEN", "A patient is in this bed. Discharge the patient first.");
  bed.inService = body.inService;
  audit(db, user, body.inService ? "ENABLE" : "DISABLE", "beds", bed.id);
  return bedView(db, bed);
});
// Only what the admin needs to be sure it is the right person. No medical data.
route("GET", "/admin/patients", ["ADMIN"], ({ db, query }) => {
  const text = (query.get("search") || "").trim().toLowerCase();
  if (text.length < 2) throw bad("Write at least 2 letters of the name or UHID.");
  return db.patients
    .map((p) => ({ id: p.id, uhid: p.uhid, fullName: byId(db.users, p.userId).fullName, dateOfBirth: p.dateOfBirth, gender: p.gender, admitted: isAdmitted(db, p.id) }))
    .filter((p) => p.fullName.toLowerCase().includes(text) || p.uhid.toLowerCase().includes(text))
    .sort((a, b) => a.fullName.localeCompare(b.fullName)).slice(0, 10);
});
route("GET", "/admin/admissions/discharged", ["ADMIN"], ({ db }) =>
  db.admissions.filter((a) => a.dischargedAt).sort((a, b) => b.dischargedAt.localeCompare(a.dischargedAt)).slice(0, 50).map((a) => admissionView(db, a)));
route("POST", "/admin/admissions", ["ADMIN"], ({ db, user, body }) => {
  if (!body.bedId || !body.patientId || !body.doctorId) throw bad("Choose the patient, the bed and the doctor.");
  if (!body.reason?.trim()) throw bad("Write the reason for the admission.");
  const patient = byId(db.patients, body.patientId);
  const doctor = byId(db.doctors, body.doctorId);
  const bed = byId(db.beds, body.bedId);
  if (!patient) throw missing("Patient");
  if (!doctor?.verified || isDisabled(db, doctor)) throw missing("Doctor");
  if (!bed) throw missing("Bed");
  if (!bed.inService) throw conflict("BED_OUT_OF_USE", "This bed is out of use. Choose another bed.");
  if (inBed(db, bed.id)) throw conflict("BED_TAKEN", "Another patient is already in this bed. Choose another bed.");
  if (isAdmitted(db, patient.id)) throw conflict("ALREADY_ADMITTED", "This patient is already admitted in another bed.");
  const stay = { id: nextId(db), bedId: bed.id, patientId: patient.id, doctorId: doctor.id, reason: body.reason.trim(), admittedAt: new Date().toISOString(), dischargedAt: null };
  db.admissions.push(stay);
  audit(db, user, "ADMIT", "admissions", stay.id);
  return admissionView(db, stay);
});
route("POST", "/admin/admissions/{id}/discharge", ["ADMIN"], ({ db, user, params }) => {
  const stay = byId(db.admissions, params.id);
  if (!stay) throw missing("Admission");
  if (stay.dischargedAt) throw conflict("ALREADY_DISCHARGED", "This patient is already discharged.");
  stay.dischargedAt = new Date().toISOString();
  audit(db, user, "DISCHARGE", "admissions", stay.id);
  return admissionView(db, stay);
});

// Exact paths such as /doctors/me/slots must be checked before /doctors/{id}/slots
routes.sort((a, b) => a.names.length - b.names.length);
