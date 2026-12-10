(() => {
  'use strict';
  const journal = window.TRAVEL_JOURNAL;
  if (!journal || !Array.isArray(journal.days)) return;
  const days = journal.days;
  const requestedDate = location.hash.match(/^#day\/(\d{4}-\d{2}-\d{2})$/)?.[1];
  const initialDate = days.some((day) => day.date === requestedDate) ? requestedDate : days[0]?.date;
  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const shortDate = (value) => value.slice(5).replace('-', '.');
  const dateLabel = (value) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${value}T12:00:00`));
  const weekday = (value) => new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date(`${value}T12:00:00`)).toUpperCase();
  const photos = [];
  const photoIndices = new Map();
  days.forEach((day) => (day.photos || []).forEach((photo) => { photoIndices.set(photo.src, photos.length); photos.push({ ...photo, date: day.date, place: day.place }); }));
  const image = (photo) => `<img src="${escapeHTML(photo.src)}" alt="${escapeHTML(photo.alt)}" width="${photo.width}" height="${photo.height}" loading="lazy" decoding="async">`;
  function storyPhoto(photo, position) {
    return `<figure class="stop-photo"><button type="button" data-photo-index="${photoIndices.get(photo.src)}" aria-label="${escapeHTML(photo.alt)} — 크게 보기">${image(photo)}</button><figcaption><span>PHOTO ${String(position + 1).padStart(2, '0')}</span><span>${escapeHTML(photo.caption)}</span></figcaption></figure>`;
  }
  function dayStop(day, index) {
    const ownPhotos = day.photos || [];
    const scenes = day.scenes || [];
    const sceneNotes = scenes.length || day.note ? `<details class="scene-notes"><summary>그날의 세부 장면${scenes.length ? ` · ${scenes.length}` : ''}</summary>${scenes.length ? `<div class="scene-grid">${scenes.map((scene) => `<section><h4>${escapeHTML(scene.title)}</h4><p>${escapeHTML(scene.text)}</p></section>`).join('')}</div>` : ''}${day.note ? `<p class="record-note">${escapeHTML(day.note)}</p>` : ''}</details>` : '';
    return `<details class="day-stop" id="day/${escapeHTML(day.date)}" data-date="${escapeHTML(day.date)}"${day.date === initialDate ? ' open' : ''}><summary class="day-sign"><span class="day-number"><strong>${day.date.slice(-2)}</strong><span>AUG<br>${weekday(day.date)}</span></span><span class="sign-title"><h3>${escapeHTML(day.title)}</h3><p>${escapeHTML(day.place)} · ${ownPhotos.length}장의 사진</p></span>${ownPhotos[0] ? `<img class="sign-thumb" src="${escapeHTML(ownPhotos[0].src)}" alt="" width="${ownPhotos[0].width}" height="${ownPhotos[0].height}" loading="lazy">` : '<span class="sign-no-photo">RETURN<br>JOURNEY</span>'}<span class="sign-toggle" aria-hidden="true"></span></summary><div class="day-body"><div class="story-intro"><span>DAY ${String(index + 1).padStart(2, '0')}<br>${shortDate(day.date)}</span><p>${escapeHTML(day.lead)}</p></div><div class="story-copy">${(day.paragraphs || []).map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join('')}</div>${ownPhotos.length ? `<div class="stop-photos${ownPhotos.length === 1 ? ' one-photo' : ''}">${ownPhotos.map(storyPhoto).join('')}</div>` : '<p class="day-empty">이 날짜에 연결된 사진은 없습니다. 남아 있는 귀국 일정으로 마지막 페이지를 남겼습니다.</p>'}${sceneNotes}</div></details>`;
  }
  document.querySelector('#day-stops').innerHTML = days.map(dayStop).join('');
  const posterSelections = ['assets/photos/2025-08-17-02.jpg', 'assets/photos/2025-08-19-01.jpg'].map((src) => photos.find((photo) => photo.src === src)).filter(Boolean);
  document.querySelector('#poster-small-photos').innerHTML = posterSelections.map((photo) => `<figure><button type="button" data-photo-index="${photoIndices.get(photo.src)}" aria-label="${escapeHTML(photo.alt)} — 크게 보기">${image(photo)}</button><figcaption><span>${escapeHTML(photo.caption)}</span><span>${shortDate(photos[photoIndices.get(photo.src)].date)}</span></figcaption></figure>`).join('');
  document.querySelector('#poster-temple-button').dataset.photoIndex = photoIndices.get(journal.hero.src);
  const details = [...document.querySelectorAll('.day-stop')];
  function openDay(date, scroll = true) {
    const target = details.find((item) => item.dataset.date === date);
    if (!target) return;
    details.forEach((item) => { item.open = item === target; });
    if (scroll) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'auto', block: 'start' }));
  }
  function followHash() {
    const match = location.hash.match(/^#day\/(\d{4}-\d{2}-\d{2})$/);
    if (match) openDay(match[1]);
  }
  details.forEach((item) => item.querySelector('.day-sign').addEventListener('click', (event) => {
    event.preventDefault();
    if (item.open) item.open = false;
    else {
      openDay(item.dataset.date);
      if (location.hash !== `#day/${item.dataset.date}`) history.replaceState(null, '', `#day/${item.dataset.date}`);
    }
  }));
  window.addEventListener('hashchange', followHash);
  window.addEventListener('popstate', followHash);
  requestAnimationFrame(followHash);

  let albumDate = 'all';
  let albumIndices = photos.map((_, index) => index);
  const filters = document.querySelector('#photo-filters');
  const board = document.querySelector('#photo-board');
  filters.innerHTML = `<button class="photo-filter" type="button" data-photo-date="all" aria-pressed="true">전체 <span>${photos.length}</span></button>${days.map((day) => `<button class="photo-filter" type="button" data-photo-date="${day.date}" aria-pressed="false">${shortDate(day.date)} <span>${(day.photos || []).length}</span></button>`).join('')}`;
  function renderAlbum() {
    albumIndices = photos.map((photo, index) => ({ photo, index })).filter(({ photo }) => albumDate === 'all' || photo.date === albumDate).map(({ index }) => index);
    board.innerHTML = albumIndices.length ? albumIndices.map((index) => { const photo = photos[index]; return `<li><button class="board-photo" type="button" data-photo-index="${index}" aria-label="${escapeHTML(dateLabel(photo.date))} · ${escapeHTML(photo.alt)} — 크게 보기">${image(photo)}<span class="board-caption"><span>${escapeHTML(photo.caption)}</span><time datetime="${photo.date}">${shortDate(photo.date)}</time></span></button></li>`; }).join('') : '<li class="album-empty">이 날짜에는 연결된 사진이 없습니다.<br>날짜별 이야기에서 남아 있는 귀국 일정을 볼 수 있어요.</li>';
    document.querySelector('#photo-count').textContent = `${albumDate === 'all' ? '여섯 날의 모든 장면' : albumDate.replaceAll('-', '.')} · ${albumIndices.length}장의 사진`;
    filters.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.photoDate === albumDate)));
    board.scrollLeft = 0;
  }
  filters.addEventListener('click', (event) => {
    const button = event.target.closest('[data-photo-date]');
    if (!button) return;
    albumDate = button.dataset.photoDate;
    renderAlbum();
  });
  renderAlbum();
  const dialog = document.querySelector('#photo-dialog');
  let viewerIndices = [];
  let viewerPosition = 0;
  let opener;
  function renderPhoto() {
    const photo = photos[viewerIndices[viewerPosition]];
    document.querySelector('#viewer-image').src = photo.src;
    document.querySelector('#viewer-image').alt = photo.alt;
    document.querySelector('#viewer-caption').textContent = `${dateLabel(photo.date)} · ${photo.place} · ${photo.caption}`;
    document.querySelector('#viewer-counter').textContent = `${String(viewerPosition + 1).padStart(2, '0')} / ${String(viewerIndices.length).padStart(2, '0')}`;
    document.querySelector('#photo-prev').disabled = viewerIndices.length < 2;
    document.querySelector('#photo-next').disabled = viewerIndices.length < 2;
  }
  function openPhoto(index, trigger) {
    if (!photos[index]) return;
    const day = trigger.closest('.day-stop');
    viewerIndices = day ? photos.map((photo, ownIndex) => ({ photo, ownIndex })).filter(({ photo }) => photo.date === day.dataset.date).map(({ ownIndex }) => ownIndex) : trigger.closest('#photo-board') ? [...albumIndices] : photos.map((_, ownIndex) => ownIndex);
    viewerPosition = viewerIndices.indexOf(index);
    if (viewerPosition < 0) return;
    opener = trigger;
    renderPhoto();
    dialog.showModal();
    document.body.classList.add('photo-open');
    document.querySelector('#photo-close').focus();
  }
  function stepPhoto(step) {
    if (!viewerIndices.length) return;
    viewerPosition = (viewerPosition + step + viewerIndices.length) % viewerIndices.length;
    renderPhoto();
  }
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-photo-index]');
    if (trigger) openPhoto(Number(trigger.dataset.photoIndex), trigger);
  });
  document.querySelector('#photo-prev').addEventListener('click', () => stepPhoto(-1));
  document.querySelector('#photo-next').addEventListener('click', () => stepPhoto(1));
  document.querySelector('#photo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { document.body.classList.remove('photo-open'); opener?.focus({ preventScroll: true }); });
  dialog.addEventListener('keydown', (event) => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); stepPhoto(event.key === 'ArrowLeft' ? -1 : 1); } });
  dialog.addEventListener('click', (event) => { if (event.target !== dialog) return; const rect = dialog.querySelector('figure').getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); });
  document.querySelector('#copy-link').addEventListener('click', async () => { const status = document.querySelector('#copy-status'); try { await navigator.clipboard.writeText(location.href); status.textContent = '페이지 링크를 복사했습니다.'; } catch { status.textContent = '주소창의 링크를 복사해 주세요.'; } });
})();
