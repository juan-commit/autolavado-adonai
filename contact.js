// Completar con datos verificados del negocio antes de compartir una demo.
const modernBusiness = {
  name: 'Autolavado Adonai',
  countryCode: '505',
  localPhoneLength: 8,
  address: 'Calle Carlos Vega Bolaños, Masaya, Nicaragua',
  phone: '+50582777878',
  whatsapp: 'https://wa.me/50582777878?text=Hola%2C%20quisiera%20consultar%20por%20un%20lavado.',
  facebook: 'https://www.facebook.com/autolavado.adonai.73',
  tiktok: '',
  instagram: '',
  messenger: '',
  email: '',
  directions: 'https://www.waze.com/es-419/live-map/directions/autolavado-adonai-calle-carlos-vegas-bolanos-masaya?to=place.w.179503224.1795097774.9156296',
  mapEmbed: 'https://maps.google.com/maps?q=XWH4%2BHMJ%2C%20Masaya%2C%20Nicaragua&z=16&output=embed',
};

document.querySelectorAll('[data-contact]').forEach(link => {
  const field = link.dataset.contact;
  const value = modernBusiness[field];
  if (!value) return;
  link.href = field === 'phone' ? 'tel:' + value : value;
  link.hidden = false;
});

const businessAddress = document.getElementById('business-address');
if (businessAddress && modernBusiness.address) {
  businessAddress.textContent = modernBusiness.address;
}

const businessMap = document.getElementById('business-map');
if (businessMap && modernBusiness.mapEmbed) {
  businessMap.src = modernBusiness.mapEmbed;
  businessMap.hidden = false;
}

