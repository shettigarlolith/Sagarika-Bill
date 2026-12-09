const itemsBody = document.getElementById('itemsBody');
const billItemOptions = document.getElementById('billItemOptions');
const addItemBtn = document.getElementById('addItemBtn');
const subjectBtn = document.getElementById('subjectBtn');
const billingDeskCard = document.querySelector('.billing-desk-card');
const billingDeskKicker = document.getElementById('billingDeskKicker');
const billingDeskTitle = document.getElementById('billingDeskTitle');
const billingDeskTopActions = document.getElementById('billingDeskTopActions');
const billingDeskSearchRow = document.getElementById('billingDeskSearchRow');
const billingModeRow = document.querySelector('.billing-mode-row');
const billForm = document.getElementById('billForm');
const customerNameInput = document.getElementById('customerName');
const customerDetailInput = document.getElementById('customerDetail');
const billEventInput = document.getElementById('billEvent');
const ptEvent = document.getElementById('ptEvent');
const viewBillsBtn = document.getElementById('viewBillsBtn');
const gstNoInput = document.getElementById('gstNo');
const eWayInput = document.getElementById('eWay');
const addressInput = document.getElementById('address');
const totalInput = document.getElementById('total');
const gstInput = document.getElementById('gst');
const discountInput = document.getElementById('discount');
const amountPayableInput = document.getElementById('amountPayable');
const statusMsg = document.getElementById('statusMsg');
const billNumberInput = document.getElementById('billNumber');
const billDateInput = document.getElementById('billDate');
const eventDayInput = document.getElementById('eventDay');
const phoneNumberInput = document.getElementById('phoneNumber');
const searchPhoneInput = document.getElementById('searchPhone');
const noGstModeBtn = document.getElementById('noGstModeBtn');
const withGstModeBtn = document.getElementById('withGstModeBtn');
const searchBtn = document.getElementById('searchBtn');
const loadBookingBtn = document.getElementById('loadBookingBtn');
const bookingSelect = document.getElementById('bookingSelect');
const billSelect = document.getElementById('billSelect');
const editBillBtn = document.getElementById('editBillBtn');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const saveBillBtn = document.getElementById('saveBillBtn');
const printBillBtn = document.getElementById('printBillBtn');
const themeToggleInput = document.getElementById('themeToggle');
const billNoteInput = document.getElementById('billNote');
const billSaveChoiceModal = document.getElementById('billSaveChoiceModal');
const updateBillChoiceBtn = document.getElementById('updateBillChoiceBtn');
const newBillChoiceBtn = document.getElementById('newBillChoiceBtn');
const cancelBillChoiceBtn = document.getElementById('cancelBillChoiceBtn');
const duplicateBillModal = document.getElementById('duplicateBillModal');
const duplicateBillMessage = document.getElementById('duplicateBillMessage');
const duplicateCreateBtn = document.getElementById('duplicateCreateBtn');
const duplicateLoadBtn = document.getElementById('duplicateLoadBtn');
const duplicateCancelBtn = document.getElementById('duplicateCancelBtn');
const printExistingBillModal = document.getElementById('printExistingBillModal');
const printExistingBillBtn = document.getElementById('printExistingBillBtn');
const generateNewBillPrintBtn = document.getElementById('generateNewBillPrintBtn');
const cancelExistingBillPrintBtn = document.getElementById('cancelExistingBillPrintBtn');
const newBillItemModal = document.getElementById('newBillItemModal');
const newBillItemMessage = document.getElementById('newBillItemMessage');
const addNewBillItemBtn = document.getElementById('addNewBillItemBtn');
const removeNewBillItemBtn = document.getElementById('removeNewBillItemBtn');
const statusPopupModal = document.getElementById('statusPopupModal');
const statusPopupDialog = document.getElementById('statusPopupDialog');
const statusPopupTitle = document.getElementById('statusPopupTitle');
const statusPopupMessage = document.getElementById('statusPopupMessage');
const statusPopupOkBtn = document.getElementById('statusPopupOkBtn');
const ptBillNo = document.getElementById('ptBillNo');
const ptEWay = document.getElementById('ptEWay');
const ptDate = document.getElementById('ptDate');
const ptEventDate = document.getElementById('ptEventDate');
const discountField = document.getElementById('discountField');
const ptCustomer = document.getElementById('ptCustomer');
const ptCustomerDetail = document.getElementById('ptCustomerDetail');
const ptPhone = document.getElementById('ptPhone');
const ptHeaderGstin = document.getElementById('ptHeaderGstin');
const ptHeaderPhones = document.getElementById('ptHeaderPhones');
const ptHeaderBrand = document.getElementById('ptHeaderBrand');
const ptHeaderAddress = document.getElementById('ptHeaderAddress');
const ptCustomerGstNo = document.getElementById('ptCustomerGstNo');
const ptAddress = document.getElementById('ptAddress');
const ptBankTitle = document.getElementById('ptBankTitle');
const ptBankLine1 = document.getElementById('ptBankLine1');
const ptBankLine2 = document.getElementById('ptBankLine2');
const ptBankLine3 = document.getElementById('ptBankLine3');
const ptBankLine4 = document.getElementById('ptBankLine4');
const ptBankLine5 = document.getElementById('ptBankLine5');
const ptSignLine1 = document.getElementById('ptSignLine1');
const ptSignLine2 = document.getElementById('ptSignLine2');
const ptRows = document.getElementById('ptRows');
const ptNetTotal = document.getElementById('ptNetTotal');
const ptSgstRate = document.getElementById('ptSgstRate');
const ptSgstAmt = document.getElementById('ptSgstAmt');
const ptCgstRate = document.getElementById('ptCgstRate');
const ptCgstAmt = document.getElementById('ptCgstAmt');
const ptDiscount = document.getElementById('ptDiscount');
const ptGrandTotal = document.getElementById('ptGrandTotal');
const ptAmountWords = document.getElementById('ptAmountWords');
const ptNoteLine = document.getElementById('ptNoteLine');
const ptNote = document.getElementById('ptNote');
const BACKEND_BASE_URL = String(window.SAGARIKA_BACKEND_URL || '').trim().replace(/\/+$/, '');
const LOCAL_API_BASE = '/api';
const BILLING_PAGE_NAME = String(window.location.pathname.split('/').pop() || 'index.html').trim().toLowerCase();
const CURRENT_BILL_MODE =
  BILLING_PAGE_NAME === 'no-gst.html' ? 'no-gst' : BILLING_PAGE_NAME === 'with-gst.html' ? 'with-gst' : '';
const IS_BILL_MODE_SELECTOR_PAGE = !CURRENT_BILL_MODE;

let productPrices = {};
let storeItems = [];
let isSaveLocked = false;
let isSaving = false;
let isFormReadOnly = false;
let matchedBills = [];
let currentBillIndex = -1;
let currentBillId = '';
let nextBillNumber = '0001';
let loadedBillId = '';
let loadedBillSignature = '';
let requireExistingBillPrintChoice = false;
let matchedBookingsForImport = [];
let itemSuggestionMenu = null;
let activeItemInput = null;
let activeItemSuggestions = [];
let activeItemSuggestionIndex = -1;
let hideItemSuggestionTimer = null;
let pendingNavigationUrl = '';
let navigationSavingOverlay = null;
const DRAFT_STORAGE_KEY = 'sagarika_bill_draft_v1';

// Discount is a rupee amount taken off the bill (after GST is added).
function getDiscountAmount() {
  const amount = Number(discountInput.value || 0);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}
const THEME_STORAGE_KEY = 'sagarika_theme_v1';
const mobileSelectState = new WeakMap();

billDateInput.value = new Date().toISOString().slice(0, 10);
if (CURRENT_BILL_MODE === 'no-gst' && gstInput) {
  gstInput.value = '0';
}

function onlyDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isMobileViewport() {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;
}

function closeStatusPopup() {
  if (!statusPopupModal) {
    return;
  }

  statusPopupModal.classList.remove('is-open');
  statusPopupModal.setAttribute('aria-hidden', 'true');
}

function showStatusPopup(message, tone = 'error') {
  if (!statusPopupModal || !statusPopupDialog || !statusPopupTitle || !statusPopupMessage) {
    return;
  }

  const normalizedTone = tone === 'success' || tone === 'warning' ? tone : 'error';
  statusPopupDialog.classList.toggle('is-success', normalizedTone === 'success');
  statusPopupDialog.classList.toggle('is-error', normalizedTone === 'error');
  statusPopupDialog.classList.toggle('is-warning', normalizedTone === 'warning');
  statusPopupTitle.textContent =
    normalizedTone === 'success' ? 'Success' : normalizedTone === 'warning' ? 'Please Wait' : 'Attention';
  statusPopupMessage.textContent = String(message || '');
  statusPopupModal.classList.add('is-open');
  statusPopupModal.setAttribute('aria-hidden', 'false');

  if (statusPopupOkBtn) {
    statusPopupOkBtn.focus();
  }
}

function setStatusMessage(message, tone = 'error') {
  const normalizedMessage = String(message || '');
  statusMsg.textContent = normalizedMessage;
  statusMsg.dataset.tone = tone;
  if (!normalizedMessage) {
    return;
  }

  showStatusPopup(normalizedMessage, tone);
}

function clearStatusMessage() {
  statusMsg.textContent = '';
  delete statusMsg.dataset.tone;
  closeStatusPopup();
}

function withCurrentBillModeQuery(query = '') {
  const modeQuery = CURRENT_BILL_MODE ? `billMode=${encodeURIComponent(CURRENT_BILL_MODE)}` : '';
  return [String(query || '').trim(), modeQuery].filter(Boolean).join('&');
}

function setBillingDeskModeSelectionVisible(visible) {
  if (billingDeskCard) {
    billingDeskCard.classList.toggle('is-mode-select', visible);
  }
  if (billingModeRow) {
    billingModeRow.hidden = !visible;
    billingModeRow.style.display = visible ? 'flex' : 'none';
  }
  if (billingDeskKicker) {
    billingDeskKicker.hidden = visible;
  }
  if (billingDeskTitle) {
    billingDeskTitle.hidden = visible;
  }
  if (billingDeskTopActions) {
    billingDeskTopActions.hidden = visible;
  }
  if (billingDeskSearchRow) {
    billingDeskSearchRow.hidden = visible;
  }
  if (statusMsg) {
    statusMsg.hidden = visible;
  }
  if (billForm) {
    billForm.hidden = visible;
  }
}

if (statusPopupOkBtn) {
  statusPopupOkBtn.addEventListener('click', closeStatusPopup);
}

if (statusPopupModal) {
  statusPopupModal.addEventListener('click', (event) => {
    if (event.target === statusPopupModal) {
      closeStatusPopup();
    }
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && statusPopupModal?.classList.contains('is-open')) {
    closeStatusPopup();
  }
});

window.addEventListener('beforeunload', (event) => {
  if (!isSaving) {
    return;
  }
  event.preventDefault();
  event.returnValue = 'Saving is in progress. Please wait until it finishes.';
});

function ensureMobileSelectUI(selectEl) {
  if (!selectEl) {
    return null;
  }
  const existing = mobileSelectState.get(selectEl);
  if (existing) {
    return existing;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'mobile-select-wrap';
  wrapper.style.display = 'none';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'mobile-select-trigger';
  trigger.textContent = 'Select';

  const menu = document.createElement('div');
  menu.className = 'mobile-select-menu';

  const closeMenu = () => {
    menu.style.display = 'none';
    wrapper.classList.remove('is-open');
  };

  trigger.addEventListener('click', () => {
    if (wrapper.style.display === 'none') {
      return;
    }
    const willOpen = menu.style.display !== 'block';
    menu.style.display = willOpen ? 'block' : 'none';
    wrapper.classList.toggle('is-open', willOpen);
  });

  document.addEventListener('click', (event) => {
    if (!wrapper.contains(event.target)) {
      closeMenu();
    }
  });

  wrapper.append(trigger, menu);
  selectEl.insertAdjacentElement('afterend', wrapper);

  const state = { wrapper, trigger, menu, closeMenu };
  mobileSelectState.set(selectEl, state);
  return state;
}

function hideMobileSelectUI(selectEl) {
  const state = mobileSelectState.get(selectEl);
  if (!state) {
    return;
  }
  state.closeMenu();
  state.wrapper.style.display = 'none';
}

function syncMobileSelectUI(selectEl) {
  if (!selectEl) {
    return;
  }
  const state = ensureMobileSelectUI(selectEl);
  const hasOptions = selectEl.options.length > 0;
  const shouldBeVisible = selectEl.dataset.selectorVisible === '1';
  const useMobile = isMobileViewport() && shouldBeVisible && hasOptions;

  if (!shouldBeVisible) {
    hideMobileSelectUI(selectEl);
    selectEl.style.display = 'none';
    return;
  }

  if (!useMobile) {
    hideMobileSelectUI(selectEl);
    selectEl.style.display = 'block';
    return;
  }

  selectEl.style.display = 'none';
  state.wrapper.style.display = 'block';
  state.closeMenu();

  const selectedOption = selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
  state.trigger.textContent = selectedOption ? selectedOption.textContent : 'Select';
  state.menu.innerHTML = [...selectEl.options]
    .map((option) => {
      const isSelected = option.value === selectEl.value;
      return `<button type="button" class="mobile-select-option${isSelected ? ' is-selected' : ''}" data-value="${escapeHtml(
        option.value
      )}">${escapeHtml(option.textContent || '')}</button>`;
    })
    .join('');

  [...state.menu.querySelectorAll('.mobile-select-option')].forEach((button) => {
    button.addEventListener('click', () => {
      const nextValue = button.getAttribute('data-value') || '';
      selectEl.value = nextValue;
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      syncMobileSelectUI(selectEl);
    });
  });
}

function renderBillNumber() {
  if (!billNumberInput) {
    return;
  }
  const value = String(currentBillId || '').trim();
  billNumberInput.value = value || nextBillNumber;
}

function isManualBillNumberAllowed() {
  return CURRENT_BILL_MODE === 'with-gst';
}

async function refreshNextBillNumber() {
  try {
    const response = await authFetch(apiUrl('bills/next-bill-number', withCurrentBillModeQuery()));
    const data = await parseJsonResponse(response);
    if (!response.ok) {
      return;
    }

    const fromApi = String(data?.billId || '').trim();
    if (fromApi) {
      nextBillNumber = fromApi;
      if (!String(currentBillId || '').trim()) {
        renderBillNumber();
      }
    }
  } catch {
    // Keep last known value.
  }
}

function getCurrentBillSnapshot() {
  const rows = [...itemsBody.querySelectorAll('tr')].map((row, index) => {
    if (row.dataset.rowType === 'subject') {
      return {
        rowType: 'subject',
        slNo: index + 1,
        subject: String(row.querySelector('.subject-row-input')?.value || '').trim()
      };
    }

    return {
      rowType: 'item',
      slNo: Number(row.querySelector('.slNo').value || index + 1),
      item: String(row.querySelector('.item').value || '').trim(),
      quantity: String(row.querySelector('.quantity').value || '').trim(),
      amount: Number(row.querySelector('.amount').value || 0)
    };
  });

  return JSON.stringify({
    billDate: String(billDateInput.value || '').trim(),
    eventDay: String(eventDayInput?.value || '').trim(),
    customerName: String(customerNameInput.value || '').trim(),
    customerDetail: String(customerDetailInput?.value || '').trim(),
    event: String(billEventInput?.value || '').trim(),
    phoneNumber: onlyDigits(phoneNumberInput.value).slice(0, 10),
    gstNo: String(gstNoInput.value || '').trim(),
    eWay: String(eWayInput.value || '').trim(),
    address: String(addressInput.value || '').trim(),
    note: String(billNoteInput.value || '').trim(),
    gst: Number(gstInput.value || 0),
    discountAmount: getDiscountAmount(),
    items: rows
  });
}

function normalizeItemSignatureItems(items) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      const name = String(item?.item || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const quantityRaw = formatQuantityForSavedRow(item?.quantity, item?.isManualAmount);
      const amount = Number(item?.amount || 0);
      if (!name) {
        return '';
      }
      if (isManualQuantity(quantityRaw)) {
        const manualQuantity = getManualQuantityLabel(quantityRaw);
        return Number.isFinite(amount) && amount > 0 ? `${name}:#${manualQuantity}:${amount.toFixed(2)}` : '';
      }
      const quantity = Number(item?.quantity || 0);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return '';
      }
      return `${name}:${quantity.toFixed(3)}`;
    })
    .filter(Boolean)
    .sort()
    .join('|');
}

