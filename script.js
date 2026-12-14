// 1. Знаходимо елементи на сторінці
const welcomeScreen = document.getElementById('welcome-screen');
const chatScreen = document.getElementById('chat-screen');
const welcomeTitle = document.getElementById('welcome-title');
const langButtons = document.querySelectorAll('.lang-btn');
const techCards = document.querySelectorAll('.tech-card');
const currentTechBadge = document.getElementById('current-tech');
const messagesBox = document.getElementById('messages');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const newChatBtn = document.getElementById('new-chat-btn');
const settingsBtn = document.getElementById('settings-btn');
const chatHistoryBox = document.getElementById('chat-history');

// 2. Стан програми та історія чатів
let currentLang = 'uk';
let selectedTech = 'Lua (Roblox Studio)';
let chats = JSON.parse(localStorage.getItem('foxcode_chats')) || [];
let currentChatId = null;

const translations = {
  uk: {
    title: 'Обери мову та напрямок розробки',
    newChat: '+ Новий чат',
    settings: '⚙️ Налаштування',
    placeholder: 'Напиши Раяну...',
    defaultChatTitle: 'Новий чат',
    greeting: (tech) => `Привіт! Я Раян, твій помічник із ${tech}. Про що поговоримо або який скрипт напишемо?`
  },
  en: {
    title: 'Choose language and development stack',
    newChat: '+ New chat',
    settings: '⚙️ Settings',
    placeholder: 'Message Ryan...',
    defaultChatTitle: 'New chat',
    greeting: (tech) => `Hi! I'm Ryan, your ${tech} assistant. What shall we talk about or code today?`
  }
};

function saveChats() {
  localStorage.setItem('foxcode_chats', JSON.stringify(chats));
}

// 3. Перемикання мови інтерфейсу (UA / EN)
langButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    langButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentLang = btn.dataset.lang;
    updateLanguageUI();
  });
});

function updateLanguageUI() {
  const t = translations[currentLang];
  welcomeTitle.textContent = t.title;
  newChatBtn.textContent = t.newChat;
  settingsBtn.textContent = t.settings;
  userInput.placeholder = t.placeholder;
}
// 4. Вибір технології та перехід у чат
techCards.forEach((card) => {
  card.addEventListener('click', () => {
    selectedTech = card.dataset.tech;
    currentTechBadge.textContent = selectedTech;

    welcomeScreen.classList.add('hidden');
    chatScreen.classList.remove('hidden');

    // Шукаємо, чи є вже чат для обраної технології (Java, Unity або Lua)
    const existingChat = chats.find((c) => c.tech === selectedTech);

    if (existingChat) {
      loadChat(existingChat.id);
    } else {
      createNewChat();
    }
  });
});


// 5. Створення нового чату
function createNewChat() {
  const greetingText = translations[currentLang].greeting(selectedTech);
  const newChat = {
    id: Date.now().toString(),
    title: translations[currentLang].defaultChatTitle,
    tech: selectedTech,
    messages: [{ text: greetingText, sender: 'ryan' }]
  };

  chats.unshift(newChat);
  saveChats();
  loadChat(newChat.id);
}

// 6. Завантаження вибраного чату
function loadChat(chatId) {
  const chat = chats.find((c) => c.id === chatId);
  if (!chat) return;

  currentChatId = chat.id;
  selectedTech = chat.tech;
  currentTechBadge.textContent = selectedTech;

  messagesBox.innerHTML = '';
  chat.messages.forEach((msg) => renderMessage(msg.text, msg.sender));

  renderHistoryList();
}

