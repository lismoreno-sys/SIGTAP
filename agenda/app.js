(() => {
  'use strict';

  const STORAGE_KEY = 'sigtap.agenda.appointments.v1';
  const MONTH_NAMES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const state = {
    viewDate: startOfMonth(new Date()),
    selectedDate: toISODate(new Date()),
    appointments: loadAppointments(),
  };

  const els = {
    calendar: document.getElementById('calendar'),
    monthLabel: document.getElementById('current-month'),
    prevBtn: document.getElementById('prev-month'),
    nextBtn: document.getElementById('next-month'),
    todayBtn: document.getElementById('today-btn'),
    newBtn: document.getElementById('new-appointment-btn'),
    selectedDateLabel: document.getElementById('selected-date-label'),
    appointmentsList: document.getElementById('appointments-list'),
    dialog: document.getElementById('appointment-dialog'),
    form: document.getElementById('appointment-form'),
    dialogTitle: document.getElementById('dialog-title'),
    fId: document.getElementById('appointment-id'),
    fTitle: document.getElementById('appointment-title'),
    fDate: document.getElementById('appointment-date'),
    fStart: document.getElementById('appointment-start'),
    fEnd: document.getElementById('appointment-end'),
    fType: document.getElementById('appointment-type'),
    fNotes: document.getElementById('appointment-notes'),
    cancelBtn: document.getElementById('cancel-btn'),
    deleteBtn: document.getElementById('delete-btn'),
  };

  function startOfMonth(d) {
    return new Date(d.getFullYear(), d.getMonth(), 1);
  }

  function toISODate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function fromISODate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function loadAppointments() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveAppointments() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.appointments));
  }

  function appointmentsForDate(iso) {
    return state.appointments
      .filter(a => a.date === iso)
      .sort((a, b) => (a.start || '').localeCompare(b.start || ''));
  }

  function hasConflict(candidate) {
    if (!candidate.start) return false;
    const sameDay = state.appointments.filter(a =>
      a.date === candidate.date && a.id !== candidate.id
    );
    const candStart = candidate.start;
    const candEnd = candidate.end || candidate.start;
    return sameDay.some(a => {
      const aStart = a.start;
      const aEnd = a.end || a.start;
      return candStart < aEnd && aStart < candEnd;
    });
  }

  function renderCalendar() {
    const year = state.viewDate.getFullYear();
    const month = state.viewDate.getMonth();
    els.monthLabel.textContent = `${MONTH_NAMES[month]} ${year}`;

    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const todayISO = toISODate(new Date());

    els.calendar.innerHTML = '';
    const cells = [];

    for (let i = firstWeekday - 1; i >= 0; i--) {
      cells.push({
        date: new Date(year, month - 1, daysInPrevMonth - i),
        otherMonth: true,
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: new Date(year, month, d), otherMonth: false });
    }
    const remainder = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remainder; d++) {
      cells.push({ date: new Date(year, month + 1, d), otherMonth: true });
    }

    for (const cell of cells) {
      const iso = toISODate(cell.date);
      const dayEl = document.createElement('div');
      dayEl.className = 'day';
      dayEl.setAttribute('role', 'gridcell');
      dayEl.dataset.date = iso;
      if (cell.otherMonth) dayEl.classList.add('other-month');
      if (iso === todayISO) dayEl.classList.add('today');
      if (iso === state.selectedDate) dayEl.classList.add('selected');

      const num = document.createElement('span');
      num.className = 'day-number';
      num.textContent = cell.date.getDate();
      dayEl.appendChild(num);

      const dayAppts = appointmentsForDate(iso);
      if (dayAppts.length > 0) {
        const dots = document.createElement('div');
        dots.className = 'day-dots';
        const dotCount = Math.min(dayAppts.length, 4);
        for (let i = 0; i < dotCount; i++) {
          const dot = document.createElement('span');
          dot.className = 'dot';
          dots.appendChild(dot);
        }
        dayEl.appendChild(dots);
      }

      dayEl.addEventListener('click', () => selectDate(iso));
      dayEl.addEventListener('dblclick', () => openDialog({ date: iso }));
      els.calendar.appendChild(dayEl);
    }
  }

  function renderAppointments() {
    const iso = state.selectedDate;
    const d = fromISODate(iso);
    const label = `${d.getDate()} de ${MONTH_NAMES[d.getMonth()]} de ${d.getFullYear()}`;
    els.selectedDateLabel.textContent = label;

    const list = appointmentsForDate(iso);
    els.appointmentsList.innerHTML = '';

    if (list.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-state';
      empty.textContent = 'Nenhum compromisso para este dia.';
      els.appointmentsList.appendChild(empty);
      return;
    }

    for (const appt of list) {
      const li = document.createElement('li');
      li.className = 'appointment-item';
      li.tabIndex = 0;

      const timeStr = appt.end
        ? `${appt.start} – ${appt.end}`
        : appt.start;
      const time = document.createElement('div');
      time.className = 'time';
      time.textContent = timeStr;

      const title = document.createElement('div');
      title.className = 'title';
      title.textContent = appt.title;

      const type = document.createElement('span');
      type.className = 'type';
      type.textContent = appt.type;

      li.append(time, title, type);

      if (appt.notes) {
        const notes = document.createElement('div');
        notes.style.fontSize = '0.85rem';
        notes.style.color = 'var(--text-muted)';
        notes.style.marginTop = '0.25rem';
        notes.textContent = appt.notes;
        li.appendChild(notes);
      }

      li.addEventListener('click', () => openDialog(appt));
      li.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDialog(appt);
        }
      });
      els.appointmentsList.appendChild(li);
    }
  }

  function selectDate(iso) {
    state.selectedDate = iso;
    const d = fromISODate(iso);
    if (d.getMonth() !== state.viewDate.getMonth() ||
        d.getFullYear() !== state.viewDate.getFullYear()) {
      state.viewDate = startOfMonth(d);
    }
    renderCalendar();
    renderAppointments();
  }

  function openDialog(appt) {
    const isEdit = !!appt.id;
    els.dialogTitle.textContent = isEdit ? 'Editar Compromisso' : 'Novo Compromisso';
    els.fId.value = appt.id || '';
    els.fTitle.value = appt.title || '';
    els.fDate.value = appt.date || state.selectedDate;
    els.fStart.value = appt.start || '';
    els.fEnd.value = appt.end || '';
    els.fType.value = appt.type || 'consulta';
    els.fNotes.value = appt.notes || '';
    els.deleteBtn.hidden = !isEdit;
    els.dialog.showModal();
    els.fTitle.focus();
  }

  function closeDialog() {
    els.dialog.close();
    els.form.reset();
  }

  function submitForm() {
    const candidate = {
      id: els.fId.value || crypto.randomUUID(),
      title: els.fTitle.value.trim(),
      date: els.fDate.value,
      start: els.fStart.value,
      end: els.fEnd.value || '',
      type: els.fType.value,
      notes: els.fNotes.value.trim(),
    };

    if (!candidate.title || !candidate.date || !candidate.start) {
      return;
    }

    if (candidate.end && candidate.end <= candidate.start) {
      alert('O horário de fim deve ser após o início.');
      return;
    }

    if (hasConflict(candidate)) {
      const ok = confirm('Já existe um compromisso conflitante neste horário. Deseja salvar mesmo assim?');
      if (!ok) return;
    }

    const idx = state.appointments.findIndex(a => a.id === candidate.id);
    if (idx >= 0) {
      state.appointments[idx] = candidate;
    } else {
      state.appointments.push(candidate);
    }
    saveAppointments();

    state.selectedDate = candidate.date;
    const d = fromISODate(candidate.date);
    state.viewDate = startOfMonth(d);

    closeDialog();
    renderCalendar();
    renderAppointments();
  }

  function deleteAppointment() {
    const id = els.fId.value;
    if (!id) return;
    if (!confirm('Excluir este compromisso?')) return;
    state.appointments = state.appointments.filter(a => a.id !== id);
    saveAppointments();
    closeDialog();
    renderCalendar();
    renderAppointments();
  }

  els.prevBtn.addEventListener('click', () => {
    state.viewDate = new Date(state.viewDate.getFullYear(), state.viewDate.getMonth() - 1, 1);
    renderCalendar();
  });

  els.nextBtn.addEventListener('click', () => {
    state.viewDate = new Date(state.viewDate.getFullYear(), state.viewDate.getMonth() + 1, 1);
    renderCalendar();
  });

  els.todayBtn.addEventListener('click', () => {
    selectDate(toISODate(new Date()));
  });

  els.newBtn.addEventListener('click', () => {
    openDialog({ date: state.selectedDate });
  });

  els.cancelBtn.addEventListener('click', closeDialog);
  els.deleteBtn.addEventListener('click', deleteAppointment);
  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    submitForm();
  });

  renderCalendar();
  renderAppointments();
})();