function markCurrentBillAsLoadedBase() {
  loadedBillId = String(currentBillId || '').trim();
  loadedBillSignature = loadedBillId ? getCurrentBillSnapshot() : '';
}

function resetLoadedBillBase() {
  loadedBillId = '';
  loadedBillSignature = '';
  requireExistingBillPrintChoice = false;
}

function hasLoadedBillChanges() {
  if (!loadedBillId || !loadedBillSignature) {
    return false;
  }
  return getCurrentBillSnapshot() !== loadedBillSignature;
}

function hasMeaningfulBillInput() {
  const hasTextInput =
    String(customerNameInput.value || '').trim() ||
    String(customerDetailInput?.value || '').trim() ||
    String(billEventInput?.value || '').trim() ||
    String(phoneNumberInput.value || '').trim() ||
    String(gstNoInput.value || '').trim() ||
    String(eWayInput.value || '').trim() ||
    String(addressInput.value || '').trim() ||
    String(billNoteInput.value || '').trim() ||
    String(eventDayInput?.value || '').trim();
  if (hasTextInput) {
    return true;
  }

  return [...itemsBody.querySelectorAll('tr')].some((row) => {
    if (row.dataset.rowType === 'subject') {
      return Boolean(String(row.querySelector('.subject-row-input')?.value || '').trim());
    }

    const itemName = String(row.querySelector('.item')?.value || '').trim();
    const qtyRaw = String(row.querySelector('.quantity')?.value || '').trim();
    const amountRaw = String(row.querySelector('.amount')?.value || '').trim();
    if (itemName) {
      return true;
    }
    if (qtyRaw && qtyRaw !== '#') {
      return true;
    }
    return Number(amountRaw || 0) > 0;
  });
}

function hasPendingBillChanges() {
  if (isSaving || isFormReadOnly || isSaveLocked) {
    return false;
  }
  if (loadedBillId) {
    return hasLoadedBillChanges();
  }
  return hasMeaningfulBillInput();
}

function ensureNavigationSavingOverlay() {
  if (navigationSavingOverlay) {
    return navigationSavingOverlay;
  }

  navigationSavingOverlay = document.createElement('div');
  navigationSavingOverlay.style.position = 'fixed';
  navigationSavingOverlay.style.inset = '0';
  navigationSavingOverlay.style.background = 'rgba(6, 22, 33, 0.55)';
  navigationSavingOverlay.style.display = 'none';
  navigationSavingOverlay.style.alignItems = 'center';
  navigationSavingOverlay.style.justifyContent = 'center';
  navigationSavingOverlay.style.zIndex = '9999';
  navigationSavingOverlay.style.backdropFilter = 'blur(1px)';

  const card = document.createElement('div');
  card.style.background = 'rgba(255,255,255,0.97)';
  card.style.border = '1px solid rgba(53,80,98,0.2)';
  card.style.borderRadius = '14px';
  card.style.padding = '14px 18px';
  card.style.display = 'flex';
  card.style.alignItems = 'center';
  card.style.gap = '10px';
  card.style.fontWeight = '700';
  card.style.color = '#153448';

  const spinner = document.createElement('span');
  spinner.style.width = '18px';
  spinner.style.height = '18px';
  spinner.style.borderRadius = '50%';
  spinner.style.border = '2px solid #9cb2bf';
  spinner.style.borderTopColor = '#153448';
  spinner.style.animation = 'sagarikaNavSpin 0.8s linear infinite';
  spinner.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.textContent = 'Saving...';
  text.dataset.role = 'message';

  card.append(spinner, text);
  navigationSavingOverlay.appendChild(card);

  const style = document.createElement('style');
  style.textContent = '@keyframes sagarikaNavSpin { to { transform: rotate(360deg); } }';
  document.head.appendChild(style);
  document.body.appendChild(navigationSavingOverlay);
  navigationSavingOverlay.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    showSavingInProgressWarning();
  });
  return navigationSavingOverlay;
}

function setNavigationSavingOverlay(visible, message = 'Saving...') {
  const overlay = ensureNavigationSavingOverlay();
  const textNode = overlay.querySelector('[data-role="message"]');
  if (textNode) {
    textNode.textContent = message;
  }
  overlay.style.display = visible ? 'flex' : 'none';
}

function showSavingInProgressWarning() {
  showStatusPopup('Saving is still in progress. Please wait until it finishes, then press OK.', 'warning');
}

function shouldHandleAutoSaveNavigation(link, event) {
  if (!link || event.defaultPrevented || event.button !== 0) {
    return false;
  }
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  if (link.target && link.target !== '_self') {
    return false;
  }
  if (link.hasAttribute('download')) {
    return false;
  }

  let url;
  try {
    url = new URL(link.href, location.href);
  } catch {
    return false;
  }

  if (url.origin !== location.origin) {
    return false;
  }
  if (url.pathname === location.pathname && url.search === location.search && url.hash) {
    return false;
  }
  return true;
}

async function navigateWithAutoSave(url) {
  if (!url) {
    return;
  }
  if (isSaving) {
    showSavingInProgressWarning();
    return;
  }
  if (!hasPendingBillChanges()) {
    location.href = url;
    return;
  }

  setNavigationSavingOverlay(true, 'Saving...');
  const result = await saveWithLoadedBillChoice('Saving before leaving...', 'Updating before leaving...');
  if (!result) {
    setNavigationSavingOverlay(false);
    return;
  }
  location.href = url;
}

window.sagarikaSaveBeforeLeave = async function sagarikaSaveBeforeLeave(saveLabel = 'Saving before leaving...') {
  if (isSaving) {
    showSavingInProgressWarning();
    return false;
  }
  if (!hasPendingBillChanges()) {
    return true;
  }
  setNavigationSavingOverlay(true, 'Saving...');
  const result = await saveWithLoadedBillChoice(saveLabel, 'Updating before leaving...');
  if (!result) {
    setNavigationSavingOverlay(false);
    return false;
  }
  return true;
};

function askSaveChoiceForLoadedBill() {
  return new Promise((resolve) => {
    if (!billSaveChoiceModal || !updateBillChoiceBtn || !newBillChoiceBtn || !cancelBillChoiceBtn) {
      resolve('update');
      return;
    }

    const cleanup = (result) => {
      billSaveChoiceModal.classList.remove('is-open');
      billSaveChoiceModal.setAttribute('aria-hidden', 'true');
      updateBillChoiceBtn.removeEventListener('click', onUpdate);
      newBillChoiceBtn.removeEventListener('click', onNew);
      cancelBillChoiceBtn.removeEventListener('click', onCancel);
      billSaveChoiceModal.removeEventListener('click', onBackdrop);
      resolve(result);
    };

    const onUpdate = () => cleanup('update');
    const onNew = () => cleanup('new');
    const onCancel = () => cleanup('cancel');
    const onBackdrop = (event) => {
      if (event.target === billSaveChoiceModal) {
        cleanup('cancel');
      }
    };

    updateBillChoiceBtn.addEventListener('click', onUpdate);
    newBillChoiceBtn.addEventListener('click', onNew);
    cancelBillChoiceBtn.addEventListener('click', onCancel);
    billSaveChoiceModal.addEventListener('click', onBackdrop);

    billSaveChoiceModal.classList.add('is-open');
    billSaveChoiceModal.setAttribute('aria-hidden', 'false');
  });
}

function askDuplicateBillChoice(existingBillId) {
  return new Promise((resolve) => {
    if (
      !duplicateBillModal ||
      !duplicateBillMessage ||
      !duplicateCreateBtn ||
      !duplicateLoadBtn ||
      !duplicateCancelBtn
    ) {
      resolve('create');
      return;
    }

    duplicateBillMessage.textContent = `Bill already generated. Existing Bill No: ${existingBillId}.`;

    const cleanup = (result) => {
      duplicateBillModal.classList.remove('is-open');
      duplicateBillModal.setAttribute('aria-hidden', 'true');
      duplicateCreateBtn.removeEventListener('click', onCreate);
      duplicateLoadBtn.removeEventListener('click', onLoad);
      duplicateCancelBtn.removeEventListener('click', onCancel);
      duplicateBillModal.removeEventListener('click', onBackdrop);
      resolve(result);
    };

    const onCreate = () => cleanup('create');
    const onLoad = () => cleanup('load');
    const onCancel = () => cleanup('cancel');
    const onBackdrop = (event) => {
      if (event.target === duplicateBillModal) {
        cleanup('cancel');
      }
    };

    duplicateCreateBtn.addEventListener('click', onCreate);
    duplicateLoadBtn.addEventListener('click', onLoad);
    duplicateCancelBtn.addEventListener('click', onCancel);
    duplicateBillModal.addEventListener('click', onBackdrop);

    duplicateBillModal.classList.add('is-open');
    duplicateBillModal.setAttribute('aria-hidden', 'false');
  });
}

function askPrintExistingBillChoice() {
  return new Promise((resolve) => {
    if (
      !printExistingBillModal ||
      !printExistingBillBtn ||
      !generateNewBillPrintBtn ||
      !cancelExistingBillPrintBtn
    ) {
      resolve('print');
      return;
    }

    const cleanup = (result) => {
      printExistingBillModal.classList.remove('is-open');
      printExistingBillModal.setAttribute('aria-hidden', 'true');
      printExistingBillBtn.removeEventListener('click', onPrint);
      generateNewBillPrintBtn.removeEventListener('click', onNew);
      cancelExistingBillPrintBtn.removeEventListener('click', onCancel);
      resolve(result);
    };

    const onPrint = () => cleanup('print');
    const onNew = () => cleanup('new');
    const onCancel = () => cleanup('cancel');

    printExistingBillBtn.addEventListener('click', onPrint);
    generateNewBillPrintBtn.addEventListener('click', onNew);
    cancelExistingBillPrintBtn.addEventListener('click', onCancel);

    printExistingBillModal.classList.add('is-open');
    printExistingBillModal.setAttribute('aria-hidden', 'false');
  });
}

function getMissingBillItemNames(items) {
  const seen = new Set();

  return (Array.isArray(items) ? items : [])
    .map((item) => String(item?.item || '').trim())
    .filter((itemName) => {
      if (!itemName || Object.prototype.hasOwnProperty.call(productPrices, itemName) || seen.has(itemName)) {
        return false;
      }

      seen.add(itemName);
      return true;
    });
}

function removeMissingBillItems(itemNames) {
  const targets = new Set((Array.isArray(itemNames) ? itemNames : []).map((item) => String(item || '').trim()).filter(Boolean));
  if (targets.size === 0) {
    return;
  }

  let firstClearedInput = null;
  itemsBody.querySelectorAll('tr').forEach((row) => {
    const itemInput = row.querySelector('.item');
    const amountInput = row.querySelector('.amount');
    if (!itemInput) {
      return;
    }

    const currentName = String(itemInput.value || '').trim();
    if (!targets.has(currentName)) {
      return;
    }

    itemInput.value = '';
    if (amountInput) {
      amountInput.value = '0.00';
    }
    if (!firstClearedInput) {
      firstClearedInput = itemInput;
    }
  });

  unlockSaveOnChange();
  recalculate();
  saveDraftToStorage();
  if (firstClearedInput) {
    firstClearedInput.focus();
  }
}

function askNewBillItemChoice(itemNames) {
  return new Promise((resolve) => {
    if (!newBillItemModal || !newBillItemMessage || !addNewBillItemBtn || !removeNewBillItemBtn) {
      resolve('add');
      return;
    }

    const names = (Array.isArray(itemNames) ? itemNames : []).filter(Boolean);
    const itemLabel = names.join(', ');
    newBillItemMessage.textContent =
      names.length > 1
        ? `New items will be added to Item List with price 0: ${itemLabel}`
        : `New item will be added to Item List with price 0: ${itemLabel}`;

    const cleanup = (choice) => {
      newBillItemModal.classList.remove('is-open');
      newBillItemModal.setAttribute('aria-hidden', 'true');
      addNewBillItemBtn.removeEventListener('click', onAdd);
      removeNewBillItemBtn.removeEventListener('click', onRemove);
      newBillItemModal.removeEventListener('click', onBackdrop);
      resolve(choice);
    };

    const onAdd = () => cleanup('add');
    const onRemove = () => cleanup('remove');
    const onBackdrop = (event) => {
      if (event.target === newBillItemModal) {
        cleanup(null);
      }
    };

    addNewBillItemBtn.addEventListener('click', onAdd);
    removeNewBillItemBtn.addEventListener('click', onRemove);
    newBillItemModal.addEventListener('click', onBackdrop);
    newBillItemModal.classList.add('is-open');
    newBillItemModal.setAttribute('aria-hidden', 'false');
  });
}

