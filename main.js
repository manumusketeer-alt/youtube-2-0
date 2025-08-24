const grid = document.getElementById('grid');
const search = document.getElementById('search');

async function load() {
  const res = await fetch('/api/videos');
  const videos = await res.json();
  render(videos);
  search.addEventListener('input', () => render(videos, search.value));
}

function render(videos, q='') {
  const list = videos.filter(v => v.title.toLowerCase().includes(q.toLowerCase()));
  grid.innerHTML = list.map(v => `
    <a class="card" href="/video.html?id=${v.id}">
      <div class="thumb">HLS Stream</div>
      <div class="meta">
        <div class="title">${escapeHtml(v.title)}</div>
        <div class="sub">${new Date(v.createdAt).toLocaleString()} • ${v.views} views</div>
      </div>
    </a>
  `).join('');
}

function escapeHtml(s) {
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
}

load();
