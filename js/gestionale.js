const today = getTodayLocal();

/* --- Orari di apertura --- */
const hoursEditor = document.getElementById("hoursEditor");
const saveHoursBtn = document.getElementById("saveHoursBtn");
const hoursConfirmationBox = document.getElementById("hoursConfirmationBox");

function renderHoursEditor() {
  const hours = getHours();
  hoursEditor.innerHTML = "";
  ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].forEach((key) => {
    const row = document.createElement("div");
    row.className = "hours-editor-row";
    row.innerHTML = `
      <span class="hours-editor-label">${WEEKDAY_LABELS[key]}</span>
      <input type="time" data-day="${key}" data-field="open" value="${hours[key].open}" />
      <span class="hours-editor-sep">–</span>
      <input type="time" data-day="${key}" data-field="close" value="${hours[key].close}" />
    `;
    hoursEditor.appendChild(row);
  });
}

saveHoursBtn.addEventListener("click", () => {
  const hours = getHours();
  hoursEditor.querySelectorAll("input[type=time]").forEach((input) => {
    const day = input.dataset.day;
    const field = input.dataset.field;
    hours[day][field] = input.value;
  });
  saveHours(hours);
  hoursConfirmationBox.classList.add("show");
  clearScheduleSelection();
  renderScheduleTable();
  setTimeout(() => hoursConfirmationBox.classList.remove("show"), 2500);
});

/* --- Orari per giorno specifico --- */
const adhocDate = document.getElementById("adhocDate");
const adhocClosed = document.getElementById("adhocClosed");
const adhocTimesRow = document.getElementById("adhocTimesRow");
const adhocOpen = document.getElementById("adhocOpen");
const adhocClose = document.getElementById("adhocClose");
const saveAdhocBtn = document.getElementById("saveAdhocBtn");
const adhocConfirmationBox = document.getElementById("adhocConfirmationBox");
const adhocList = document.getElementById("adhocList");

adhocDate.value = today;

function loadAdhocFormFor(dateStr) {
  const overrides = getHoursOverrides();
  const existing = overrides[dateStr];
  const weekdayHours = getHours()[weekdayKeyFromDate(dateStr)];

  if (existing) {
    adhocClosed.checked = !!existing.closed;
    adhocOpen.value = existing.closed ? weekdayHours.open : existing.open;
    adhocClose.value = existing.closed ? weekdayHours.close : existing.close;
  } else {
    adhocClosed.checked = false;
    adhocOpen.value = weekdayHours.open;
    adhocClose.value = weekdayHours.close;
  }
  adhocTimesRow.style.display = adhocClosed.checked ? "none" : "grid";
}

adhocDate.addEventListener("change", () => loadAdhocFormFor(adhocDate.value));

adhocClosed.addEventListener("change", () => {
  adhocTimesRow.style.display = adhocClosed.checked ? "none" : "grid";
});

function formatAdhocDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function renderAdhocList() {
  const overrides = getHoursOverrides();
  const dates = Object.keys(overrides).sort();
  adhocList.innerHTML = "";

  if (dates.length === 0) {
    adhocList.innerHTML = '<p class="slot-hint">Nessuna eccezione impostata al momento.</p>';
    return;
  }

  dates.forEach((dateStr) => {
    const override = overrides[dateStr];
    const desc = override.closed ? "Chiuso tutto il giorno" : `Orario: ${override.open} – ${override.close}`;
    const row = document.createElement("div");
    row.className = "adhoc-item";
    row.innerHTML = `
      <div>
        <strong>${formatAdhocDate(dateStr)}</strong>
        <span>${desc}</span>
      </div>
      <button class="btn-cancel" data-date="${dateStr}">Rimuovi</button>
    `;
    adhocList.appendChild(row);
  });

  adhocList.querySelectorAll(".btn-cancel").forEach((btn) => {
    btn.addEventListener("click", () => {
      removeHoursOverride(btn.dataset.date);
      renderAdhocList();
      clearScheduleSelection();
      renderScheduleTable();
    });
  });
}

