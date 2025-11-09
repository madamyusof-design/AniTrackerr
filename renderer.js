
const { ipcRenderer } = require('electron');


function wlKey() { return 'watchlist_v1'; } 
function getWatchlist() {
  var s = localStorage.getItem(wlKey());
  if (!s) return [];
  try { return JSON.parse(s); } catch (e) { return []; }
}
function saveWatchlist(arr) {
  try { localStorage.setItem(wlKey(), JSON.stringify(arr)); } catch (e) {}
}
function addToWatchlist(type, id) {
  var arr = getWatchlist();
  var sid = String(id);
  for (var i=0;i<arr.length;i++) { if (arr[i].type === type && arr[i].id === sid) return; }
  arr.push({ type: type, id: sid });
  saveWatchlist(arr);
}
function removeFromWatchlist(type, id) {
  var sid = String(id);
  var arr = getWatchlist().filter(function(x){ return !(x.type === type && x.id === sid); });
  saveWatchlist(arr);
}


function progKey(type, id) { return 'prog_' + type + '_' + id; }
function loadProgress(type, id) {
  var s = localStorage.getItem(progKey(type,id));
  if (!s) {
    if (type === 'anime') return { watchedEpisodes:0, readChapters:0, reviews:[] };
    return { readChapters:0, reviews:[] }; 
  }
  try { return JSON.parse(s); } catch (e) {
    if (type === 'anime') return { watchedEpisodes:0, readChapters:0, reviews:[] };
    return { readChapters:0, reviews:[] };
  }
}
function saveProgress(type, id, obj) {
  try { localStorage.setItem(progKey(type,id), JSON.stringify(obj)); } catch (e) {}
}
function deleteProgress(type, id) {
  try { localStorage.removeItem(progKey(type,id)); } catch (e) {}
}


