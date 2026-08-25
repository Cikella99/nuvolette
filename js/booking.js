const state = {
  sport: null,
  court: null,
  date: null,
  selectedSlots: [], // slot orari contigui, es. ["18:00", "18:30"] = 1 ora dalle 18:00
};

const sportOptions = document.querySelectorAll(".sport-option");
const courtOptionsEl = document.getElementById("courtOptions");
const dateInput = document.getElementById("dateInput");
const slotGrid = document.getElementById("slotGrid");
const slotSelectionSummary = document.getElementById("slotSelectionSummary");
const confirmBtn = document.getElementById("confirmBtn");
const confirmationBox = document.getElementById("confirmationBox");
const clientNameInput = document.getElementById("clientNameInput");
const clientPhoneInput = document.getElementById("clientPhoneInput");
const whatsappPreview = document.getElementById("whatsappPreview");
const whatsappBubble = document.getElementById("whatsappBubble");

const sumSport = document.getElementById("sumSport");
const sumCourt = document.getElementById("sumCourt");
const sumDate = document.getElementById("sumDate");
const sumTime = document.getElementById("sumTime");
const sumDuration = document.getElementById("sumDuration");
const sumTotal = document.getElementById("sumTotal");

const today = getTodayLocal();
dateInput.min = today;

function populateCourts(sportKey) {
  const sport = SPORTS[sportKey];
  courtOptionsEl.innerHTML = "";
  sport.courts.forEach((court) => {
    const div = document.createElement("div");
    div.className = "court-option";
    div.dataset.court = court;
    div.textContent = court;
    div.addEventListener("click", () => selectCourt(court, div));
    courtOptionsEl.appendChild(div);
  });
}

function renderSlotGrid() {
  if (!state.sport || !state.court || !state.date) {
    slotGrid.innerHTML = '<p class="slot-hint">Seleziona sport, campo e data per vedere gli orari disponibili</p>';
    return;
  }

  const slots = buildTimeSlots(state.date);

  if (slots.length === 0) {
    slotGrid.innerHTML = '<p class="slot-hint">Il circolo è chiuso in questa data</p>';
    return;
  }

  slotGrid.innerHTML = "";
  slots.forEach((slot) => {
    const occupied = isSlotOccupied(state.sport, state.court, state.date, slot);
    const closed = !occupied && isSlotClosed(state.sport, state.court, state.date, slot);
    const btn = document.createElement("div");
    btn.className = "slot-btn"
      + (occupied ? " busy" : "")
      + (closed ? " closed" : "")
      + (state.selectedSlots.includes(slot) ? " selected" : "");
    btn.textContent = slot;
    btn.dataset.slot = slot;
    if (!occupied && !closed) {
      btn.addEventListener("click", () => toggleSlot(slot));
    }
    slotGrid.appendChild(btn);
  });
}

function toggleSlot(slot) {
  const slots = state.selectedSlots;
  const idx = slots.indexOf(slot);

  if (idx !== -1) {
    // già selezionato: si può togliere solo dai bordi della selezione
    if (slot === slots[0] || slot === slots[slots.length - 1]) {
      slots.splice(idx, 1);
    } else {
      state.selectedSlots = [slot];
    }
  } else if (slots.length === 0) {
    slots.push(slot);
  } else {
    const slotM = timeToMinutes(slot);
    const firstM = timeToMinutes(slots[0]);
    const lastM = timeToMinutes(slots[slots.length - 1]);
    if (slotM === lastM + 30) {
      slots.push(slot);
    } else if (slotM === firstM - 30) {
      slots.unshift(slot);
    } else {
      // non contiguo alla selezione attuale: si riparte da qui
      state.selectedSlots = [slot];
    }
  }

  renderSlotGrid();
  updateSlotSelectionSummary();
  updateSummary();
}

function updateSlotSelectionSummary() {
  const slots = state.selectedSlots;
  if (slots.length === 0) {
    slotSelectionSummary.textContent = "Clicca uno o più orari consecutivi per scegliere durata e inizio.";
    return;
  }
  const startM = timeToMinutes(slots[0]);
  const endM = startM + slots.length * 30;
  const durationHours = slots.length * 0.5;
  const durationLabel = durationHours === 1 ? "1 ora" : `${String(durationHours).replace(".", ",")} ore`;
  slotSelectionSummary.textContent = `Orario selezionato: ${minutesToTime(startM)} – ${minutesToTime(endM)} (${durationLabel})`;
}