saveAdhocBtn.addEventListener("click", () => {
  const dateStr = adhocDate.value;
  if (!dateStr) return;

  const value = adhocClosed.checked
    ? { closed: true }
    : { open: adhocOpen.value, close: adhocClose.value };

  setHoursOverride(dateStr, value);
  adhocConfirmationBox.classList.add("show");
  setTimeout(() => adhocConfirmationBox.classList.remove("show"), 2500);
  renderAdhocList();
  clearScheduleSelection();
  renderScheduleTable();
});

loadAdhocFormFor(adhocDate.value);

/* --- Prezzi --- */
const pricesEditor = document.getElementById("pricesEditor");
const savePricesBtn = document.getElementById("savePricesBtn");
const pricesConfirmationBox = document.getElementById("pricesConfirmationBox");

function renderPricesEditor() {
  const prices = getPrices();
  pricesEditor.innerHTML = Object.keys(SPORTS).map((key) => {
    const sport = SPORTS[key];
    return `
      <div class="price-editor-row">
        <span class="price-editor-label">${sport.emoji} ${sport.label}</span>
        <div class="price-editor-input-wrap">
          <span>€</span>
          <input type="number" min="0" step="0.5" data-sport="${key}" value="${prices[key]}" />
          <span>/ ora</span>
        </div>
      </div>
    `;
  }).join("");
}

savePricesBtn.addEventListener("click", () => {
  const prices = {};
  pricesEditor.querySelectorAll("input[type=number]").forEach((input) => {
    prices[input.dataset.sport] = parseFloat(input.value) || 0;
  });
  savePrices(prices);
  pricesConfirmationBox.classList.add("show");
  setTimeout(() => pricesConfirmationBox.classList.remove("show"), 2500);
});

renderPricesEditor();

