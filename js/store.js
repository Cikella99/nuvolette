/* Livello dati condiviso tra booking.html e gestionale.html.
   Simulato con localStorage: persiste solo su questo browser, non è un vero backend. */

const SPORTS = {
  tennis: { label: "Tennis", emoji: "🎾", pricePerHour: 18, courts: ["Campo 1", "Campo 2", "Campo 3", "Campo 4"] },
  padel: { label: "Padel", emoji: "🏓", pricePerHour: 24, courts: ["Campo 1", "Campo 2"] },
  calcetto: { label: "Calcetto", emoji: "⚽", pricePerHour: 40, courts: ["Campo 1", "Campo 2"] },
};

const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const WEEKDAY_LABELS = {
  mon: "Lunedì", tue: "Martedì", wed: "Mercoledì", thu: "Giovedì",
  fri: "Venerdì", sat: "Sabato", sun: "Domenica",
};

const DEFAULT_HOURS = {
  mon: { open: "08:00", close: "23:00" },
  tue: { open: "08:00", close: "23:00" },
  wed: { open: "08:00", close: "23:00" },
  thu: { open: "08:00", close: "23:00" },
  fri: { open: "08:00", close: "23:00" },
  sat: { open: "08:00", close: "22:00" },
  sun: { open: "09:00", close: "20:00" },
};

const HOURS_KEY = "nuvolette_hours";
const HOURS_OVERRIDES_KEY = "nuvolette_hours_overrides";
const BOOKINGS_KEY = "nuvolette_bookings";
const HISTORY_KEY = "nuvolette_history";
const PRICES_KEY = "nuvolette_prices";

/* Prezzo orario per sport, modificabile dallo staff. SPORTS.pricePerHour resta
   il valore di default: getPrices()/getSportPrice() lo sovrascrivono se lo
   staff ha salvato un prezzo diverso. */
