const passwordText = document.getElementById("passwordText");
const passwordBox = document.getElementById("passwordBox");
const copyBtn = document.getElementById("copyBtn");
const refreshBtn = document.getElementById("refreshBtn");
const generateBtn = document.getElementById("generateBtn");
const lengthRange = document.getElementById("lengthRange");
const lengthBadge = document.getElementById("lengthBadge");
const strengthText = document.getElementById("strengthText");
const strengthSegments = document.querySelectorAll(".strength-segment");
const historyList = document.getElementById("historyList");
const historyEmpty = document.getElementById("historyEmpty");
const clearHistoryBtn = document.getElementById("clearHistory");
const toast = document.getElementById("toast");

const uppercaseEl = document.getElementById("uppercase");
const lowercaseEl = document.getElementById("lowercase");
const numbersEl = document.getElementById("numbers");
const symbolsEl = document.getElementById("symbols");
const excludeSimilarEl = document.getElementById("excludeSimilar");

const CHARS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
};

const SIMILAR = /[il1Lo0O]/g;

let history = JSON.parse(localStorage.getItem("pwHistory") || "[]");
let currentPassword = "";

lengthRange.addEventListener("input", () => {
  lengthBadge.textContent = lengthRange.value;
});

function generatePassword() {
  const length = parseInt(lengthRange.value, 10);
  let charset = "";

  if (uppercaseEl.checked) charset += CHARS.uppercase;
  if (lowercaseEl.checked) charset += CHARS.lowercase;
  if (numbersEl.checked) charset += CHARS.numbers;
  if (symbolsEl.checked) charset += CHARS.symbols;

  if (excludeSimilarEl.checked) {
    charset = charset.replace(SIMILAR, "");
  }

  if (!charset) {
    passwordText.textContent = "Pilih minimal 1 opsi karakter";
    passwordBox.classList.remove("has-password");
    updateStrength("");
    return;
  }

  const array = new Uint32Array(length);
  crypto.getRandomValues(array);

  let password = "";
  for (let i = 0; i < length; i++) {
    password += charset[array[i] % charset.length];
  }

  currentPassword = password;
  passwordText.textContent = password;
  passwordBox.classList.add("has-password");
  updateStrength(password);
  addToHistory(password);
}

function updateStrength(password) {
  strengthSegments.forEach((s) => s.classList.remove("active"));

  if (!password || password.startsWith("Pilih")) {
    strengthText.textContent = "—";
    strengthText.style.color = "var(--muted)";
    return;
  }

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (password.length >= 16) score++;
  if (password.length >= 20) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  // Map score (0-8) to 1-4 levels
  let level = 1;
  let label = "Lemah";
  let color = "var(--weak)";

  if (score >= 7) {
    level = 4;
    label = "Sangat Kuat";
    color = "var(--strong)";
  } else if (score >= 5) {
    level = 3;
    label = "Kuat";
    color = "var(--good)";
  } else if (score >= 3) {
    level = 2;
    label = "Cukup";
    color = "var(--fair)";
  }

  for (let i = 0; i < level; i++) {
    strengthSegments[i].classList.add("active");
  }

  strengthText.textContent = label;
  strengthText.style.color = color;
}

function addToHistory(password) {
  // Avoid duplicates at top
  history = history.filter((p) => p !== password);
  history.unshift(password);
  if (history.length > 8) history = history.slice(0, 8);
  localStorage.setItem("pwHistory", JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  // Clear items except empty state
  historyList.querySelectorAll(".history-item").forEach((el) => el.remove());

  if (history.length === 0) {
    historyEmpty.classList.remove("hidden");
    return;
  }

  historyEmpty.classList.add("hidden");

  history.forEach((pw) => {
    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `
      <span class="pw">${escapeHtml(pw)}</span>
      <button class="icon-btn hist-copy" title="Salin">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      </button>
    `;
    historyList.appendChild(div);

    div.querySelector(".hist-copy").addEventListener("click", () => {
      copyToClipboard(pw, div.querySelector(".hist-copy"));
    });
  });
}

function escapeHtml(text) {
  const d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}

async function copyToClipboard(text, btnEl) {
  if (!text || text.startsWith("Pilih") || text.includes("Generate")) return;

  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  if (btnEl) {
    btnEl.classList.add("copied");
    setTimeout(() => btnEl.classList.remove("copied"), 1200);
  }

  showToast();
}

function showToast() {
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2000);
}

copyBtn.addEventListener("click", () => copyToClipboard(currentPassword, copyBtn));
refreshBtn.addEventListener("click", generatePassword);
generateBtn.addEventListener("click", generatePassword);

clearHistoryBtn.addEventListener("click", () => {
  if (history.length === 0) return;
  history = [];
  localStorage.removeItem("pwHistory");
  renderHistory();
});

// Auto-generate on option change
[uppercaseEl, lowercaseEl, numbersEl, symbolsEl, excludeSimilarEl].forEach((el) => {
  el.addEventListener("change", () => {
    if (currentPassword) generatePassword();
  });
});

lengthRange.addEventListener("change", () => {
  if (currentPassword) generatePassword();
});

// Init
renderHistory();
generatePassword();