function formatDateShort(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/* --- Navigazione a blocchi --- */
const adminNav = document.getElementById("adminNav");
const workspacePlaceholder = document.getElementById("workspacePlaceholder");
let activeView = null;

const NAV_ITEMS = [
  { key: "schedule", icon: "🗓️", label: "Prenotazioni attive", badge: () => getBookings().length },
  { key: "clients", icon: "🧾", label: "Storico clienti", badge: () => getClientStats().length },
  { key: "hours", icon: "🕒", label: "Orari di apertura", badge: null },
  { key: "prices", icon: "💶", label: "Prezzi", badge: null },
];

function renderNav() {
  adminNav.innerHTML = NAV_ITEMS.map((item) => `
    <div class="nav-card${activeView === item.key ? " active" : ""}" data-view="${item.key}">
      <div class="nav-card-icon">${item.icon}</div>
      <div class="nav-card-label">${item.label}</div>
      ${item.badge ? `<div class="nav-card-badge">${item.badge()}</div>` : ""}
    </div>
  `).join("");

  adminNav.querySelectorAll(".nav-card").forEach((card) => {
    card.addEventListener("click", () => selectView(card.dataset.view));
  });
}

function selectView(viewKey) {
  activeView = activeView === viewKey ? null : viewKey;

  document.querySelectorAll(".workspace-view").forEach((v) => { v.style.display = "none"; });
  workspacePlaceholder.style.display = activeView ? "none" : "block";
  if (activeView) {
    document.getElementById(`view-${activeView}`).style.display = "block";
  }
  renderNav();
}

/* --- Disponibilità giornaliera + creazione prenotazione inline --- */
const scheduleDate = document.getElementById("scheduleDate");
const scheduleTable = document.getElementById("scheduleTable");
const scheduleDetail = document.getElementById("scheduleDetail");
const prevDayBtn = document.getElementById("prevDayBtn");
const nextDayBtn = document.getElementById("nextDayBtn");

scheduleDate.value = today;

let selectedBookingId = null;
const scheduleSelection = { sport: null, court: null, selectedSlots: [] };

function clearScheduleSelection() {
  scheduleSelection.sport = null;
  scheduleSelection.court = null;
  scheduleSelection.selectedSlots = [];
}

function resetScheduleDetailPlaceholder() {
  scheduleDetail.textContent = "Clicca uno slot libero per creare una nuova prenotazione, oppure uno slot occupato per vederne i dettagli.";
}

function shiftScheduleDate(deltaDays) {
  const current = new Date(scheduleDate.value + "T00:00:00");
  current.setDate(current.getDate() + deltaDays);
  scheduleDate.value = dateToLocalISO(current);
  selectedBookingId = null;
  clearScheduleSelection();
  resetScheduleDetailPlaceholder();
  renderScheduleTable();
}

prevDayBtn.addEventListener("click", () => shiftScheduleDate(-1));
nextDayBtn.addEventListener("click", () => shiftScheduleDate(1));

function renderScheduleTable() {
  const dateStr = scheduleDate.value;
  const slots = buildTimeSlots(dateStr);
  const courts = getAllCourts();

  if (slots.length === 0) {
    scheduleTable.innerHTML = "";
    scheduleDetail.textContent = "Il circolo è chiuso in questa data.";
    return;
  }

  let head = "<thead><tr><th>Campo</th>";
  slots.forEach((slot) => { head += `<th>${slot}</th>`; });
  head += "</tr></thead>";

  let body = "<tbody>";
  courts.forEach(({ sport, court }) => {
    const sportInfo = SPORTS[sport];
    body += `<tr><td class="schedule-court">${sportInfo.emoji} ${sportInfo.label} – ${court}</td>`;
    slots.forEach((slot) => {
      const booking = findBookingAtSlot(sport, court, dateStr, slot);
      if (booking) {
        const slotM = timeToMinutes(slot);
        const bStart = timeToMinutes(booking.time);
        const bEnd = bStart + booking.duration * 60;
        const isStart = slotM === bStart;
        const isEnd = slotM + 30 === bEnd;
        let groupClass = "group-middle";
        if (isStart && isEnd) groupClass = "group-solo";
        else if (isStart) groupClass = "group-start";
        else if (isEnd) groupClass = "group-end";
        const isSelected = booking.id === selectedBookingId ? " selected" : "";
        body += `<td class="schedule-cell busy ${groupClass}${isSelected}" data-id="${booking.id}" data-sport="${sport}" data-court="${court}" data-slot="${slot}"></td>`;
      } else {
        const isPending = scheduleSelection.sport === sport && scheduleSelection.court === court && scheduleSelection.selectedSlots.includes(slot);
        body += `<td class="schedule-cell free${isPending ? " pending" : ""}" data-sport="${sport}" data-court="${court}" data-slot="${slot}"></td>`;
      }
    });
    body += "</tr>";
  });
  body += "</tbody>";

  scheduleTable.innerHTML = head + body;

  scheduleTable.querySelectorAll(".schedule-cell.busy").forEach((cell) => {
    cell.addEventListener("click", () => {
      clearScheduleSelection();
      selectedBookingId = cell.dataset.id;
      renderScheduleTable();
      showScheduleDetail(selectedBookingId);
    });
  });

  scheduleTable.querySelectorAll(".schedule-cell.free").forEach((cell) => {
    cell.addEventListener("click", () => {
      selectedBookingId = null;
      const { sport, court, slot } = cell.dataset;
      toggleScheduleSelection(sport, court, slot);
    });
  });
}

function toggleScheduleSelection(sport, court, slot) {
  if (scheduleSelection.sport !== sport || scheduleSelection.court !== court) {
    scheduleSelection.sport = sport;
    scheduleSelection.court = court;
    scheduleSelection.selectedSlots = [slot];
  } else {
    const slots = scheduleSelection.selectedSlots;
    const idx = slots.indexOf(slot);

    if (idx !== -1) {
      if (slot === slots[0] || slot === slots[slots.length - 1]) {
        slots.splice(idx, 1);
        if (slots.length === 0) {
          scheduleSelection.sport = null;
          scheduleSelection.court = null;
        }
      } else {
        scheduleSelection.selectedSlots = [slot];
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
        scheduleSelection.selectedSlots = [slot];
      }
    }
  }

  renderScheduleTable();
  renderNewBookingPanel();
}

function renderNewBookingPanel() {
  const { sport, court, selectedSlots } = scheduleSelection;

  if (!sport || selectedSlots.length === 0) {
    resetScheduleDetailPlaceholder();
    return;
  }

  const sportInfo = SPORTS[sport];
  const startM = timeToMinutes(selectedSlots[0]);
  const endM = startM + selectedSlots.length * 30;
  const duration = selectedSlots.length * 0.5;
  const durationLabel = duration === 1 ? "1 ora" : `${String(duration).replace(".", ",")} ore`;

  scheduleDetail.innerHTML = `
    <div class="schedule-newbooking">
      <div class="schedule-newbooking-summary">
        <strong>${sportInfo.emoji} ${sportInfo.label} – ${court}</strong>
        · ${minutesToTime(startM)} – ${minutesToTime(endM)} (${durationLabel})
      </div>
      <p class="admin-card-sub" style="margin: 8px 0 12px;">Clicca altri slot liberi consecutivi per allungare la prenotazione.</p>
      <div class="form-row">
        <div class="form-field">
          <label for="newBookingName">Nome cliente</label>
          <input type="text" id="newBookingName" placeholder="Es. Marco Rossi" required />
        </div>
        <div class="form-field">
          <label for="newBookingPhone">Telefono / contatto</label>
          <input type="text" id="newBookingPhone" placeholder="Es. 333 1234567" required />
        </div>
      </div>
      <button class="btn btn-primary btn-block" id="newBookingConfirmBtn" disabled style="margin-top: 8px;">Blocca orario</button>
      <div class="confirmation-box" id="newBookingErrorBox"></div>
    </div>
  `;

  const nameInput = document.getElementById("newBookingName");
  const phoneInput = document.getElementById("newBookingPhone");
  const confirmBtn = document.getElementById("newBookingConfirmBtn");

  function updateReady() {
    confirmBtn.disabled = !(nameInput.value.trim() && phoneInput.value.trim());
  }
  nameInput.addEventListener("input", updateReady);
  phoneInput.addEventListener("input", updateReady);

  confirmBtn.addEventListener("click", () => {
    const startTime = scheduleSelection.selectedSlots[0];
    const dur = scheduleSelection.selectedSlots.length * 0.5;

    const conflict = findConflict(scheduleSelection.sport, scheduleSelection.court, scheduleDate.value, startTime, dur);
    if (conflict) {
      const errorBox = document.getElementById("newBookingErrorBox");
      errorBox.textContent = "⚠ Questo slot è appena stato occupato, scegli un altro orario.";
      errorBox.classList.add("show", "error");
      clearScheduleSelection();
      renderScheduleTable();
      return;
    }

    addBooking({
      sport: scheduleSelection.sport,
      court: scheduleSelection.court,
      date: scheduleDate.value,
      time: startTime,
      duration: dur,
      source: "desk",
      clientName: nameInput.value.trim(),
      clientPhone: phoneInput.value.trim(),
    });

    clearScheduleSelection();
    renderScheduleTable();
    renderNav();
    renderClientsTable();
    scheduleDetail.innerHTML = '<div class="confirmation-box show">✓ Prenotazione aggiunta con successo.</div>';
  });
}

function showScheduleDetail(bookingId) {
  const booking = getBookings().find((b) => b.id === bookingId);
  if (!booking) {
    scheduleDetail.textContent = "Prenotazione non trovata (potrebbe essere stata appena annullata).";
    return;
  }
  const sportInfo = SPORTS[booking.sport];
  const durationLabel = booking.duration === 1 ? "1 ora" : `${String(booking.duration).replace(".", ",")} ore`;
  const sourceLabel = booking.source === "online" ? "💻 Online" : "🛎️ Desk";
  const clientLabel = [booking.clientName, booking.clientPhone].filter(Boolean).join(" · ") || "Nessun contatto registrato";

  scheduleDetail.innerHTML = `
    <div class="schedule-detail-row">
      <div>
        <strong>${sportInfo.emoji} ${sportInfo.label} – ${booking.court}</strong>
        · ${booking.time} (${durationLabel}) · ${sourceLabel}<br>
        👤 ${clientLabel}
      </div>
      <div class="schedule-detail-actions">
        <button class="btn btn-outline" id="scheduleEditBtn">✎ Modifica prenotazione</button>
        <button class="btn-cancel" id="scheduleCancelBtn">Cancella prenotazione</button>
      </div>
    </div>
  `;

  document.getElementById("scheduleEditBtn").addEventListener("click", () => {
    showEditForm(bookingId);
  });

  document.getElementById("scheduleCancelBtn").addEventListener("click", () => {
    deleteBooking(bookingId);
    selectedBookingId = null;
    scheduleDetail.textContent = "✓ Prenotazione cancellata. Lo slot è di nuovo libero.";
    renderScheduleTable();
    renderNav();
  });
}

function showEditForm(bookingId) {
  const booking = getBookings().find((b) => b.id === bookingId);
  if (!booking) {
    scheduleDetail.textContent = "Prenotazione non trovata (potrebbe essere stata appena annullata).";
    return;
  }

  const slots = buildTimeSlots(booking.date);
  const timeOptions = slots
    .map((s) => `<option value="${s}" ${s === booking.time ? "selected" : ""}>${s}</option>`)
    .join("");

  scheduleDetail.innerHTML = `
    <div class="schedule-edit-form">
      <div class="form-row">
        <div class="form-field">
          <label>Orario</label>
          <select id="editTime">${timeOptions}</select>
        </div>
        <div class="form-field">
          <label>Durata</label>
          <select id="editDuration">
            <option value="1" ${booking.duration === 1 ? "selected" : ""}>1 ora</option>
            <option value="1.5" ${booking.duration === 1.5 ? "selected" : ""}>1,5 ore</option>
            <option value="2" ${booking.duration === 2 ? "selected" : ""}>2 ore</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-field">
          <label>Nome cliente</label>
          <input type="text" id="editName" value="${booking.clientName || ""}" />
        </div>
        <div class="form-field">
          <label>Telefono</label>
          <input type="text" id="editPhone" value="${booking.clientPhone || ""}" />
        </div>
      </div>
      <div class="schedule-edit-actions">
        <button class="btn btn-primary" id="saveEditBtn">Salva modifiche</button>
        <button class="btn btn-outline" id="cancelEditBtn">Annulla</button>
      </div>
      <div class="confirmation-box" id="editErrorBox"></div>
    </div>
  `;

  document.getElementById("cancelEditBtn").addEventListener("click", () => showScheduleDetail(bookingId));

  document.getElementById("saveEditBtn").addEventListener("click", () => {
    const newTime = document.getElementById("editTime").value;
    const newDuration = parseFloat(document.getElementById("editDuration").value);
    const newName = document.getElementById("editName").value.trim();
    const newPhone = document.getElementById("editPhone").value.trim();

    const conflict = findConflict(booking.sport, booking.court, booking.date, newTime, newDuration, booking.id);
    if (conflict) {
      const errorBox = document.getElementById("editErrorBox");
      errorBox.textContent = "⚠ Questo orario si sovrappone a un'altra prenotazione.";
      errorBox.classList.add("show", "error");
      return;
    }

    updateBooking(booking.id, {
      time: newTime,
      duration: newDuration,
      clientName: newName,
      clientPhone: newPhone,
    });

    selectedBookingId = booking.id;
    renderScheduleTable();
    renderNav();
    renderClientsTable();
    showScheduleDetail(booking.id);
  });
}

scheduleDate.addEventListener("change", () => {
  selectedBookingId = null;
  clearScheduleSelection();
  resetScheduleDetailPlaceholder();
  renderScheduleTable();
});

/* --- Storico clienti --- */
const clientsTableBody = document.getElementById("clientsTableBody");
const noClientsMsg = document.getElementById("noClientsMsg");

function renderClientsTable() {
  const clients = getClientStats();
  clientsTableBody.innerHTML = "";

  if (clients.length === 0) {
    noClientsMsg.style.display = "block";
    return;
  }
  noClientsMsg.style.display = "none";

  clients.forEach((c) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${c.name}</td>
      <td>${c.phone}</td>
      <td>${c.count}</td>
      <td>${formatDateShort(c.lastDate)}</td>
    `;
    clientsTableBody.appendChild(tr);
  });
}

renderHoursEditor();
renderAdhocList();
renderNav();
renderScheduleTable();
renderClientsTable();
