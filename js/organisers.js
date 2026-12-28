const box = document.getElementById('videoBox');
const message = document.getElementById('videoMsg');

// data-video mein link ho to video chalta hai
document.getElementById('playBtn').addEventListener('click', () => {
  if (!box.dataset.video) {
    message.textContent = 'Video jald hi upload hoga.';
    return;
  }
  const frame = document.createElement('iframe');
  frame.src = box.dataset.video;
  frame.title = 'Organiser video';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture';
  frame.allowFullscreen = true;
  box.querySelector('.video-thumb').replaceChildren(frame);
});

// Header search icon: events page par le jata hai
document.getElementById('headerSearch').addEventListener('click', () => {
  location.href = 'exhibitions.html';
});