function getPrices() {
  const defaults = {};
  Object.keys(SPORTS).forEach((key) => { defaults[key] = SPORTS[key].pricePerHour; });
  const raw = localStorage.getItem(PRICES_KEY);
  if (!raw) return defaults;
  try {
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

function savePrices(prices) {
  localStorage.setItem(PRICES_KEY, JSON.stringify(prices));
}

function getSportPrice(sportKey) {
  return getPrices()[sportKey];
}

/* Inietta i prezzi correnti negli elementi #priceTennis/#pricePadel/#priceCalcetto
   se presenti nella pagina (usata sia da index.html che da booking.html). */
function renderPricesIntoPage() {
  const prices = getPrices();
  const ids = { tennis: "priceTennis", padel: "pricePadel", calcetto: "priceCalcetto" };
  Object.keys(ids).forEach((key) => {
    const el = document.getElementById(ids[key]);
    if (el) el.textContent = `€${prices[key]}`;
  });
}

/* Formatta una Date in YYYY-MM-DD usando i componenti locali (non UTC).
   toISOString() converte in UTC e può far "retrocedere" di un giorno nei fusi
   orari avanti rispetto a UTC (es. l'Italia) quando l'orario locale è vicino
   alla mezzanotte: va sempre evitato per manipolare date di calendario. */
function dateToLocalISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getTodayLocal() {
  return dateToLocalISO(new Date());
}

function getAllCourts() {
  const list = [];
  Object.keys(SPORTS).forEach((sportKey) => {
    SPORTS[sportKey].courts.forEach((court) => {
      list.push({ sport: sportKey, court });
    });
  });
  return list;
}

/* Genera molte prenotazioni fittizie sulle prossime due settimane, senza mai
   sovrapporre due prenotazioni sullo stesso campo nello stesso orario. */
function seedDemoBookings() {
  const today = new Date();
  const inDays = (n) => {
    const d = new Date(today);
    d.setDate(d.getDate() + n);
    return dateToLocalISO(d);
  };
  const now = new Date().toISOString();
  const courts = getAllCourts();

  const clients = [
    { name: "Elena Ferri", phone: "347 1122334" },
    { name: "Marco Rossi", phone: "333 1234567" },
    { name: "Luca Bianchi", phone: "339 5566778" },
    { name: "Sara Conti", phone: "328 4455667" },
    { name: "Circolo Amici", phone: "06 1234567" },
    { name: "Giulia Neri", phone: "347 9988776" },
    { name: "Andrea Villa", phone: "320 1122334" },
    { name: "Team Sportivo", phone: "339 7766554" },
    { name: "Paolo Serra", phone: "333 2233445" },
    { name: "Chiara Longo", phone: "348 5566112" },
    { name: "Davide Moretti", phone: "334 8899001" },
    { name: "Francesca Greco", phone: "345 6677889" },
    { name: "Simone Rizzo", phone: "329 1231234" },
    { name: "Alessia Bruno", phone: "331 4567890" },
    { name: "Matteo Colombo", phone: "347 0011223" },
  ];

  const timeSlots = [
    "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00",
    "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
    "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30",
  ];

  const bookings = [];
  const occupied = {}; // "data|sport|campo" -> [[inizioMin, fineMin], ...]
  let seedIdx = 0;

  function tryAdd(dayOffset, sport, court, time, durationHours, source, client) {
    const date = inDays(dayOffset);
    const key = `${date}|${sport}|${court}`;
    const start = timeToMinutes(time);
    const end = start + durationHours * 60;
    const list = occupied[key] || [];
    const clash = list.some(([s, e]) => start < e && s < end);
    if (clash) return false;

    list.push([start, end]);
    occupied[key] = list;
    seedIdx++;
    bookings.push({
      id: `seed-${seedIdx}`,
      sport,
      court,
      date,
      time,
      duration: durationHours,
      source,
      clientName: client.name,
      clientPhone: client.phone,
      createdAt: now,
    });
    return true;
  }

  for (let day = 0; day < 14; day++) {
    const bookingsToday = 3 + (day % 3); // 3, 4 o 5 prenotazioni al giorno
    for (let i = 0; i < bookingsToday; i++) {
      const court = courts[(day + i * 3) % courts.length];
      const time = timeSlots[(day * 5 + i * 7) % timeSlots.length];
      const duration = i % 4 === 0 ? 1.5 : 1;
      const source = i % 2 === 0 ? "online" : "desk";
      const client = clients[(day + i) % clients.length];

      const added = tryAdd(day, court.sport, court.court, time, duration, source, client);
      if (!added) {
        const altTime = timeSlots[(day * 5 + i * 7 + 4) % timeSlots.length];
        tryAdd(day, court.sport, court.court, altTime, duration, source, client);
      }
    }
  }

  return bookings;
}

function getHours() {
  const raw = localStorage.getItem(HOURS_KEY);
  if (!raw) return { ...DEFAULT_HOURS };
  try {
    return { ...DEFAULT_HOURS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_HOURS };
  }
}

function saveHours(hours) {
  localStorage.setItem(HOURS_KEY, JSON.stringify(hours));
}

/* Eccezioni orario per una data specifica (es. Ferragosto, evento).
   { "2026-08-15": { closed: true } }  oppure  { "2026-12-24": { open: "08:00", close: "14:00" } } */
function getHoursOverrides() {
  const raw = localStorage.getItem(HOURS_OVERRIDES_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function saveHoursOverrides(overrides) {
  localStorage.setItem(HOURS_OVERRIDES_KEY, JSON.stringify(overrides));
}

function setHoursOverride(dateStr, value) {
  const overrides = getHoursOverrides();
  overrides[dateStr] = value;
  saveHoursOverrides(overrides);
}

function removeHoursOverride(dateStr) {
  const overrides = getHoursOverrides();
  delete overrides[dateStr];
  saveHoursOverrides(overrides);
}

function getHoursForDate(dateStr) {
  const overrides = getHoursOverrides();
  const override = overrides[dateStr];
  if (override) {
    return override.closed ? null : { open: override.open, close: override.close };
  }
  const key = weekdayKeyFromDate(dateStr);
  return getHours()[key] || null;
}

function getBookings() {
  const raw = localStorage.getItem(BOOKINGS_KEY);
  if (!raw) {
    const seeded = seedDemoBookings();
    saveBookings(seeded);
    return seeded;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveBookings(list) {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list));
}

function addBooking(booking) {
  const list = getBookings();
  const entry = {
    id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    ...booking,
  };
  list.push(entry);
  saveBookings(list);
  addToHistory(entry);
  return entry;
}

function deleteBooking(id) {
  const list = getBookings().filter((b) => b.id !== id);
  saveBookings(list);
}

function updateBooking(id, changes) {
  const list = getBookings();
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  const updated = { ...list[idx], ...changes };
  list[idx] = updated;
  saveBookings(list);

  const history = getHistory();
  const hIdx = history.findIndex((b) => b.id === id);
  if (hIdx !== -1) {
    history[hIdx] = { ...history[hIdx], ...changes };
    saveHistory(history);
  }
  return updated;
}

/* Registro permanente di tutte le prenotazioni mai fatte, usato per lo storico clienti.
   Non viene mai ripulito da deleteBooking: una prenotazione disdetta resta nello storico. */
function getHistory() {
  const raw = localStorage.getItem(HISTORY_KEY);
  if (!raw) {
    const seeded = seedDemoBookings();
    saveHistory(seeded);
    return seeded;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveHistory(list) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
}

function addToHistory(booking) {
  const history = getHistory();
  history.push(booking);
  saveHistory(history);
}

function getClientStats() {
  const map = new Map();
  getHistory().forEach((b) => {
    const phone = (b.clientPhone || "").trim();
    const name = (b.clientName || "").trim();
    if (!phone && !name) return;
    const key = phone || name;
    if (!map.has(key)) {
      map.set(key, { name: name || "—", phone: phone || "—", count: 0, lastDate: b.date });
    }
    const client = map.get(key);
    client.count += 1;
    if (name && client.name === "—") client.name = name;
    if (b.date > client.lastDate) client.lastDate = b.date;
  });
  return [...map.values()].sort((a, b) => b.count - a.count);
}

function weekdayKeyFromDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return WEEKDAY_KEYS[d.getDay()];
}

function timeToMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(m) {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function buildTimeSlots(dateStr) {
  if (!dateStr) return [];
  const hours = getHoursForDate(dateStr);
  if (!hours) return [];
  const startM = timeToMinutes(hours.open);
  const endM = timeToMinutes(hours.close);
  const slots = [];
  for (let m = startM; m < endM; m += 30) {
    slots.push(minutesToTime(m));
  }
  return slots;
}

function findConflict(sport, court, date, time, duration, excludeId) {
  const reqStart = timeToMinutes(time);
  const reqEnd = reqStart + duration * 60;
  return getBookings().find((b) => {
    if (b.id === excludeId) return false;
    if (b.sport !== sport || b.court !== court || b.date !== date) return false;
    const bStart = timeToMinutes(b.time);
    const bEnd = bStart + b.duration * 60;
    return reqStart < bEnd && bStart < reqEnd;
  });
}

function findBookingAtSlot(sport, court, date, slotTime) {
  const slotM = timeToMinutes(slotTime);
  return getBookings().find((b) => {
    if (b.sport !== sport || b.court !== court || b.date !== date) return false;
    const bStart = timeToMinutes(b.time);
    const bEnd = bStart + b.duration * 60;
    return slotM >= bStart && slotM < bEnd;
  });
}

function isSlotOccupied(sport, court, date, slotTime) {
  return !!findBookingAtSlot(sport, court, date, slotTime);
}

/* Chiusura di un singolo campo (manutenzione, evento...), diversa dalla
   chiusura dell'intero circolo gestita da getHoursForDate(). */
const COURT_CLOSURES_KEY = "nuvolette_court_closures";

function getCourtClosures() {
  const raw = localStorage.getItem(COURT_CLOSURES_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveCourtClosures(list) {
  localStorage.setItem(COURT_CLOSURES_KEY, JSON.stringify(list));
}

function addCourtClosure(closure) {
  const list = getCourtClosures();
  const entry = { id: `cl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, ...closure };
  list.push(entry);
  saveCourtClosures(list);
  return entry;
}

function removeCourtClosure(id) {
  saveCourtClosures(getCourtClosures().filter((c) => c.id !== id));
}

function findClosureAtSlot(sport, court, date, slotTime) {
  const slotM = timeToMinutes(slotTime);
  return getCourtClosures().find((c) => {
    if (c.sport !== sport || c.court !== court || c.date !== date) return false;
    if (c.allDay) return true;
    const cStart = timeToMinutes(c.startTime);
    const cEnd = timeToMinutes(c.endTime);
    return slotM >= cStart && slotM < cEnd;
  });
}

function isSlotClosed(sport, court, date, slotTime) {
  return !!findClosureAtSlot(sport, court, date, slotTime);
}

function findClosureConflict(sport, court, date, time, duration) {
  const reqStart = timeToMinutes(time);
  const reqEnd = reqStart + duration * 60;
  return getCourtClosures().find((c) => {
    if (c.sport !== sport || c.court !== court || c.date !== date) return false;
    if (c.allDay) return true;
    const cStart = timeToMinutes(c.startTime);
    const cEnd = timeToMinutes(c.endTime);
    return reqStart < cEnd && cStart < reqEnd;
  });
}
