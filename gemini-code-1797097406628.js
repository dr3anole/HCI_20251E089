/* ==========================================================================
   CONECTA PAY - LÓGICA DE INTERACCIÓN, ACCESIBILIDAD E IA SIMULADA
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initAccessibilityControls();

  const segment = document.body.dataset.segment;
  if (segment === 'estudiantes') initStudentDashboard();
  if (segment === 'independientes') initFreelanceDashboard();
  if (segment === 'accesible') initAccessibleDashboard();
});

/* --------------------------------------------------------------------------
   1. UTILIDADES COMPARTIDAS (RETROALIMENTACIÓN Y ACCESIBILIDAD)
   -------------------------------------------------------------------------- */
function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);

  const statusText = document.getElementById('system-status-text');
  if (statusText) statusText.textContent = message;

  setTimeout(() => {
    toast.remove();
  }, 4500);
}

function formatPEN(amount) {
  return `S/ ${Number(amount).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function initAccessibilityControls() {
  const textBtn = document.getElementById('toggle-text-size');
  const contrastBtn = document.getElementById('toggle-contrast');

  if (textBtn) {
    textBtn.addEventListener('click', () => {
      const isLarge = document.body.classList.toggle('large-text');
      textBtn.setAttribute('aria-pressed', String(isLarge));
      showToast(isLarge ? 'Tamaño de texto ampliado activado.' : 'Tamaño de texto estándar restaurado.');
    });
  }

  if (contrastBtn) {
    contrastBtn.addEventListener('click', () => {
      const isHigh = document.body.classList.toggle('high-contrast');
      contrastBtn.setAttribute('aria-pressed', String(isHigh));
      showToast(isHigh ? 'Modo alto contraste activado.' : 'Contraste estándar restaurado.');
    });
  }
}

/* --------------------------------------------------------------------------
   2. SEGMENTO 1: ESTUDIANTES UNIVERSITARIOS
   -------------------------------------------------------------------------- */
function initStudentDashboard() {
  const state = {
    balance: 480.00,
    weeklySpent: 92.50,
    pendingCollect: 36.00,
    aiEnabled: true,
    transactions: [
      { id: 1, concept: 'Almuerzo Menú Facultad', category: 'Alimentación', amount: 14.00 },
      { id: 2, concept: 'Impresión guía de laboratorio', category: 'Estudios', amount: 8.50 },
      { id: 3, concept: 'Recarga tarjeta corredor', category: 'Transporte', amount: 20.00 },
      { id: 4, concept: 'Entradas cine grupal', category: 'Ocio', amount: 50.00 }
    ],
    splits: [
      { id: 101, concept: 'Pizza estudio grupal', perPerson: 18.00, friends: 'Camila, Mateo', status: 'Pendiente' }
    ],
    aiSuggestions: [
      {
        id: 'ai-st-1',
        txId: 1,
        text: 'Has gastado 35% más en Alimentación fuera de casa esta semana. ¿Deseas reclasificar "Almuerzo Menú" o fijar un tope diario de S/ 15?',
        suggestedCategory: 'Alimentación'
      },
      {
        id: 'ai-st-2',
        txId: 4,
        text: 'El gasto "Entradas cine grupal" (S/ 50.00) parece compartido. ¿Deseas moverlo a "Estudios" si fue actividad académica o dividirlo?',
        suggestedCategory: 'Ocio'
      }
    ]
  };

  // Referencias DOM
  const balanceEl = document.getElementById('student-balance');
  const weeklyEl = document.getElementById('student-weekly-spent');
  const collectEl = document.getElementById('student-pending-collect');
  const splitForm = document.getElementById('split-expense-form');
  const amountInput = document.getElementById('split-amount');
  const peopleInput = document.getElementById('split-people');
  const previewText = document.getElementById('split-preview-text');
  const splitListEl = document.getElementById('split-list');
  const qrForm = document.getElementById('qr-pay-form');
  const filterCatEl = document.getElementById('filter-student-cat');
  const catBarsEl = document.getElementById('category-bars-container');
  const txTableEl = document.getElementById('student-tx-table');
  const toggleAiBtn = document.getElementById('toggle-student-ai');
  const aiContainer = document.getElementById('student-ai-container');
  const aiDisabledMsg = document.getElementById('student-ai-disabled-msg');
  const aiGlobalBadge = document.getElementById('ai-global-badge');
  const aiListEl = document.getElementById('student-ai-list');

  function updateSummaryUI() {
    balanceEl.textContent = formatPEN(state.balance);
    weeklyEl.textContent = formatPEN(state.weeklySpent);
    collectEl.textContent = formatPEN(state.pendingCollect);
  }

  // Cálculo previo en tiempo real para prevención de errores
  function updateSplitPreview() {
    const total = parseFloat(amountInput.value) || 0;
    const people = parseInt(peopleInput.value, 10) || 1;
    const share = people > 0 ? total / people : 0;
    previewText.textContent = `Cada persona pagará: ${formatPEN(share)}`;
  }

  amountInput.addEventListener('input', updateSplitPreview);
  peopleInput.addEventListener('input', updateSplitPreview);

  function renderSplits() {
    splitListEl.innerHTML = '';
    state.splits.forEach(item => {
      const li = document.createElement('li');
      li.className = 'ai-suggestion-item flex-between';
      li.innerHTML = `
        <div>
          <strong>${item.concept}</strong>
          <div class="form-hint">Amigos: ${item.friends} · Cuota c/u: ${formatPEN(item.perPerson)}</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-collect-id="${item.id}">
          Marcar cobrado
        </button>
      `;
      splitListEl.appendChild(li);
    });

    splitListEl.querySelectorAll('[data-collect-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.collectId);
        const idx = state.splits.findIndex(s => s.id === id);
        if (idx !== -1) {
          const recovered = state.splits[idx].perPerson;
          state.balance += recovered;
          state.pendingCollect = Math.max(0, state.pendingCollect - recovered);
          state.splits.splice(idx, 1);
          updateSummaryUI();
          renderSplits();
          showToast(`Cobro recibido (+${formatPEN(recovered)}). Saldo actualizado.`);
        }
      });
    });
  }

  splitForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const concept = document.getElementById('split-concept').value.trim();
    const total = parseFloat(amountInput.value);
    const people = parseInt(peopleInput.value, 10);
    const friends = document.getElementById('split-friends').value.trim();

    if (!concept || isNaN(total) || total <= 0 || people < 2 || !friends) {
      showToast('Por favor completa todos los campos con montos válidos.');
      return;
    }

    const share = total / people;
    const friendsTotal = share * (people - 1);
    state.splits.unshift({
      id: Date.now(),
      concept,
      perPerson: share,
      friends,
      status: 'Pendiente'
    });
    state.pendingCollect += friendsTotal;
    updateSummaryUI();
    renderSplits();
    splitForm.reset();
    peopleInput.value = 3;
    updateSplitPreview();
    showToast(`Gasto "${concept}" dividido: ${formatPEN(share)} por persona.`);
  });

  // Pago QR Simulado
  qrForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const [merchant, category] = document.getElementById('qr-merchant').value.split('|');
    const amount = parseFloat(document.getElementById('qr-amount').value);

    if (isNaN(amount) || amount <= 0) {
      showToast('Ingresa un monto mayor a S/ 0.00 para pagar con QR.');
      return;
    }
    if (amount > state.balance) {
      showToast('Saldo insuficiente para completar este pago QR.');
      return;
    }

    state.balance -= amount;
    state.weeklySpent += amount;
    state.transactions.unshift({
      id: Date.now(),
      concept: `Pago QR: ${merchant}`,
      category,
      amount
    });

    updateSummaryUI();
    renderCategoriesAndTable();
    showToast(`Pago QR exitoso de ${formatPEN(amount)} en ${merchant}.`);
  });

  // Control por categorías (Clasificación múltiple)
  function renderCategoriesAndTable() {
    const selectedCat = filterCatEl.value;
    const categories = ['Alimentación', 'Transporte', 'Estudios', 'Ocio'];
    const totalSpent = state.transactions.reduce((acc, t) => acc + t.amount, 0) || 1;

    catBarsEl.innerHTML = '';
    categories.forEach(cat => {
      const sum = state.transactions
        .filter(t => t.category === cat)
        .reduce((acc, t) => acc + t.amount, 0);
      const pct = Math.round((sum / totalSpent) * 100);

      const div = document.createElement('div');
      div.className = 'mt-1';
      div.innerHTML = `
        <div class="flex-between">
          <strong>${cat}</strong>
          <span>${formatPEN(sum)} (${pct}%)</span>
        </div>
        <div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${cat} ${pct}%">
          <div class="progress-fill" style="width: ${pct}%"></div>
        </div>
      `;
      catBarsEl.appendChild(div);
    });

    const filteredTx = selectedCat === 'Todas'
      ? state.transactions
      : state.transactions.filter(t => t.category === selectedCat);

    txTableEl.innerHTML = filteredTx.map(t => `
      <tr>
        <td>${t.concept}</td>
        <td><span class="pill pill-review">${t.category}</span></td>
        <td><strong>${formatPEN(t.amount)}</strong></td>
      </tr>
    `).join('');
  }

  filterCatEl.addEventListener('change', renderCategoriesAndTable);

  // IA Asistente de Gastos (Modificar categoría, descartar o desactivar)
  function renderStudentAI() {
    aiListEl.innerHTML = '';
    if (state.aiSuggestions.length === 0) {
      aiListEl.innerHTML = '<p class="form-hint mt-1">No tienes sugerencias pendientes por revisar.</p>';
      return;
    }

    state.aiSuggestions.forEach(sug => {
      const card = document.createElement('div');
      card.className = 'ai-suggestion-item';
      card.innerHTML = `
        <p>${sug.text}</p>
        <div class="ai-actions">
          <label for="sel-${sug.id}" class="sr-only" style="position:absolute;left:-9999px;">Cambiar categoría</label>
          <select id="sel-${sug.id}" class="form-control" style="width:auto;padding:0.4rem;">
            <option value="Alimentación">Alimentación</option>
            <option value="Estudios">Estudios</option>
            <option value="Transporte">Transporte</option>
            <option value="Ocio">Ocio</option>
          </select>
          <button type="button" class="btn btn-primary btn-sm" data-apply-ai="${sug.id}">Aplicar categoría</button>
          <button type="button" class="btn btn-outline btn-sm" data-dismiss-ai="${sug.id}">Descartar</button>
        </div>
      `;
      aiListEl.appendChild(card);
    });

    aiListEl.querySelectorAll('[data-apply-ai]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.applyAi;
        const sug = state.aiSuggestions.find(s => s.id === id);
        const newCat = document.getElementById(`sel-${id}`).value;
        const tx = state.transactions.find(t => t.id === sug.txId);
        if (tx) tx.category = newCat;
        state.aiSuggestions = state.aiSuggestions.filter(s => s.id !== id);
        renderCategoriesAndTable();
        renderStudentAI();
        showToast(`Categoría actualizada a "${newCat}" por decisión del usuario.`);
      });
    });

    aiListEl.querySelectorAll('[data-dismiss-ai]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.dismissAi;
        state.aiSuggestions = state.aiSuggestions.filter(s => s.id !== id);
        renderStudentAI();
        showToast('Sugerencia de IA descartada.');
      });
    });
  }

  toggleAiBtn.addEventListener('click', () => {
    state.aiEnabled = !state.aiEnabled;
    toggleAiBtn.setAttribute('aria-pressed', String(state.aiEnabled));
    toggleAiBtn.textContent = state.aiEnabled ? 'Desactivar IA' : 'Activar IA';
    aiContainer.classList.toggle('hidden', !state.aiEnabled);
    aiDisabledMsg.classList.toggle('hidden', state.aiEnabled);
    aiGlobalBadge.textContent = state.aiEnabled ? 'IA Asistente: Activa' : 'IA Asistente: Desactivada';
    showToast(state.aiEnabled ? 'Asistente IA activado.' : 'Asistente IA desactivado correctamente.');
  });

  updateSummaryUI();
  renderSplits();
  renderCategoriesAndTable();
  renderStudentAI();
}

/* --------------------------------------------------------------------------
   3. SEGMENTO 2: TRABAJADORES INDEPENDIENTES
   -------------------------------------------------------------------------- */
function initFreelanceDashboard() {
  const state = {
    balance: 3450.00,
    transactions: [
      { id: 1, client: 'Agencia Andes Digital', service: 'Consultoría Accesibilidad Web', category: 'Servicios Profesionales (4ta Cat.)', amount: 1800.00, status: 'Cobrado', aiFlagged: false },
      { id: 2, client: 'Clínica San Borja', service: 'Diseño de interfaz pacientes', category: 'Diseño UX/UI', amount: 1650.00, status: 'Cobrado', aiFlagged: false },
      { id: 3, client: 'Bodega Orgánica Perú', service: 'Catálogo web y fotos', category: 'Por confirmar (IA)', amount: 750.00, status: 'Pendiente', aiFlagged: true },
      { id: 4, client: 'TechStart Lima', service: 'Auditoría de prototipo', category: 'Consultoría TI (IA)', amount: 600.00, status: 'En revisión', aiFlagged: true }
    ]
  };

  const balanceEl = document.getElementById('freelance-balance');
  const totalIncomeEl = document.getElementById('freelance-total-income');
  const pendingIncomeEl = document.getElementById('freelance-pending-income');
  const taxReserveEl = document.getElementById('freelance-tax-reserve');
  const tableEl = document.getElementById('freelance-tx-table');
  const filterClientEl = document.getElementById('filter-client');
  const filterStatusEl = document.getElementById('filter-tx-status');
  const aiListEl = document.getElementById('freelance-ai-list');
  const newInvoiceCard = document.getElementById('new-invoice-card');
  const btnOpenInvoice = document.getElementById('btn-simulate-payout');
  const btnCloseInvoice = document.getElementById('close-invoice-card');
  const incomeForm = document.getElementById('freelance-income-form');

  btnOpenInvoice.addEventListener('click', () => newInvoiceCard.classList.remove('hidden'));
  btnCloseInvoice.addEventListener('click', () => newInvoiceCard.classList.add('hidden'));

  function updateMetrics() {
    const collected = state.transactions
      .filter(t => t.status === 'Cobrado')
      .reduce((acc, t) => acc + t.amount, 0);
    const pending = state.transactions
      .filter(t => t.status !== 'Cobrado')
      .reduce((acc, t) => acc + t.amount, 0);

    balanceEl.textContent = formatPEN(collected);
    totalIncomeEl.textContent = formatPEN(collected + pending);
    pendingIncomeEl.textContent = formatPEN(pending);
    taxReserveEl.textContent = formatPEN(collected * 0.08);
  }

  function populateClientFilter() {
    const current = filterClientEl.value;
    const clients = [...new Set(state.transactions.map(t => t.client))];
    filterClientEl.innerHTML = '<option value="Todos">Todos los clientes</option>' +
      clients.map(c => `<option value="${c}">${c}</option>`).join('');
    if (clients.includes(current)) filterClientEl.value = current;
  }

  function renderTable() {
    const clientVal = filterClientEl.value;
    const statusVal = filterStatusEl.value;

    const list = state.transactions.filter(t => {
      const matchClient = clientVal === 'Todos' || t.client === clientVal;
      const matchStatus = statusVal === 'Todos' || t.status === statusVal;
      return matchClient && matchStatus;
    });

    tableEl.innerHTML = list.map(t => {
      const pillClass = t.status === 'Cobrado' ? 'pill-paid' : (t.status === 'Pendiente' ? 'pill-pending' : 'pill-review');
      return `
        <tr>
          <td>
            <strong>${t.client}</strong>
            <div class="form-hint">${t.service}</div>
          </td>
          <td>${t.category}</td>
          <td><strong>${formatPEN(t.amount)}</strong></td>
          <td><span class="pill ${pillClass}">${t.status}</span></td>
          <td>
            ${t.status !== 'Cobrado'
              ? `<button type="button" class="btn btn-primary btn-sm" data-mark-paid="${t.id}">Confirmar cobro</button>`
              : '<span class="form-hint">Completado</span>'}
          </td>
        </tr>
      `;
    }).join('');

    tableEl.querySelectorAll('[data-mark-paid]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.markPaid);
        const tx = state.transactions.find(t => t.id === id);
        if (tx) {
          tx.status = 'Cobrado';
          updateMetrics();
          renderTable();
          showToast(`Pago de ${tx.client} (${formatPEN(tx.amount)}) marcado como Cobrado.`);
        }
      });
    });
  }

  // IA Clasificadora de ingresos (Revisar, modificar y rechazar)
  function renderFreelanceAI() {
    const flagged = state.transactions.filter(t => t.aiFlagged);
    if (flagged.length === 0) {
      aiListEl.innerHTML = '<p class="form-hint mt-1">Todos tus ingresos han sido verificados por ti.</p>';
      return;
    }

    aiListEl.innerHTML = flagged.map(t => `
      <div class="ai-suggestion-item">
        <p><strong>${t.client}</strong> (${formatPEN(t.amount)})</p>
        <p class="form-hint">Concepto: "${t.service}"</p>
        <p class="mt-1">Clasificación sugerida: <strong>${t.category}</strong></p>
        <div class="ai-actions">
          <label for="cat-ai-${t.id}" class="sr-only" style="position:absolute;left:-9999px;">Modificar clasificación</label>
          <select id="cat-ai-${t.id}" class="form-control" style="padding:0.4rem;">
            <option value="Servicios Profesionales (4ta Cat.)">Servicios Profesionales (4ta Cat.)</option>
            <option value="Diseño UX/UI">Diseño UX/UI</option>
            <option value="Consultoría TI">Consultoría TI</option>
            <option value="Reembolso de gastos">Reembolso de gastos</option>
          </select>
          <button type="button" class="btn btn-primary btn-sm" data-ai-accept="${t.id}">Aceptar / Guardar</button>
          <button type="button" class="btn btn-danger-outline btn-sm" data-ai-reject="${t.id}">Rechazar IA</button>
        </div>
      </div>
    `).join('');

    aiListEl.querySelectorAll('[data-ai-accept]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.aiAccept);
        const tx = state.transactions.find(t => t.id === id);
        const chosen = document.getElementById(`cat-ai-${id}`).value;
        if (tx) {
          tx.category = chosen;
          tx.aiFlagged = false;
          renderTable();
          renderFreelanceAI();
          showToast(`Clasificación guardada como "${chosen}".`);
        }
      });
    });

    aiListEl.querySelectorAll('[data-ai-reject]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.aiReject);
        const tx = state.transactions.find(t => t.id === id);
        if (tx) {
          tx.category = 'Sin clasificar (Manual)';
          tx.aiFlagged = false;
          renderTable();
          renderFreelanceAI();
          showToast('Sugerencia de IA rechazada. Marcado para clasificación manual.');
        }
      });
    });
  }

  incomeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const client = document.getElementById('client-name').value.trim();
    const service = document.getElementById('service-desc').value.trim();
    const amount = parseFloat(document.getElementById('service-amount').value);
    const status = document.getElementById('service-status').value;

    if (!client || !service || isNaN(amount) || amount <= 0) {
      showToast('Completa los datos del cliente y un monto válido.');
      return;
    }

    state.transactions.unshift({
      id: Date.now(),
      client,
      service,
      category: 'Servicios Profesionales (IA Sugerida)',
      amount,
      status,
      aiFlagged: true
    });

    incomeForm.reset();
    newInvoiceCard.classList.add('hidden');
    populateClientFilter();
    updateMetrics();
    renderTable();
    renderFreelanceAI();
    showToast(`Registro de ${client} añadido. Revisa la sugerencia de clasificación IA.`);
  });

  filterClientEl.addEventListener('change', renderTable);
  filterStatusEl.addEventListener('change', renderTable);

  populateClientFilter();
  updateMetrics();
  renderTable();
  renderFreelanceAI();
}

/* --------------------------------------------------------------------------
   4. SEGMENTO 3: PERSONAS CON POCA EXPERIENCIA TECNOLÓGICA
   -------------------------------------------------------------------------- */
function initAccessibleDashboard() {
  let balance = 1250.00;
  let parsedVoiceData = null;

  const balanceEl = document.getElementById('accessible-balance');
  const voiceInput = document.getElementById('voice-command-input');
  const btnProcessVoice = document.getElementById('btn-process-voice');
  const voiceResultBox = document.getElementById('voice-ai-result');
  const voiceTextEl = document.getElementById('voice-interpretation-text');
  const btnVoiceConfirm = document.getElementById('btn-voice-confirm');
  const btnVoiceEdit = document.getElementById('btn-voice-edit');
  const btnVoiceCancel = document.getElementById('btn-voice-cancel');

  // Wizard Paso a Paso
  const step1 = document.getElementById('wizard-step-1');
  const step2 = document.getElementById('wizard-step-2');
  const step3 = document.getElementById('wizard-step-3');
  const badge1 = document.getElementById('step-badge-1');
  const badge2 = document.getElementById('step-badge-2');
  const badge3 = document.getElementById('step-badge-3');

  const recipientSelect = document.getElementById('guided-recipient');
  const newRecipientAlert = document.getElementById('new-recipient-alert');
  const guidedAmountInput = document.getElementById('guided-amount');
  const highAmountAlert = document.getElementById('high-amount-alert');
  const summaryText = document.getElementById('guided-summary-text');
  const receiptBox = document.getElementById('guided-receipt');

  function goToStep(stepNumber) {
    step1.classList.toggle('hidden', stepNumber !== 1);
    step2.classList.toggle('hidden', stepNumber !== 2);
    step3.classList.toggle('hidden', stepNumber !== 3);

    badge1.className = 'step-item ' + (stepNumber === 1 ? 'active' : 'completed');
    badge2.className = 'step-item ' + (stepNumber === 2 ? 'active' : (stepNumber > 2 ? 'completed' : ''));
    badge3.className = 'step-item ' + (stepNumber === 3 ? 'active' : '');
  }

  // Alertas de seguridad en tiempo real
  recipientSelect.addEventListener('change', () => {
    const isNew = recipientSelect.value === 'Otro destinatario nuevo';
    newRecipientAlert.classList.toggle('hidden', !isNew);
  });

  guidedAmountInput.addEventListener('input', () => {
    const val = parseFloat(guidedAmountInput.value) || 0;
    highAmountAlert.classList.toggle('hidden', val <= 300);
  });

  document.getElementById('btn-to-step-2').addEventListener('click', () => {
    receiptBox.classList.add('hidden');
    goToStep(2);
  });

  document.getElementById('btn-back-step-1').addEventListener('click', () => goToStep(1));

  document.getElementById('btn-to-step-3').addEventListener('click', () => {
    const amount = parseFloat(guidedAmountInput.value);
    if (isNaN(amount) || amount <= 0 || amount > balance) {
      showToast('Por favor escribe un monto válido dentro de tu saldo disponible.');
      return;
    }
    summaryText.innerHTML = `Vas a enviar <strong>${formatPEN(amount)}</strong> a <strong>${recipientSelect.value}</strong>. Tu nuevo saldo será <strong>${formatPEN(balance - amount)}</strong>.`;
    goToStep(3);
  });

  document.getElementById('btn-back-step-2').addEventListener('click', () => goToStep(2));

  document.getElementById('btn-confirm-guided').addEventListener('click', () => {
    const amount = parseFloat(guidedAmountInput.value);
    balance -= amount;
    balanceEl.textContent = formatPEN(balance);

    receiptBox.innerHTML = `
      <strong>¡Envío realizado con éxito!</strong><br>
      Enviaste ${formatPEN(amount)} a ${recipientSelect.value}.<br>
      Operación segura confirmada por ti.
    `;
    receiptBox.classList.remove('hidden');
    goToStep(1);
    showToast(`Transferencia confirmada de ${formatPEN(amount)} a ${recipientSelect.value}.`);
  });

  // Asistente de Voz IA Simulado
  document.querySelectorAll('.voice-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      voiceInput.value = btn.dataset.command;
      processVoiceCommand();
    });
  });

  function processVoiceCommand() {
    const text = voiceInput.value.trim();
    if (!text) {
      showToast('Por favor escribe o selecciona un comando de voz.');
      return;
    }

    const amountMatch = text.match(/(\d+(\.\d+)?)/);
    const amount = amountMatch ? parseFloat(amountMatch[1]) : 50;
    let recipient = 'Ana Torres (Hija)';
    if (text.toLowerCase().includes('carlos')) recipient = 'Carlos Pérez (Sobrino)';
    if (text.toLowerCase().includes('farmacia')) recipient = 'Farmacia Salud Total';

    parsedVoiceData = { amount, recipient };
    voiceTextEl.innerHTML = `Entendí que deseas enviar <strong>${formatPEN(amount)}</strong> a <strong>${recipient}</strong>. ¿Es correcto?`;
    voiceResultBox.classList.remove('hidden');
    showToast('Instrucción de voz interpretada. Revisa y confirma antes de enviar.');
  }

  btnProcessVoice.addEventListener('click', processVoiceCommand);

  btnVoiceConfirm.addEventListener('click', () => {
    if (!parsedVoiceData) return;
    recipientSelect.value = parsedVoiceData.recipient;
    guidedAmountInput.value = parsedVoiceData.amount;
    highAmountAlert.classList.toggle('hidden', parsedVoiceData.amount <= 300);
    summaryText.innerHTML = `Vas a enviar <strong>${formatPEN(parsedVoiceData.amount)}</strong> a <strong>${parsedVoiceData.recipient}</strong>. Tu nuevo saldo será <strong>${formatPEN(balance - parsedVoiceData.amount)}</strong>.`;
    voiceResultBox.classList.add('hidden');
    goToStep(3);
    showToast('Datos cargados en el Paso 3 para tu confirmación final.');
  });

  btnVoiceEdit.addEventListener('click', () => {
    if (!parsedVoiceData) return;
    recipientSelect.value = parsedVoiceData.recipient;
    guidedAmountInput.value = parsedVoiceData.amount;
    voiceResultBox.classList.add('hidden');
    goToStep(2);
    guidedAmountInput.focus();
    showToast('Puedes corregir el monto o destinatario libremente.');
  });

  btnVoiceCancel.addEventListener('click', () => {
    parsedVoiceData = null;
    voiceInput.value = '';
    voiceResultBox.classList.add('hidden');
    showToast('Instrucción cancelada. No se realizó ningún movimiento.');
  });
}