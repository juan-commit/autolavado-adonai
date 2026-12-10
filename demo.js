const $ = id => document.getElementById(id);
const intakeForm = $('admin-intake');
const loginForm = $('enter');
const demoCredentials = { user: 'adonai-demo', password: 'AdonaiDemo26' };
const packages = { exterior: 'Lavado exterior', interior: 'Limpieza interior' };
const day = 86400000;
const key = 'adonai-autolavado-reservas-v1';
const session = 'adonai-autolavado-agenda-demo';
const dateInput = date => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const ago = days => dateInput(new Date(Date.now() - days * day));
const read = () => JSON.parse(localStorage.getItem(key) ?? '[]').filter(record => !record.id.startsWith('seed'));
const write = records => localStorage.setItem(key, JSON.stringify(records));
const active = () => sessionStorage.getItem(session) === '1';
const plateKey = value => value.toUpperCase().replace(/[^A-Z0-9]/g, '');
const digits = value => value.replace(/\D/g, '');
const phoneKey = value => digits(value).replace(/^505(?=\d{8}$)/, '');
const when = record => new Date(record.date + 'T' + record.time + '-06:00').toLocaleString('es-NI', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Managua' });
const stateNames = { pending: 'Pendiente', confirmed: 'Confirmada', completed: 'Completada' };


function item(title, detail) {
  const row = document.createElement('li');
  const heading = document.createElement('strong');
  heading.textContent = title;
  const description = document.createElement('p');
  description.textContent = detail;
  row.append(heading, description);
  return row;
}

function action(row, label, handler, primary = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = primary ? 'button' : 'outline';
  button.textContent = label;
  button.addEventListener('click', handler);
  row.append(button);
}

function preview(record, returning) {
  const url = new URL('./', location.href);
  url.searchParams.set('paquete', record.package);
  url.hash = 'reserva';
  const liveLink = $('local-return');
  liveLink.href = url.href;
  liveLink.hidden = !returning;
  const messageUrl = url.protocol === 'file:' ? 'https://autolavado.example/demo.html' + url.search + url.hash : url.href;
  const greeting = 'Hola, ' + record.name + '. Te saludamos de ' + modernBusiness.name + '.';
  const appointment = packages[record.package] + ' para el ' + when(record) + '.';
  const texts = {
    pending: 'Recibimos tu solicitud de ' + appointment + ' Te avisaremos cuando confirmemos el turno.',
    confirmed: 'Te confirmamos tu reserva de ' + appointment,
  };
  const message = returning
    ? greeting + ' ¿Quieres volver a reservar ' + packages[record.package].toLowerCase() + '? Elige tu próxima cita aquí: ' + messageUrl
    : greeting + ' ' + texts[record.state];
  const phone = phoneKey(record.phone);
  const recipient = /^[2-9]\d{7}$/.test(phone) ? '505' + phone : '';
  $('preview-title').textContent = returning ? 'Mensaje de retorno' : 'Mensaje de reserva';
  $('preview-recipient').textContent = recipient ? 'Número: +' + recipient : 'Destinatario sin número. WhatsApp permite elegir un contacto.';
  $('message').textContent = message;
  $('open-whatsapp').href = 'https://wa.me/' + recipient + '?text=' + encodeURIComponent(message);
  $('preview').showModal();
}

function transition(id, from, to) {
  if (!active()) return;
  try {
    const records = read();
    const record = records.find(entry => entry.id === id);
    if (record?.state !== from) return render();
    if (to === 'confirmed' && records.some(entry => entry.id !== id && entry.state === 'confirmed' && entry.date === record.date && entry.time === record.time)) {
      $('agenda-status').textContent = 'Ya hay una cita confirmada para esa fecha y hora.';
      return;
    }
    record.state = to;
    if (to === 'completed') record.completedDate = ago(0);
    write(records);
    render();
    $('agenda-status').textContent = record.plate + ' · ' + stateNames[to] + '.';
  } catch {
    $('agenda-status').textContent = 'El navegador no pudo actualizar la agenda.';
  }
}

function lastVisits(records) {
  const latest = new Map();
  const sorted = records.filter(record => record.state === 'completed')
    .sort((a, b) => ((b.completedDate || b.date) + b.time).localeCompare((a.completedDate || a.date) + a.time));
  for (const record of sorted) {
    if (!latest.has(record.plate)) latest.set(record.plate, record);
  }
  return [...latest.values()];
}

function render() {
  if (!$('admin')) return;
  const signedIn = active();
  $('enter').hidden = signedIn;
  $('admin').hidden = !signedIn;
  $('follow-up').hidden = !signedIn;
  if (!signedIn) return;
  const records = read();
  const agenda = records.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  $('appointments').replaceChildren(...agenda.map(record => {
    const row = item(packages[record.package] + ' · ' + stateNames[record.state], when(record) + ' · ' + record.name + ' · ' + record.plate);
    if (record.state === 'pending') action(row, 'Confirmar turno', () => transition(record.id, 'pending', 'confirmed'), true);
    if (record.state === 'confirmed') action(row, 'Completar visita', () => transition(record.id, 'confirmed', 'completed'), true);
    if (record.state !== 'completed') action(row, 'Preparar WhatsApp', () => preview(record, false));
    return row;
  }));
  if (!agenda.length) $('appointments').append(item('Aún no hay reservas', 'Registra aquí una solicitud que recibiste por WhatsApp.'));
  const candidates = lastVisits(records).filter(record => record.consent && (record.completedDate || record.date) <= ago(30) &&
    !records.some(other => other.plate === record.plate && other.state !== 'completed'));
  $('campaign').replaceChildren(...candidates.map(record => {
    const lastDate = record.completedDate || record.date;
    const days = Math.round((Date.parse(ago(0)) - Date.parse(lastDate)) / day);
    const row = item(record.name + ' · ' + record.plate, packages[record.package] + ' · Última visita hace ' + days + ' días');
    action(row, 'Preparar mensaje de retorno', () => preview(record, true));
    return row;
  }));
  if (!candidates.length) $('campaign').append(item('Sin clientes elegibles', 'No hay visitas que cumplan las condiciones de la campaña.'));
  if ($('search').elements.query.value.trim()) showHistory(records);
}

function showHistory(records) {
  const query = $('search').elements.query.value.trim();
  const normalizedPhone = /^[+\d ()-]+$/.test(query) ? phoneKey(query) : '';
  const matches = records.filter(record => record.state === 'completed' && (record.plate === plateKey(query) ||
    (normalizedPhone && phoneKey(record.phone) === normalizedPhone)));
  $('search-status').textContent = matches.length ? 'Visitas encontradas: ' + matches.length : 'No hay visitas completadas para esta búsqueda.';
  $('history-results').replaceChildren(...matches.reverse().map(record => item(packages[record.package],
    record.name + ' · ' + record.plate + ' · ' + (record.completedDate || record.date))));
}

intakeForm.addEventListener('submit', event => {

  event.preventDefault();
  if (!active()) return;

  const entry = Object.fromEntries(new FormData(intakeForm));

  entry.name = entry.name.trim();

  entry.plate = plateKey(entry.plate);

  entry.phone = phoneKey(entry.phone);

  const status = $('intake-status');

  if (!entry.name || !entry.plate || !Object.hasOwn(packages, entry.package) ||

      new Date(entry.date + 'T' + entry.time + '-06:00') <= new Date()) {

    status.textContent = 'Revisa el nombre, la placa, el paquete y la fecha y hora futuras.';

    return;

  }

  if (entry.phone && !/^[2-9]\d{7}$/.test(entry.phone)) {

    status.textContent = 'Introduce un número nicaragüense de ocho dígitos.';

    return;

  }

  try {

    const records = read();

    if (records.some(record => record.state !== 'completed' && record.plate === entry.plate &&

        record.package === entry.package && record.date === entry.date && record.time === entry.time)) {

      status.textContent = 'Ya existe esa solicitud en la agenda.';

      return;

    }

    write([...records, { ...entry, id: crypto.randomUUID(), consent: Boolean(entry.consent), state: 'pending' }]);

    status.textContent = 'Solicitud pendiente en agenda para ' + entry.plate + '.';

    intakeForm.reset();



    render();

  } catch {

    status.textContent = 'El navegador no pudo guardar la solicitud.';

  }

});

$('admin-fill').addEventListener('click', () => {
  loginForm.elements.user.value = demoCredentials.user;
  loginForm.elements.password.value = demoCredentials.password;
  $('login-status').textContent = 'Datos de la demo completados. Pulsa Ingresar para continuar.';
  $('admin-submit').focus();
});

loginForm.addEventListener('submit', event => {
  event.preventDefault();
  const credentials = new FormData(event.currentTarget);
  if (credentials.get('user').trim() !== demoCredentials.user || credentials.get('password') !== demoCredentials.password) {
    $('login-status').textContent = 'Revisa el usuario y la contraseña.';
    return;
  }
  event.currentTarget.reset();
  $('login-status').textContent = '';
  sessionStorage.setItem(session, '1');
  render();
  $('exit').focus();
});
$('exit')?.addEventListener('click', () => {
  sessionStorage.removeItem(session);
  intakeForm.reset();
  $('intake-status').textContent = '';
  $('search').reset();
  $('history-results').replaceChildren();
  $('search-status').textContent = '';
  $('agenda-status').textContent = '';
  render();
  $('enter').elements.user.focus();
});
$('search')?.addEventListener('submit', event => {
  event.preventDefault();
  if (active()) showHistory(read());
});
window.addEventListener('storage', event => {
  if (event.key === key) render();
});
render();




