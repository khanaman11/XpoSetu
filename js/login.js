// Purane bookmark (login.html#signup) ko signup page par bhejna
if (location.hash === '#signup' && !document.getElementById('signupForm')) {
  location.replace('signup.html' + location.search);
}

const $ = (s) => document.querySelector(s);

// Password dikhana / chhupana
document.querySelectorAll('.eye').forEach((btn) => btn.addEventListener('click', () => {
  const input = document.getElementById(btn.dataset.target);
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  btn.setAttribute('aria-pressed', show);
  btn.firstElementChild.className = show ? 'bi bi-eye-slash' : 'bi bi-eye';
}));

// Backend abhi nahi hai: data kahin bheja ya save nahi hota
$('#loginForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  $('#loginMsg').textContent = 'Login abhi chalu nahi hai.';
});
$('#signupForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  $('#signupMsg').textContent = 'Signup abhi chalu nahi hai. Account nahi bana.';
});
$('#forgot')?.addEventListener('click', (e) => {
  e.preventDefault();
  $('#loginMsg').textContent = 'Password reset abhi chalu nahi hai.';
});
document.querySelectorAll('.social-btn').forEach((btn) => btn.addEventListener('click', () => {
  $('#socialMsg').textContent = `${btn.dataset.provider} login abhi chalu nahi hai.`;
}));

// signup.html?type=organiser se role pehle se select hota hai
const type = new URLSearchParams(location.search).get('type');
document.querySelectorAll('input[name="role"]').forEach((r) => { if (r.value === type) r.checked = true; });

$('#headerSearch').addEventListener('click', () => { location.href = 'exhibitions.html'; });
