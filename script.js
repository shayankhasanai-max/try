let mode = "simple";

// 🧠 memory
let memory = JSON.parse(localStorage.getItem("memory")) || {
  topics: []
};

// 💬 chat history
let chatHistory = JSON.parse(localStorage.getItem("chat")) || [];

// 🎯 set mode
function setMode(m) {
  mode = m;
}

// ✨ format AI text
function formatText(text) {
  return text
    .replace(/### (.*?)/g, "<h3>$1</h3>")
    .replace(/## (.*?)/g, "<h2>$1</h2>")
    .replace(/# (.*?)/g, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/g, "<b>$1</b>")
    .replace(/\*(.*?)\*/g, "<i>$1</i>")
    .replace(/\n/g, "<br>");
}

// 💬 add message
function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = "msg " + type;

  if (type === "ai") {
    div.innerHTML = formatText(text);
  } else {
    div.innerText = text;
  }

  document.getElementById("chat").appendChild(div);
  div.scrollIntoView();
}

/* ================= 🕌 PRAYER API ================= */

async function getPrayerTimes(city = "Malappuram", country = "India") {
  try {
    const res = await fetch(
      `https://api.aladhan.com/v1/timingsByCity?city=${city}&country=${country}&method=2`
    );

    const data = await res.json();
    const t = data.data.timings;

    return `
🕌 Prayer Times (${city})

Fajr: ${t.Fajr}
Dhuhr: ${t.Dhuhr}
Asr: ${t.Asr}
Maghrib: ${t.Maghrib}
Isha: ${t.Isha}
    `;
  } catch {
    return "❌ Failed to get prayer times.";
  }
}

/* ================= 📖 QURAN API ================= */

// 📖 Get Surah
async function getSurah(number = 1) {
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${number}`);
    const data = await res.json();

    const surah = data.data;

    let text = `📖 Surah ${surah.englishName} (${surah.name})\n\n`;

    surah.ayahs.slice(0, 5).forEach(a => {
      text += `${a.numberInSurah}. ${a.text}\n\n`;
    });

    return text + "...\n(Showing first 5 ayahs)";
  } catch {
    return "❌ Failed to fetch Surah.";
  }
}

// 📖 Get Ayah
async function getAyah(ref = "2:255") {
  try {
    const res = await fetch(
      `https://api.alquran.cloud/v1/ayah/${ref}/en.asad`
    );

    const data = await res.json();
    const ayah = data.data;

    return `
📖 Ayah ${ref}

${ayah.text}
    `;
  } catch {
    return "❌ Failed to fetch Ayah.";
  }
}

/* ================= 🚀 SEND FUNCTION ================= */

async function send() {
  const input = document.getElementById("input");
  const message = input.value.trim();
  if (!message) return;

  addMessage(message, "user");
  input.value = "";

  chatHistory.push("User: " + message);
  localStorage.setItem("chat", JSON.stringify(chatHistory));

  const lower = message.toLowerCase();

  /* ===== 🕌 PRAYER COMMAND ===== */
  if (lower.includes("prayer")) {
    addMessage("Fetching prayer times...", "ai");

    const times = await getPrayerTimes();
    addMessage(times, "ai");
    return;
  }

  /* ===== 📖 SURAH COMMAND ===== */
  if (lower.includes("surah")) {
    const num = message.match(/\d+/)?.[0] || 1;

    addMessage("Fetching Surah...", "ai");

    const surah = await getSurah(num);
    addMessage(surah, "ai");
    return;
  }

  /* ===== 📖 AYAH COMMAND ===== */
  if (lower.includes("ayah")) {
    const ref = message.match(/\d+:\d+/)?.[0] || "2:255";

    addMessage("Fetching Ayah...", "ai");

    const ayah = await getAyah(ref);
    addMessage(ayah, "ai");
    return;
  }

  /* ===== 🧠 MEMORY UPDATE ===== */
  if (lower.includes("prayer") && !memory.topics.includes("Salah")) {
    memory.topics.push("Salah");
  }

  if (lower.includes("fast") && !memory.topics.includes("Fasting")) {
    memory.topics.push("Fasting");
  }

  localStorage.setItem("memory", JSON.stringify(memory));

  /* ===== 🤖 AI PART ===== */

  const recentChat = chatHistory.slice(-5).join("\n");

  let prompt = `
User topics: ${memory.topics.join(", ")}

Previous conversation:
${recentChat}

Question:
${message}
`;

  if (mode === "simple") prompt = "Explain simply:\n" + prompt;
  if (mode === "detailed") prompt = "Explain in detail:\n" + prompt;
  if (mode === "references") prompt = "Explain with Qur’an or Hadith references:\n" + prompt;

  addMessage("Thinking...", "ai");

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message: prompt })
    });

    const data = await res.json();

    document.querySelectorAll(".ai").forEach(el => {
      if (el.innerText === "Thinking...") el.remove();
    });

    if (!data.reply) {
      addMessage("❌ API Error", "ai");
      return;
    }

    const reply = data.reply;

    addMessage(reply, "ai");

    chatHistory.push("AI: " + reply);
    localStorage.setItem("chat", JSON.stringify(chatHistory));

  } catch (err) {
    addMessage("❌ Error: " + err.message, "ai");
  }
}