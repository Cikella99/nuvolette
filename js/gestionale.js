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

/* --- Chiusura campi --- */
const closureSportOptions = document.querySelectorAll("#closureSportOptions .sport-option");
const closureCourtOptionsEl = document.getElementById("closureCourtOptions");
const closureDate = document.getElementById("closureDate");
const closureAllDay = document.getElementById("closureAllDay");
const closureTimesRow = document.getElementById("closureTimesRow");
const closureStart = document.getElementById("closureStart");
const closureEnd = document.getElementById("closureEnd");
const closureReason = document.getElementById("closureReason");
const saveClosureBtn = document.getElementById("saveClosureBtn");
const closureConfirmationBox = document.getElementById("closureConfirmationBox");
const closureList = document.getElementById("closureList");

const closureState = { sport: null, court: null };

closureDate.value = today;
closureDate.min = today;
closureStart.value = "08:00";
closureEnd.value = "23:00";

function populateClosureCourts(sportKey) {
  const sport = SPORTS[sportKey];
  closureCourtOptionsEl.innerHTML = "";
  sport.courts.forEach((court) => {
    const div = document.createElement("div");
    div.className = "court-option";
    div.dataset.court = court;
    div.textContent = court;
    div.addEventListener("click", () => selectClosureCourt(court, div));
    closureCourtOptionsEl.appendChild(div);
  });
}

function selectClosureSport(sportKey, el) {
  closureSportOptions.forEach((o) => o.classList.remove("active"));
  el.classList.add("active");
  closureState.sport = sportKey;
  closureState.court = null;
  populateClosureCourts(sportKey);
  updateClosureButton();
}

function selectClosureCourt(court, el) {
  closureCourtOptionsEl.querySelectorAll(".court-option").forEach((o) => o.classList.remove("active"));
  el.classList.add("active");
  closureState.court = court;
  updateClosureButton();
}

function updateClosureButton() {
  saveClosureBtn.disabled = !(closureState.sport && closureState.court && closureDate.value);
}

closureSportOptions.forEach((el) => {
  el.addEventListener("click", () => selectClosureSport(el.dataset.sport, el));
});

closureDate.addEventListener("change", updateClosureButton);

closureAllDay.addEventListener("change", () => {
  closureTimesRow.style.display = closureAllDay.checked ? "none" : "grid";
});

function formatClosureDesc(c) {
  return c.allDay ? "Tutto il giorno" : `${c.startTime} – ${c.endTime}`;
}

function renderClosureList() {
  const closures = [...getCourtClosures()].sort((a, b) => (a.date + a.court).localeCompare(b.date + b.court));
  closureList.innerHTML = "";

  if (closures.length === 0) {
    closureList.innerHTML = '<p class="slot-hint">Nessuna chiusura campo impostata al momento.</p>';
    return;
  }

  closures.forEach((c) => {
    const sportInfo = SPORTS[c.sport];
    const row = document.createElement("div");
    row.className = "adhoc-item";
    row.innerHTML = `
      <div>
        <strong>${sportInfo.emoji} ${sportInfo.label} – ${c.court} · ${formatDateShort(c.date)}</strong>
        <span>${formatClosureDesc(c)}${c.reason ? " · " + c.reason : ""}</span>
      </div>
      <button class="btn-cancel" data-id="${c.id}">Rimuovi</button>
    `;
    closureList.appendChild(row);
  });

  closureList.querySelectorAll(".btn-cancel").forEach((btn) => {
    btn.addEventListener("click", () => {
      removeCourtClosure(btn.dataset.id);
      renderClosureList();
      clearScheduleSelection();
      renderScheduleTable();
    });
  });
}

saveClosureBtn.addEventListener("click", () => {
  addCourtClosure({
    sport: closureState.sport,
    court: closureState.court,
    date: closureDate.value,
    allDay: closureAllDay.checked,
    startTime: closureAllDay.checked ? null : closureStart.value,
    endTime: closureAllDay.checked ? null : closureEnd.value,
    reason: closureReason.value.trim(),
  });
  closureConfirmationBox.classList.add("show");
  setTimeout(() => closureConfirmationBox.classList.remove("show"), 2500);
  closureReason.value = "";
  renderClosureList();
  clearScheduleSelection();
  renderScheduleTable();
});

renderClosureList();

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

/* --- Report --- */
const reportFrom = document.getElementById("reportFrom");
const reportTo = document.getElementById("reportTo");
const reportSport = document.getElementById("reportSport");
const reportResults = document.getElementById("reportResults");

function formatHours(h) {
  return `${String(h).replace(/\.0$/, "").replace(".", ",")} h`;
}

function formatEuro(v) {
  return `€${v.toFixed(2).replace(/\.00$/, "")}`;
}

