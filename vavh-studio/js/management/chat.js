/* =====================================================================
   VAVH UNIFIED PLATFORM — management/chat.js
   Internal messaging and group chat
   ===================================================================== */

function initializeChatData() {
  ['chats','messages'].forEach(k => {
    if (!localStorage.getItem(`${MGMT_KEY}_${k}`)) {
      localStorage.setItem(`${MGMT_KEY}_${k}`, JSON.stringify([]));
    }
  });
}

function renderChatView(container) {
  const chats = Utils.getData('chats');
  const userChats = chats.filter(c => c.members.includes(currentUser.id));

  let html = `<div class="chat-container">
    <div class="glass-panel chat-sidebar">
      <div style="padding:12px;">
        <button class="btn-primary-mgmt" style="width:100%;font-size:12px;" onclick="openChatModal()"><i class="fas fa-plus"></i> New Chat</button>
      </div>
      <div class="chat-list" style="padding:8px;">`;

  if (userChats.length === 0) {
    html += `<div style="text-align:center;padding:24px;color:var(--text-muted-dark);"><i class="fas fa-comments" style="font-size:2rem;opacity:0.3;margin-bottom:8px;display:block;"></i><p>No conversations yet</p></div>`;
  } else {
    userChats.forEach(chat => {
      const msgs = getChatMessages(chat.id);
      const lastMsg = msgs[msgs.length - 1];
      const preview = lastMsg ? Utils.truncate(lastMsg.message, 35) : 'No messages';
      html += `<div class="chat-item glass-panel ${currentChatId === chat.id ? 'active' : ''}" onclick="selectChat('${chat.id}')">
        <div style="font-weight:600;font-size:13px;">${Utils.esc(chat.name)}</div>
        <div style="font-size:11px;color:var(--text-muted-dark);">${Utils.esc(preview)}</div>
      </div>`;
    });
  }

  html += `</div></div>
    <div class="glass-panel chat-window">
      ${currentChatId ? renderChatWindow() : '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--text-muted-dark);text-align:center;"><div><i class="fas fa-comments" style="font-size:3rem;opacity:0.3;margin-bottom:12px;display:block;"></i><p>Select a chat to start messaging</p></div></div>'}
    </div>
  </div>`;

  container.innerHTML = html;
  setTimeout(() => { const mc = document.getElementById('chat-messages'); if (mc) mc.scrollTop = mc.scrollHeight; }, 80);
}

function renderChatWindow() {
  const chats = Utils.getData('chats');
  const chat  = chats.find(c => c.id === currentChatId);
  if (!chat || !chat.members.includes(currentUser.id)) return '<div style="padding:20px;color:var(--text-muted-dark);">No access to this chat.</div>';

  const messages = getChatMessages(currentChatId);
  let html = `<div class="chat-top"><h3>${Utils.esc(chat.name)}</h3><small style="color:var(--text-muted-dark)">${chat.members.length > 2 ? chat.members.length + ' members' : 'Direct message'}</small></div>
    <div class="chat-messages" id="chat-messages">`;

  if (messages.length === 0) {
    html += '<div style="color:var(--text-muted-dark);text-align:center;margin:auto;">Start the conversation!</div>';
  } else {
    messages.forEach(msg => {
      const isOwn = msg.senderId === currentUser.id;
      const time  = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      html += `<div class="message ${isOwn ? 'own' : ''}">
        <div style="display:flex;flex-direction:column;align-items:${isOwn ? 'flex-end' : 'flex-start'};gap:2px;">
          ${!isOwn ? `<span class="message-sender">${Utils.esc(msg.sender)}</span>` : ''}
          <div class="message-bubble">${Utils.esc(msg.message)}</div>
          <span class="message-time">${time}</span>
        </div>
      </div>`;
    });
  }

  html += `</div>
    <div class="chat-input-area">
      <input type="text" id="chat-input" placeholder="Type a message..." onkeydown="if(event.key==='Enter'){event.preventDefault();sendMessage();}">
      <button class="chat-send-btn" onclick="sendMessage()"><i class="fas fa-paper-plane"></i></button>
    </div>`;
  return html;
}

function getChatMessages(chatId) {
  return (Utils.getData('messages') || []).filter(m => m.chatId === chatId).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

function selectChat(chatId) {
  const chat = Utils.getData('chats').find(c => c.id === chatId);
  if (chat && chat.members.includes(currentUser.id)) {
    currentChatId = chatId;
    renderChatView(document.getElementById('mgmt-content'));
  }
}

function sendMessage() {
  const input = document.getElementById('chat-input');
  if (!input) return;
  const msg = input.value.trim();
  if (!msg) return;

  const chats = Utils.getData('chats');
  const chat  = chats.find(c => c.id === currentChatId);
  if (!chat || !chat.members.includes(currentUser.id)) { showToast('Cannot send message', true); return; }

  const messages = Utils.getData('messages') || [];
  messages.push({ id: Utils.uid(), chatId: currentChatId, sender: currentUser.name, senderId: currentUser.id, message: msg, timestamp: new Date().toISOString() });
  Utils.saveData('messages', messages);
  input.value = '';
  renderChatView(document.getElementById('mgmt-content'));
}

function openChatModal() {
  const overlay = document.getElementById('mgmt-modal-overlay');
  overlay.classList.remove('hidden');
  document.getElementById('mgmt-generic-modal').classList.add('hidden');
  document.getElementById('mgmt-profile-modal').classList.add('hidden');
  document.getElementById('mgmt-chat-modal').classList.remove('hidden');

  const users = Auth.getUsers().filter(u => u.id !== currentUser.id);
  document.getElementById('user-list-chat').innerHTML = users.map(u => `
    <label style="display:flex;align-items:center;padding:9px;background:rgba(76,175,80,0.1);border-radius:8px;cursor:pointer;">
      <input type="checkbox" data-uid="${u.id}" data-uname="${Utils.esc(u.name)}" style="margin-right:10px;width:16px;height:16px;">
      <span>${Utils.esc(u.name)}</span>
    </label>`).join('');
  document.getElementById('group-name-input').value = '';
}

function closeChatModal() {
  document.getElementById('mgmt-chat-modal').classList.add('hidden');
  document.getElementById('mgmt-modal-overlay').classList.add('hidden');
}

function createChatGroup() {
  const selected = Array.from(document.querySelectorAll('#user-list-chat input:checked'));
  if (selected.length === 0) { showToast('Select at least one user', true); return; }

  const selectedIds   = selected.map(el => el.dataset.uid);
  const selectedNames = selected.map(el => el.dataset.uname);
  let groupName = document.getElementById('group-name-input').value.trim();
  if (!groupName) groupName = selectedIds.length === 1 ? selectedNames[0] : 'Group Chat';

  const chats = Utils.getData('chats');
  if (selectedIds.length === 1) {
    const existing = chats.find(c => c.members.length === 2 && c.members.includes(currentUser.id) && c.members.includes(selectedIds[0]));
    if (existing) { currentChatId = existing.id; closeChatModal(); switchTab('chat'); return; }
  }

  const newChat = { id: Utils.uid(), name: groupName, members: [currentUser.id, ...selectedIds], createdAt: new Date().toISOString() };
  chats.push(newChat);
  Utils.saveData('chats', chats);
  currentChatId = newChat.id;
  closeChatModal();
  switchTab('chat');
  showToast('Chat created!');
}