function normalizeBillDateForInput(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return new Date().toISOString().slice(0, 10);
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    return raw.slice(0, 10);
  }

  const compactDateMatch = raw.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);
  if (compactDateMatch) {
    const first = Number(compactDateMatch[1]);
    const second = Number(compactDateMatch[2]);
    const yearRaw = Number(compactDateMatch[3]);

    const year = yearRaw < 100 ? 2000 + yearRaw : yearRaw;
    const monthFirst = first <= 12 && second > 12;
    const dayFirst = first > 12 && second <= 12;
    const month = monthFirst ? first : dayFirst ? second : first;
    const day = monthFirst ? second : dayFirst ? first : second;

    if (year >= 1900 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }

  const yyyy = String(parsed.getFullYear()).padStart(4, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function apiUrl(resource, query = '') {
  const resourceMap = {
    items: 'items',
    bills: 'bills',
    'book-events': 'book-events',
    bookevents: 'book-events',
    bookevent: 'book-events'
  };

  const normalizedResourceKey = String(resource || '').trim().toLowerCase();
  const normalizedResource = resourceMap[normalizedResourceKey] || normalizedResourceKey;
  const normalizedQuery = String(query || '').trim().replace(/^[?&]+/, '');
  const queryPart = normalizedQuery ? `?${normalizedQuery}` : '';
  const path = `${LOCAL_API_BASE}/${normalizedResource}${queryPart}`;
  if (!BACKEND_BASE_URL) {
    return path;
  }
  return `${BACKEND_BASE_URL}${path}`;
}

function getAuthToken() {
  return String(sessionStorage.getItem('sagarika_token') || '').trim();
}

function getActiveBillTo() {
  const savedBillTo = String(sessionStorage.getItem('sagarika_bill_to') || '').trim().toUpperCase();
  if (savedBillTo === 'PEKSHIKERE') return 'PAKSHIKERE';
  if (savedBillTo === 'SAGARA' || savedBillTo === 'PAKSHIKERE') return savedBillTo;
  return '';
}

function authFetch(url, options = {}) {
  const nextOptions = { ...options };
  const headers = { ...(nextOptions.headers || {}) };
  const token = getAuthToken();
  const finalUrl = String(url || '').startsWith('/api/') && BACKEND_BASE_URL ? `${BACKEND_BASE_URL}${url}` : url;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  nextOptions.headers = headers;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (window.showConnectionLostPopup) {
      window.showConnectionLostPopup();
    }
    return Promise.reject(new Error('Connection lost. Please refresh.'));
  }
  return fetch(finalUrl, nextOptions).catch((error) => {
    if (window.handleConnectionProblem && window.handleConnectionProblem(error)) {
      throw new Error('Connection lost. Please refresh.');
    }
    throw error;
  });
}

function applyTheme(theme) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', normalized);
  if (themeToggleInput) {
    themeToggleInput.checked = normalized === 'dark';
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage failures.
  }
}

async function parseJsonResponse(response) {
  const raw = await response.text();

  try {
    return JSON.parse(raw);
  } catch {
    const preview = raw.slice(0, 120).replace(/\s+/g, ' ').trim();
    throw new Error(
      `API did not return JSON. Check Apps Script deploy access ("Anyone") and URL. Response preview: ${preview}`
    );
  }
}

function isManualQuantity(value) {
  const raw = String(value || '').trim();
  return raw === '#' || raw.startsWith('#');
}

function toNumericQuantity(value) {
  const raw = String(value || '').trim();
  const normalized = isManualQuantity(raw) ? raw.slice(1).trim() : raw;
  if (!normalized) {
    return NaN;
  }
  return Number(normalized);
}

function getManualQuantityLabel(value) {
  const raw = String(value || '').trim();
  if (!isManualQuantity(raw)) {
    return raw;
  }

  const normalized = raw.slice(1).trim();
  return normalized || '--';
}

function formatQuantityForSavedRow(quantity, isManualAmount = false) {
  const raw = String(quantity ?? '').trim();
  if (raw.startsWith('#')) {
    return raw;
  }
  if (!isManualAmount) {
    return raw || '#';
  }
  return raw ? `#${raw}` : '#';
}

function ensureItemSuggestionMenu() {
  if (itemSuggestionMenu) {
    return itemSuggestionMenu;
  }

  itemSuggestionMenu = document.createElement('div');
  itemSuggestionMenu.className = 'item-suggestions-menu';
  itemSuggestionMenu.style.display = 'none';
  itemSuggestionMenu.addEventListener('mousedown', (event) => {
    const option = event.target.closest('.item-suggestions-option');
    if (!option) {
      return;
    }
    event.preventDefault();
    const index = Number(option.dataset.index);
    const selectedValue = activeItemSuggestions[index];
    if (!selectedValue) {
      return;
    }
    selectItemSuggestion(selectedValue);
  });
  document.body.appendChild(itemSuggestionMenu);
  return itemSuggestionMenu;
}

function getFilteredItemSuggestions(query) {
  const normalized = String(query || '').trim().toLowerCase();
  const unique = [...new Set(storeItems.map((name) => String(name || '').trim()).filter(Boolean))];
  if (!normalized) {
    return unique.slice(0, 12);
  }

  const startsWith = [];
  const includes = [];
  unique.forEach((name) => {
    const candidate = name.toLowerCase();
    if (candidate.startsWith(normalized)) {
      startsWith.push(name);
    } else if (candidate.includes(normalized)) {
      includes.push(name);
    }
  });

  return [...startsWith, ...includes].slice(0, 12);
}

function hideItemSuggestionMenu() {
  if (hideItemSuggestionTimer) {
    clearTimeout(hideItemSuggestionTimer);
    hideItemSuggestionTimer = null;
  }
  if (itemSuggestionMenu) {
    itemSuggestionMenu.style.display = 'none';
  }
  activeItemInput = null;
  activeItemSuggestions = [];
  activeItemSuggestionIndex = -1;
}

function queueHideItemSuggestionMenu() {
  if (hideItemSuggestionTimer) {
    clearTimeout(hideItemSuggestionTimer);
  }
  hideItemSuggestionTimer = setTimeout(() => {
    hideItemSuggestionMenu();
  }, 140);
}

function applyActiveItemSuggestionState() {
  if (!itemSuggestionMenu) {
    return;
  }
  [...itemSuggestionMenu.querySelectorAll('.item-suggestions-option')].forEach((option, index) => {
    option.classList.toggle('is-active', index === activeItemSuggestionIndex);
  });
}

function renderItemSuggestionMenu() {
  const menu = ensureItemSuggestionMenu();
  if (!activeItemInput || activeItemInput.disabled || isFormReadOnly || activeItemSuggestions.length === 0) {
    menu.style.display = 'none';
    return;
  }

  menu.innerHTML = activeItemSuggestions
    .map(
      (name, index) =>
        `<div class="item-suggestions-option${index === activeItemSuggestionIndex ? ' is-active' : ''}" data-index="${index}">${name}</div>`
    )
    .join('');

  const rect = activeItemInput.getBoundingClientRect();
  const gap = 6;
  menu.style.display = 'block';
  menu.style.visibility = 'hidden';
  menu.style.width = `${Math.max(rect.width, 180)}px`;

  const measuredHeight = menu.offsetHeight || 0;
  const minTop = 8;
  const maxTop = Math.max(minTop, window.innerHeight - measuredHeight - 8);
  const preferredTop = rect.top - measuredHeight - gap;
  const fallbackTop = Math.min(maxTop, rect.bottom + gap);
  const top = preferredTop >= minTop ? preferredTop : fallbackTop;
  const maxLeft = Math.max(8, window.innerWidth - menu.offsetWidth - 8);
  const left = Math.min(Math.max(8, rect.left), maxLeft);

  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
  menu.style.visibility = 'visible';
}

function updateItemSuggestionMenu(inputElement) {
  if (!inputElement || inputElement.disabled || isFormReadOnly) {
    hideItemSuggestionMenu();
    return;
  }
  if (hideItemSuggestionTimer) {
    clearTimeout(hideItemSuggestionTimer);
    hideItemSuggestionTimer = null;
  }
  activeItemInput = inputElement;
  activeItemSuggestions = getFilteredItemSuggestions(inputElement.value);
  activeItemSuggestionIndex = activeItemSuggestions.length ? 0 : -1;
  renderItemSuggestionMenu();
}

function selectItemSuggestion(value) {
  if (!activeItemInput) {
    return;
  }
  activeItemInput.value = String(value || '');
  const pickedRow = activeItemInput.closest('tr');
  recalculate();
  unlockSaveOnChange();
  saveDraftToStorage();
  hideItemSuggestionMenu();
  checkRowSpelling(pickedRow);
}

function onItemInputKeydown(event) {
  if (event.key === 'Escape') {
    hideItemSuggestionMenu();
    return;
  }

  if (!activeItemInput || activeItemInput !== event.target || activeItemSuggestions.length === 0) {
    return;
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    activeItemSuggestionIndex = (activeItemSuggestionIndex + 1) % activeItemSuggestions.length;
    applyActiveItemSuggestionState();
    return;
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault();
    activeItemSuggestionIndex =
      (activeItemSuggestionIndex - 1 + activeItemSuggestions.length) % activeItemSuggestions.length;
    applyActiveItemSuggestionState();
    return;
  }

  if (event.key === 'Enter' && activeItemSuggestionIndex >= 0) {
    event.preventDefault();
    const selectedValue = activeItemSuggestions[activeItemSuggestionIndex];
    if (selectedValue) {
      selectItemSuggestion(selectedValue);
    }
  }
}

document.addEventListener('click', (event) => {
  if (!itemSuggestionMenu || itemSuggestionMenu.style.display === 'none') {
    return;
  }

  const clickTarget = event.target;
  if (clickTarget === activeItemInput || itemSuggestionMenu.contains(clickTarget)) {
    return;
  }

  hideItemSuggestionMenu();
});

window.addEventListener('resize', () => {
  if (activeItemInput) {
    renderItemSuggestionMenu();
  }
  syncMobileSelectUI(bookingSelect);
  syncMobileSelectUI(billSelect);
});

window.addEventListener(
  'scroll',
  () => {
    if (activeItemInput) {
      renderItemSuggestionMenu();
    }
  },
  true
);

/* ---------- Spelling help for item names (dictionary in item-dictionary.js) ---------- */

// Same key as the Item List page, so "Keep" on either page is remembered on both.
const SPELL_KEEP_KEY = 'sagarika_spell_keep_v1';
const keptSpellNames = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem(SPELL_KEEP_KEY) || '[]');
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
})();

function rememberKeptSpelling(name) {
  keptSpellNames.add(String(name || '').trim().toLowerCase());
  try {
    localStorage.setItem(SPELL_KEEP_KEY, JSON.stringify([...keptSpellNames]));
  } catch {
    // The choice still holds until the page reloads.
  }
}

function isItemListName(name) {
  return Object.prototype.hasOwnProperty.call(productPrices, name);
}

// Tidies spaces and capitals of a typed name. Names already in the Item List
// are left exactly as they are, so their price still matches.
function tidyItemNameInput(input) {
  const spell = window.SagarikaSpell;
  const value = String(input?.value || '');
  if (!spell || !value.trim() || isItemListName(value.trim())) {
    return false;
  }
  const tidied = spell.tidy(value);
  if (tidied === value) {
    return false;
  }
  input.value = tidied;
  return true;
}

function spellingSuggestionFor(name) {
  const value = String(name || '').trim();
  if (!value || !window.SagarikaSpell || keptSpellNames.has(value.toLowerCase())) {
    return '';
  }
  const spell = window.SagarikaSpell;
  // Suggest the tidy form too ("F.Dram" -> "F. Drum"), except for names already in the Item List.
  return spell.check(isItemListName(value) ? value : spell.tidy(value));
}

function applyRowSpelling(row, suggestion) {
  const input = row.querySelector('.item');
  input.value = suggestion;
  recalculate();
  unlockSaveOnChange();
  saveDraftToStorage();
  checkRowSpelling(row);
}

function checkRowSpelling(row) {
  const input = row?.querySelector('.item');
  const hint = row?.querySelector('.spell-hint');
  if (!input || !hint) {
    return;
  }
  const suggestion = isFormReadOnly ? '' : spellingSuggestionFor(input.value);
  // Same hint already showing: keep its buttons, so the tap that caused this check still lands.
  if (suggestion && suggestion === row.dataset.suggestion && !hint.hidden && hint.childElementCount) {
    return;
  }
  row.classList.toggle('has-spell-hint', Boolean(suggestion));
  row.dataset.suggestion = suggestion;
  hint.hidden = !suggestion;
  hint.replaceChildren();
  if (!suggestion) {
    return;
  }

  const apply = document.createElement('button');
  apply.type = 'button';
  apply.className = 'spell-apply';
  apply.textContent = suggestion;
  apply.title = 'Use this spelling';
  apply.addEventListener('click', () => applyRowSpelling(row, suggestion));

  const keep = document.createElement('button');
  keep.type = 'button';
  keep.className = 'spell-keep';
  keep.textContent = 'Keep mine';
  keep.title = 'Keep this spelling and stop suggesting';
  keep.addEventListener('click', () => {
    rememberKeptSpelling(input.value);
    checkRowSpelling(row);
  });

  // Pressing a hint button must not blur the name box first (that re-checks the row).
  [apply, keep].forEach((button) => button.addEventListener('pointerdown', (event) => event.preventDefault()));
  const mark = document.createElement('span');
  mark.className = 'spell-hint-mark';
  mark.textContent = 'Spelling mistake.';
  hint.append(mark, ' Did you mean ', apply, '?', keep);
}

function hideAllSpellingHints() {
  itemsBody.querySelectorAll('tr.has-spell-hint').forEach((row) => {
    row.classList.remove('has-spell-hint');
    row.dataset.suggestion = '';
    const hint = row.querySelector('.spell-hint');
    if (hint) {
      hint.hidden = true;
      hint.replaceChildren();
    }
  });
}

// Every item row whose name may be misspelt, with the suggested spelling.
function collectSpellingProblems() {
  const problems = [];
  itemsBody.querySelectorAll('tr').forEach((row) => {
    if (row.dataset.rowType === 'subject') {
      return;
    }
    const input = row.querySelector('.item');
    if (tidyItemNameInput(input)) {
      recalculate();
    }
    const suggestion = spellingSuggestionFor(input.value);
    if (suggestion) {
      problems.push({ row, typed: input.value.trim(), suggestion });
    }
  });
  return problems;
}

let spellingModal = null;

function ensureSpellingModal() {
  if (spellingModal) {
    return spellingModal;
  }
  spellingModal = document.createElement('div');
  spellingModal.className = 'choice-modal spell-check-modal';
  spellingModal.setAttribute('aria-hidden', 'true');
  spellingModal.innerHTML = `
    <div class="choice-dialog" role="dialog" aria-modal="true" aria-labelledby="spellCheckTitle">
      <div class="spell-check-head">
        <span class="spell-check-icon" aria-hidden="true">!</span>
        <h3 id="spellCheckTitle">Spelling mistake: needs fixing</h3>
      </div>
      <p class="spell-check-intro"></p>
      <ul class="spell-check-list"></ul>
      <div class="choice-actions">
        <button type="button" class="btn btn-primary spell-fix-all">Fix all</button>
        <button type="button" class="btn btn-secondary spell-keep-all">Keep as typed</button>
      </div>
    </div>`;
  document.body.appendChild(spellingModal);
  return spellingModal;
}

