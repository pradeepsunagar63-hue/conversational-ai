/**
 * ConversaAI - Full-Featured Frontend Client Logic
 * Modular Vanilla JavaScript with Real-time Backend Synchronization,
 * Settings Configuration, File Uploads, Markdown & Table Parsing,
 * Audio Speech-to-Text, and Interactive Feedback.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ------------------------------------------------------------------------
  // 1. DOM Elements Selection
  // ------------------------------------------------------------------------
  const chatForm = document.getElementById('chatForm');
  const messageInput = document.getElementById('messageInput');
  const sendBtn = document.getElementById('sendBtn');
  const charCounter = document.getElementById('charCounter');
  
  const chatViewport = document.getElementById('chatViewport');
  const welcomeScreen = document.getElementById('welcomeScreen');
  const messagesContainer = document.getElementById('messagesContainer');
  const thinkingIndicator = document.getElementById('thinkingIndicator');
  
  // Header Tools & Controls
  const connectionBadge = document.getElementById('connectionBadge');
  const badgeDot = document.getElementById('badgeDot');
  const badgeText = document.getElementById('badgeText');
  
  const topNewChatBtn = document.getElementById('topNewChatBtn');
  const clearChatBtn = document.getElementById('clearChatBtn');
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const contextToggleBtn = document.getElementById('contextToggleBtn');
  const shortcutsBtn = document.getElementById('shortcutsBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  
  // Navigation & Drawer
  const mobileDrawerBtn = document.getElementById('mobileDrawerBtn');
  const mobileCloseBtn = document.getElementById('mobileCloseBtn');
  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');

  // Sidebar History & Search
  const newChatBtn = document.getElementById('newChatBtn');
  const historyContainer = document.getElementById('historyContainer');
  const historySearchInput = document.getElementById('historySearchInput');
  const clearAllHistoryBtn = document.getElementById('clearAllHistoryBtn');
  const suggestionCards = document.querySelectorAll('.suggestion-card');

  // Attachment & Voice
  const attachBtn = document.getElementById('attachBtn');
  const fileUploadInput = document.getElementById('fileUploadInput');
  const attachmentTag = document.getElementById('attachmentTag');
  const attachmentName = document.getElementById('attachmentName');
  const removeAttachmentBtn = document.getElementById('removeAttachmentBtn');
  const micBtn = document.getElementById('micBtn');

  // Right AI Context Panel
  const contextPanel = document.getElementById('contextPanel');
  const closePanelBtn = document.getElementById('closePanelBtn');
  const detectedIntent = document.getElementById('detectedIntent');
  const detectedTopics = document.getElementById('detectedTopics');
  const statTotal = document.getElementById('statTotal');
  const statUser = document.getElementById('statUser');
  const statAI = document.getElementById('statAI');

  // Settings Modal Elements
  const settingsModalBackdrop = document.getElementById('settingsModalBackdrop');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const modelSelect = document.getElementById('modelSelect');
  const tempSlider = document.getElementById('tempSlider');
  const tempValueBadge = document.getElementById('tempValueBadge');
  const maxTokensSelect = document.getElementById('maxTokensSelect');
  const refreshDiagBtn = document.getElementById('refreshDiagBtn');
  const diagStatus = document.getElementById('diagStatus');
  const diagGemini = document.getElementById('diagGemini');
  const diagKeyType = document.getElementById('diagKeyType');
  const diagNLP = document.getElementById('diagNLP');
  const resetSettingsBtn = document.getElementById('resetSettingsBtn');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');

  // Shortcuts Modal Elements
  const shortcutsModalBackdrop = document.getElementById('shortcutsModalBackdrop');
  const closeShortcutsBtn = document.getElementById('closeShortcutsBtn');
  const closeShortcutsFooterBtn = document.getElementById('closeShortcutsFooterBtn');

  // ------------------------------------------------------------------------
  // 2. Application State & Storage
  // ------------------------------------------------------------------------
  let activeConversationId = 'conv-' + Date.now();
  let isProcessing = false;
  let isMicActive = false;
  let currentMessages = [];
  let attachedFileData = null; // { name, size, content }

  // Load Settings from LocalStorage
  const DEFAULT_SETTINGS = {
    model: 'gemini-3.6-flash',
    temperature: 0.7,
    maxTokens: 2048
  };
  let userSettings = Object.assign({}, DEFAULT_SETTINGS, JSON.parse(localStorage.getItem('conversa_settings') || '{}'));

  // Load Conversation Store from LocalStorage
  let conversationStore = JSON.parse(localStorage.getItem('conversa_store') || '{}');

  // Initialize Default History if store is empty
  if (Object.keys(conversationStore).length === 0) {
    conversationStore = {
      'conv-1': {
        title: 'NLP Fundamentals',
        messages: [
          { role: 'user', text: 'Explain tokenization in NLP.', time: '10:15 AM' },
          { role: 'assistant', text: 'Tokenization is the process of breaking a stream of text into smaller units called tokens (words, phrases, or symbols). It is the first critical step in NLP pipelines.', time: '10:15 AM' }
        ]
      },
      'conv-2': {
        title: 'FastAPI Architecture',
        messages: []
      },
      'conv-3': {
        title: 'Gemini API Integration',
        messages: []
      }
    };
    saveStore();
  }

  function saveStore() {
    localStorage.setItem('conversa_store', JSON.stringify(conversationStore));
  }

  // ------------------------------------------------------------------------
  // 3. Toast Notifications
  // ------------------------------------------------------------------------
  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    else if (type === 'error') icon = 'fa-circle-exclamation';

    toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${escapeHTML(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  }

  // ------------------------------------------------------------------------
  // 4. Health Check & Diagnostics
  // ------------------------------------------------------------------------
  async function checkBackendHealth() {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        if (data.gemini_api_configured) {
          badgeDot.style.background = '#10B981';
          badgeText.textContent = `Gemini Online (${data.key_type.includes('AQ') ? 'Auth Key' : 'Connected'})`;
        } else {
          badgeDot.style.background = '#F59E0B';
          badgeText.textContent = 'Demo Mode (Set Key)';
        }

        // Update Diagnostics in Settings if modal open
        if (diagStatus) diagStatus.textContent = data.status || 'Online';
        if (diagGemini) diagGemini.textContent = data.gemini === 'connected' ? 'Connected' : 'Demo Mode';
        if (diagKeyType) diagKeyType.textContent = data.key_type || 'None';
        if (diagNLP) diagNLP.textContent = data.nlp_engine || 'Ready';

        // Update Right Panel Model Label
        const modelLabel = document.querySelector('.model-title');
        if (modelLabel) {
          modelLabel.textContent = formatModelName(userSettings.model);
        }
      }
    } catch (e) {
      badgeDot.style.background = '#EF4444';
      badgeText.textContent = 'Offline Mode';
      if (diagStatus) diagStatus.textContent = 'Offline';
    }
  }

  function formatModelName(modelKey) {
    switch (modelKey) {
      case 'gemini-3.6-flash': return 'Gemini 3.6 Flash';
      case 'gemini-3.7-flash': return 'Gemini 3.7 Flash';
      case 'gemini-3.5-flash': return 'Gemini 3.5 Flash';
      case 'gemini-3.5-flash-lite': return 'Gemini 3.5 Flash-Lite';
      default: return modelKey || 'Gemini 3.6 Flash';
    }
  }

  checkBackendHealth();

  // ------------------------------------------------------------------------
  // 5. Theme & Layout Management
  // ------------------------------------------------------------------------
  function initTheme() {
    const theme = localStorage.getItem('conversa_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    updateThemeIcon(theme);
  }

  function updateThemeIcon(theme) {
    themeIcon.className = theme === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  }

  themeToggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('conversa_theme', next);
    updateThemeIcon(next);
    showToast(`Switched to ${next} theme`, 'info');
  });

  // Right AI Context Panel Toggle
  contextToggleBtn.addEventListener('click', () => {
    contextPanel.classList.toggle('collapsed');
    contextToggleBtn.classList.toggle('active-toggle');
  });

  if (closePanelBtn) {
    closePanelBtn.addEventListener('click', () => {
      contextPanel.classList.add('collapsed');
      contextToggleBtn.classList.remove('active-toggle');
    });
  }

  // Mobile Drawer Toggle
  if (mobileDrawerBtn) {
    mobileDrawerBtn.addEventListener('click', () => {
      sidebar.classList.add('open');
      sidebarBackdrop.classList.add('active');
    });
  }

  function closeMobileSidebar() {
    sidebar.classList.remove('open');
    sidebarBackdrop.classList.remove('active');
  }

  if (mobileCloseBtn) mobileCloseBtn.addEventListener('click', closeMobileSidebar);
  if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeMobileSidebar);

  // ------------------------------------------------------------------------
  // 6. Settings Modal Implementation
  // ------------------------------------------------------------------------
  function initSettingsUI() {
    if (modelSelect) modelSelect.value = userSettings.model || 'gemini-1.5-flash';
    if (tempSlider) {
      tempSlider.value = userSettings.temperature !== undefined ? userSettings.temperature : 0.7;
      if (tempValueBadge) tempValueBadge.textContent = Number(tempSlider.value).toFixed(2);
    }
    if (maxTokensSelect) maxTokensSelect.value = userSettings.maxTokens || 2048;
  }

  initSettingsUI();

  if (tempSlider && tempValueBadge) {
    tempSlider.addEventListener('input', () => {
      tempValueBadge.textContent = Number(tempSlider.value).toFixed(2);
    });
  }

  if (settingsBtn && settingsModalBackdrop) {
    settingsBtn.addEventListener('click', () => {
      initSettingsUI();
      checkBackendHealth();
      settingsModalBackdrop.classList.remove('hidden');
    });
  }

  function closeSettingsModal() {
    if (settingsModalBackdrop) settingsModalBackdrop.classList.add('hidden');
  }

  if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', closeSettingsModal);
  if (settingsModalBackdrop) {
    settingsModalBackdrop.addEventListener('click', (e) => {
      if (e.target === settingsModalBackdrop) closeSettingsModal();
    });
  }

  if (refreshDiagBtn) {
    refreshDiagBtn.addEventListener('click', async () => {
      refreshDiagBtn.style.transform = 'rotate(360deg)';
      await checkBackendHealth();
      showToast('Diagnostics refreshed', 'info');
      setTimeout(() => { refreshDiagBtn.style.transform = ''; }, 300);
    });
  }

  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener('click', () => {
      userSettings = {
        model: modelSelect ? modelSelect.value : 'gemini-1.5-flash',
        temperature: tempSlider ? parseFloat(tempSlider.value) : 0.7,
        maxTokens: maxTokensSelect ? parseInt(maxTokensSelect.value, 10) : 2048
      };
      localStorage.setItem('conversa_settings', JSON.stringify(userSettings));

      const modelLabel = document.querySelector('.model-title');
      if (modelLabel) {
        modelLabel.textContent = formatModelName(userSettings.model);
      }

      closeSettingsModal();
      showToast('Settings saved successfully!', 'success');
    });
  }

  if (resetSettingsBtn) {
    resetSettingsBtn.addEventListener('click', () => {
      userSettings = Object.assign({}, DEFAULT_SETTINGS);
      localStorage.setItem('conversa_settings', JSON.stringify(userSettings));
      initSettingsUI();
      showToast('Reset to default settings', 'info');
    });
  }

  // ------------------------------------------------------------------------
  // 7. Keyboard Shortcuts Modal Implementation
  // ------------------------------------------------------------------------
  function openShortcutsModal() {
    if (shortcutsModalBackdrop) shortcutsModalBackdrop.classList.remove('hidden');
  }

  function closeShortcutsModal() {
    if (shortcutsModalBackdrop) shortcutsModalBackdrop.classList.add('hidden');
  }

  if (shortcutsBtn) shortcutsBtn.addEventListener('click', openShortcutsModal);
  if (closeShortcutsBtn) closeShortcutsBtn.addEventListener('click', closeShortcutsModal);
  if (closeShortcutsFooterBtn) closeShortcutsFooterBtn.addEventListener('click', closeShortcutsModal);
  if (shortcutsModalBackdrop) {
    shortcutsModalBackdrop.addEventListener('click', (e) => {
      if (e.target === shortcutsModalBackdrop) closeShortcutsModal();
    });
  }

  // Global Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    // Ctrl + /: Toggle shortcuts
    if (e.ctrlKey && e.key === '/') {
      e.preventDefault();
      if (shortcutsModalBackdrop.classList.contains('hidden')) {
        openShortcutsModal();
      } else {
        closeShortcutsModal();
      }
    }
    // Ctrl + B: Toggle context panel
    if (e.ctrlKey && (e.key === 'b' || e.key === 'B')) {
      e.preventDefault();
      contextPanel.classList.toggle('collapsed');
      contextToggleBtn.classList.toggle('active-toggle');
    }
    // Ctrl + K: Search
    if (e.ctrlKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (historySearchInput) historySearchInput.focus();
    }
    // Escape: Close all open modals & drawer
    if (e.key === 'Escape') {
      closeSettingsModal();
      closeShortcutsModal();
      closeMobileSidebar();
    }
  });

  // ------------------------------------------------------------------------
  // 8. Genuine File Upload Handling
  // ------------------------------------------------------------------------
  if (attachBtn && fileUploadInput) {
    attachBtn.addEventListener('click', () => {
      fileUploadInput.click();
    });

    fileUploadInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (file.size > 2 * 1024 * 1024) {
        showToast('File exceeds 2MB limit. Please attach a smaller file.', 'error');
        fileUploadInput.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const textContent = event.target.result;
        const sizeKb = (file.size / 1024).toFixed(1);
        attachedFileData = {
          name: file.name,
          size: file.size,
          content: textContent
        };

        if (attachmentName) {
          attachmentName.textContent = `${file.name} (${sizeKb} KB)`;
        }
        attachmentTag.classList.remove('hidden');
        showToast(`Attached: ${file.name}`, 'info');
      };

      reader.onerror = () => {
        showToast('Failed to read selected file.', 'error');
      };

      reader.readAsText(file);
    });
  }

  if (removeAttachmentBtn) {
    removeAttachmentBtn.addEventListener('click', () => {
      attachedFileData = null;
      if (fileUploadInput) fileUploadInput.value = '';
      attachmentTag.classList.add('hidden');
      showToast('Attachment removed', 'info');
    });
  }

  // ------------------------------------------------------------------------
  // 9. Speech-to-Text (Voice Mic)
  // ------------------------------------------------------------------------
  if (micBtn) {
    micBtn.addEventListener('click', () => {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        showToast('Voice speech recognition is not supported in this browser.', 'error');
        return;
      }

      if (isMicActive) {
        isMicActive = false;
        micBtn.classList.remove('active-mic');
      } else {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = false;
          recognition.interimResults = false;

          recognition.onstart = () => {
            isMicActive = true;
            micBtn.classList.add('active-mic');
            showToast('Listening... Speak into your microphone', 'info');
          };

          recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            messageInput.value += (messageInput.value ? ' ' : '') + transcript;
            messageInput.dispatchEvent(new Event('input'));
          };

          recognition.onerror = (err) => {
            console.warn('Speech recognition error:', err);
            isMicActive = false;
            micBtn.classList.remove('active-mic');
            showToast('Microphone error or permission denied.', 'error');
          };

          recognition.onend = () => {
            isMicActive = false;
            micBtn.classList.remove('active-mic');
          };

          recognition.start();
        } catch (err) {
          isMicActive = false;
          micBtn.classList.remove('active-mic');
          showToast('Failed to initialize microphone.', 'error');
        }
      }
    });
  }

  // ------------------------------------------------------------------------
  // 10. Message Input & Auto-Grow
  // ------------------------------------------------------------------------
  messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 140) + 'px';

    const len = messageInput.value.length;
    charCounter.textContent = `${len} / 4000`;
    if (len > 4000) {
      charCounter.style.color = '#EF4444';
      sendBtn.disabled = true;
    } else {
      charCounter.style.color = 'var(--text-dim)';
      sendBtn.disabled = isProcessing;
    }
  });

  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSendMessage();
  });

  // ------------------------------------------------------------------------
  // 11. Message Dispatch & Pipeline Flow
  // ------------------------------------------------------------------------
  function getCurrentTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function scrollToBottom() {
    chatViewport.scrollTop = chatViewport.scrollHeight;
  }

  function handleSendMessage(customPrompt = null) {
    const text = customPrompt || messageInput.value.trim();
    if (!text || isProcessing || text.length > 4000) return;

    // Hide Welcome Screen on first prompt
    if (!welcomeScreen.classList.contains('hidden')) {
      welcomeScreen.classList.add('hidden');
    }

    const timeStr = getCurrentTime();
    
    // Check if attachment exists and prepare payload
    let displayPrompt = text;
    let fullPromptForGemini = text;

    if (attachedFileData) {
      fullPromptForGemini = `[Attached File: ${attachedFileData.name}]\n\`\`\`\n${attachedFileData.content}\n\`\`\`\n\n${text}`;
      displayPrompt = `📎 *${attachedFileData.name}*\n\n${text}`;
      
      // Clear attachment after queueing
      attachedFileData = null;
      if (fileUploadInput) fileUploadInput.value = '';
      attachmentTag.classList.add('hidden');
    }

    // Render User Message
    appendUserMessage(displayPrompt, timeStr);
    currentMessages.push({ role: 'user', text: displayPrompt, time: timeStr });
    saveCurrentConversationState(displayPrompt);

    // Clear composer input
    if (!customPrompt) {
      messageInput.value = '';
      messageInput.style.height = 'auto';
      charCounter.textContent = '0 / 4000';
    }

    // Set processing UI state
    isProcessing = true;
    sendBtn.disabled = true;
    showThinkingIndicator();
    animatePipelineFlow();

    // Send to Flask Backend
    sendToBackendAPI(fullPromptForGemini);
  }

  function appendUserMessage(text, timeStr) {
    const row = document.createElement('div');
    row.className = 'msg-row user-msg-row';
    row.innerHTML = `
      <div class="user-bubble">
        <div class="msg-text">${escapeHTML(text).replace(/\n/g, '<br/>')}</div>
        <div style="font-size: 0.7rem; color: rgba(255,255,255,0.7); text-align: right; margin-top: 4px;">${timeStr}</div>
      </div>
    `;
    messagesContainer.appendChild(row);
    scrollToBottom();
  }

  function appendAIMessage(text, timeStr) {
    const row = document.createElement('div');
    row.className = 'msg-row ai-msg-row';
    
    const formattedHTML = parseMarkdownAndCode(text);

    row.innerHTML = `
      <div class="ai-avatar">
        <i class="fa-solid fa-sparkles"></i>
      </div>
      <div class="ai-bubble">
        <div class="msg-header">
          <span class="ai-name">ConversaAI</span>
          <span class="msg-time">${timeStr}</span>
        </div>
        <div class="msg-content">${formattedHTML}</div>
        <div class="msg-actions">
          <button class="msg-action-btn copy-text-btn" title="Copy response"><i class="fa-regular fa-copy"></i> Copy</button>
          <button class="msg-action-btn regen-btn" title="Regenerate"><i class="fa-solid fa-rotate-right"></i> Regenerate</button>
          <span style="font-size: 0.75rem; color: var(--text-dim); margin-left: 8px;">Helpful?</span>
          <button class="msg-action-btn thumbs-btn thumbs-up" title="Helpful"><i class="fa-regular fa-thumbs-up"></i></button>
          <button class="msg-action-btn thumbs-btn thumbs-down" title="Not helpful"><i class="fa-regular fa-thumbs-down"></i></button>
        </div>
      </div>
    `;

    // Copy entire response button
    const copyTextBtn = row.querySelector('.copy-text-btn');
    if (copyTextBtn) {
      copyTextBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(text);
        copyTextBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        showToast('Response copied to clipboard', 'success');
        setTimeout(() => {
          copyTextBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
        }, 2200);
      });
    }

    // Regenerate response button
    const regenBtn = row.querySelector('.regen-btn');
    if (regenBtn) {
      regenBtn.addEventListener('click', () => {
        if (isProcessing) return;
        // Find last user message
        const lastUser = [...currentMessages].reverse().find(m => m.role === 'user');
        if (lastUser) {
          row.remove();
          // Remove last AI message from history
          if (currentMessages.length && currentMessages[currentMessages.length - 1].role === 'assistant') {
            currentMessages.pop();
          }
          showToast('Regenerating response...', 'info');
          isProcessing = true;
          sendBtn.disabled = true;
          showThinkingIndicator();
          animatePipelineFlow();
          sendToBackendAPI(lastUser.text);
        } else {
          showToast('No previous user prompt found to regenerate.', 'error');
        }
      });
    }

    // Thumbs feedback buttons
    const thumbsUp = row.querySelector('.thumbs-up');
    const thumbsDown = row.querySelector('.thumbs-down');

    if (thumbsUp && thumbsDown) {
      thumbsUp.addEventListener('click', () => {
        thumbsUp.classList.toggle('active-thumb');
        thumbsDown.classList.remove('active-thumb');
        showToast('Thank you for your feedback!', 'success');
      });

      thumbsDown.addEventListener('click', () => {
        thumbsDown.classList.toggle('active-thumb');
        thumbsUp.classList.remove('active-thumb');
        showToast('Feedback noted. We will work to improve!', 'info');
      });
    }

    // Code snippet copy buttons
    row.querySelectorAll('.copy-code-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const codeText = btn.closest('.code-block-wrapper').querySelector('.code-content').innerText;
        navigator.clipboard.writeText(codeText);
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        showToast('Code copied to clipboard', 'success');
        setTimeout(() => {
          btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy code';
        }, 2200);
      });
    });

    messagesContainer.appendChild(row);
    scrollToBottom();
  }

  function showThinkingIndicator() {
    thinkingIndicator.classList.remove('hidden');
    scrollToBottom();
  }

  function hideThinkingIndicator() {
    thinkingIndicator.classList.add('hidden');
  }

  // ------------------------------------------------------------------------
  // 12. Flask Backend Communication
  // ------------------------------------------------------------------------
  async function sendToBackendAPI(userText) {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          conversation_id: activeConversationId,
          model: userSettings.model,
          temperature: userSettings.temperature,
          max_tokens: userSettings.maxTokens
        })
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.message || `HTTP Error ${response.status}`);
      }

      const data = await response.json();
      hideThinkingIndicator();
      isProcessing = false;
      sendBtn.disabled = false;

      const aiText = data.response || "No response received.";
      const timeStr = getCurrentTime();

      // Render AI Message
      appendAIMessage(aiText, timeStr);
      currentMessages.push({ role: 'assistant', text: aiText, time: timeStr });

      // Update Context Panel
      updateContextPanel(data);

      // Save to LocalStorage
      saveCurrentConversationState(userText, data.title);

    } catch (err) {
      console.error('ConversaAI API Error:', err);
      hideThinkingIndicator();
      isProcessing = false;
      sendBtn.disabled = false;

      const errorMsg = `⚠️ Error communicating with ConversaAI backend: ${err.message || 'Server unreachable'}.\nPlease ensure \`python run.py\` is active.`;
      appendAIMessage(errorMsg, getCurrentTime());
      showToast('Request failed. Check backend status.', 'error');
    }
  }

  // ------------------------------------------------------------------------
  // 13. Markdown & Table Parsing Engine
  // ------------------------------------------------------------------------
  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag));
  }

  function parseMarkdownAndCode(rawText) {
    if (!rawText) return '';

    // Extract fenced code blocks first ```lang ... ```
    let text = rawText;
    const codeBlocks = [];

    text = text.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
      const id = `__CODE_BLOCK_${codeBlocks.length}__`;
      codeBlocks.push({ lang: lang || 'code', code: code.trim() });
      return id;
    });

    // Escape HTML in prose
    let html = escapeHTML(text);

    // Headings
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    // Bold & Italics
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Inline Code
    html = html.replace(/`(.*?)`/g, '<inline-code>$1</inline-code>');

    // Blockquotes (Bugfix: Ensure valid opening blockquote tag)
    html = html.replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>');

    // Markdown Links [title](url)
    html = html.replace(/\[(.*?)\]\((https?:\/\/[^\s]+)\)/g, '<a href="$2" class="markdown-link" target="_blank" rel="noopener noreferrer">$1</a>');

    // Bullet lists
    html = html.replace(/^\- (.*$)/gim, '<ul><li>$1</li></ul>');
    html = html.replace(/<\/ul>\s*<ul>/g, '');

    // Markdown Tables (| Header | Header |)
    html = html.replace(/((?:\|[^\n]+\|\r?\n?)+)/g, (tableMatch) => {
      const rows = tableMatch.trim().split('\n');
      if (rows.length < 2) return tableMatch;
      
      let tableHtml = '<div class="table-wrapper"><table class="markdown-table">';
      rows.forEach((row, rowIndex) => {
        if (row.includes('---')) return; // skip delimiter line
        const cols = row.split('|').filter((c, i, arr) => i > 0 && i < arr.length - 1);
        if (cols.length === 0) return;

        tableHtml += '<tr>';
        cols.forEach(col => {
          const tag = rowIndex === 0 ? 'th' : 'td';
          tableHtml += `<${tag}>${col.trim()}</${tag}>`;
        });
        tableHtml += '</tr>';
      });
      tableHtml += '</table></div>';
      return tableHtml;
    });

    // Re-insert Code Blocks with formatted syntax structure & Copy Button
    codeBlocks.forEach((item, index) => {
      const placeholder = `__CODE_BLOCK_${index}__`;
      const codeHtml = `
        <div class="code-block-wrapper">
          <div class="code-header">
            <span class="code-lang">${item.lang}</span>
            <button type="button" class="copy-code-btn"><i class="fa-regular fa-copy"></i> Copy code</button>
          </div>
          <pre class="code-content">${escapeHTML(item.code)}</pre>
        </div>
      `;
      html = html.replace(placeholder, codeHtml);
    });

    return html;
  }

  // ------------------------------------------------------------------------
  // 14. Context Panel & Pipeline Flow Animation
  // ------------------------------------------------------------------------
  function animatePipelineFlow() {
    const steps = [
      'pipeStep1', 'pipeStep2', 'pipeStep3', 
      'pipeStep4', 'pipeStep5', 'pipeStep6', 'pipeStep7'
    ];

    steps.forEach((stepId, i) => {
      const el = document.getElementById(stepId);
      if (!el) return;
      el.className = 'pipeline-step';
      setTimeout(() => {
        el.className = 'pipeline-step step-active';
      }, i * 180);
    });
  }

  function updateContextPanel(data) {
    if (detectedIntent) {
      detectedIntent.textContent = data.intent || 'technical_question';
    }

    if (detectedTopics) {
      const topics = data.topics && data.topics.length ? data.topics : ['General AI'];
      detectedTopics.innerHTML = topics.map(t => `<span class="topic-tag">${escapeHTML(t)}</span>`).join('');
    }

    if (data.stats) {
      if (statTotal) statTotal.textContent = data.stats.total_messages;
      if (statUser) statUser.textContent = data.stats.user_messages;
      if (statAI) statAI.textContent = data.stats.ai_messages;
    }

    // Set all pipeline steps to done
    for (let i = 1; i <= 7; i++) {
      const el = document.getElementById(`pipeStep${i}`);
      if (el) el.className = 'pipeline-step step-done';
    }
  }

  // ------------------------------------------------------------------------
  // 15. History Management & Switcher
  // ------------------------------------------------------------------------
  function saveCurrentConversationState(lastUserPrompt, updatedTitle = null) {
    if (!conversationStore[activeConversationId]) {
      conversationStore[activeConversationId] = {
        title: updatedTitle || lastUserPrompt.slice(0, 26) + '...',
        messages: []
      };
    }
    
    if (updatedTitle) {
      conversationStore[activeConversationId].title = updatedTitle;
    }

    conversationStore[activeConversationId].messages = currentMessages;
    saveStore();
    renderHistoryUI();
  }

  function renderHistoryUI() {
    const todayGroup = document.querySelector('.history-group');
    if (!todayGroup) return;

    let itemsHTML = '<h4 class="group-label">Today</h4>';

    const keys = Object.keys(conversationStore);
    if (keys.length === 0) {
      itemsHTML += '<div style="padding: 12px; font-size: 0.78rem; color: var(--text-dim); text-align: center;">No conversation history</div>';
    } else {
      keys.forEach(id => {
        const conv = conversationStore[id];
        const isActive = id === activeConversationId ? 'active' : '';
        itemsHTML += `
          <div class="history-item ${isActive}" data-id="${id}">
            <i class="fa-regular fa-message item-icon"></i>
            <span class="item-title">${escapeHTML(conv.title || 'New Conversation')}</span>
            <div class="item-actions">
              <button class="action-icon rename-btn" title="Rename"><i class="fa-solid fa-pen"></i></button>
              <button class="action-icon delete-btn" title="Delete"><i class="fa-regular fa-trash-can"></i></button>
            </div>
          </div>
        `;
      });
    }

    todayGroup.innerHTML = itemsHTML;
    attachHistoryListeners();
  }

  function attachHistoryListeners() {
    document.querySelectorAll('.history-item').forEach(item => {
      const id = item.getAttribute('data-id');

      item.addEventListener('click', (e) => {
        if (e.target.closest('.item-actions')) return;
        if (id === activeConversationId) return;

        activeConversationId = id;
        loadConversation(id);
        renderHistoryUI();
        if (window.innerWidth <= 768) closeMobileSidebar();
      });

      // Delete action
      const deleteBtn = item.querySelector('.delete-btn');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          delete conversationStore[id];
          saveStore();

          // Sync with backend
          try {
            fetch(`/api/conversations/${id}`, { method: 'DELETE' });
          } catch (err) { /* silent catch */ }

          showToast('Conversation deleted', 'info');

          if (id === activeConversationId) {
            startNewConversation();
          } else {
            renderHistoryUI();
          }
        });
      }

      // Rename action
      const renameBtn = item.querySelector('.rename-btn');
      if (renameBtn) {
        renameBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const currentTitle = conversationStore[id].title || 'New Conversation';
          const newName = prompt('Enter new conversation title:', currentTitle);
          if (newName && newName.trim()) {
            const cleanTitle = newName.trim();
            conversationStore[id].title = cleanTitle;
            saveStore();
            renderHistoryUI();

            // Sync with backend API
            try {
              fetch(`/api/conversations/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: cleanTitle })
              });
            } catch (err) { /* silent catch */ }

            showToast('Conversation renamed', 'success');
          }
        });
      }
    });
  }

  if (clearAllHistoryBtn) {
    clearAllHistoryBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to delete all conversation history?')) {
        conversationStore = {};
        saveStore();
        
        // Sync clear with backend
        try {
          fetch('/api/conversations/clear', { method: 'POST' });
        } catch (err) { /* silent catch */ }

        startNewConversation();
        showToast('All conversation history cleared', 'info');
      }
    });
  }

  function loadConversation(id) {
    messagesContainer.innerHTML = '';
    const conv = conversationStore[id];

    if (!conv || !conv.messages || conv.messages.length === 0) {
      welcomeScreen.classList.remove('hidden');
      currentMessages = [];
    } else {
      welcomeScreen.classList.add('hidden');
      currentMessages = conv.messages;
      currentMessages.forEach(msg => {
        if (msg.role === 'user') {
          appendUserMessage(msg.text, msg.time);
        } else {
          appendAIMessage(msg.text, msg.time);
        }
      });
    }
  }

  function startNewConversation() {
    activeConversationId = 'conv-' + Date.now();
    currentMessages = [];
    conversationStore[activeConversationId] = {
      title: 'New Conversation',
      messages: []
    };
    saveStore();

    messagesContainer.innerHTML = '';
    welcomeScreen.classList.remove('hidden');
    renderHistoryUI();
    if (window.innerWidth <= 768) closeMobileSidebar();
  }

  if (newChatBtn) newChatBtn.addEventListener('click', startNewConversation);
  if (topNewChatBtn) topNewChatBtn.addEventListener('click', startNewConversation);

  if (clearChatBtn) {
    clearChatBtn.addEventListener('click', () => {
      if (confirm('Clear messages in current conversation?')) {
        messagesContainer.innerHTML = '';
        welcomeScreen.classList.remove('hidden');
        currentMessages = [];
        if (conversationStore[activeConversationId]) {
          conversationStore[activeConversationId].messages = [];
          saveStore();
        }
        showToast('Conversation cleared', 'info');
      }
    });
  }

  // Suggestion Card Clicks
  suggestionCards.forEach(card => {
    card.addEventListener('click', () => {
      const prompt = card.getAttribute('data-prompt');
      if (prompt) {
        handleSendMessage(prompt);
      }
    });
  });

  // History Search Filter
  if (historySearchInput) {
    historySearchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase();
      document.querySelectorAll('.history-item').forEach(item => {
        const title = item.querySelector('.item-title').textContent.toLowerCase();
        item.style.display = title.includes(query) ? 'flex' : 'none';
      });
    });
  }

  // ------------------------------------------------------------------------
  // 16. Initial UI Boot
  // ------------------------------------------------------------------------
  initTheme();
  renderHistoryUI();
});
