const keyword = document.getElementById('keyword');

// Search karne par events page khulta hai
document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  location.href = 'exhibitions.html?' + new URLSearchParams({ keyword: keyword.value.trim() });
});

document.getElementById('headerSearch').addEventListener('click', () => {
  keyword.focus();
  keyword.scrollIntoView({ behavior: 'smooth', block: 'center' });
});