// Resolves 'fix', 'keep' or null (closed without choosing).
function askSpellingChoice(problems) {
  return new Promise((resolve) => {
    const modal = ensureSpellingModal();
    const list = modal.querySelector('.spell-check-list');
    list.replaceChildren(
      ...problems.map(({ typed, suggestion }) => {
        const li = document.createElement('li');
        const wrong = document.createElement('span');
        wrong.className = 'spell-check-wrong';
        wrong.textContent = typed;
        const right = document.createElement('strong');
        right.textContent = suggestion;
        li.append(wrong, ' → ', right);
        return li;
      })
    );
    const fixBtn = modal.querySelector('.spell-fix-all');
    const keepBtn = modal.querySelector('.spell-keep-all');
    fixBtn.textContent = problems.length > 1 ? 'Fix all' : 'Fix it';
    modal.querySelector('.spell-check-intro').textContent =
      problems.length > 1
        ? `${problems.length} item names are spelt wrong. The bill prints exactly as written, so please fix them before saving.`
        : 'This item name is spelt wrong. The bill prints exactly as written, so please fix it before saving.';

    const cleanup = (choice) => {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      fixBtn.removeEventListener('click', onFix);
      keepBtn.removeEventListener('click', onKeep);
      modal.removeEventListener('click', onBackdrop);
      resolve(choice);
    };
    const onFix = () => cleanup('fix');
    const onKeep = () => cleanup('keep');
    const onBackdrop = (event) => {
      if (event.target === modal) {
        cleanup(null);
      }
    };

    fixBtn.addEventListener('click', onFix);
    keepBtn.addEventListener('click', onKeep);
    modal.addEventListener('click', onBackdrop);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    fixBtn.focus();
  });
}

// Before saving: offer to fix any misspelt item names. Returns false if the person closed the box.
async function confirmItemSpellings() {
  const problems = collectSpellingProblems();
  if (problems.length === 0) {
    return true;
  }
  const choice = await askSpellingChoice(problems);
  if (choice === 'fix') {
    problems.forEach(({ row, suggestion }) => {
      row.querySelector('.item').value = suggestion;
    });
    recalculate();
    unlockSaveOnChange();
    saveDraftToStorage();
  } else if (choice === 'keep') {
    problems.forEach(({ typed }) => rememberKeptSpelling(typed));
  } else {
    return false;
  }
  problems.forEach(({ row }) => checkRowSpelling(row));
  return true;
}

function createRow(item = { slNo: '', item: '', quantity: '#', amount: 0 }) {
  const row = document.createElement('tr');
  row.dataset.rowType = 'item';
  const selectedItemValue = String(item.item || '').trim();
  const quantityValue = item.quantity === undefined || item.quantity === null || item.quantity === '' ? '#' : item.quantity;
  const manualMode = isManualQuantity(quantityValue);
  // A row from a saved bill keeps the price per piece it was billed at.
  if (Number.isFinite(item.lockedUnitPrice) && selectedItemValue) {
    row.dataset.lockedPrice = String(item.lockedUnitPrice);
    row.dataset.lockedItem = selectedItemValue;
  }

  row.innerHTML = `
    <td><input type="number" class="slNo" min="1" value="${escapeHtml(item.slNo)}" readonly tabindex="-1" title="Numbered automatically. Drag the ⇅ handle to move this row." /></td>
    <td>
      <input type="text" class="item" placeholder="Type item name" value="${escapeHtml(selectedItemValue)}" autocomplete="off" autocapitalize="sentences" spellcheck="true" required />
      <div class="spell-hint" hidden></div>
    </td>
    <td><input type="text" class="quantity" value="${escapeHtml(quantityValue)}" placeholder="#" required /></td>
    <td><input type="number" class="amount" min="0" step="0.01" value="${escapeHtml(Number(item.amount || 0).toFixed(2))}" ${manualMode ? '' : 'readonly'} /></td>
    <td>
      <div class="row-actions">
        <button type="button" class="btn row-drag-handle" aria-label="Drag to move this row" title="Drag to move this row">⇅</button>
        <button type="button" class="btn btn-danger remove-btn" aria-label="Remove item row" title="Remove item row">X</button>
      </div>
    </td>
  `;

  row.querySelector('.row-drag-handle').addEventListener('pointerdown', (event) => startRowDrag(event, row));

  row.querySelector('.remove-btn').addEventListener('click', () => {
    row.remove();
    unlockSaveOnChange();
    recalculate();
    renumberRows();
    saveDraftToStorage();
    if (activeItemInput && !document.body.contains(activeItemInput)) {
      hideItemSuggestionMenu();
    }
  });

  const itemInput = row.querySelector('.item');
  itemInput.addEventListener('focus', () => updateItemSuggestionMenu(itemInput));
  itemInput.addEventListener('input', () => {
    recalculate();
    updateItemSuggestionMenu(itemInput);
  });
  itemInput.addEventListener('keydown', onItemInputKeydown);
  itemInput.addEventListener('blur', queueHideItemSuggestionMenu);
  itemInput.addEventListener('change', () => {
    if (tidyItemNameInput(itemInput)) {
      recalculate();
      saveDraftToStorage();
    }
    checkRowSpelling(row);
  });
  row.querySelector('.quantity').addEventListener('focus', (event) => {
    if (event.target.value.trim() === '#') {
      event.target.value = '';
    }
  });
  row.querySelector('.quantity').addEventListener('blur', (event) => {
    if (!event.target.value.trim()) {
      event.target.value = '#';
      recalculate();
    }
  });
  row.querySelector('.quantity').addEventListener('input', recalculate);
  row.querySelector('.amount').addEventListener('focus', (event) => {
    if (event.target.readOnly) {
      return;
    }

    const amountValue = Number(event.target.value || 0);
    if (amountValue === 0) {
      event.target.value = '';
    }
  });
  row.querySelector('.amount').addEventListener('blur', (event) => {
    if (event.target.readOnly) {
      return;
    }

    if (!event.target.value.trim()) {
      event.target.value = '0.00';
      recalculate();
    }
  });
  row.querySelector('.amount').addEventListener('input', recalculate);
  row.querySelector('.slNo').addEventListener('input', recalculate);

  return row;
}

function moveRowByOffset(row, offset) {
  if (!row || !row.parentElement || !offset) {
    return;
  }

  const sibling = offset < 0 ? row.previousElementSibling : row.nextElementSibling;
  if (!sibling) {
    return;
  }

  if (offset < 0) {
    row.parentElement.insertBefore(row, sibling);
  } else {
    row.parentElement.insertBefore(sibling, row);
  }

  unlockSaveOnChange();
  recalculate();
  renumberRows();
  saveDraftToStorage();
}

// Rows (items and subjects) move by holding the drag handle and sliding up or down.
// Pointer events work the same with a mouse and on a phone's touch screen. The row
// "floats" while it moves, and the serial numbers follow its new place at once.
function startRowDrag(event, row) {
  if (isFormReadOnly || (event.pointerType === 'mouse' && event.button !== 0)) {
    return;
  }
  event.preventDefault();
  const pointerId = event.pointerId;
  row.classList.add('is-floating');
  document.body.classList.add('row-drag-active');

  let lastY = event.clientY;
  let scrollTimer = null;

  const placeRowAt = (y) => {
    const others = [...itemsBody.children].filter((other) => other !== row);
    const before = others.find((other) => {
      const rect = other.getBoundingClientRect();
      return y < rect.top + rect.height / 2;
    });
    if (before) {
      if (row.nextElementSibling !== before) itemsBody.insertBefore(row, before);
    } else if (itemsBody.lastElementChild !== row) {
      itemsBody.appendChild(row);
    }
    renumberRows();
  };

  // While the finger or mouse rests near the top or bottom of the screen, keep
  // scrolling (a finger held still sends no move events) and keep placing the row.
  const scrollStep = () => {
    const edge = 90;
    let delta = 0;
    if (lastY < edge) delta = -12;
    else if (lastY > window.innerHeight - edge) delta = 12;
    if (delta) {
      window.scrollBy(0, delta);
      placeRowAt(lastY);
    }
  };

  // Listen on the whole page: moving the row in the table makes the browser drop
  // any capture on the handle, so handle-only listeners would miss the release.
  const onMove = (moveEvent) => {
    if (moveEvent.pointerId !== pointerId) return;
    moveEvent.preventDefault();
    lastY = moveEvent.clientY;
    placeRowAt(lastY);
  };

  const onEnd = (endEvent) => {
    if (endEvent.pointerId !== pointerId) return;
    clearInterval(scrollTimer);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onEnd);
    window.removeEventListener('pointercancel', onEnd);
    row.classList.remove('is-floating');
    document.body.classList.remove('row-drag-active');
    unlockSaveOnChange();
    recalculate();
    renumberRows();
    saveDraftToStorage();
  };

  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onEnd);
  window.addEventListener('pointercancel', onEnd);
  scrollTimer = setInterval(scrollStep, 16);
}

function createSubjectRow(value = '') {
  const row = document.createElement('tr');
  row.className = 'subject-row';
  row.dataset.rowType = 'subject';
  row.innerHTML = `
    <td class="subject-row-handle-cell">
      <button type="button" class="btn drag-handle-btn row-drag-handle" aria-label="Drag to move this row" title="Drag to move this row">✋</button>
    </td>
    <td colspan="3">
      <input type="text" class="subject-row-input" placeholder="Write subject or any content" value="${escapeHtml(value)}" />
    </td>
    <td>
      <div class="subject-row-actions">
        <button type="button" class="btn btn-danger remove-btn" aria-label="Remove subject row" title="Remove subject row">X</button>
      </div>
    </td>
  `;

  row.querySelector('.row-drag-handle').addEventListener('pointerdown', (event) => startRowDrag(event, row));

  row.querySelector('.remove-btn').addEventListener('click', () => {
    row.remove();
    unlockSaveOnChange();
    recalculate();
    renumberRows();
    saveDraftToStorage();
  });

  return row;
}

function renderItemSuggestions() {
  if (billItemOptions) {
    billItemOptions.innerHTML = storeItems.map((name) => `<option value="${name}"></option>`).join('');
  }

  if (activeItemInput) {
    updateItemSuggestionMenu(activeItemInput);
  }
}

function mergeItemUpdatesIntoStore(entries) {
  let changed = false;

  (Array.isArray(entries) ? entries : []).forEach((entry) => {
    const itemName = String(entry?.item || '').trim();
    if (!itemName) {
      return;
    }

    const nextPrice = Number(entry?.price || 0);
    productPrices[itemName] = nextPrice;
    if (!storeItems.includes(itemName)) {
      storeItems.push(itemName);
    }
    changed = true;
  });

  if (changed) {
    window.SagarikaSpell?.learnNames(storeItems);
    storeItems.sort((left, right) => left.localeCompare(right));
    renderItemSuggestions();
  }
}

function buildItemPriceUpdateMessage(result) {
  const addedItems = Array.isArray(result?.addedItems) ? result.addedItems : [];
  const updatedItems = Array.isArray(result?.updatedItems) ? result.updatedItems : [];
  const parts = [];

  if (addedItems.length > 0) {
    const addedLabel = addedItems
      .map((entry) => `${String(entry?.item || '').trim()} (${Number(entry?.price || 0).toFixed(2)})`)
      .filter(Boolean)
      .join(', ');
    if (addedLabel) {
      parts.push(addedItems.length > 1 ? `New items added to Item List: ${addedLabel}.` : `New item added to Item List: ${addedLabel}.`);
    }
  }

  if (updatedItems.length > 0) {
    const updatedLabel = updatedItems
      .map((entry) => `${String(entry?.item || '').trim()} (${Number(entry?.price || 0).toFixed(2)})`)
      .filter(Boolean)
      .join(', ');
    if (updatedLabel) {
      parts.push(updatedItems.length > 1 ? `Item prices updated: ${updatedLabel}.` : `Item price updated: ${updatedLabel}.`);
    }
  }

  return parts.join(' ');
}

function renumberRows() {
  const rows = [...itemsBody.querySelectorAll('tr')].filter((row) => row.dataset.rowType !== 'subject');
  rows.forEach((row, index) => {
    const slNo = row.querySelector('.slNo');
    if (slNo) {
      slNo.value = index + 1;
    }
  });
}

function recalculate() {
  const rows = [...itemsBody.querySelectorAll('tr')].filter((row) => row.dataset.rowType !== 'subject');
  let total = 0;

  rows.forEach((row) => {
    const selectedItem = row.querySelector('.item').value;
    const quantityRaw = row.querySelector('.quantity').value;
    const quantity = toNumericQuantity(quantityRaw);
    const lockedPrice = getRowLockedPrice(row);
    const unitPrice = lockedPrice ?? Number(productPrices[selectedItem] || 0);
    const amountInput = row.querySelector('.amount');

    let amount = Number(amountInput.value || 0);
    if (isManualQuantity(quantityRaw)) {
      amountInput.readOnly = isFormReadOnly;
      amount = Number(amountInput.value || 0);
    } else {
      amountInput.readOnly = true;
      amount = Number.isFinite(quantity) ? quantity * unitPrice : 0;
      amountInput.value = amount.toFixed(2);
    }

    if (!Number.isFinite(amount)) {
      amount = 0;
      amountInput.value = '0.00';
    }
    total += amount;
  });

  const gstPercent = Number(gstInput.value || 0);
  const discountAmount = getDiscountAmount();

  const gstAmount = (total * gstPercent) / 100;
  const amountPayable = total + gstAmount - discountAmount;

  totalInput.value = total.toFixed(2);
  amountPayableInput.value = amountPayable.toFixed(2);
  if (discountField) {
    // No GST page: the discount box only appears for an old bill that has a discount.
    discountField.hidden = !(discountAmount > 0);
  }
}

// Price per piece saved with an old bill, while the row still has that item name.
// Old bills never change when the Item List price changes later.
function getRowLockedPrice(row) {
  if (row.dataset.lockedPrice === undefined || row.querySelector('.item').value.trim() !== row.dataset.lockedItem) {
    return null;
  }
  const price = Number(row.dataset.lockedPrice);
  return Number.isFinite(price) ? price : null;
}

function getItems() {
  return [...itemsBody.querySelectorAll('tr')].map((row) => {
    if (row.dataset.rowType === 'subject') {
      return {
        rowType: 'subject',
        subject: String(row.querySelector('.subject-row-input')?.value || '').trim()
      };
    }

    return {
      rowType: 'item',
      slNo: Number(row.querySelector('.slNo').value),
      item: row.querySelector('.item').value.trim(),
      quantity: String(row.querySelector('.quantity').value || '').trim(),
      amount: Number(row.querySelector('.amount').value),
      ...(getRowLockedPrice(row) !== null ? { lockedUnitPrice: getRowLockedPrice(row) } : {})
    };
  });
}

function isCompletelyBlankBillItem(item) {
  if (String(item?.rowType || 'item') === 'subject') {
    return !String(item?.subject || '').trim();
  }
  const itemName = String(item?.item || '').trim();
  const quantityRaw = String(item?.quantity || '').trim();
  const amount = Number(item?.amount || 0);
  return !itemName && (!quantityRaw || quantityRaw === '#') && amount <= 0;
}

function addDefaultRow() {
  const itemRowCount = [...itemsBody.querySelectorAll('tr')].filter((row) => row.dataset.rowType !== 'subject').length;
  itemsBody.appendChild(createRow({ slNo: itemRowCount + 1, item: '', quantity: '#', amount: 0 }));
  renumberRows();
}

