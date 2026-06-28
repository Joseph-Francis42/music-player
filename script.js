// Music Player Logic & Engine

const musicList = [
  {
    name: "Acoustic Horizon",
    artist: "Nordic Breeze",
    img: "assets/images/cover1.png",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    synthFreq: 440, // A4 harmonic fallback
    duration: "3:45"
  },
  {
    name: "Sunset Melody",
    artist: "Solaris Chill",
    img: "assets/images/cover2.png",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    synthFreq: 523.25, // C5 harmonic fallback
    duration: "4:12"
  },
  {
    name: "Midnight Pulse",
    artist: "Echo Wave",
    img: "assets/images/cover3.png",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    synthFreq: 349.23, // F4 harmonic fallback
    duration: "3:20"
  }
];

// DOM Elements
const playerCard = document.querySelector(".player-card");
const albumArt = document.querySelector("#album-art");
const songName = document.querySelector("#song-name");
const songArtist = document.querySelector("#song-artist");
const mainAudio = document.querySelector("#main-audio");

const playPauseBtn = document.querySelector("#play-pause-btn");
const playPauseIcon = document.querySelector("#play-pause-icon");
const prevBtn = document.querySelector("#prev-btn");
const nextBtn = document.querySelector("#next-btn");
const repeatBtn = document.querySelector("#repeat-btn");
const shuffleBtn = document.querySelector("#shuffle-btn");

const progressContainer = document.querySelector("#progress-container");
const progressBar = document.querySelector("#progress-bar");
const currentTimeSpan = document.querySelector("#current-time");
const maxDurationSpan = document.querySelector("#max-duration");

const volumeSlider = document.querySelector("#volume-slider");
const muteBtn = document.querySelector("#mute-btn");
const volumeIcon = document.querySelector("#volume-icon");

const playlistToggleBtn = document.querySelector("#playlist-toggle-btn");
const closePlaylistBtn = document.querySelector("#close-playlist-btn");
const playlistPanel = document.querySelector("#playlist-panel");
const playlistItemsContainer = document.querySelector("#playlist-items");

// State Variables
let musicIndex = 0;
let isPlaying = false;
let isRepeat = false; // false, 'one', 'all'
let isShuffle = false;
let lastVolume = 0.8;

// Web Audio API Synth Fallback Engine (Ensures reliable audio playing even if external CDN is blocked)
let audioCtx = null;
let synthOscillator = null;
let synthGain = null;
let isSynthMode = false;
let synthInterval = null;

function initSynthAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
  }
}

function startSynthMelody(baseFreq) {
  stopSynthMelody();
  initSynthAudio();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  
  synthGain = audioCtx.createGain();
  synthGain.gain.setValueAtTime(volumeSlider.value / 100 * 0.15, audioCtx.currentTime);
  synthGain.connect(audioCtx.destination);

  const notes = [0, 2, 4, 7, 9, 12, 7, 4];
  let noteIdx = 0;

  synthInterval = setInterval(() => {
    if (!isPlaying || !isSynthMode) return;
    const osc = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();
    
    const freq = baseFreq * Math.pow(2, notes[noteIdx] / 12);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    noteGain.gain.setValueAtTime(volumeSlider.value / 100 * 0.12, audioCtx.currentTime);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.4);
    
    osc.connect(noteGain);
    noteGain.connect(synthGain);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.45);
    
    noteIdx = (noteIdx + 1) % notes.length;
  }, 300);
}

function stopSynthMelody() {
  if (synthInterval) {
    clearInterval(synthInterval);
    synthInterval = null;
  }
}

// Load Song Details
function loadMusic(index) {
  const song = musicList[index];
  songName.innerText = song.name;
  songArtist.innerText = song.artist;
  albumArt.src = song.img;
  mainAudio.src = song.src;
  maxDurationSpan.innerText = song.duration;
  progressBar.style.width = "0%";
  currentTimeSpan.innerText = "0:00";

  updatePlaylistActive();
}