function computeReport() {
  const from = reportFrom.value;
  const to = reportTo.value;

  if (!from || !to) {
    reportResults.innerHTML = '<p class="slot-hint">Seleziona un intervallo di date per generare il report.</p>';
    return;
  }
  if (from > to) {
    reportResults.innerHTML = '<p class="slot-hint">La data di inizio deve essere precedente (o uguale) a quella di fine.</p>';
    return;
  }

  const sportFilter = reportSport.value;
  const inRange = (b) => b.date >= from && b.date <= to && (sportFilter === "all" || b.sport === sportFilter);

  const bookings = getBookings().filter(inRange);
  const activeIds = new Set(getBookings().map((b) => b.id));
  const cancelledCount = getHistory().filter((b) => inRange(b) && !activeIds.has(b.id)).length;

  const prices = getPrices();
  const totalBookings = bookings.length;
  const onlineCount = bookings.filter((b) => b.source === "online").length;
  const deskCount = totalBookings - onlineCount;
  const totalHours = bookings.reduce((sum, b) => sum + b.duration, 0);
  const revenue = bookings.reduce((sum, b) => sum + b.duration * prices[b.sport], 0);

  const bySport = {};
  Object.keys(SPORTS).forEach((key) => {
    const subset = bookings.filter((b) => b.sport === key);
    bySport[key] = {
      count: subset.length,
      hours: subset.reduce((s, b) => s + b.duration, 0),
      revenue: subset.reduce((s, b) => s + b.duration * prices[key], 0),
    };
  });

  const courtCounts = {};
  bookings.forEach((b) => {
    const key = `${SPORTS[b.sport].emoji} ${SPORTS[b.sport].label} – ${b.court}`;
    courtCounts[key] = (courtCounts[key] || 0) + 1;
  });
  const topCourtEntry = Object.entries(courtCounts).sort((a, b) => b[1] - a[1])[0];
  const topCourt = topCourtEntry ? `${topCourtEntry[0]} (${topCourtEntry[1]} prenotazioni)` : "—";

  reportResults.innerHTML = `
    <div class="report-stats">
      <div class="stat-tile"><strong>${totalBookings}</strong><span>Prenotazioni totali</span></div>
      <div class="stat-tile"><strong>${onlineCount} / ${deskCount}</strong><span>Online / Desk</span></div>
      <div class="stat-tile"><strong>${formatHours(totalHours)}</strong><span>Ore prenotate</span></div>
      <div class="stat-tile"><strong>${formatEuro(revenue)}</strong><span>Incasso stimato</span></div>
    </div>

    <div class="report-note">L'incasso è calcolato sui prezzi attuali: se li hai cambiati durante il periodo scelto, il valore è indicativo.</div>

    <div class="table-wrap" style="margin-top: 20px;">
      <table class="price-table-inner">
        <thead><tr><th>Sport</th><th>Prenotazioni</th><th>Ore</th><th>Incasso stimato</th></tr></thead>
        <tbody>
          ${Object.keys(SPORTS).map((key) => `
            <tr>
              <td>${SPORTS[key].emoji} ${SPORTS[key].label}</td>
              <td>${bySport[key].count}</td>
              <td>${formatHours(bySport[key].hours)}</td>
              <td>${formatEuro(bySport[key].revenue)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    <div class="report-extra">
      <div><strong>Campo più prenotato:</strong> ${topCourt}</div>
      <div><strong>Prenotazioni disdette nel periodo:</strong> ${cancelledCount}</div>
    </div>
  `;
}

reportFrom.addEventListener("change", computeReport);
reportTo.addEventListener("change", computeReport);
reportSport.addEventListener("change", computeReport);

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
  { key: "report", icon: "📊", label: "Report", badge: null },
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
      } else if (isSlotClosed(sport, court, dateStr, slot)) {
        body += `<td class="schedule-cell closed" data-sport="${sport}" data-court="${court}" data-slot="${slot}"></td>`;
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

  scheduleTable.querySelectorAll(".schedule-cell.closed").forEach((cell) => {
    cell.addEventListener("click", () => {
      selectedBookingId = null;
      clearScheduleSelection();
      const { sport, court, slot } = cell.dataset;
      const closure = findClosureAtSlot(sport, court, dateStr, slot);
      showClosureDetail(closure);
    });
  });
}

function showClosureDetail(closure) {
  if (!closure) {
    resetScheduleDetailPlaceholder();
    return;
  }
  const sportInfo = SPORTS[closure.sport];
  const desc = closure.allDay ? "Chiuso tutto il giorno" : `Chiuso dalle ${closure.startTime} alle ${closure.endTime}`;

  scheduleDetail.innerHTML = `
    <div class="schedule-detail-row">
      <div>
        <strong>🚧 ${sportInfo.emoji} ${sportInfo.label} – ${closure.court}</strong>
        · ${desc}${closure.reason ? " · " + closure.reason : ""}
      </div>
      <button class="btn-cancel" id="removeClosureBtn">Riapri campo</button>
    </div>
  `;

  document.getElementById("removeClosureBtn").addEventListener("click", () => {
    removeCourtClosure(closure.id);
    renderClosureList();
    resetScheduleDetailPlaceholder();
    renderScheduleTable();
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
    const closureConflict = findClosureConflict(scheduleSelection.sport, scheduleSelection.court, scheduleDate.value, startTime, dur);
    if (conflict || closureConflict) {
      const errorBox = document.getElementById("newBookingErrorBox");
      errorBox.textContent = closureConflict
        ? "⚠ Questo campo risulta chiuso in questo orario."
        : "⚠ Questo slot è appena stato occupato, scegli un altro orario.";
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
    const closureConflict = findClosureConflict(booking.sport, booking.court, booking.date, newTime, newDuration);
    if (conflict || closureConflict) {
      const errorBox = document.getElementById("editErrorBox");
      errorBox.textContent = closureConflict
        ? "⚠ Questo campo risulta chiuso in questo orario."
        : "⚠ Questo orario si sovrappone a un'altra prenotazione.";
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
const clientsSearch = document.getElementById("clientsSearch");

function renderClientsTable() {
  const query = clientsSearch.value.trim().toLowerCase();
  const allClients = getClientStats();
  const clients = query
    ? allClients.filter((c) => c.name.toLowerCase().includes(query) || c.phone.toLowerCase().includes(query))
    : allClients;

  clientsTableBody.innerHTML = "";

  if (clients.length === 0) {
    noClientsMsg.textContent = query
      ? "Nessun cliente trovato per questa ricerca."
      : "Nessun cliente registrato al momento.";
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

clientsSearch.addEventListener("input", renderClientsTable);

renderHoursEditor();
renderAdhocList();
renderNav();
renderScheduleTable();
renderClientsTable();