function saveDraftToStorage() {
  try {
    const draft = {
      billDate: billDateInput.value || '',
      eventDay: eventDayInput?.value || '',
      customerName: customerNameInput.value || '',
      customerDetail: customerDetailInput?.value || '',
      event: billEventInput?.value || '',
      phoneNumber: phoneNumberInput.value || '',
      gstNo: gstNoInput.value || '',
      eWay: eWayInput.value || '',
      address: addressInput.value || '',
      billNote: billNoteInput.value || '',
      gst: gstInput.value || '0',
      discountAmount: discountInput.value || '0',
      items: getItems(),
      currentBillId: currentBillId || ''
    };
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage failures.
  }
}

function clearDraftFromStorage() {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

function setFormReadOnly(readOnly) {
  isFormReadOnly = readOnly;
  if (readOnly) {
    hideItemSuggestionMenu();
    hideAllSpellingHints();
  }

  if (billNumberInput) {
    billNumberInput.readOnly = readOnly || !isManualBillNumberAllowed();
  }
  billDateInput.disabled = readOnly;
  if (eventDayInput) {
    eventDayInput.disabled = readOnly;
  }
  customerNameInput.readOnly = readOnly;
  if (customerDetailInput) {
    customerDetailInput.readOnly = readOnly;
  }
  if (billEventInput) {
    billEventInput.readOnly = readOnly;
  }
  phoneNumberInput.readOnly = readOnly;
  gstNoInput.readOnly = readOnly;
  eWayInput.readOnly = readOnly;
  addressInput.readOnly = readOnly;
  billNoteInput.readOnly = readOnly;
  gstInput.disabled = readOnly;
  discountInput.disabled = readOnly;
  if (subjectBtn) {
    subjectBtn.disabled = readOnly;
  }
  addItemBtn.disabled = readOnly;
  saveBillBtn.disabled = readOnly || isSaving || isSaveLocked;
  printBillBtn.disabled = isSaving;

  if (readOnly) {
    saveBillBtn.textContent = 'Read Only';
  } else if (isSaveLocked) {
    saveBillBtn.textContent = 'Saved';
  } else if (!isSaving) {
    saveBillBtn.textContent = 'SAVE';
  }

  const rows = itemsBody.querySelectorAll('tr');
  rows.forEach((row) => {
    if (row.dataset.rowType === 'subject') {
      const subjectInput = row.querySelector('.subject-row-input');
      if (subjectInput) {
        subjectInput.readOnly = readOnly;
      }
      row.querySelector('.remove-btn').disabled = readOnly;
      row.querySelector('.row-drag-handle').disabled = readOnly;
      return;
    }

    row.querySelector('.row-drag-handle').disabled = readOnly;
    row.querySelector('.item').disabled = readOnly;
    row.querySelector('.quantity').readOnly = readOnly;
    row.querySelector('.amount').readOnly = readOnly || !isManualQuantity(row.querySelector('.quantity').value);
    row.querySelector('.remove-btn').disabled = readOnly;
  });

  editBillBtn.disabled = !readOnly;
}

function hideBillSelector() {
  if (!billSelect) {
    return;
  }
  billSelect.dataset.selectorVisible = '0';
  billSelect.style.display = 'none';
  billSelect.innerHTML = '';
  hideMobileSelectUI(billSelect);
}

function formatBillDateForSelector(value) {
  const normalized = normalizeBillDateForInput(value);
  if (!normalized || !/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return normalized;
  }
  const [yyyy, mm, dd] = normalized.split('-');
  return `${dd}/${mm}/${String(yyyy).slice(-2)}`;
}

function showBillSelector(bills) {
  if (!billSelect) {
    return;
  }

  billSelect.innerHTML = bills
    .map((bill, index) => {
      const billId = String(bill.billId || `Bill ${index + 1}`);
      const billDate = formatBillDateForSelector(bill.billDate);
      const customerName = String(bill.customerName || '').trim();
      const suffix = [billDate, customerName].filter(Boolean).join(' | ');
      const label = suffix ? `${billId} | ${suffix}` : billId;
      return `<option value="${index}">${escapeHtml(label)}</option>`;
    })
    .join('');

  billSelect.dataset.selectorVisible = '1';
  billSelect.style.display = 'block';
  syncMobileSelectUI(billSelect);
}

// Price per piece a saved row was billed at (rows with a typed # amount need none).
function savedUnitPrice(entry) {
  if (entry.isManualAmount || isManualQuantity(String(entry.quantity ?? ''))) {
    return undefined;
  }
  const quantity = Number(entry.quantity);
  const amount = Number(entry.amount || 0);
  if (Number.isFinite(quantity) && quantity > 0 && Number.isFinite(amount)) {
    return amount / quantity;
  }
  const unitPrice = Number(entry.unitPrice);
  return Number.isFinite(unitPrice) ? unitPrice : undefined;
}

function populateBillForm(bill) {
  currentBillId = String(bill.billId || '');
  renderBillNumber();
  billDateInput.value = normalizeBillDateForInput(bill.billDate);
  if (eventDayInput) {
    eventDayInput.value = bill.eventDay ? normalizeBillDateForInput(bill.eventDay) : '';
  }
  customerNameInput.value = bill.customerName || '';
  if (customerDetailInput) {
    customerDetailInput.value = String(bill.customerDetail || '');
  }
  if (billEventInput) {
    billEventInput.value = String(bill.event || '');
  }
  phoneNumberInput.value = onlyDigits(bill.phoneNumber || '').slice(0, 10);
  gstNoInput.value = String(bill.gstNo || '');
  eWayInput.value = String(bill.eWay || '');
  addressInput.value = String(bill.address || '');
  billNoteInput.value = String(bill.note || '');
  gstInput.value = Number(bill.gst || 0);
  // Older bills stored a percentage; the server sends the rupee amount for every bill.
  const loadedDiscountAmount = bill.discountAmount !== undefined && bill.discountAmount !== ''
    ? Number(bill.discountAmount || 0)
    : (Number(bill.total || 0) * Number(bill.discount || 0)) / 100;
  discountInput.value = Math.round(loadedDiscountAmount * 100) / 100;

  itemsBody.innerHTML = '';
  const rows = Array.isArray(bill.items) ? [...bill.items] : [];
  rows.sort((a, b) => Number(a.slNo || 0) - Number(b.slNo || 0));

  if (rows.length > 0) {
    rows.forEach((entry, index) => {
      if (String(entry.rowType || 'item') === 'subject') {
        itemsBody.appendChild(createSubjectRow(String(entry.subject || '')));
      } else {
        itemsBody.appendChild(
          createRow({
            slNo: Number(entry.slNo || index + 1),
            item: String(entry.item || ''),
            quantity: formatQuantityForSavedRow(entry.quantity, entry.isManualAmount),
            amount: Number(entry.amount || 0),
            lockedUnitPrice: savedUnitPrice(entry)
          })
        );
      }
    });
  }

  recalculate();
  isSaveLocked = false;
  setFormReadOnly(true);
  markCurrentBillAsLoadedBase();
  requireExistingBillPrintChoice = true;
  saveDraftToStorage();
}

function lockSaveAfterSuccess() {
  isSaveLocked = true;
  saveBillBtn.disabled = true;
  saveBillBtn.textContent = 'Saved';
}

// Totals on the printed bill carry the rupee symbol.
function formatRupees(value) {
  return `₹ ${formatMoney(value)}`;
}

function formatMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return '0.00';
  }
  return n.toFixed(2);
}

function formatDateForPrint(isoDate) {
  const raw = String(isoDate || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [yyyy, mm, dd] = raw.split('-');
    return `${dd}/${mm}/${String(yyyy).slice(-2)}`;
  }
  const d = new Date(raw || new Date().toISOString().slice(0, 10));
  if (Number.isNaN(d.getTime())) {
    return isoDate || '';
  }
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

function numberToWordsBelow1000(num) {
  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (num === 0) return '';
  if (num < 20) return ones[num];
  if (num < 100) return `${tens[Math.floor(num / 10)]}${num % 10 ? ` ${ones[num % 10]}` : ''}`;

  const hundred = Math.floor(num / 100);
  const rem = num % 100;
  return `${ones[hundred]} Hundred${rem ? ` ${numberToWordsBelow1000(rem)}` : ''}`;
}

function numberToWordsIndian(value) {
  const safe = Number(value);
  if (!Number.isFinite(safe)) {
    return 'Zero Only';
  }

  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);

  if (rupees === 0 && paise === 0) {
    return 'Zero Only';
  }

  let n = rupees;
  const parts = [];

  const crore = Math.floor(n / 10000000);
  if (crore) {
    parts.push(`${numberToWordsBelow1000(crore)} Crore`);
    n %= 10000000;
  }

  const lakh = Math.floor(n / 100000);
  if (lakh) {
    parts.push(`${numberToWordsBelow1000(lakh)} Lakh`);
    n %= 100000;
  }

  const thousand = Math.floor(n / 1000);
  if (thousand) {
    parts.push(`${numberToWordsBelow1000(thousand)} Thousand`);
    n %= 1000;
  }

  if (n) {
    parts.push(numberToWordsBelow1000(n));
  }

  const rupeesWords = parts.join(' ').trim() || 'Zero';
  if (paise > 0) {
    return `${rupeesWords} and ${numberToWordsBelow1000(paise)} Paise Only`;
  }
  return `${rupeesWords} Only`;
}

function buildPrintRows() {
  let nextItemSlNo = 1;
  const rows = [...itemsBody.querySelectorAll('tr')].map((row) => {
    if (row.dataset.rowType === 'subject') {
      return {
        rowType: 'subject',
        subject: String(row.querySelector('.subject-row-input')?.value || '').trim()
      };
    }

    const item = row.querySelector('.item').value || '';
    const quantityRaw = String(row.querySelector('.quantity').value || '').trim();
    const quantity = toNumericQuantity(quantityRaw);
    const amount = Number(row.querySelector('.amount').value || 0);
    // Without a real quantity (e.g. only "#"), there is no rate to print: leave it blank
    // instead of showing the Item List price, which may not match the typed amount.
    const unitPrice = Number.isFinite(quantity) && quantity > 0 ? amount / quantity : null;
    return {
      rowType: 'item',
      slNo: nextItemSlNo++,
      item,
      quantityLabel: isManualQuantity(quantityRaw) ? getManualQuantityLabel(quantityRaw) : quantityRaw,
      unitPrice,
      amount
    };
  });

  return rows.filter((row) => (row.rowType === 'subject' ? row.subject : row.item));
}