// 7. Відображення списку чатів зліва
function renderHistoryList() {
  chatHistoryBox.innerHTML = '';

  chats.forEach((chat) => {
    const item = document.createElement('div');
    item.classList.add('history-item');
    if (chat.id === currentChatId) {
      item.classList.add('active');
    }

    const titleSpan = document.createElement('span');
    titleSpan.classList.add('history-title');
    titleSpan.textContent = chat.title;

    const deleteBtn = document.createElement('button');
    deleteBtn.classList.add('delete-chat-btn');
    deleteBtn.textContent = '✕';
    deleteBtn.title = 'Видалити чат';

    item.addEventListener('click', () => loadChat(chat.id));

    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteChat(chat.id);
    });

    item.appendChild(titleSpan);
    item.appendChild(deleteBtn);
    chatHistoryBox.appendChild(item);
  });
}

function deleteChat(chatId) {
  chats = chats.filter((c) => c.id !== chatId);
  saveChats();

  if (chats.length === 0) {
    createNewChat();
  } else if (currentChatId === chatId) {
    loadChat(chats[0].id);
  } else {
    renderHistoryList();
  }
}

// 8. Додавання повідомлень на екран і в історію
function renderMessage(text, sender) {
  const msgDiv = document.createElement('div');
  msgDiv.classList.add('message', sender);
  msgDiv.textContent = text;
  messagesBox.appendChild(msgDiv);
  messagesBox.scrollTop = messagesBox.scrollHeight;
}

function addMessageToCurrentChat(text, sender) {
  const chat = chats.find((c) => c.id === currentChatId);
  if (!chat) return;

  if (sender === 'user' && chat.messages.length === 1) {
    chat.title = text.slice(0, 28) + (text.length > 28 ? '...' : '');
    renderHistoryList();
  }

  chat.messages.push({ text, sender });
  saveChats();
  renderMessage(text, sender);
}

// 9. Відправка повідомлення та запит до ШІ
async function handleSendMessage() {
  const text = userInput.value.trim();
  if (!text) return;

  addMessageToCurrentChat(text, 'user');
  userInput.value = '';

  const loadingDiv = document.createElement('div');
  loadingDiv.classList.add('message', 'ryan');
  loadingDiv.textContent = '🦊 Раян друкує...';
  messagesBox.appendChild(loadingDiv);
  messagesBox.scrollTop = messagesBox.scrollHeight;

  const reply = await askFreeAI(text);

  loadingDiv.remove();
  addMessageToCurrentChat(reply, 'ryan');
}

async function askFreeAI(userText) {
  const systemRole = `Ти — Раян (Ryan), дружній ШІ-помічник на сайті програмування FOX CODE. Зараз обрано: ${selectedTech}. Мова: ${currentLang === 'uk' ? 'Українська' : 'English'}. Вільно спілкуйся на будь-які теми, пиши робочий код для ${selectedTech} і після кожного коду обов'язково детально пояснюй простими словами, що робить кожен рядок і ключові слова (наприклад local, function, void).`;

  try {
    const response = await fetch('https://' + 'text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemRole },
          { role: 'user', content: userText }
        ],
        model: 'openai'
      })
    });

    if (!response.ok) {
      throw new Error('Помилка сервера');
    }

    return await response.text();
  } catch (error) {
    return getOfflineReply(userText);
  }
}

// Запасний локальний розум (спрацює автоматично, якщо сервер ШІ тимчасово недоступний)
function getOfflineReply(userText) {
  const lower = userText.toLowerCase();
  if (lower.includes('привіт') || lower.includes('хай')) {
    return `Привіт! 👋 Я Раян із FOX CODE. Зараз ми працюємо з ${selectedTech}. Який код розберемо?`;
  }
  return `Зараз зовнішній сервер ШІ трохи перевантажений, але я на зв'язку! Спробуй надіслати запит ще раз за кілька секунд або уточни, який саме скрипт для ${selectedTech} тобі потрібен.`;
}

// 10. Обробники натискань кнопок і клавіш
sendBtn.addEventListener('click', handleSendMessage);

userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSendMessage();
  }
});

newChatBtn.addEventListener('click', createNewChat);

settingsBtn.addEventListener('click', () => {
  chatScreen.classList.add('hidden');
  welcomeScreen.classList.remove('hidden');
});