function escapeHtml(s) {
  if (s === undefined || s === null) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function mkId() { return 'r_' + Date.now() + '_' + Math.floor(Math.random()*1000); }


function wireSearchPage() {
  var searchBtn = document.getElementById('searchBtn');
  var searchInput = document.getElementById('searchInput');
  var resultsList = document.getElementById('resultsList');
  var typeSelect = document.getElementById('search-type'); 
  if (!searchBtn || !searchInput || !resultsList) return;

  searchBtn.addEventListener('click', function(){
    var q = searchInput.value.trim();
    var type = (typeSelect && typeSelect.value) ? typeSelect.value : 'anime';
    if (!q) { resultsList.innerHTML = '<p>Type a query please.</p>'; return; }

    resultsList.innerHTML = '<p>Searching ' + escapeHtml(type) + '...</p>';

    var url = (type === 'anime')
      ? ('https://api.jikan.moe/v4/anime?q=' + encodeURIComponent(q) )
      : ('https://api.jikan.moe/v4/manga?q=' + encodeURIComponent(q) );

    fetch(url).then(function(r){ return r.json(); })
    .then(function(js){
      var list = js && js.data ? js.data : [];
      if (!list || list.length === 0) { resultsList.innerHTML = '<p>No results.</p>'; return; }
      var html = '';
      for (var i=0;i<list.length;i++) {
        var it = list[i];
        var title = it.title || '';
        var img = (it.images && it.images.jpg) ? it.images.jpg.image_url : '';
        var id = (type === 'anime') ? it.mal_id : it.mal_id; 
        var extra = (type === 'anime') ? ('Episodes: ' + (it.episodes || 'N/A')) : ('Chapters: ' + (it.chapters || 'N/A'));
        html += '<div style="border:1px solid #ccc;padding:8px;margin:8px;overflow:hidden;">'
             + '<img src="' + img + '" width="80" style="float:left;margin-right:8px;">'
             + '<div style="overflow:hidden;">'
             + '<b>' + escapeHtml(title) + '</b><br>'
             + escapeHtml(extra) + '<br>'
             + '<button class="detBtn" data-type="' + type + '" data-id="' + id + '">View Details</button>'
             + '</div><div style="clear:both;"></div></div>';
      }
      resultsList.innerHTML = html;

      var dets = document.querySelectorAll('.detBtn');
      for (var k=0;k<dets.length;k++){
        dets[k].addEventListener('click', function(){
          var t = this.dataset.type;
          var id = this.dataset.id;
          ipcRenderer.send('open-details-window', { type: t, id: id });
        });
      }
    })
    .catch(function(e){
      console.error('search error', e);
      resultsList.innerHTML = '<p>Error searching. Check console.</p>';
    });
  });

  
  searchInput.addEventListener('keydown', function(e){
    if (e.key === 'Enter') searchBtn.click();
  });

  
  var openWL = document.getElementById('open-watchlist');
  if (openWL) openWL.addEventListener('click', function(){ ipcRenderer.send('open-watchlist-window'); });
}


function fetchAndRenderDetailsPayload(payload) {
  // payload should be object { type: 'anime'|'manga', id: '123' }
  if (!payload || !payload.type || !payload.id) return;
  fetchAndRenderDetails(payload.type, payload.id);
}

function fetchAndRenderDetails(type, id) {
  if (!type || !id) return;
  var out = document.getElementById('displayinfo');
  if (!out) return;
  out.innerHTML = '<p>Loading ' + escapeHtml(type) + ' details...</p>';

  var url = (type === 'anime') ? ('https://api.jikan.moe/v4/anime/' + encodeURIComponent(id)) : ('https://api.jikan.moe/v4/manga/' + encodeURIComponent(id));

  fetch(url).then(function(r){ return r.json(); })
  .then(function(js){
    var data = js && js.data ? js.data : null;
    if (!data) { out.innerHTML = '<p>No data found.</p>'; return; }

    
    var title = data.title || '';
    var synopsis = data.synopsis || '';
    var img = (data.images && data.images.jpg) ? data.images.jpg.image_url : '';
    var score = data.score || 'N/A';
    var rank = data.rank || 'N/A';
    var popularity = data.popularity || 'N/A';
    var genres = (data.genres && data.genres.map(function(g){ return g.name; }).join(', ')) || 'N/A';
    var producers = (data.producers && data.producers.map(function(p){ return p.name; }).join(', ')) || (data.authors && data.authors.map(function(a){ return a.name; }).join(', ')) || 'N/A';
    var source = data.source || 'N/A';
    var rating = data.rating || 'N/A';
    var aired = (data.aired && data.aired.string) ? data.aired.string : (data.published && data.published.string ? data.published.string : 'N/A');
    var malUrl = data.url || '#';
    var extraLine = (type === 'anime') ? ('Episodes: ' + (data.episodes || 'N/A')) : ('Chapters: ' + (data.chapters || 'N/A') + ' | Volumes: ' + (data.volumes || 'N/A'));

    
    var prog = loadProgress(type, id);
    if (!prog) prog = (type === 'anime') ? { watchedEpisodes:0, readChapters:0, reviews:[] } : { readChapters:0, reviews:[] };

    
    var html = '';
    html += '<h2>' + escapeHtml(title) + '</h2>';
    html += '<div style="display:flex; gap:12px;">';
    html += '<img src="' + img + '" width="150" style="border-radius:6px;">';
    html += '<div>';
    html += '<p><strong>Score:</strong> ' + escapeHtml(score) + ' &nbsp; <strong>Rank:</strong> ' + escapeHtml(rank) + ' &nbsp; <strong>Popularity:</strong> ' + escapeHtml(popularity) + '</p>';
    html += '<p><strong>Genres:</strong> ' + escapeHtml(genres) + '</p>';
    html += '<p><strong>Producers/Authors:</strong> ' + escapeHtml(producers) + '</p>';
    html += '<p><strong>Source:</strong> ' + escapeHtml(source) + ' &nbsp; <strong>Rating:</strong> ' + escapeHtml(rating) + '</p>';
    html += '<p><strong>Release / Schedule:</strong> ' + escapeHtml(aired) + '</p>';
    html += '<p>' + escapeHtml(extraLine) + '</p>';
    html += '<p><a href="' + malUrl + '" target="_blank">View on MyAnimeList</a></p>';
    html += '</div></div>';
    html += '<hr>';
    html += '<h3>Synopsis</h3>';
    html += '<p style="white-space:pre-wrap;">' + escapeHtml(synopsis) + '</p>';
    html += '<hr>';

    
    html += '<h3>Progress</h3>';
    if (type === 'anime') {
      html += '<div>';
      html += '<label><strong>Episodes watched</strong></label><br>';
      html += '<button id="ep-decr">-</button> ';
      html += '<input id="ep-input" type="number" min="0" value="' + (prog.watchedEpisodes || 0) + '" style="width:80px;"> ';
      html += '<button id="ep-incr">+</button> ';
      html += '<button id="ep-save">Save</button> ';
      html += '<button id="ep-clear" style="background:#f44336;color:white;">Clear</button>';
      html += '<div style="font-size:12px;color:#555;margin-top:6px;">Total episodes: ' + (data.episodes || 'Unknown') + '</div>';
      html += '</div>';
      

      html += '<div style="margin-top:8px;">';
      html += '<label><strong>Manga chapters read (if applicable)</strong></label><br>';
      html += '<button id="ch-decr">-</button> ';
      html += '<input id="ch-input" type="number" min="0" value="' + (prog.readChapters || 0) + '" style="width:80px;"> ';
      html += '<button id="ch-incr">+</button> ';
      html += '<button id="ch-save">Save</button> ';
      html += '<button id="ch-clear" style="background:#f44336;color:white;">Clear</button>';
      html += '</div>';
    } else { // manga
      html += '<div>';
      html += '<label><strong>Chapters read</strong></label><br>';
      html += '<button id="ch-decr">-</button> ';
      html += '<input id="ch-input" type="number" min="0" value="' + (prog.readChapters || 0) + '" style="width:80px;"> ';
      html += '<button id="ch-incr">+</button> ';
      html += '<button id="ch-save">Save</button> ';
      html += '<button id="ch-clear" style="background:#f44336;color:white;">Clear</button>';
      html += '<div style="font-size:12px;color:#555;margin-top:6px;">Total chapters: ' + (data.chapters || 'Unknown') + '</div>';
      html += '</div>';
    }

    // Watchlist toggle + delete all
    var inWL = getWatchlist().some(function(x){ return x.type === type && x.id === String(id); });
    html += '<div style="margin-top:12px;">';
    html += '<button id="toggle-wl">' + (inWL ? 'Remove from Watchlist' : 'Add to Watchlist') + '</button> ';
    html += '<button id="delete-all" style="background:#f44336;color:white;margin-left:8px;">Delete All Progress & Reviews</button> ';
    html += '<button id="close-btn" style="margin-left:8px;">Close</button>';
    html += '</div>';
    html += '<hr>';

    
    html += '<h3>Reviews</h3>';
    html += '<div id="reviews-area">';
    if (prog.reviews && prog.reviews.length > 0) {
      for (var ri=0; ri<prog.reviews.length; ri++) {
        var rv = prog.reviews[ri];
        html += '<div style="border:1px solid #eee;padding:8px;margin-bottom:8px;border-radius:4px;">';
        html += '<div style="display:flex;justify-content:space-between;align-items:center;">';
        html += '<div><strong>' + (rv.rating || '') + '/10</strong></div>';
        html += '<div><button class="edit-review" data-id="' + rv.id + '">Edit</button> <button class="del-review" data-id="' + rv.id + '">Delete</button></div>';
        html += '</div>';
        html += '<div style="margin-top:6px;white-space:pre-wrap;">' + escapeHtml(rv.text || '') + '</div>';
        html += '<small style="color:#666;">' + (rv.date ? new Date(rv.date).toLocaleString() : '') + '</small>';
        html += '</div>';
      }
    } else {
      html += '<p>No reviews yet.</p>';
    }
    html += '</div>';
    html += '<div style="margin-top:8px;">';
    html += '<label>Rating (1-10): <input id="new-rating" type="number" min="1" max="10" value="8" style="width:60px;"></label><br>';
    html += '<textarea id="new-review" rows="3" style="width:100%;margin-top:6px;" placeholder="Write your review..."></textarea><br>';
    html += '<button id="add-review" style="margin-top:6px;">Add Review</button>';
    html += '</div>';

    out.innerHTML = html;

    // close
    var closeBtn = document.getElementById('close-btn');
    if (closeBtn) closeBtn.addEventListener('click', function(){ window.close(); });

    // watchlist toggle
    var toggleBtn = document.getElementById('toggle-wl');
    if (toggleBtn) toggleBtn.addEventListener('click', function(){
      if (!getWatchlist().some(function(x){ return x.type === type && x.id === String(id); })) {
        addToWatchlist(type, id);
        this.textContent = 'Remove from Watchlist';
      } else {
        removeFromWatchlist(type, id);
        this.textContent = 'Add to Watchlist';
      }
    });

    // Episodes controls (anime only)
    var epInput = document.getElementById('ep-input');
    var epIncr = document.getElementById('ep-incr');
    var epDecr = document.getElementById('ep-decr');
    var epSave = document.getElementById('ep-save');
    var epClear = document.getElementById('ep-clear');

    if (epIncr) epIncr.addEventListener('click', function(){ epInput.value = Number(epInput.value || 0) + 1; });
    if (epDecr) epDecr.addEventListener('click', function(){ epInput.value = Math.max(0, Number(epInput.value || 0) - 1); });
    if (epSave) epSave.addEventListener('click', function(){
      prog.watchedEpisodes = Math.max(0, Number(epInput.value || 0));
      saveProgress(type, id, prog);
      alert('Episodes saved');
    });
    if (epClear) epClear.addEventListener('click', function(){
      prog.watchedEpisodes = 0;
      saveProgress(type, id, prog);
      if (epInput) epInput.value = 0;
    });

    // Chapters controls (both types share ch-input)
    var chInput = document.getElementById('ch-input');
    var chIncr = document.getElementById('ch-incr');
    var chDecr = document.getElementById('ch-decr');
    var chSave = document.getElementById('ch-save');
    var chClear = document.getElementById('ch-clear');

    if (chIncr) chIncr.addEventListener('click', function(){ chInput.value = Number(chInput.value || 0) + 1; });
    if (chDecr) chDecr.addEventListener('click', function(){ chInput.value = Math.max(0, Number(chInput.value || 0) - 1); });
    if (chSave) chSave.addEventListener('click', function(){
      prog.readChapters = Math.max(0, Number(chInput.value || 0));
      saveProgress(type, id, prog);
      alert('Chapters saved');
    });
    if (chClear) chClear.addEventListener('click', function(){
      prog.readChapters = 0;
      saveProgress(type, id, prog);
      if (chInput) chInput.value = 0;
    });

    // delete all progress & reviews
    var deleteAllBtn = document.getElementById('delete-all');
    if (deleteAllBtn) deleteAllBtn.addEventListener('click', function(){
      if (!confirm('Delete all progress & reviews for this item?')) return;
      deleteProgress(type, id);
      removeFromWatchlist(type, id);
      fetchAndRenderDetails(type, id);
    });

    // add review
    var addRev = document.getElementById('add-review');
    if (addRev) addRev.addEventListener('click', function(){
      var text = document.getElementById('new-review').value.trim();
      var rating = Number(document.getElementById('new-rating').value) || null;
      if (!text) { alert('Write review first'); return; }
      prog.reviews = prog.reviews || [];
      prog.reviews.unshift({ id: mkId(), text: text, rating: rating, date: (new Date()).toISOString() });
      saveProgress(type, id, prog);
      fetchAndRenderDetails(type, id);
    });

    // edit/delete review (delegation)
    var revArea = document.getElementById('reviews-area');
    if (revArea) {
      revArea.addEventListener('click', function(ev){
        var t = ev.target;
        if (!t) return;
        if (t.classList && t.classList.contains('del-review')) {
          var rid = t.dataset.id;
          if (!confirm('Delete review?')) return;
          prog.reviews = (prog.reviews || []).filter(function(rr){ return rr.id !== rid; });
          saveProgress(type, id, prog);
          fetchAndRenderDetails(type, id);
        } else if (t.classList && t.classList.contains('edit-review')) {
          var rid2 = t.dataset.id;
          var found = (prog.reviews || []).filter(function(rr){ return rr.id === rid2; })[0];
          if (!found) return;
          var newText = prompt('Edit review text:', found.text || '');
          if (newText === null) return;
          var newRatingStr = prompt('Edit rating (1-10):', found.rating || '');
          if (newRatingStr === null) return;
          var newRating = Math.min(10, Math.max(1, Number(newRatingStr) || found.rating || 0));
          found.text = newText.trim();
          found.rating = newRating;
          found.date = (new Date()).toISOString();
          saveProgress(type, id, prog);
          fetchAndRenderDetails(type, id);
        }
      });
    }

  })
  .catch(function(err){
    console.error('details fetch err', err);
    var out = document.getElementById('displayinfo');
    if (out) out.innerHTML = '<p>Error loading details.</p>';
  });
}


ipcRenderer.on('anime-details-id', function(ev, payload){
  
  if (!payload) return;
  if (typeof payload === 'string' || typeof payload === 'number') {
    fetchAndRenderDetails('anime', String(payload));
  } else if (typeof payload === 'object' && payload.type && payload.id) {
    fetchAndRenderDetails(payload.type, String(payload.id));
  }
});

ipcRenderer.on('open-details-window', function(ev, payload){
  if (!payload) return;
  if (typeof payload === 'object' && payload.type && payload.id) fetchAndRenderDetails(payload.type, String(payload.id));
  else if (typeof payload === 'string' || typeof payload === 'number') fetchAndRenderDetails('anime', String(payload));
});


function renderWatchlistPage() {
  var listEl = document.getElementById('list');
  if (!listEl) return;
  var wl = getWatchlist();
  if (!wl || wl.length === 0) { listEl.innerHTML = '<p>Your watchlist is empty.</p>'; return; }

  listEl.innerHTML = '<p>Loading watchlist...</p>';
  var html = '';
  var done = 0;

  for (var i=0;i<wl.length;i++) {
    (function(item){
      var type = item.type;
      var id = item.id;
      var url = (type === 'anime') ? ('https://api.jikan.moe/v4/anime/' + encodeURIComponent(id)) : ('https://api.jikan.moe/v4/manga/' + encodeURIComponent(id));
      fetch(url).then(function(r){ return r.json(); })
      .then(function(js){
        var d = js && js.data ? js.data : null;
        if (!d) {
          html += '<div style="border:1px solid #ddd;padding:8px;margin:8px;">Error loading ' + escapeHtml(id) + '</div>';
        } else {
          var img = (d.images && d.images.jpg) ? d.images.jpg.image_url : '';
          html += '<div style="border:1px solid #ddd;padding:8px;margin:8px;overflow:hidden;">'
               + '<img src="' + img + '" width="80" style="float:left;margin-right:8px;">'
               + '<div style="overflow:hidden;">'
               + '<b>' + escapeHtml(d.title) + '</b> <small>[' + escapeHtml(type) + ']</small><br>'
               + '<button class="wl-det" data-type="' + type + '" data-id="' + id + '">Details</button> '
               + '<button class="wl-rem" data-type="' + type + '" data-id="' + id + '" style="background:#f44336;color:white;">Remove</button>'
               + '</div><div style="clear:both;"></div></div>';
        }
      })
      .catch(function(e){
        console.error(e);
        html += '<div style="border:1px solid #ddd;padding:8px;margin:8px;">Error loading ' + escapeHtml(id) + '</div>';
      })
      .finally(function(){
        done++;
        if (done === wl.length) {
          listEl.innerHTML = html;
          
          var dets = listEl.querySelectorAll('.wl-det');
          for (var k=0;k<dets.length;k++){
            dets[k].addEventListener('click', function(){ ipcRenderer.send('open-details-window', { type: this.dataset.type, id: this.dataset.id }); });
          }
          var rems = listEl.querySelectorAll('.wl-rem');
          for (var k=0;k<rems.length;k++){
            rems[k].addEventListener('click', function(){
              var t = this.dataset.type;
              var idr = this.dataset.id;
              removeFromWatchlist(t, idr);
              renderWatchlistPage();
            });
          }
        }
      });
    })(wl[i]);
  }
}


document.addEventListener('DOMContentLoaded', function(){
  
  if (document.getElementById('searchInput') && document.getElementById('resultsList')) {
    
    if (!document.getElementById('search-type')) {
      var wrap = document.createElement('div');
      wrap.style.marginBottom = '8px';
      wrap.innerHTML = 'Search type: <select id="search-type"><option value="anime">Anime</option><option value="manga">Manga</option></select>';
      var container = document.getElementById('searchInput').parentNode;
      container.insertBefore(wrap, document.getElementById('searchInput'));
    }
    wireSearchPage();
  }

  
  if (document.getElementById('displayinfo')) {
    
  }

  // Watchlist page
  if (document.getElementById('list')) {
    var back = document.getElementById('back-btn');
    if (back) back.addEventListener('click', function(){ window.close(); });
    var clearAll = document.getElementById('clear-all');
    if (clearAll) clearAll.addEventListener('click', function(){ if (confirm('Clear watchlist?')) { saveWatchlist([]); renderWatchlistPage(); }});
    renderWatchlistPage();
  }
});


(function(){
    const btn = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.nav-links');
    if (!btn || !nav) return;
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      nav.classList.toggle('open');
    });

    // mark active link (based on current filename)
    const links = document.querySelectorAll('.nav-link');
    const path = window.location.pathname.split('/').pop() || 'search.html';
    links.forEach(a => {
      const href = a.getAttribute('href').split('/').pop();
      if (href === path) a.classList.add('active');
    });
  })();

  let slideIndex = 0;
showSlides();

function showSlides() {
  let slides = document.getElementsByClassName("slide");
  for (let i = 0; i < slides.length; i++) {
    slides[i].style.display = "none"; 
  }
  slideIndex++;
  if (slideIndex > slides.length) { slideIndex = 1 }
  slides[slideIndex - 1].style.display = "block";
  setTimeout(showSlides, 3000); // Change image every 3 seconds
}
