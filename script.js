const chatBox = document.getElementById("chatBox");
const userInput = document.getElementById("userInput");
const sidebar = document.getElementById("sidebar");
const searchInput = document.getElementById("searchInput");
const chatHistory = document.getElementById("chatHistory");

let chats = [];

function toggleSidebar() {
  sidebar.classList.toggle("active");
}

async function newChat() {
  chatBox.replaceChildren();
  try {
    await fetch("/chat/reset", { method: "POST" });
  } catch {
    // A new local view is still useful if the reset request is unavailable.
  }
}

userInput.addEventListener("keypress", function (event) {
  if (event.key === "Enter") {
    event.preventDefault();
    sendMessage();
  }
});

async function sendMessage() {
  const message = userInput.value.trim();
  if (!message) return;

  addMessage(message, "user");
  userInput.value = "";
  showTyping();

  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Unable to get a response.");
    }
    removeTyping();
    typeMessage(data.reply);
    saveChat(message);
  } catch (error) {
    removeTyping();
    addMessage(error.message || "Error connecting to server.", "bot");
  }
}

function saveChat(firstMessage) {
  if (chats.length === 0 || chats[chats.length - 1] !== firstMessage) {
    chats.push(firstMessage);
    renderChatHistory();
  }
}

function renderChatHistory() {
  chatHistory.replaceChildren();
  chats.forEach((chat) => {
    const item = document.createElement("div");
    item.classList.add("chat-item");
    item.textContent = chat.substring(0, 30);
    chatHistory.appendChild(item);
  });
}

searchInput.addEventListener("input", function () {
  const searchTerm = searchInput.value.toLowerCase();
  document.querySelectorAll(".chat-item").forEach((item) => {
    item.hidden = !item.textContent.toLowerCase().includes(searchTerm);
  });
});

function addMessage(text, sender) {
  const message = document.createElement("div");
  message.classList.add("message", sender);
  message.textContent = String(text);
  chatBox.appendChild(message);
  scrollBottom();
}

function typeMessage(text) {
  const message = document.createElement("div");
  message.classList.add("message", "bot");
  chatBox.appendChild(message);
  const safeText = String(text);
  let index = 0;
  const speed = 15;

  function typing() {
    if (index < safeText.length) {
      message.textContent = safeText.substring(0, index + 1);
      index += 1;
      scrollBottom();
      setTimeout(typing, speed);
    }
  }
  typing();
}

function showTyping() {
  const message = document.createElement("div");
  message.classList.add("message", "bot");
  message.id = "typing";
  message.textContent = "Artitech is typing...";
  chatBox.appendChild(message);
  scrollBottom();
}

function removeTyping() {
  document.getElementById("typing")?.remove();
}

function scrollBottom() {
  chatBox.scrollTop = chatBox.scrollHeight;
}