function sanitizeFilenamePart(value, fallback) {
  const cleaned = String(value || '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

function getEventNameForFilename() {
  const note = String(billNoteInput.value || '');
  const match = note.match(/(?:^|\n)\s*Event:\s*(.+)\s*(?:\n|$)/i);
  if (match && match[1]) {
    return match[1].trim();
  }
  return '';
}

function buildPrintFileName() {
  const customer = sanitizeFilenamePart(customerNameInput.value, 'Customer');
  const phone = sanitizeFilenamePart(onlyDigits(phoneNumberInput.value).slice(0, 10), 'Phone');
  const eventName = sanitizeFilenamePart(getEventNameForFilename(), 'Event');
  return `${customer}_${phone}_${eventName}`;
}

function printWithSuggestedFileName() {
  const originalTitle = document.title;
  document.title = buildPrintFileName();

  const restoreTitle = () => {
    document.title = originalTitle;
  };

  window.addEventListener('afterprint', restoreTitle, { once: true });
  window.print();

  // Fallback for browsers that don't fire afterprint reliably.
  setTimeout(restoreTitle, 1500);
}

function renderPrintTemplate() {
  const rows = buildPrintRows();
  const activeBillTo = getActiveBillTo();
  const total = rows.reduce((sum, row) => sum + (row.rowType === 'subject' ? 0 : Number(row.amount || 0)), 0);
  const gstPercent = Number(gstInput.value || 0);
  const discountAmount = getDiscountAmount();
  const sgstRate = gstPercent / 2;
  const cgstRate = gstPercent / 2;
  const sgstAmt = (total * sgstRate) / 100;
  const cgstAmt = (total * cgstRate) / 100;
  const grandTotal = total + sgstAmt + cgstAmt - discountAmount;

  const billNoRaw = String(currentBillId || '').trim();
  const legacyBillNoMatch = billNoRaw.match(/^SAG(\d{4})\d{4}$/);
  ptBillNo.textContent = legacyBillNoMatch ? legacyBillNoMatch[1] : billNoRaw || '0001';
  if (ptEWay) {
    ptEWay.textContent = eWayInput.value.trim() || '........................................................';
  }
  ptDate.textContent = formatDateForPrint(billDateInput.value);
  // No GST print: "Bill Date" and "Event Date" in place of E-Way.
  if (ptEventDate) {
    ptEventDate.textContent = eventDayInput?.value ? formatDateForPrint(eventDayInput.value) : '............';
  }
  ptCustomer.textContent = customerNameInput.value || 'Walk-in Customer';
  if (ptCustomerDetail) {
    ptCustomerDetail.textContent = String(customerDetailInput?.value || '').trim() || '-';
  }
  if (ptEvent) {
    ptEvent.textContent = String(billEventInput?.value || '').trim() || '-';
  }
  ptPhone.textContent = phoneNumberInput.value || '-';
  if (ptHeaderGstin) {
    ptHeaderGstin.textContent = activeBillTo === 'PAKSHIKERE' ? '29AFVFS9308D1ZC' : '29AJQPR8127A1ZV.';
  }
  if (ptHeaderPhones) {
    ptHeaderPhones.textContent =
      activeBillTo === 'PAKSHIKERE' ? '9481922005 9880837710' : '9916279036 , 9483399099';
  }
  if (ptHeaderAddress) {
    ptHeaderAddress.textContent =
      activeBillTo === 'PAKSHIKERE'
        ? 'Door No-3-78(3) Sagarika Commercial Complex, Main Road, Pakshikere, Mangalore, DK-574146'
        : 'Subhash Nagara, Soraba Road, Chandramavina Koppalu, Railway Cross, Sagara -577401, Shimoga Dist.';
  }
  if (ptHeaderBrand) {
    // Pakshikere No-GST bills are issued as Sagarika Arrangers and Caterers.
    // "SAGARIKA" keeps the full heading size; the rest of the name is 75%.
    if (activeBillTo === 'PAKSHIKERE' && CURRENT_BILL_MODE === 'no-gst') {
      const rest = document.createElement('span');
      rest.style.fontSize = '0.75em';
      rest.textContent = 'ARRANGERS AND CATERERS';
      ptHeaderBrand.textContent = 'SAGARIKA ';
      ptHeaderBrand.appendChild(rest);
    } else if (activeBillTo === 'PAKSHIKERE') {
      ptHeaderBrand.textContent = 'SAGARIKA ENTERPRISES';
    } else {
      ptHeaderBrand.textContent = 'SAGARIKA SHAMIYANA & DECORATORS';
    }
  }
  if (CURRENT_BILL_MODE === 'no-gst') {
    if (ptBankTitle) ptBankTitle.textContent = '';
    if (ptBankLine1) ptBankLine1.textContent = '';
    if (ptBankLine2) ptBankLine2.textContent = '';
    if (ptBankLine3) ptBankLine3.textContent = '';
    if (ptBankLine4) ptBankLine4.textContent = '';
    if (ptBankLine5) ptBankLine5.textContent = '';
    if (ptSignLine1) ptSignLine1.textContent = '';
    if (ptSignLine2) ptSignLine2.textContent = '';
  } else if (activeBillTo === 'PAKSHIKERE') {
    if (ptBankTitle) ptBankTitle.textContent = 'Bank Details:';
    if (ptBankLine1) ptBankLine1.textContent = 'A/c Type: Current Account';
    if (ptBankLine2) ptBankLine2.textContent = 'Branch: Kinnigoli';
    if (ptBankLine3) ptBankLine3.textContent = 'A/C Name: SAGARIKA ENTERPRISES';
    if (ptBankLine4) ptBankLine4.textContent = 'A/c No.: 37570200001493';
    if (ptBankLine5) ptBankLine5.textContent = 'IFSC Code: BARB0KINNIG (Fifth Digit Zero)';
    if (ptSignLine1) ptSignLine1.textContent = 'Signature';
    if (ptSignLine2) ptSignLine2.textContent = 'SAGARIKA ENTERPRISES';
  } else {
    if (ptBankTitle) ptBankTitle.textContent = 'Bank Details :';
    if (ptBankLine1) ptBankLine1.textContent = 'Account Name : SAGARIKA SHAMIYANA & DECORATERS';
    if (ptBankLine2) ptBankLine2.textContent = 'A/c No : 7122000100106701 ,';
    if (ptBankLine3) ptBankLine3.textContent = 'IFSC Code : KARB0000712';
    if (ptBankLine4) ptBankLine4.textContent = 'BANK : Karnataka Bank,';
    if (ptBankLine5) ptBankLine5.textContent = 'BRANCH : sagara , karnataka.';
    if (ptSignLine1) ptSignLine1.textContent = 'Girish R';
    if (ptSignLine2) ptSignLine2.textContent = 'AUTHORISED SIGNATORY';
  }
  ptCustomerGstNo.textContent = CURRENT_BILL_MODE === 'no-gst' ? '' : gstNoInput.value.trim() || '-';

  // A No GST bill is a plain "BILL": no GSTIN, no customer GST No, no CGST/SGST lines.
  const isNoGstBill = CURRENT_BILL_MODE === 'no-gst';
  const printTitleStrip = document.querySelector('#printTemplate .invoice-title-strip');
  if (printTitleStrip) printTitleStrip.textContent = isNoGstBill ? 'BILL' : 'TAX INVOICE';
  // visibility (not display) keeps the mobile numbers on the right side of the header.
  if (ptHeaderGstin?.parentElement) ptHeaderGstin.parentElement.style.visibility = isNoGstBill ? 'hidden' : '';
  const customerGstCell = ptCustomerGstNo.closest('.line-cell');
  if (customerGstCell) customerGstCell.style.display = isNoGstBill ? 'none' : '';
  [ptCgstRate, ptSgstRate].forEach((el) => {
    const line = el?.closest('.total-line');
    if (line) line.style.display = isNoGstBill ? 'none' : '';
  });
  // With the GST lines gone the totals box has 3 lines, not 5: drop the empty rows,
  // and let the (empty) bank-details side shrink to the height of the totals.
  // No GST bills have no discount line (only an old bill that had a discount still shows it).
  const showDiscountLine = !isNoGstBill || discountAmount > 0;
  const discountLine = ptDiscount?.closest('.total-line');
  if (discountLine) discountLine.style.display = showDiscountLine ? '' : 'none';
  // Without a discount the Grand Total equals the Total Net Amount, so a No GST bill
  // shows only TOTAL NET AMOUNT, in the Grand Total's colour.
  const netOnly = isNoGstBill && !showDiscountLine;
  const grandLine = ptGrandTotal?.closest('.total-line');
  if (grandLine) grandLine.style.display = netOnly ? 'none' : '';
  ptNetTotal?.closest('.total-line')?.classList.toggle('grand-line', netOnly);
  const printTotalsBox = document.querySelector('#printTemplate .bottom-right');
  if (printTotalsBox) {
    printTotalsBox.style.gridTemplateRows = isNoGstBill ? `repeat(${netOnly ? 1 : 3}, auto)` : '';
  }
  const printBankBox = document.querySelector('#printTemplate .bottom-left');
  if (printBankBox) printBankBox.style.minHeight = isNoGstBill ? '0' : '';
  ptAddress.textContent = addressInput.value || '-';
  ptRows.innerHTML = '';

  const rowsToRender = Math.max(1, rows.length);
  for (let i = 0; i < rowsToRender; i += 1) {
    const row = rows[i];
    const tr = document.createElement('tr');
    if (row?.rowType === 'subject') {
      tr.className = 'print-subject-row';
      const slNoCell = document.createElement('td');
      slNoCell.className = 'print-subject-slno';
      slNoCell.textContent = '';
      tr.appendChild(slNoCell);

      const subjectCell = document.createElement('td');
      subjectCell.colSpan = isNoGstBill ? 3 : 4;
      subjectCell.className = 'print-subject-box';
      subjectCell.textContent = row.subject || '';
      tr.appendChild(subjectCell);

      ptRows.appendChild(tr);
      continue;
    }
    const values = [
      row ? row.slNo : '',
      row ? row.item : '',
      row ? row.quantityLabel : '',
      // No GST print has no Rate column.
      ...(isNoGstBill ? [] : [row && row.unitPrice !== null ? formatMoney(row.unitPrice) : '']),
      row ? formatMoney(row.amount) : ''
    ];
    values.forEach((value) => {
      const td = document.createElement('td');
      td.textContent = String(value ?? '');
      tr.appendChild(td);
    });
    ptRows.appendChild(tr);
  }

  ptNetTotal.textContent = formatRupees(total);
  ptSgstRate.textContent = sgstRate.toFixed(2);
  ptSgstAmt.textContent = formatRupees(sgstAmt);
  ptCgstRate.textContent = cgstRate.toFixed(2);
  ptCgstAmt.textContent = formatRupees(cgstAmt);
  ptDiscount.textContent = formatRupees(discountAmount);
  ptGrandTotal.textContent = formatRupees(grandTotal);
  ptAmountWords.textContent = `Rupees ${numberToWordsIndian(grandTotal)}`;

  const rawNoteText = billNoteInput.value.trim();
  const noteText = rawNoteText.replace(/^note\s*[:\-]\s*/i, '');
  ptNote.textContent = noteText;
  ptNoteLine.style.display = noteText ? 'block' : 'none';
}

function setSavingState(saving, label = 'Saving...') {
  isSaving = saving;
  printBillBtn.disabled = saving;

  if (saving) {
    saveBillBtn.disabled = true;
    saveBillBtn.textContent = label;
    return;
  }

  if (isFormReadOnly) {
    saveBillBtn.disabled = true;
    saveBillBtn.textContent = 'Read Only';
    return;
  }

  if (isSaveLocked) {
    saveBillBtn.disabled = true;
    saveBillBtn.textContent = 'Saved';
    return;
  }

  saveBillBtn.disabled = false;
  saveBillBtn.textContent = 'SAVE';
}

function validateBillAndGetPayload() {
  if (isFormReadOnly) {
    setStatusMessage('Bill is read-only. Click Edit to modify and save.');
    return null;
  }

  if (isSaveLocked) {
    setStatusMessage('Data already saved. Change any field to save again.');
    return null;
  }

  const rows = getItems().filter((item) => !isCompletelyBlankBillItem(item));
  const items = rows.filter((item) => item.rowType !== 'subject');
  if (items.length === 0) {
    setStatusMessage('Please add at least one item.');
    return null;
  }

  const phoneNumber = onlyDigits(phoneNumberInput.value).slice(0, 10);
  if (phoneNumber.length !== 10) {
    setStatusMessage('Enter a valid 10-digit phone number.');
    return null;
  }

  const hasInvalid = items.some((item) => {
    if (!item.item) {
      return true;
    }

    const numericQty = toNumericQuantity(item.quantity);
    const amount = Number(item.amount);

    if (isManualQuantity(item.quantity)) {
      const manualQuantityText = getManualQuantityLabel(item.quantity);
      if (manualQuantityText !== '--' && (!Number.isFinite(numericQty) || numericQty <= 0)) {
        return true;
      }
      return !Number.isFinite(amount) || amount <= 0;
    }

    return !Number.isFinite(numericQty) || numericQty <= 0 || !Number.isFinite(amount);
  });

  if (hasInvalid) {
    setStatusMessage('Enter an item name. Use quantity above 0, or use manual quantity like #1.2 with a manual amount above 0. Plain # will print as --.');
    return null;
  }

  const gstPercent = Number(gstInput.value || 0);
  const discountAmount = Number(discountInput.value || 0);
  if (!Number.isFinite(gstPercent) || gstPercent < 0 || gstPercent > 100) {
    setStatusMessage('GST must be between 0 and 100.');
    return null;
  }
  if (!Number.isFinite(discountAmount) || discountAmount < 0) {
    setStatusMessage('Discount amount cannot be negative.');
    return null;
  }
  const itemsTotal = rows.reduce((sum, item) => sum + (item.rowType === 'subject' ? 0 : Number(item.amount || 0)), 0);
  const billTotalWithGst = itemsTotal + (itemsTotal * gstPercent) / 100;
  if (Math.round(discountAmount * 100) > Math.round(billTotalWithGst * 100)) {
    setStatusMessage('Discount amount cannot be more than the bill total.');
    return null;
  }

  return {
    billId: isManualBillNumberAllowed() ? String(billNumberInput?.value || '').trim() : '',
    billDate: billDateInput.value,
    eventDay: eventDayInput?.value || '',
    billMode: CURRENT_BILL_MODE,
    customerName: customerNameInput.value.trim() || 'Walk-in Customer',
    customerDetail: String(customerDetailInput?.value || '').trim(),
    event: String(billEventInput?.value || '').trim(),
    phoneNumber,
    gstNo: gstNoInput.value.trim(),
    eWay: eWayInput.value.trim(),
    address: addressInput.value.trim(),
    note: billNoteInput.value.trim(),
    items: rows.map((item) => {
      if (item.rowType === 'subject') {
        return {
          rowType: 'subject',
          subject: String(item.subject || '').trim()
        };
      }

      if (isManualQuantity(item.quantity)) {
        const manualAmount = Number(item.amount || 0);
        const manualQuantityLabel = getManualQuantityLabel(item.quantity);
        return {
          ...item,
          quantity: manualQuantityLabel === '--' ? '#' : manualQuantityLabel,
          amount: manualAmount,
          isManualAmount: true
        };
      }

      return {
        ...item,
        quantity: toNumericQuantity(item.quantity),
        amount: Number(item.amount || 0),
        isManualAmount: false
      };
    }),
    gst: gstPercent,
    discountAmount: Math.round(discountAmount * 100) / 100
  };
}

function normalizeDateKey(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return '';
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  const yyyy = String(parsed.getFullYear()).padStart(4, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function findExistingBillForPayload(payload) {
  const phone = onlyDigits(payload?.phoneNumber || '').slice(0, 10);
  if (phone.length !== 10) {
    return null;
  }

  try {
    const response = await authFetch(apiUrl('bills', withCurrentBillModeQuery(`phoneNumber=${encodeURIComponent(phone)}`)));
    const data = await parseJsonResponse(response);
    if (!response.ok || !Array.isArray(data) || data.length === 0) {
      return null;
    }

    const payloadEventDay = normalizeDateKey(payload?.eventDay);
    const payloadBillDate = normalizeDateKey(payload?.billDate);
    const payloadCustomer = String(payload?.customerName || '').trim().toLowerCase();
    const payloadItemSignature = normalizeItemSignatureItems(payload?.items);

    const sameEventDay = data.find((bill) => {
      const billEventDay = normalizeDateKey(bill?.eventDay);
      const billCustomer = String(bill?.customerName || '').trim().toLowerCase();
      const billItemSignature = normalizeItemSignatureItems(bill?.items);
      return (
        payloadEventDay &&
        billEventDay &&
        payloadEventDay === billEventDay &&
        billCustomer === payloadCustomer &&
        billItemSignature === payloadItemSignature
      );
    });
    if (sameEventDay) {
      return sameEventDay;
    }

    return (
      data.find((bill) => {
        const billDate = normalizeDateKey(bill?.billDate);
        const billCustomer = String(bill?.customerName || '').trim().toLowerCase();
        const billItemSignature = normalizeItemSignatureItems(bill?.items);
        return (
          payloadBillDate &&
          billDate &&
          payloadBillDate === billDate &&
          billCustomer === payloadCustomer &&
          billItemSignature === payloadItemSignature
        );
      }) || null
    );
  } catch {
    return null;
  }
}

async function saveCurrentBill(saveLabel = 'Saving...', mode = 'create', options = {}) {
  const skipExistingCheck = Boolean(options?.skipExistingCheck);

  if (isSaving) {
    setStatusMessage('Save already in progress.');
    return null;
  }

  if (!validateBillAndGetPayload()) {
    return null;
  }
  if (!(await confirmItemSpellings())) {
    setStatusMessage('Save cancelled.');
    return null;
  }
  // Read the bill again: names may have just been corrected.
  const payload = validateBillAndGetPayload();
  if (!payload) {
    return null;
  }

  const missingItemNames = getMissingBillItemNames(payload.items);
  if (missingItemNames.length > 0) {
    const choice = await askNewBillItemChoice(missingItemNames);
    if (choice === 'remove') {
      removeMissingBillItems(missingItemNames);
      setStatusMessage(
        missingItemNames.length > 1 ? 'New items removed from the bill rows.' : 'New item removed from the bill row.'
      );
      return null;
    }

    if (choice !== 'add') {
      setStatusMessage('Save cancelled.');
      return null;
    }
  }

  if (mode === 'create' && !loadedBillId && !skipExistingCheck) {
    const existingBill = await findExistingBillForPayload(payload);
    if (existingBill) {
      const existingBillId = String(existingBill.billId || '').trim() || '(unknown)';
      const choice = await askDuplicateBillChoice(existingBillId);
      if (choice === 'load') {
        populateBillForm(existingBill);
        setStatusMessage(`Existing bill loaded: ${existingBillId}.`, 'success');
        return null;
      }
      if (choice === 'cancel') {
        setStatusMessage('Save cancelled.');
        return null;
      }
    }
  }

  setSavingState(true, saveLabel);

  try {
    const isUpdateMode = mode === 'update' && loadedBillId;
    const endpoint = isUpdateMode ? apiUrl(`bills/${encodeURIComponent(loadedBillId)}`) : apiUrl('bills');
    const method = isUpdateMode ? 'PUT' : 'POST';

    const response = await authFetch(endpoint, {
      method,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const result = await parseJsonResponse(response);

    if (!response.ok) {
      throw new Error(result.error || 'Failed to save bill.');
    }

    mergeItemUpdatesIntoStore(result?.addedItems);
    mergeItemUpdatesIntoStore(result?.updatedItems);
    const itemPriceUpdateMessage = buildItemPriceUpdateMessage(result);
    const successMessage = `${isUpdateMode ? 'Updated successfully.' : 'Saved successfully.'} Bill ID: ${result.billId}${
      itemPriceUpdateMessage ? ` ${itemPriceUpdateMessage}` : ''
    }`;
    setStatusMessage(successMessage, 'success');
    currentBillId = String(result.billId || currentBillId);
    renderBillNumber();
    markCurrentBillAsLoadedBase();
    if (!isUpdateMode) {
      await refreshNextBillNumber();
    }
    lockSaveAfterSuccess();
    requireExistingBillPrintChoice = false;
    saveDraftToStorage();
    setSavingState(false);
    return result;
  } catch (error) {
    setStatusMessage(error.message);
    setSavingState(false);
    return null;
  }
}

async function saveWithLoadedBillChoice(saveLabelForNew = 'Saving...', saveLabelForUpdate = 'Updating...') {
  if (!loadedBillId) {
    return saveCurrentBill(saveLabelForNew, 'create');
  }

  if (!hasLoadedBillChanges()) {
    // Nothing edited yet: still offer to fix spelling mistakes before saving.
    if (!(await confirmItemSpellings())) {
      setStatusMessage('Save cancelled.');
      return null;
    }
    if (!hasLoadedBillChanges()) {
      setStatusMessage('No changes detected in this bill.', 'success');
      return { billId: loadedBillId, skipped: true };
    }
  }

  const choice = await askSaveChoiceForLoadedBill();
  if (choice === 'cancel') {
    return null;
  }

  if (choice === 'update') {
    return saveCurrentBill(saveLabelForUpdate, 'update');
  }

  return saveCurrentBill(saveLabelForNew, 'create');
}

function unlockSaveOnChange() {
  if (isSaving || !isSaveLocked) {
    return;
  }

  isSaveLocked = false;
  saveBillBtn.disabled = isFormReadOnly;
  saveBillBtn.textContent = 'SAVE';
}

async function loadItemsFromExcel() {
  try {
    const response = await authFetch(apiUrl('items'));
    const data = await parseJsonResponse(response);

    if (!response.ok || !Array.isArray(data)) {
      const details = data && typeof data === 'object' ? (data.details || data.error || '') : '';
      throw new Error(details ? `Failed to load item list: ${details}` : 'Failed to load item list.');
    }

    productPrices = data.reduce((acc, entry) => {
      const name = String(entry.item || '').trim();
      if (!name) {
        return acc;
      }
      acc[name] = Number(entry.price || 0);
      return acc;
    }, {});

    storeItems = Object.keys(productPrices);
    window.SagarikaSpell?.learnNames(storeItems);
    renderItemSuggestions();

    if (storeItems.length === 0) {
      setStatusMessage('No items found in Excel "Item List" sheet. Please add items and prices there.');
    }

    // Always start Billing Desk with a fresh empty form on page load.
    clearDraftFromStorage();
    itemsBody.innerHTML = '';
    recalculate();
    setFormReadOnly(false);
  } catch (error) {
    setStatusMessage(error.message);
  }
}

function matchesTextSearch(candidate, query) {
  return String(candidate || '').toLowerCase().includes(query);
}

function matchesNumberSearch(candidate, queryDigits) {
  if (!queryDigits) {
    return false;
  }
  return onlyDigits(candidate || '').includes(queryDigits);
}

function billMatchesSearchQuery(bill, rawQuery) {
  const query = String(rawQuery || '').trim().toLowerCase();
  const queryDigits = onlyDigits(rawQuery || '');
  if (!query) {
    return true;
  }

  return (
    matchesTextSearch(bill?.billId, query) ||
    matchesTextSearch(bill?.customerName, query) ||
    matchesNumberSearch(bill?.phoneNumber, queryDigits)
  );
}

function bookingMatchesSearchQuery(booking, rawQuery) {
  const query = String(rawQuery || '').trim().toLowerCase();
  const queryDigits = onlyDigits(rawQuery || '');
  if (!query) {
    return true;
  }

  if (query.startsWith('be')) {
    return matchesTextSearch(booking?.bookingId, query);
  }

  return (
    matchesTextSearch(booking?.bookingId, query) ||
    matchesTextSearch(booking?.name, query) ||
    matchesTextSearch(booking?.event, query) ||
    matchesNumberSearch(booking?.phoneNumber, queryDigits)
  );
}

/* ---------- Unsaved bill: ask before another bill replaces it ---------- */

let unsavedBillModal = null;

// Resolves 'save', 'discard' or null (cancel).
function askUnsavedBillChoice() {
  return new Promise((resolve) => {
    if (!unsavedBillModal) {
      unsavedBillModal = document.createElement('div');
      unsavedBillModal.className = 'choice-modal unsaved-bill-modal';
      unsavedBillModal.setAttribute('aria-hidden', 'true');
      unsavedBillModal.innerHTML = `
        <div class="choice-dialog" role="dialog" aria-modal="true" aria-labelledby="unsavedBillTitle">
          <h3 id="unsavedBillTitle">Unsaved bill</h3>
          <p class="unsaved-bill-text"></p>
          <div class="choice-actions">
            <button type="button" class="btn btn-primary" data-choice="save">Save</button>
            <button type="button" class="btn btn-secondary" data-choice="discard">Don't save</button>
            <button type="button" class="btn" data-choice="cancel">Cancel</button>
          </div>
        </div>`;
      document.body.appendChild(unsavedBillModal);
    }
    const modal = unsavedBillModal;
    modal.querySelector('.unsaved-bill-text').textContent =
      'You have a bill that is not saved yet. Save it before opening another bill?';
    const onClick = (event) => {
      const button = event.target.closest('[data-choice]');
      if (!button && event.target !== modal) {
        return;
      }
      const choice = button ? button.dataset.choice : 'cancel';
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      modal.removeEventListener('click', onClick);
      resolve(choice === 'cancel' ? null : choice);
    };
    modal.addEventListener('click', onClick);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    modal.querySelector('[data-choice="save"]').focus();
  });
}

// True when it is fine to replace the bill on screen with another one.
async function confirmLeaveCurrentBill() {
  if (isSaving) {
    showSavingInProgressWarning();
    return false;
  }
  if (!hasPendingBillChanges()) {
    return true;
  }
  const choice = await askUnsavedBillChoice();
  if (choice === 'discard') {
    return true;
  }
  if (choice === 'save') {
    return Boolean(await saveWithLoadedBillChoice());
  }
  return false;
}

async function searchBills(rawQuery) {
  const query = String(rawQuery || '').trim();
  if (!query) {
    setStatusMessage('Enter phone number, bill number, or name to search.');
    return;
  }
  if (!(await confirmLeaveCurrentBill())) {
    return;
  }

  try {
    matchedBookingsForImport = [];
    hideBookingSelector();

    const queryDigits = onlyDigits(query);
    const usePhoneFilter = queryDigits.length >= 7 && queryDigits.length === query.replace(/\D/g, '').length;
    const response = await authFetch(
      usePhoneFilter ? apiUrl('bills', withCurrentBillModeQuery(`phoneNumber=${encodeURIComponent(queryDigits)}`)) : apiUrl('bills', withCurrentBillModeQuery())
    );
    const data = await parseJsonResponse(response);
    if (!response.ok) {
      throw new Error((data && (data.error || data.details)) || 'Failed to search bills.');
    }

    const rows = Array.isArray(data) ? data : [];
    const filtered = usePhoneFilter ? rows : rows.filter((bill) => billMatchesSearchQuery(bill, query));

    if (filtered.length === 0) {
      matchedBills = [];
      currentBillIndex = -1;
      hideBillSelector();
      editBillBtn.disabled = true;
      setStatusMessage(`No bills found for "${query}".`);
      return;
    }

    matchedBills = filtered;
    currentBillIndex = 0;
    showBillSelector(matchedBills);
    billSelect.value = '0';
    syncMobileSelectUI(billSelect);

    const latestBill = matchedBills[currentBillIndex];
    populateBillForm(latestBill);
    setStatusMessage(`Found ${matchedBills.length} bill(s). Showing 1/${matchedBills.length}`, 'success');
  } catch (error) {
    matchedBills = [];
    currentBillIndex = -1;
    hideBillSelector();
    setStatusMessage('Failed to search bills.');
  }
}

async function fetchBookEventsByQuery(rawQuery) {
  const candidates = [
    '/api/book-events',
    apiUrl('book-events'),
    apiUrl('bookEvents'),
    apiUrl('bookevent')
  ];

  function asArray(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.bookings)) return data.bookings;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.result)) return data.result;
    if (Array.isArray(data?.records)) return data.records;
    return null;
  }

  function formatDateOnly(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return raw;
    return parsed.toISOString().slice(0, 10);
  }

  function normalizeBooking(booking) {
    const bookingId = String(
      booking?.bookingId || booking?.bookNumber || booking?.bookNo || booking?.id || ''
    ).trim();
    const eventDay = formatDateOnly(
      booking?.eventDay || booking?.eventDate || booking?.date || booking?.event_date || ''
    );
    const event = String(booking?.event || booking?.eventName || booking?.occasion || '').trim();
    const name = String(
      booking?.name || booking?.customerName || booking?.customer || booking?.fullName || ''
    ).trim();

    return {
      ...booking,
      bookingId,
      eventDay,
      event,
      name
    };
  }

  let lastError = new Error('Failed to load booking data.');

  for (const url of candidates) {
    try {
      const response = await authFetch(url);
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error((data && (data.error || data.details)) || 'Failed to search bookings.');
      }
      if (data && (data.error || data.details)) {
        throw new Error(data.error || data.details);
      }

      const rows = asArray(data);
      if (!rows) {
        throw new Error('Invalid booking response format from backend.');
      }
      return rows.map(normalizeBooking).filter((booking) => bookingMatchesSearchQuery(booking, rawQuery));
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
}

function loadBookingIntoBillForm(booking) {
  const items = Array.isArray(booking.items) ? booking.items : [];
  const noteParts = [];
  const eventName = String(booking.event || '').trim();
  const eventNote = String(booking.note || '').trim();
  if (billEventInput) {
    billEventInput.value = eventName;
  } else if (eventName) {
    noteParts.push(`Event: ${eventName}`);
  }
  if (eventNote) {
    noteParts.push(eventNote);
  }

  billDateInput.value = new Date().toISOString().slice(0, 10);
  if (eventDayInput) {
    eventDayInput.value = booking.eventDay ? normalizeBillDateForInput(booking.eventDay) : '';
  }
  customerNameInput.value = String(booking.name || '').trim();
  if (customerDetailInput) {
    customerDetailInput.value = '';
  }
  phoneNumberInput.value = onlyDigits(booking.phoneNumber || '').slice(0, 10);
  gstNoInput.value = String(booking.gstNo || '').trim();
  eWayInput.value = String(booking.eWay || '').trim();
  addressInput.value = String(booking.address || '').trim();
  billNoteInput.value = noteParts.join('\n');
  gstInput.value = CURRENT_BILL_MODE === 'no-gst' ? 0 : 18;
  discountInput.value = 0;

  itemsBody.innerHTML = '';
  if (items.length > 0) {
    items.forEach((entry, index) => {
      itemsBody.appendChild(
        createRow({
          slNo: index + 1,
          item: String(entry.item || '').trim(),
          quantity: Number(entry.quantity || 0) || '#',
          amount: 0
        })
      );
    });
  }

  currentBillId = '';
  renderBillNumber();
  refreshNextBillNumber();
  resetLoadedBillBase();
  isSaveLocked = false;
  setFormReadOnly(false);
  recalculate();
  saveDraftToStorage();
}

async function loadBookingOrExistingBill(booking) {
  const existingBill = await findExistingBillForPayload({
    billDate: new Date().toISOString().slice(0, 10),
    eventDay: String(booking?.eventDay || '').trim(),
    customerName: String(booking?.name || '').trim(),
    phoneNumber: onlyDigits(booking?.phoneNumber || '').slice(0, 10),
    items: Array.isArray(booking?.items) ? booking.items : []
  });

  if (existingBill) {
    populateBillForm(existingBill);
    return;
  }

  const bookingId = String(booking?.bookingId || '').trim();
  loadBookingIntoBillForm(booking);
  setStatusMessage(bookingId ? `Loaded booking ${bookingId} into bill.` : 'Loaded booking into bill.', 'success');
}

function hideBookingSelector() {
  if (!bookingSelect) {
    return;
  }
  bookingSelect.dataset.selectorVisible = '0';
  bookingSelect.style.display = 'none';
  bookingSelect.innerHTML = '';
  hideMobileSelectUI(bookingSelect);
}

function showBookingSelector(bookings) {
  if (!bookingSelect) {
    return;
  }

  bookingSelect.innerHTML = bookings
    .map((booking, index) => {
      const bookingId = String(booking.bookingId || `Booking ${index + 1}`);
      const eventDay = formatDateForPrint(String(booking.eventDay || '').trim());
      const event = String(booking.event || '').trim();
      const name = String(booking.name || '').trim();
      const suffix = [eventDay, event, name].filter(Boolean).join(' | ');
      const label = suffix ? `${bookingId} | ${suffix}` : bookingId;
      return `<option value="${index}">${escapeHtml(label)}</option>`;
    })
    .join('');

  bookingSelect.dataset.selectorVisible = '1';
  bookingSelect.style.display = 'block';
  syncMobileSelectUI(bookingSelect);
}

async function importBookingByQuery(rawQuery) {
  const query = String(rawQuery || '').trim();
  if (!query) {
    setStatusMessage('Enter phone number, booking number, or name to load booking.');
    return;
  }

  try {
    matchedBills = [];
    currentBillIndex = -1;
    hideBillSelector();

    const bookings = await fetchBookEventsByQuery(query);
    if (bookings.length === 0) {
      matchedBookingsForImport = [];
      hideBookingSelector();
      setStatusMessage(`No bookings found for "${query}".`);
      return;
    }

    matchedBookingsForImport = bookings;
    showBookingSelector(bookings);
    bookingSelect.value = '0';
    syncMobileSelectUI(bookingSelect);
    const selectedBooking = matchedBookingsForImport[0];
    await loadBookingOrExistingBill(selectedBooking);
    if (!loadedBillId) {
      setStatusMessage(`${bookings.length} booking found. Loaded 1/${bookings.length}.`, 'success');
    }
  } catch (error) {
    matchedBookingsForImport = [];
    hideBookingSelector();
    setStatusMessage(error.message || 'Failed to load booking.');
  }
}

if (subjectBtn) {
  subjectBtn.addEventListener('click', () => {
    if (isFormReadOnly) {
      return;
    }
    const row = createSubjectRow('');
    itemsBody.appendChild(row);
    row.querySelector('.subject-row-input')?.focus();
    unlockSaveOnChange();
    recalculate();
    saveDraftToStorage();
  });
}

if (noGstModeBtn) {
  noGstModeBtn.addEventListener('click', () => {
    if (IS_BILL_MODE_SELECTOR_PAGE) {
      window.location.href = 'no-gst.html';
      return;
    }
    setStatusMessage('No GST mode is already open.', 'success');
  });
}

if (withGstModeBtn) {
  withGstModeBtn.addEventListener('click', () => {
    if (IS_BILL_MODE_SELECTOR_PAGE) {
      window.location.href = 'with-gst.html';
      return;
    }
    billForm?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    customerNameInput?.focus();
  });
}

addItemBtn.addEventListener('click', () => {
  if (isFormReadOnly) {
    return;
  }
  unlockSaveOnChange();
  addDefaultRow();
  recalculate();
  saveDraftToStorage();
  // Show the new row: drag its ⇅ handle to move it between other items.
  const newRow = [...itemsBody.querySelectorAll('tr')].filter((row) => row.dataset.rowType !== 'subject').pop();
  if (newRow) {
    newRow.classList.add('is-new-row');
    newRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => newRow.classList.remove('is-new-row'), 2500);
  }
});

[gstInput, discountInput].forEach((input) => {
  input.addEventListener('input', () => {
    if (isFormReadOnly) {
      return;
    }
    unlockSaveOnChange();
    recalculate();
  });
});

phoneNumberInput.addEventListener('input', () => {
  if (isFormReadOnly) {
    return;
  }
  phoneNumberInput.value = onlyDigits(phoneNumberInput.value).slice(0, 10);
  unlockSaveOnChange();
});

billForm.addEventListener('input', () => {
  unlockSaveOnChange();
  saveDraftToStorage();
});

billForm.addEventListener('change', () => {
  unlockSaveOnChange();
  saveDraftToStorage();
});

if (themeToggleInput) {
  themeToggleInput.addEventListener('change', () => {
    applyTheme(themeToggleInput.checked ? 'dark' : 'light');
  });
}

window.addEventListener('storage', (event) => {
  if (event.key !== THEME_STORAGE_KEY) {
    return;
  }
  applyTheme(event.newValue === 'dark' ? 'dark' : 'light');
});

searchBtn.addEventListener('click', () => {
  matchedBookingsForImport = [];
  hideBookingSelector();
  searchBills(searchPhoneInput.value.trim());
});

if (loadBookingBtn) {
  loadBookingBtn.addEventListener('click', () => {
    matchedBills = [];
    currentBillIndex = -1;
    hideBillSelector();
    importBookingByQuery(searchPhoneInput.value.trim());
  });
}

if (bookingSelect) {
  bookingSelect.addEventListener('change', async () => {
    const selectedIndex = Number(bookingSelect.value);
    const selectedBooking = matchedBookingsForImport[selectedIndex];
    if (!selectedBooking) {
      return;
    }
    await loadBookingOrExistingBill(selectedBooking);
    syncMobileSelectUI(bookingSelect);
  });
}

if (billSelect) {
  billSelect.addEventListener('change', () => {
    const selectedIndex = Number(billSelect.value);
    const selectedBill = matchedBills[selectedIndex];
    if (!selectedBill) {
      return;
    }

    currentBillIndex = selectedIndex;
    populateBillForm(selectedBill);
    setStatusMessage(`Found ${matchedBills.length} bill(s). Showing ${currentBillIndex + 1}/${matchedBills.length}`, 'success');
    syncMobileSelectUI(billSelect);
  });
}

editBillBtn.addEventListener('click', () => {
  setFormReadOnly(false);
  // Show the spelling suggestions on this bill, so they can be fixed one by one.
  let mistakes = 0;
  itemsBody.querySelectorAll('tr').forEach((row) => {
    if (row.dataset.rowType === 'subject') {
      return;
    }
    checkRowSpelling(row);
    if (row.classList.contains('has-spell-hint')) {
      mistakes += 1;
    }
  });
  if (mistakes > 0) {
    setStatusMessage(
      `Edit mode enabled. Spelling mistake: ${mistakes} item ${mistakes > 1 ? 'names need' : 'name needs'} fixing. ` +
        'Tap the suggestion under each item, or press Save to fix them all at once.',
      'error'
    );
    return;
  }
  setStatusMessage('Edit mode enabled. You can now modify the bill.', 'success');
});

clearSearchBtn.addEventListener('click', () => {
  searchPhoneInput.value = '';
  billDateInput.value = new Date().toISOString().slice(0, 10);
  if (eventDayInput) {
    eventDayInput.value = '';
  }
  customerNameInput.value = '';
  if (customerDetailInput) {
    customerDetailInput.value = '';
  }
  if (billEventInput) {
    billEventInput.value = '';
  }
  phoneNumberInput.value = '';
  gstNoInput.value = '';
  eWayInput.value = '';
  addressInput.value = '';
  gstInput.value = CURRENT_BILL_MODE === 'no-gst' ? 0 : 18;
  discountInput.value = 0;
  billNoteInput.value = '';
  itemsBody.innerHTML = '';
  currentBillId = '';
  renderBillNumber();
  refreshNextBillNumber();
  resetLoadedBillBase();
  isSaveLocked = false;
  setFormReadOnly(false);
  recalculate();
  matchedBills = [];
  currentBillIndex = -1;
  hideBillSelector();
  editBillBtn.disabled = true;
  clearStatusMessage();
  matchedBookingsForImport = [];
  hideBookingSelector();
  clearDraftFromStorage();
});

billForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearStatusMessage();
  await saveWithLoadedBillChoice('Saving...', 'Updating...');
});

