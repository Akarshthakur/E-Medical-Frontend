// Demo database. It lives in the browser's localStorage.
// The names match the tables in the LLD, so the real backend will feel familiar.
// All people here are made up.
import { addDays, dayKey } from "../format";

const KEY = "emedical-demo-db-v1";

export function loadDb() {
  const saved = localStorage.getItem(KEY);
  const db = saved ? JSON.parse(saved) : seed();
  if (!db.beds) addBeds(db); // also for demo data saved before beds existed
  addUpcomingSlots(db);
  if (!saved) saveDb(db);
  return db;
}
export function saveDb(db) {
  localStorage.setItem(KEY, JSON.stringify(db));
}
export function deleteDb() {
  localStorage.removeItem(KEY);
}
// Gives the next unique id, like BIGSERIAL in PostgreSQL
export function nextId(db) {
  db.lastId += 1;
  return db.lastId;
}
export function newUhid(db) {
  db.lastUhid += 1;
  return `UH-${dayKey().slice(0, 4)}-${String(db.lastUhid).padStart(7, "0")}`;
}

// Creates slots between two times. Tokens continue from the last one of that day.
export function createSlots(db, doctorId, day, from, to, minutes) {
  const taken = db.doctorSlots.filter((s) => s.doctorId === doctorId && s.slotDate === day);
  let token = Math.max(0, ...taken.map((s) => s.tokenNo));
  const end = new Date(`${day}T${to}:00+05:30`).getTime();
  const step = minutes * 60000;
  const made = [];
  for (let start = new Date(`${day}T${from}:00+05:30`).getTime(); start + step <= end; start += step) {
    // Skip a slot that overlaps one the doctor already has
    const overlaps = taken.some((s) => start < Date.parse(s.endTime) && start + step > Date.parse(s.startTime));
    if (overlaps) continue;
    token += 1;
    const slot = {
      id: nextId(db), doctorId, slotDate: day, tokenNo: token,
      startTime: new Date(start).toISOString(), endTime: new Date(start + step).toISOString(),
    };
    db.doctorSlots.push(slot);
    made.push(slot);
  }
  return made;
}

// Keeps the next 7 days bookable for the sample doctors
function addUpcomingSlots(db) {
  const today = dayKey();
  if (db.slotsReadyFor === today) return;
  for (const doctor of db.doctors.filter((d) => d.sample && d.verified)) {
    for (let i = 0; i < 7; i++) {
      const day = addDays(today, i);
      if (!db.doctorSlots.some((s) => s.doctorId === doctor.id && s.slotDate === day)) {
        createSlots(db, doctor.id, day, "10:00", "13:00", 15);
      }
    }
  }
  db.slotsReadyFor = today;
  saveDb(db);
}

function addBeds(db) {
  db.beds = [];
  db.admissions = [];
  for (const [ward, size] of [["General ward", 6], ["Children's ward", 3], ["ICU", 2]]) {
    for (let i = 1; i <= size; i++) db.beds.push({ id: nextId(db), ward, bedNo: String(i), inService: true });
  }
  const person = (table, email) => db[table].find((row) => row.userId === db.users.find((u) => u.email === email).id);
  db.admissions.push({
    id: nextId(db), bedId: db.beds[0].id, patientId: person("patients", "p2@demo.in").id, doctorId: person("doctors", "doctor@demo.in").id,
    reason: "Chest infection, needs watching", admittedAt: new Date().toISOString(), dischargedAt: null,
  });
  saveDb(db);
}