// Play Music Function
function playMusic() {
  isPlaying = true;
  playerCard.classList.add("playing");
  playPauseIcon.className = "ri-pause-fill";
  playPauseBtn.title = "Pause";

  const playPromise = mainAudio.play();
  if (playPromise !== undefined) {
    playPromise.catch(error => {
      console.log("Network audio playback fallback to synth mode:", error);
      isSynthMode = true;
      startSynthMelody(musicList[musicIndex].synthFreq);
    });
  }
}

// Pause Music Function
function pauseMusic() {
  isPlaying = false;
  playerCard.classList.remove("playing");
  playPauseIcon.className = "ri-play-fill";
  playPauseBtn.title = "Play";
  mainAudio.pause();
  stopSynthMelody();
}

// Toggle Play/Pause
playPauseBtn.addEventListener("click", () => {
  if (isPlaying) {
    pauseMusic();
  } else {
    playMusic();
  }
});

// Prev Song
function prevMusic() {
  if (isShuffle) {
    let randomIndex = Math.floor(Math.random() * musicList.length);
    while (randomIndex === musicIndex) {
      randomIndex = Math.floor(Math.random() * musicList.length);
    }
    musicIndex = randomIndex;
  } else {
    musicIndex = (musicIndex - 1 + musicList.length) % musicList.length;
  }
  loadMusic(musicIndex);
  playMusic();
}

// Next Song
function nextMusic() {
  if (isShuffle) {
    let randomIndex = Math.floor(Math.random() * musicList.length);
    while (randomIndex === musicIndex) {
      randomIndex = Math.floor(Math.random() * musicList.length);
    }
    musicIndex = randomIndex;
  } else {
    musicIndex = (musicIndex + 1) % musicList.length;
  }
  loadMusic(musicIndex);
  playMusic();
}

prevBtn.addEventListener("click", prevMusic);
nextBtn.addEventListener("click", nextMusic);

// Update Progress Bar & Time
mainAudio.addEventListener("timeupdate", (e) => {
  const currentTime = e.target.currentTime;
  const duration = e.target.duration;

  if (duration) {
    const progressPercent = (currentTime / duration) * 100;
    progressBar.style.width = `${progressPercent}%`;

    // Calculate current time
    let currentMin = Math.floor(currentTime / 60);
    let currentSec = Math.floor(currentTime % 60);
    if (currentSec < 10) currentSec = `0${currentSec}`;
    currentTimeSpan.innerText = `${currentMin}:${currentSec}`;

    // Calculate duration time
    let totalMin = Math.floor(duration / 60);
    let totalSec = Math.floor(duration % 60);
    if (totalSec < 10) totalSec = `0${totalSec}`;
    maxDurationSpan.innerText = `${totalMin}:${totalSec}`;
  }
});

// Synth Mode simulated timer when offline
let synthTimeCounter = 0;
setInterval(() => {
  if (isPlaying && isSynthMode) {
    synthTimeCounter++;
    let currentMin = Math.floor(synthTimeCounter / 60);
    let currentSec = Math.floor(synthTimeCounter % 60);
    if (currentSec < 10) currentSec = `0${currentSec}`;
    currentTimeSpan.innerText = `${currentMin}:${currentSec}`;
    progressBar.style.width = `${(synthTimeCounter % 200) / 2}%`;
  }
}, 1000);

// Seek functionality on progress bar click
progressContainer.addEventListener("click", (e) => {
  const progressWidth = progressContainer.clientWidth;
  const clickedOffsetX = e.offsetX;
  const songDuration = mainAudio.duration;

  if (songDuration && !isSynthMode) {
    mainAudio.currentTime = (clickedOffsetX / progressWidth) * songDuration;
  }
});

// Repeat Mode Toggle
repeatBtn.addEventListener("click", () => {
  if (!isRepeat) {
    isRepeat = 'all';
    repeatBtn.classList.add("active");
    repeatBtn.title = "Repeat (All)";
  } else if (isRepeat === 'all') {
    isRepeat = 'one';
    repeatBtn.querySelector("i").className = "ri-repeat-one-line";
    repeatBtn.title = "Repeat (One)";
  } else {
    isRepeat = false;
    repeatBtn.classList.remove("active");
    repeatBtn.querySelector("i").className = "ri-repeat-2-line";
    repeatBtn.title = "Repeat (Off)";
  }
});