printBillBtn.addEventListener('click', async () => {
  clearStatusMessage();

  if (isSaving) {
    setStatusMessage('Save already in progress.');
    return;
  }

  if (isSaveLocked || isFormReadOnly) {
    if (loadedBillId && !hasLoadedBillChanges()) {
      if (requireExistingBillPrintChoice) {
        const choice = await askPrintExistingBillChoice();
        if (choice === 'cancel') {
          return;
        }

        if (choice === 'new') {
          setFormReadOnly(false);
          isSaveLocked = false;
          currentBillId = '';
          renderBillNumber();
          resetLoadedBillBase();
          await refreshNextBillNumber();
          const result = await saveCurrentBill('Saving for Print...', 'create', { skipExistingCheck: true });
          if (result) {
            renderPrintTemplate();
            printWithSuggestedFileName();
          }
          return;
        }
      }

      renderPrintTemplate();
      printWithSuggestedFileName();
      return;
    }

    if (!loadedBillId) {
      renderPrintTemplate();
      printWithSuggestedFileName();
      return;
    }
  }

  if (loadedBillId && !hasLoadedBillChanges()) {
    if (requireExistingBillPrintChoice) {
      const choice = await askPrintExistingBillChoice();
      if (choice === 'cancel') {
        return;
      }

      if (choice === 'new') {
        setFormReadOnly(false);
        isSaveLocked = false;
        currentBillId = '';
        renderBillNumber();
        resetLoadedBillBase();
        await refreshNextBillNumber();
        const result = await saveCurrentBill('Saving for Print...', 'create', { skipExistingCheck: true });
        if (result) {
          renderPrintTemplate();
          printWithSuggestedFileName();
        }
        return;
      }
    }

    renderPrintTemplate();
    printWithSuggestedFileName();
    return;
  }

  const result = await saveWithLoadedBillChoice('Saving for Print...', 'Updating for Print...');
  if (result) {
    renderPrintTemplate();
    printWithSuggestedFileName();
  }
});