function seed() {
  const db = {
    lastId: 0, lastUhid: 100, slotsReadyFor: null,
    users: [], patients: [], patientAllergies: [], departments: [], doctors: [], doctorSlots: [],
    appointments: [], prescriptions: [], prescriptionItems: [], medicines: [], medicalRecords: [],
    vitals: [], symptomRules: [], labTests: [], labOrders: [], bloodStock: [], bills: [], auditLogs: [],
  };
  const add = (table, row) => {
    const saved = { id: nextId(db), ...row };
    db[table].push(saved);
    return saved;
  };
  // Demo passwords are plain text because this is only sample data.
  // The real backend must store a BCrypt hash.
  const user = (email, fullName, role) => add("users", { email, fullName, role, phone: "", password: "demo1234" });

  user("admin@demo.in", "Hospital Admin", "ADMIN");
  user("lab@demo.in", "Lab Desk", "LAB");
  user("pharmacy@demo.in", "Pharmacy Counter", "PHARMACIST");

  const departments = {};
  for (const name of ["General Medicine", "Heart (Cardiology)", "Skin (Dermatology)", "Bones and joints (Orthopaedics)", "Children (Paediatrics)", "Ear, nose and throat (ENT)", "Eye (Ophthalmology)", "Women's health (Gynaecology)"]) {
    departments[name.split(" ")[0].replace(",", "")] = add("departments", { name });
  }

  const doctor = (email, fullName, department, qualification, fee, verified = true) => {
    const account = user(email, fullName, "DOCTOR");
    return add("doctors", { userId: account.id, departmentId: departments[department].id, qualification, fee, verified, sample: true });
  };
  const main = doctor("doctor@demo.in", "Dr. Kavita Sample", "General", "MBBS, MD", 300);
  doctor("heart@demo.in", "Dr. Arvind Demo", "Heart", "MBBS, MD, DM", 700);
  doctor("skin@demo.in", "Dr. Neha Sample", "Skin", "MBBS, MD", 500);
  doctor("bones@demo.in", "Dr. Farhan Demo", "Bones", "MBBS, MS", 500);
  doctor("child@demo.in", "Dr. Lakshmi Sample", "Children", "MBBS, MD", 400);
  doctor("ent@demo.in", "Dr. Joseph Demo", "Ear", "MBBS, MS", 450);
  doctor("eye@demo.in", "Dr. Pooja Sample", "Eye", "MBBS, MS", 450);
  doctor("newdoctor@demo.in", "Dr. Manish Demo", "General", "MBBS", 250, false);

  const patient = (email, fullName, dateOfBirth, gender, bloodGroup) => {
    const account = user(email, fullName, "PATIENT");
    return add("patients", { userId: account.id, uhid: newUhid(db), dateOfBirth, gender, bloodGroup, emergencyContact: "" });
  };
  const riya = patient("patient@demo.in", "Riya Sample", "2001-04-12", "Female", "B+");
  const others = [
    patient("p2@demo.in", "Mohan Demo", "1974-09-02", "Male", "O+"),
    patient("p3@demo.in", "Sunita Sample", "1988-01-25", "Female", "A+"),
    patient("p4@demo.in", "Imran Demo", "1995-11-08", "Male", "AB+"),
    patient("p5@demo.in", "Asha Sample", "1966-06-19", "Female", "O-"),
  ];
  add("patientAllergies", { patientId: riya.id, genericName: "Amoxicillin" });

  // [brand, generic name, price for one unit, stock, order again at]
  for (const [name, genericName, unitPrice, stock, reorderLevel] of [
    ["Paracetamol 500 mg", "Paracetamol", 1.5, 400, 100],
    ["Amoxicillin 500 mg", "Amoxicillin", 7, 150, 50],
    ["Ibuprofen 400 mg", "Ibuprofen", 2, 200, 50],
    ["Cetirizine 10 mg", "Cetirizine", 1.75, 18, 40],
    ["Pantoprazole 40 mg", "Pantoprazole", 6.5, 120, 40],
    ["ORS sachet", "Oral rehydration salts", 20, 60, 20],
    ["Calamine lotion", "Calamine", 85, 5, 10],
  ]) add("medicines", { name, genericName, unitPrice, stock, reorderLevel });

  for (const [name, price] of [["Complete blood count", 250], ["Blood sugar (fasting)", 100], ["Thyroid profile", 450], ["Urine routine", 120], ["Chest X-ray", 350]]) {
    add("labTests", { name, price });
  }
  for (const [bloodGroup, units] of [["A+", 14], ["A-", 2], ["B+", 19], ["B-", 3], ["AB+", 6], ["AB-", 0], ["O+", 22], ["O-", 4]]) {
    add("bloodStock", { bloodGroup, units, updatedAt: new Date().toISOString() });
  }

  // keyword, department, points. English, Hindi and Hinglish words.
  const rules = {
    General: [["fever", 4], ["cough", 3], ["cold", 3], ["weakness", 2], ["vomiting", 3], ["headache", 3], ["stomach pain", 4], ["loose motion", 4], ["bukhar", 4], ["khansi", 3], ["बुखार", 4], ["खांसी", 3], ["सिर दर्द", 3], ["पेट दर्द", 4], ["उल्टी", 3]],
    Heart: [["palpitations", 5], ["high bp", 4], ["blood pressure", 4], ["fast heartbeat", 5], ["ब्लड प्रेशर", 4], ["घबराहट", 2]],
    Skin: [["skin", 3], ["rash", 5], ["itching", 4], ["pimple", 4], ["acne", 5], ["khujli", 4], ["खुजली", 4], ["दाने", 4], ["त्वचा", 3]],
    Bones: [["joint pain", 5], ["back pain", 4], ["knee", 4], ["fracture", 5], ["shoulder", 3], ["neck pain", 3], ["कमर दर्द", 4], ["घुटने", 4], ["जोड़ों", 5]],
    Children: [["my child", 5], ["my baby", 5], ["my son", 3], ["my daughter", 3], ["बच्चे", 5], ["बच्चा", 5]],
    Ear: [["ear", 4], ["throat", 4], ["sore throat", 3], ["nose", 3], ["sinus", 5], ["कान", 4], ["गला", 4], ["गले", 4], ["नाक", 3]],
    Eye: [["eye", 5], ["blurred vision", 5], ["vision", 4], ["आंख", 5], ["आंखों", 5]],
    "Women's": [["period", 5], ["pregnancy", 5], ["pregnant", 5], ["माहवारी", 5], ["गर्भ", 5]],
  };
  for (const [department, words] of Object.entries(rules)) {
    for (const [keyword, weight] of words) add("symptomRules", { keyword, departmentId: departments[department].id, weight, emergency: false });
  }
  for (const keyword of ["chest pain", "heart attack", "stroke", "unconscious", "not breathing", "cannot breathe", "cant breathe", "can t breathe", "difficulty breathing", "breathing difficulty", "trouble breathing", "short of breath", "shortness of breath", "breathless", "heavy bleeding", "seizure", "face drooping", "poison", "suicide", "suicidal", "kill myself", "seene mein dard", "saans nahi", "सीने में दर्द", "छाती में दर्द", "सांस नहीं", "सांस लेने में", "बेहोश", "दौरा", "आत्महत्या", "ज़हर", "जहर"]) {
    add("symptomRules", { keyword, departmentId: null, weight: 1, emergency: true });
  }

  // Today's queue for the main doctor: 1 finished, 1 with the doctor, 3 waiting
  const today = dayKey();
  const slots = createSlots(db, main.id, today, "10:00", "13:00", 15);
  const book = (slot, person, reason, status) =>
    add("appointments", { slotId: slot.id, patientId: person.id, reason, status, createdAt: new Date().toISOString() });
  book(slots[0], others[0], "Cough for one week", "COMPLETED");
  book(slots[1], others[1], "Headache", "IN_CONSULTATION");
  book(slots[2], others[2], "Stomach pain", "BOOKED");
  book(slots[3], others[3], "Follow-up visit", "BOOKED");
  book(slots[4], riya, "Fever for two days", "BOOKED");

  // One old visit for Riya, with a prescription, a report and a bill
  const oldSlot = createSlots(db, main.id, addDays(today, -20), "10:00", "10:15", 15)[0];
  const oldVisit = book(oldSlot, riya, "Tiredness", "COMPLETED");
  const oldPaper = add("prescriptions", { appointmentId: oldVisit.id, diagnosis: "Viral fever, recovering", advice: "Rest and drink water.", allergyOverrideReason: null, status: "DISPENSED", createdAt: oldSlot.startTime });
  add("prescriptionItems", { prescriptionId: oldPaper.id, medicineId: db.medicines[0].id, dosage: "1 tablet, morning and night", days: 3, quantity: 6 });
  add("labOrders", { appointmentId: oldVisit.id, labTestId: db.labTests[0].id, status: "REPORTED", fileName: "blood-count-report.pdf", reportPath: "sample", createdAt: oldSlot.startTime });
  add("bills", { appointmentId: oldVisit.id, consultationFee: 300, labTotal: 250, medicineTotal: 9, total: 559, paidAmount: 559, status: "PAID" });

  const firstSlot = slots[0];
  add("bills", { appointmentId: db.appointments.find((a) => a.slotId === firstSlot.id).id, consultationFee: 300, labTotal: 0, medicineTotal: 0, total: 300, paidAmount: 0, status: "UNPAID" });

  [[118, 76, 74], [121, 79, 78], [119, 77, 72], [124, 81, 80], [120, 78, 75]].forEach(([top, bottom, pulse], i) => {
    const recordedAt = new Date(Date.now() - (5 - i) * 3 * 86400000).toISOString();
    add("vitals", { patientId: riya.id, type: "BP_SYSTOLIC", value: top, recordedAt });
    add("vitals", { patientId: riya.id, type: "BP_DIASTOLIC", value: bottom, recordedAt });
    add("vitals", { patientId: riya.id, type: "PULSE", value: pulse, recordedAt });
  });
  return db;
}
