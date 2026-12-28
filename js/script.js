// Header search icon: main search box par le jata hai
document.getElementById('headerSearch').addEventListener('click', () => {
  document.getElementById('keyword').focus();
  document.getElementById('keyword').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

// Search form (backend/API banne par yahan fetch() lagayein)
document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const val = (id) => document.getElementById(id).value.trim();
  const params = new URLSearchParams({ keyword: val('keyword'), date: val('date') });
  if (val('city') !== 'Delhi NCR') params.set('city', val('city'));
  if (val('category') !== 'All Categories' && !val('keyword')) {
    const pages = { Exhibitions: 'trade-fairs.html', Conferences: 'conferences.html', Workshops: 'workshops.html' };
    location.href = pages[val('category')];
    return;
  }
  location.href = 'exhibitions.html?' + params;
});