document.addEventListener(
  'click',
  (event) => {
    const link = event.target.closest('a[href]');
    if (!shouldHandleAutoSaveNavigation(link, event)) {
      return;
    }
    event.preventDefault();
    pendingNavigationUrl = link.href;
    navigateWithAutoSave(pendingNavigationUrl);
  },
  true
);

try {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');
} catch {
  applyTheme('light');
}

/* ---------- View Bills: list of all saved GST / No GST bills ---------- */

// Event name of a bill; older bills only had it in the note as "Event: ...".
function getBillEventName(bill) {
  const saved = String(bill?.event || '').trim();
  if (saved) {
    return saved;
  }
  const fromNote = String(bill?.note || '').match(/^\s*Event\s*:\s*(.+)$/im);
  return fromNote ? fromNote[1].trim() : '';
}

function billListDate(value) {
  const normalized = normalizeBillDateForInput(value);
  return normalized ? formatDateForPrint(normalized) : '-';
}

let viewBillsModal = null;
let viewBillsMode = '';
let viewBillsRows = [];

function ensureViewBillsModal() {
  if (viewBillsModal) {
    return viewBillsModal;
  }
  viewBillsModal = document.createElement('div');
  viewBillsModal.className = 'choice-modal view-bills-modal';
  viewBillsModal.setAttribute('aria-hidden', 'true');
  viewBillsModal.innerHTML = `
    <div class="choice-dialog view-bills-dialog" role="dialog" aria-modal="true" aria-labelledby="viewBillsTitle">
      <div class="view-bills-head">
        <h3 id="viewBillsTitle">All Bills</h3>
        <button type="button" class="btn view-bills-close" aria-label="Close">✕</button>
      </div>
      <div class="view-bills-modes" role="group" aria-label="Bill type">
        <button type="button" class="btn view-bills-mode" data-mode="with-gst">GST</button>
        <button type="button" class="btn view-bills-mode" data-mode="no-gst">No GST</button>
      </div>
      <p class="view-bills-status"></p>
      <div class="view-bills-wrap">
        <table class="view-bills-table">
          <thead>
            <tr><th>Sl No</th><th>Name</th><th>Phone Number</th><th>Event</th><th>Event Date</th><th>Bill Date</th></tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
    </div>`;
  document.body.appendChild(viewBillsModal);

  viewBillsModal.addEventListener('click', (event) => {
    if (event.target === viewBillsModal || event.target.closest('.view-bills-close')) {
      closeViewBills();
      return;
    }
    const modeBtn = event.target.closest('.view-bills-mode');
    if (modeBtn) {
      loadViewBills(modeBtn.dataset.mode);
      return;
    }
    const row = event.target.closest('tr[data-index]');
    if (row) {
      openBillFromList(viewBillsRows[Number(row.dataset.index)]);
    }
  });
  return viewBillsModal;
}

function closeViewBills() {
  if (!viewBillsModal) {
    return;
  }
  viewBillsModal.classList.remove('is-open');
  viewBillsModal.setAttribute('aria-hidden', 'true');
}

async function loadViewBills(mode) {
  const modal = ensureViewBillsModal();
  viewBillsMode = mode === 'no-gst' ? 'no-gst' : 'with-gst';
  modal.querySelectorAll('.view-bills-mode').forEach((btn) => {
    const active = btn.dataset.mode === viewBillsMode;
    btn.classList.toggle('btn-primary', active);
    btn.classList.toggle('btn-secondary', !active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  const status = modal.querySelector('.view-bills-status');
  const body = modal.querySelector('tbody');
  status.textContent = 'Loading bills...';
  body.innerHTML = '';
  viewBillsRows = [];

  try {
    const response = await authFetch(apiUrl('bills', `billMode=${viewBillsMode}`));
    const data = await parseJsonResponse(response);
    if (!response.ok || !Array.isArray(data)) {
      throw new Error((data && (data.error || data.details)) || 'Failed to load bills.');
    }
    if (viewBillsMode !== (mode === 'no-gst' ? 'no-gst' : 'with-gst')) {
      return; // Another tab was chosen meanwhile.
    }
    // Newest bill first.
    viewBillsRows = [...data].sort((a, b) => {
      const byDate = String(normalizeBillDateForInput(b.billDate) || '').localeCompare(String(normalizeBillDateForInput(a.billDate) || ''));
      return byDate || String(b.billId || '').localeCompare(String(a.billId || ''), undefined, { numeric: true });
    });
    const label = viewBillsMode === 'no-gst' ? 'No GST' : 'GST';
    status.textContent = viewBillsRows.length
      ? `${viewBillsRows.length} ${label} bill${viewBillsRows.length > 1 ? 's' : ''}. Tap a bill to open it.`
      : `No ${label} bills saved yet.`;
    body.innerHTML = viewBillsRows
      .map(
        (bill, index) => `<tr data-index="${index}" title="Open bill ${escapeHtml(bill.billId)}">
          <td data-label="Sl No">${index + 1}</td>
          <td data-label="Name"><span class="view-bills-num">${index + 1}. </span>${escapeHtml(bill.customerName || 'Walk-in Customer')}</td>
          <td data-label="Phone">${escapeHtml(bill.phoneNumber || '-')}</td>
          <td data-label="Event">${escapeHtml(getBillEventName(bill) || '-')}</td>
          <td data-label="Event Date">${escapeHtml(billListDate(bill.eventDay))}</td>
          <td data-label="Bill Date">${escapeHtml(billListDate(bill.billDate))}</td>
        </tr>`
      )
      .join('');
  } catch (error) {
    status.textContent = error.message || 'Failed to load bills.';
  }
}

function openViewBills() {
  const modal = ensureViewBillsModal();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  loadViewBills(CURRENT_BILL_MODE || 'with-gst');
}

// Opens a bill from the list: on this page if it is the same type, otherwise on the other bill page.
async function openBillFromList(bill) {
  if (!bill) {
    return;
  }
  closeViewBills();
  if (viewBillsMode === CURRENT_BILL_MODE) {
    if (!(await confirmLeaveCurrentBill())) {
      return;
    }
    matchedBills = [bill];
    currentBillIndex = 0;
    hideBillSelector();
    populateBillForm(bill);
    editBillBtn.disabled = false;
    setStatusMessage(`Bill ${bill.billId} opened.`, 'success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  navigateWithAutoSave(`${viewBillsMode}.html?openBill=${encodeURIComponent(bill.billId)}`);
}

// After coming from the other bill page's list: open the chosen bill here.
async function openBillFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const billId = params.get('openBill');
  if (!billId || !CURRENT_BILL_MODE) {
    return;
  }
  history.replaceState(null, '', window.location.pathname);
  try {
    const response = await authFetch(apiUrl('bills', withCurrentBillModeQuery()));
    const data = await parseJsonResponse(response);
    const bill = (Array.isArray(data) ? data : []).find(
      (entry) => String(entry.billId || '').toLowerCase() === billId.toLowerCase()
    );
    if (!bill) {
      setStatusMessage(`Bill ${billId} was not found.`);
      return;
    }
    matchedBills = [bill];
    currentBillIndex = 0;
    populateBillForm(bill);
    editBillBtn.disabled = false;
  } catch {
    setStatusMessage(`Could not open bill ${billId}.`);
  }
}

if (viewBillsBtn) {
  viewBillsBtn.addEventListener('click', openViewBills);
}
// Also on the first Bill Desk screen (No GST / With GST choice).
document.getElementById('viewBillsHomeBtn')?.addEventListener('click', openViewBills);

setBillingDeskModeSelectionVisible(IS_BILL_MODE_SELECTOR_PAGE);
if (!IS_BILL_MODE_SELECTOR_PAGE) {
  loadItemsFromExcel().then(openBillFromUrl);
  refreshNextBillNumber();
  renderBillNumber();
  hideBillSelector();
}
