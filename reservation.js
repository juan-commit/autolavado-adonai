const reservationForm = document.getElementById('reservation');
const packageField = reservationForm.elements.package;
const reservationLink = document.getElementById('reservation-whatsapp');
const reservationStatus = document.getElementById('reservation-status');
const contactUrl = new URL(modernBusiness.whatsapp);
const masaya = new Intl.DateTimeFormat('es-NI', {
  timeZone: 'America/Managua', year: 'numeric', month: '2-digit', day: '2-digit',
});

function syncPackage() {
  const value = new URLSearchParams(location.search).get('paquete') || '';
  packageField.value = [...packageField.options].some(option => option.value === value) ? value : '';
}

function resetMessage() {
  reservationLink.href = contactUrl.href;
  reservationLink.textContent = 'Abrir WhatsApp';
  reservationStatus.textContent = '';
}

function setEarliestDate() {
  const parts = Object.fromEntries(masaya.formatToParts(new Date()).map(part => [part.type, part.value]));
  reservationForm.elements.date.min = [parts.year, parts.month, parts.day].join('-');
}

for (const link of document.querySelectorAll('[data-package]')) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    history.pushState(null, '', link.href);
    syncPackage();
    resetMessage();
    packageField.focus();
  });
}

window.addEventListener('popstate', () => {
  syncPackage();
  resetMessage();
});
reservationForm.addEventListener('input', resetMessage);
reservationForm.addEventListener('focusin', setEarliestDate);
reservationForm.addEventListener('submit', event => {
  event.preventDefault();
  const { date, time, name, vehicle } = Object.fromEntries(new FormData(reservationForm));
  const appointment = new Date(date + 'T' + time + '-06:00');
  if (!name.trim()) {
    reservationStatus.textContent = 'Escribe tu nombre.';
    reservationForm.elements.name.focus();
    return;
  }
  if (!Number.isFinite(appointment.getTime()) || appointment <= new Date()) {
    reservationStatus.textContent = 'Elige una fecha y hora futuras en Masaya.';
    reservationForm.elements.date.focus();
    return;
  }
  const when = new Intl.DateTimeFormat('es-NI', {
    dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Managua',
  }).format(appointment);
  const service = packageField.selectedOptions[0].textContent;
  const url = new URL(contactUrl);
  url.searchParams.set('text', 'Hola, soy ' + name.trim() + '. Quisiera solicitar ' + service.toLowerCase() +
    ' para ' + vehicle.toLowerCase() + ' el ' + when + ' (hora de Masaya). ¿Tienen disponibilidad?');
  reservationLink.href = url.href;
  reservationLink.textContent = 'Enviar solicitud por WhatsApp';
  reservationStatus.textContent = 'Solicitud preparada. Abre WhatsApp para enviarla a Adonai.';
  reservationLink.focus();
});

syncPackage();
setEarliestDate();
reservationForm.hidden = false;