// Shuffle Mode Toggle
shuffleBtn.addEventListener("click", () => {
  isShuffle = !isShuffle;
  shuffleBtn.classList.toggle("active", isShuffle);
  shuffleBtn.title = isShuffle ? "Shuffle (On)" : "Shuffle (Off)";
});

// Auto Next Track on Ended
mainAudio.addEventListener("ended", () => {
  if (isRepeat === 'one') {
    mainAudio.currentTime = 0;
    playMusic();
  } else {
    nextMusic();
  }
});

// Volume Controls
volumeSlider.addEventListener("input", (e) => {
  const value = e.target.value;
  mainAudio.volume = value / 100;
  if (synthGain && audioCtx) {
    synthGain.gain.setValueAtTime(value / 100 * 0.15, audioCtx.currentTime);
  }
  updateVolumeIcon(value);
});

function updateVolumeIcon(value) {
  if (value == 0) {
    volumeIcon.className = "ri-volume-mute-fill";
  } else if (value < 50) {
    volumeIcon.className = "ri-volume-down-fill";
  } else {
    volumeIcon.className = "ri-volume-up-fill";
  }
}

muteBtn.addEventListener("click", () => {
  if (mainAudio.volume > 0) {
    lastVolume = volumeSlider.value;
    volumeSlider.value = 0;
    mainAudio.volume = 0;
    updateVolumeIcon(0);
  } else {
    volumeSlider.value = lastVolume || 80;
    mainAudio.volume = volumeSlider.value / 100;
    updateVolumeIcon(volumeSlider.value);
  }
});

// Build Playlist UI
function renderPlaylist() {
  playlistItemsContainer.innerHTML = "";
  musicList.forEach((song, i) => {
    const li = document.createElement("li");
    li.className = `playlist-item ${i === musicIndex ? "active" : ""}`;
    li.setAttribute("onclick", `selectPlaylistTrack(${i})`);

    li.innerHTML = `
      <img src="${song.img}" alt="${song.name}">
      <div class="playlist-item-info">
        <div class="item-title">${song.name}</div>
        <div class="item-artist">${song.artist}</div>
      </div>
      <div class="item-duration">${song.duration}</div>
    `;
    playlistItemsContainer.appendChild(li);
  });
}

function updatePlaylistActive() {
  const items = playlistItemsContainer.querySelectorAll(".playlist-item");
  items.forEach((item, i) => {
    item.classList.toggle("active", i === musicIndex);
  });
}

window.selectPlaylistTrack = function(index) {
  musicIndex = index;
  loadMusic(musicIndex);
  playMusic();
};

// Playlist Sidebar Toggle
playlistToggleBtn.addEventListener("click", () => {
  playlistPanel.classList.toggle("show");
});

closePlaylistBtn.addEventListener("click", () => {
  playlistPanel.classList.remove("show");
});

// Keyboard Shortcuts
document.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    playPauseBtn.click();
  } else if (e.code === "ArrowLeft") {
    if (mainAudio.duration) mainAudio.currentTime = Math.max(0, mainAudio.currentTime - 5);
  } else if (e.code === "ArrowRight") {
    if (mainAudio.duration) mainAudio.currentTime = Math.min(mainAudio.duration, mainAudio.currentTime + 5);
  } else if (e.code === "ArrowUp") {
    e.preventDefault();
    volumeSlider.value = Math.min(100, parseInt(volumeSlider.value) + 5);
    volumeSlider.dispatchEvent(new Event('input'));
  } else if (e.code === "ArrowDown") {
    e.preventDefault();
    volumeSlider.value = Math.max(0, parseInt(volumeSlider.value) - 5);
    volumeSlider.dispatchEvent(new Event('input'));
  }
});

// Initial Setup
window.addEventListener("load", () => {
  renderPlaylist();
  loadMusic(musicIndex);
  mainAudio.volume = volumeSlider.value / 100;
});