function selectSport(sportKey, el) {
  sportOptions.forEach((o) => o.classList.remove("active"));
  el.classList.add("active");
  state.sport = sportKey;
  state.court = null;
  state.selectedSlots = [];
  populateCourts(sportKey);
  sumSport.textContent = SPORTS[sportKey].label;
  sumCourt.textContent = "—";
  renderSlotGrid();
  updateSlotSelectionSummary();
  updateSummary();
}

function selectCourt(court, el) {
  document.querySelectorAll(".court-option").forEach((o) => o.classList.remove("active"));
  el.classList.add("active");
  state.court = court;
  state.selectedSlots = [];
  sumCourt.textContent = court;
  renderSlotGrid();
  updateSlotSelectionSummary();
  updateSummary();
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
}

function updateSummary() {
  state.date = dateInput.value;

  const slots = state.selectedSlots;
  const duration = slots.length * 0.5;
  const durationLabel = slots.length === 0 ? "—" : (duration === 1 ? "1 ora" : `${String(duration).replace(".", ",")} ore`);

  sumDate.textContent = formatDate(state.date);
  sumTime.textContent = slots.length > 0 ? slots[0] : "—";
  sumDuration.textContent = durationLabel;

  const ready = state.sport && state.court && state.date && slots.length > 0
    && clientNameInput.value.trim() && clientPhoneInput.value.trim();

  if (state.sport && slots.length > 0) {
    const total = getSportPrice(state.sport) * duration;
    sumTotal.textContent = `€${total.toFixed(2).replace(/\.00$/, "")}`;
  } else {
    sumTotal.textContent = "€0";
  }

  confirmBtn.disabled = !ready;
  confirmationBox.classList.remove("show");
  confirmationBox.classList.remove("error");
}

sportOptions.forEach((el) => {
  el.addEventListener("click", () => selectSport(el.dataset.sport, el));
});

dateInput.addEventListener("change", () => {
  state.date = dateInput.value;
  state.selectedSlots = [];
  renderSlotGrid();
  updateSlotSelectionSummary();
  updateSummary();
});

clientNameInput.addEventListener("input", updateSummary);
clientPhoneInput.addEventListener("input", updateSummary);

function buildWhatsappMessage(booking) {
  const sportInfo = SPORTS[booking.sport];
  const durationLabel = booking.duration === 1 ? "1 ora" : `${String(booking.duration).replace(".", ",")} ore`;
  const cancelUrl = new URL(`cancella.html?id=${booking.id}`, window.location.href).href;

  return `✅ *Prenotazione confermata*
Circolo Tennis della Stampa di Roma

${sportInfo.emoji} ${sportInfo.label} – ${booking.court}
📅 ${formatDate(booking.date)}, ore ${booking.time} (${durationLabel})
💶 Totale: €${(getSportPrice(booking.sport) * booking.duration).toFixed(2).replace(/\.00$/, "")}

Ciao ${booking.clientName}, ti aspettiamo!
Per disdire la prenotazione: ${cancelUrl}`;
}

confirmBtn.addEventListener("click", () => {
  const startTime = state.selectedSlots[0];
  const duration = state.selectedSlots.length * 0.5;

  const conflict = findConflict(state.sport, state.court, state.date, startTime, duration);
  const closureConflict = findClosureConflict(state.sport, state.court, state.date, startTime, duration);
  if (conflict || closureConflict) {
    confirmationBox.textContent = closureConflict
      ? "⚠ Questo campo risulta chiuso in questo orario. Scegli un altro slot."
      : "⚠ Questo orario è appena stato occupato da un'altra prenotazione. Scegli un altro slot.";
    confirmationBox.classList.add("show", "error");
    state.selectedSlots = [];
    renderSlotGrid();
    updateSlotSelectionSummary();
    return;
  }

  const booking = addBooking({
    sport: state.sport,
    court: state.court,
    date: state.date,
    time: startTime,
    duration: duration,
    source: "online",
    clientName: clientNameInput.value.trim(),
    clientPhone: clientPhoneInput.value.trim(),
  });

  const message = buildWhatsappMessage(booking);
  const cancelUrl = new URL(`cancella.html?id=${booking.id}`, window.location.href).href;
  whatsappBubble.innerHTML = message
    .split("\n")
    .map((line) => (line.includes(cancelUrl)
      ? `Per disdire la prenotazione: <a href="${cancelUrl}">${cancelUrl}</a>`
      : line.replace(/\*(.+?)\*/, "<strong>$1</strong>")))
    .join("<br>");
  whatsappPreview.classList.add("show");

  confirmationBox.classList.remove("show", "error");
  clientNameInput.disabled = true;
  clientPhoneInput.disabled = true;
  confirmBtn.textContent = "Prenotazione inviata ✓";
  confirmBtn.disabled = true;
});
