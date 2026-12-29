'use strict';
const $ = selector => document.querySelector(selector);
const audio = $('#sound');
const play = $('#play');
const seek = $('#wave input');
const note = $('#note');
const save = $('#save');
const canvas = $('canvas').getContext('2d');
const variants = Array.from(document.querySelectorAll('.versions button'));
const storageKey = document.body.dataset.storage;
const positions = {};
let track, favorite, wave, pendingTime;

try {
  favorite = localStorage.getItem(storageKey);
} catch {}

function draw() {
  const t = pendingTime ?? audio.currentTime;
  const label = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');
  seek.value = t;
  seek.setAttribute('aria-valuetext', label);
  $('output').value = label;
  canvas.clearRect(0,0,800,104);
  wave.forEach((height,i) => {
    canvas.fillStyle = i / wave.length < t / seek.max ? '#ff9361' : '#b0a1a5';
    canvas.fillRect(i*8,52-height,5,height*2);
  });
}

function start() {
  audio.play().catch(error => {
    if (error.name !== 'AbortError') note.textContent = '재생할 수 없습니다. 연결을 확인해 주세요.';
  });
}

function jump(seconds) {
  if (audio.readyState >= 1) {
    pendingTime = undefined;
    audio.currentTime = seconds;
  } else {
    pendingTime = seconds;
  }
  draw();
}

function showFavorite() {
  const picked = favorite === track.dataset.side;
  save.textContent = (picked ? '♥  ' : '♡  ') + track.querySelector('b').textContent +
    (picked ? ' 선택됨 · 선택 취소' : ' 선택하기');
  save.setAttribute('aria-pressed', picked);
}

function select(next) {
  if (track === next) return;
  const playing = !audio.paused;
  if (track) positions[track.dataset.side] = pendingTime ?? audio.currentTime;
  track = next;
  wave = track.dataset.wave.split(',').map(Number);
  audio.src = track.dataset.src;
  seek.max = track.dataset.length;
  for (const button of variants) button.setAttribute('aria-pressed', button === track);
  $('#side').textContent = 'SIDE ' + track.dataset.side + '   /   02';
  if ($('#download')) $('#download').href = track.dataset.src;
  note.textContent = '선택은 이 브라우저에 저장됩니다.';
  showFavorite();
  jump(positions[track.dataset.side] || 0);
  if (playing) start();
}

audio.ontimeupdate = draw;
audio.onloadedmetadata = () => {
  if (Number.isFinite(audio.duration)) seek.max = audio.duration;
  if (pendingTime) jump(pendingTime);
  else pendingTime = undefined;
  draw();
};
audio.onplay = audio.onpause = () => {
  play.textContent = audio.paused ? '▶' : 'Ⅱ';
  play.setAttribute('aria-label', audio.paused ? '재생' : '일시정지');
};
seek.oninput = () => jump(Number(seek.value));
play.onclick = () => audio.paused ? start() : audio.pause();
for (const button of variants) {
  button.onclick = () => {
    select(button);
    history.replaceState(null, '', '#' + track.dataset.side);
  };
}
for (const button of document.querySelectorAll('[data-seek]')) {
  button.onclick = () => {
    jump(Number(button.dataset.seek.split(' ')[variants.indexOf(track)]));
    start();
  };
}
save.onclick = () => {
  favorite = favorite === track.dataset.side ? '' : track.dataset.side;
  showFavorite();
  try {
    localStorage.setItem(storageKey, favorite);
    note.textContent = favorite ? '이 브라우저에 선택을 저장했습니다.' : '선택을 취소했습니다.';
  } catch {
    note.textContent = '이 화면에서만 선택이 유지됩니다.';
  }
};
$('#share').onclick = async () => {
  const url = location.href.split('#')[0] + '#' + track.dataset.side;
  try {
    await navigator.clipboard.writeText(url);
    note.textContent = track.querySelector('b').textContent + ' 링크를 복사했습니다.';
  } catch {
    prompt('링크 복사',url);
  }
};
function init() {
  const id = /^#[AB]$/.test(location.hash) ? location.hash[1] : favorite;
  select(variants.find(button => button.dataset.side === id) || variants[0]);
}
window.addEventListener('hashchange',init);
window.addEventListener('pagehide',() => audio.pause());
init();
