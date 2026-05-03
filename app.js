document.addEventListener("DOMContentLoaded", () => {

const supabase = window.supabase.createClient(
  "https://puygyncxyjqagnwdhujv.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB1eWd5bmN4eWpxYWdud2RodWp2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MTIzNTMsImV4cCI6MjA5MzE4ODM1M30.xzHn17uh9fxlgT7TL6yjuNBY5g9KCmcqSRy8xRk04Mg"
);

/* ================= STATE ================= */
let currentScreen = "identity";
let currentKelas = null;
let currentMapel = null;
let questions = [];
let index = 0;
let score = 0;
let answered = false;

/* ================= SAVE / LOAD ================= */
function saveProgress(){
  localStorage.setItem("quiz_progress", JSON.stringify({
    currentScreen,
    currentKelas,
    currentMapel,
    questions,
    index,
    score
  }));
}

function loadProgress(){
  const data = localStorage.getItem("quiz_progress");
  if(!data) return false;

  const p = JSON.parse(data);

  currentScreen = p.currentScreen || "kelas";
  currentKelas = p.currentKelas;
  currentMapel = p.currentMapel;
  questions = p.questions || [];
  index = p.index || 0;
  score = p.score || 0;

  return true;
}

/* ================= SCREEN CONTROL ================= */
function show(screen){
  document.querySelectorAll(".screen").forEach(s=>{
    s.classList.remove("active");
  });

  const el = document.getElementById(screen);
  // ================= FIX UTAMA =================
  if(screen === "mapel") renderMapel();
  if(screen === "info") renderInfo();
  if(screen === "kelas") renderKelas();


  if(el) el.classList.add("active");

  currentScreen = screen;
  updateBackButton();
  updateTopName();

  saveProgress();
}

/* ================= TOP NAME ================= */
function updateTopName(){
  const nama = localStorage.getItem("nama");
  if(!nama) return;

  const el = document.getElementById("topName");
  if(el) el.innerText = nama.split(" ")[0];
}

/* ================= BACK BUTTON ================= */
function updateBackButton(){
  const back = document.getElementById("backBtn");

  back.onclick = null;

  if(currentScreen === "kelas") back.classList.add("hidden");
  else back.classList.remove("hidden");

  if(currentScreen === "mapel") back.onclick = ()=>show("kelas");
  if(currentScreen === "info") back.onclick = ()=>show("mapel");
  if(currentScreen === "quiz") back.onclick = openConfirm;
  if(currentScreen === "result") back.onclick = ()=>show("mapel");
}

/* ================= CONFIRM ================= */
function openConfirm(){
  document.getElementById("confirmModal").classList.add("active");
  document.body.classList.add("modal-open");
}

window.closeConfirm = ()=>{
  document.getElementById("confirmModal").classList.remove("active");
  document.body.classList.remove("modal-open");
};

window.confirmExit = ()=>{
  localStorage.removeItem("quiz_progress");

  index = 0;
  score = 0;
  questions = [];

  closeConfirm();
  show("mapel");
};

/* ================= PROFILE ================= */
document.getElementById("profileBtn").onclick = ()=>{
  document.getElementById("profileModal").classList.add("active");

  document.getElementById("profileNama").innerText = localStorage.getItem("nama");
  document.getElementById("profileAbsen").innerText = "Absen: " + localStorage.getItem("absen");
};

window.closeProfile = ()=>{
  document.getElementById("profileModal").classList.remove("active");
};

window.logout = ()=>{
  localStorage.clear();
  location.reload();
};

/* ================= START ================= */
document.getElementById("startBtn").onclick = ()=>{
  const nama = document.getElementById("nama").value;
  const absen = document.getElementById("absen").value;

  if(!nama || !absen) return;

  localStorage.setItem("nama", nama);
  localStorage.setItem("absen", absen);

  document.getElementById("identity").classList.remove("active");

  renderKelas();
  show("kelas");
};

/* ================= RENDER ================= */
function renderKelas(){
  document.getElementById("kelas").innerHTML = `
    <h2>Halo, ${localStorage.getItem("nama")}</h2>
    <div class="card" onclick="selectKelas(7)">Kelas 7</div>
    <div class="card" onclick="selectKelas(8)">Kelas 8</div>
  `;
}

window.selectKelas = (k)=>{
  currentKelas = k;
  renderMapel();
  show("mapel");
};

function renderMapel(){
  document.getElementById("mapel").innerHTML = `
    <h2>Pilih Mapel</h2>

    <div class="grid">

      <div class="card" onclick="selectMapel('IPA')">
        IPA
      </div>

      <div class="card" onclick="selectMapel('Matematika')">
        Matematika
      </div>

      <div class="card" onclick="selectMapel('Bahasa Indonesia')">
        Bahasa Indonesia
      </div>

      <div class="card" onclick="selectMapel('Bahasa Inggris')">
        Bahasa Inggris
      </div>

      <div class="card" onclick="selectMapel('PJOK')">
        PJOK
      </div>

      <div class="card" onclick="selectMapel('PPKn')">
        PPKn
      </div>

    </div>
  `;
}

window.selectMapel = (m)=>{
  currentMapel = m;
  renderInfo();
  show("info");
};

function renderInfo(){
  document.getElementById("info").innerHTML = `
    <h2>${currentMapel}</h2>
    <button onclick="startQuiz()">Start Quiz</button>
  `;
}

/* ================= QUIZ ================= */
window.startQuiz = async ()=>{
  const { data } = await supabase
    .from("questions")
    .select("*")
    .eq("kelas", currentKelas)
    .eq("mapel", currentMapel);

  questions = data.sort(()=>Math.random()-0.5);
  index = 0;
  score = 0;

  show("quiz");
  loadQuestion();
};

function loadQuestion(){
  answered = false;

  const q = questions[index];
  if(!q) return showResult();

  let html = `<h3>${q.question}</h3>`;

  if(q.type === "pg"){
    ["A","B","C","D"].forEach(opt=>{
      const val = q["option_"+opt.toLowerCase()];
      if(val){
        html += `<button class="opt" data-opt="${opt}">${val}</button>`;
      }
    });
  } else {
    html += `<textarea id="essay"></textarea>
             <button onclick="nextEssay()">Next</button>`;
  }

  html += `<div id="nextWrap"></div>`;

  document.getElementById("quiz").innerHTML = html;

  document.querySelectorAll(".opt").forEach(btn=>{
    btn.onclick = ()=>answer(btn, btn.dataset.opt);
  });

  saveProgress(); // penting
}

function answer(btn,opt){
  if(answered) return;
  answered = true;

  const q = questions[index];

  document.querySelectorAll(".opt").forEach(b=>{
    b.disabled = true;
    if(b.dataset.opt === q.answer){
      b.classList.add("correct");
    }
  });

  if(opt !== q.answer){
    btn.classList.add("wrong");
  } else {
    score++;
  }

  const nextBtn = document.createElement("button");
  nextBtn.innerText = "Next";
  nextBtn.onclick = nextStep;

  document.getElementById("nextWrap").appendChild(nextBtn);

  saveProgress(); // FIX BUG UTAMA
}

window.nextEssay = ()=>{
  const val = document.getElementById("essay").value;
  if(!val) return;
  nextStep();
};

function nextStep(){
  if(index >= questions.length - 1){
    return showResult();
  }

  index++;
  loadQuestion();
}

/* ================= RESULT ================= */
async function showResult(){
  await supabase.from("submissions").insert([{
    name: localStorage.getItem("nama"),
    absen: localStorage.getItem("absen"),
    kelas: currentKelas,
    mapel: currentMapel,
    score
  }]);

  localStorage.removeItem("quiz_progress");

   const { data } = await supabase
    .from("submissions")
    .select("*")
    .eq("kelas", currentKelas)
    .eq("mapel", currentMapel)
    .order("score", { ascending: false });

  let html = `
    <h2>Skor kamu: ${score}</h2>
    <h3>Leaderboard</h3>
  `;

  data.forEach((d, i)=>{
    const isYou =
      d.name === localStorage.getItem("nama") &&
      d.score === score;

    html += `
      <div class="card" style="${isYou ? "border:2px solid #6C63FF;" : ""}">
        #${i+1} ${d.name} - ${d.score}
      </div>
    `;
  });

  html += `<button onclick="goBackToMapel()">Kembali</button>`;

  // 5. tampilkan
  show("result");
  document.getElementById("result").innerHTML = html;
}

/* ================= INIT FIX ================= */
(function init(){

  const hasName = localStorage.getItem("nama");
  const hasProgress = loadProgress();

  if(!hasName){
    show("identity");
    return;
  }

  document.getElementById("identity").classList.remove("active");

  renderKelas();

  // default fallback
  if(!hasProgress){
    currentScreen = "kelas";
    show("kelas");
    return;
  }

  // ===================== RESTORE FLOW =====================

  if(currentScreen === "kelas"){
    show("kelas");
  }

  else if(currentScreen === "mapel"){
    renderMapel();   // 🔥 FIX 1
    show("mapel");
  }

  else if(currentScreen === "info"){
    renderInfo();    // 🔥 FIX 2
    show("info");
  }

  else if(currentScreen === "quiz"){
    if(!questions.length){
      show("mapel");
      return;
    }

    show("quiz");
    loadQuestion();
  }

  else if(currentScreen === "result"){
    show("result");
  }

})();

// ================= FIX BACK RESULT =================
window.goBackToMapel = ()=>{
  currentScreen = "mapel";
  renderMapel();
  show("mapel");
};

});