// Message ke characters ginna
const message = document.getElementById('message');
message.addEventListener('input', () => {
  document.getElementById('charCount').textContent = message.value.length;
});
