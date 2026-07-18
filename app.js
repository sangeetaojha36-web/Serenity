// ════════════════════════════════════════
//  SERENITY — Main App Logic
// ════════════════════════════════════════

// ── State ──
const state = {
  points: 240,
  streak: 7,
  level: 3,
  xp: 340,
  xpMax: 500,
  completedTasks: new Set([0, 2]),
  currentMood: null,
  breathPhase: 'idle',
  breathCycles: 0,
  bubbleScore: 0,
  bubbleInterval: null,
  activeFilter: 'all',
  messages: [],
  isTyping: false
};

// ── Navigation ──
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  const page = document.getElementById(id);
  if (page) page.classList.add('active');
  const link = document.querySelector(`.nav-links a[data-page="${id}"]`);
  if (link) link.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  const navLinksEl = document.getElementById('nav-links');
  if (navLinksEl) navLinksEl.classList.remove('open');
}

// ── Toast ──
function showToast(msg, duration = 3000) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

function awardPoints(pts, label) {
  state.points += pts;
  state.xp += pts;
  updatePointsDisplay();
  showToast(`+${pts} pts — ${label}! 🌟`);
  if (state.xp >= state.xpMax) {
    state.xp -= state.xpMax;
    state.level++;
    state.xpMax = Math.floor(state.xpMax * 1.3);
    showToast(`🎉 Level up! You're now Level ${state.level}!`, 4000);
  }
  updateProfile();
}

function updatePointsDisplay() {
  const el = document.getElementById('nav-pts');
  if (el) el.textContent = `⭐ ${state.points} pts`;
}

// ════════════════════════════════════════
//  AI CHAT
// ════════════════════════════════════════

const aiResponses = {
  greet: [
    "Hello 💜 I'm so glad you're here. This is a safe space — no judgment, just care. How are you feeling today?",
    "Hi there 🌸 It takes courage to reach out, and I'm really glad you did. What's on your mind?",
    "Welcome 🌿 I'm here to listen. Take your time — there's no rush. How has your day been?"
  ],
  sad: [
    "I hear you, and I want you to know that what you're feeling is completely valid 💜 Sadness can feel heavy and isolating. Can you tell me more about what's been going on? I'm here to listen — every word.",
    "Thank you for trusting me with that 🌸 Feeling sad is a very human experience, and it doesn't make you weak. Would you like to talk about what's been weighing on you? Sometimes just putting feelings into words can help a little.",
    "I'm really sorry you're going through this 💙 You don't have to carry it alone. I'm right here with you. What's been happening lately that's made you feel this way?"
  ],
  anxious: [
    "Anxiety can feel so overwhelming — like your mind won't let you rest 💜 You're not alone in this. Let's take this one breath at a time. Can you tell me what's been making you feel anxious?",
    "I understand — anxiety is incredibly tough to deal with 🌿 Your feelings are completely valid. Sometimes it helps to name what's triggering it. Is there something specific that's been on your mind?",
    "That feeling of constant worry is exhausting, I know 💙 Let's slow down together. What's one thing that's been causing you the most stress lately?"
  ],
  angry: [
    "Your frustration is completely valid — anger is often a sign that something important to you has been hurt or violated 💜 I'm here to listen without judgment. What happened?",
    "I can feel the weight of what you're carrying 🌿 It's okay to be angry. Would it help to talk about what's been building up? Sometimes just venting can release some of that pressure.",
  ],
  lonely: [
    "Loneliness is one of the most painful feelings — and it's more common than people let on 💜 You reaching out right now means you're taking a brave step. I'm here with you. Tell me more about how you've been feeling.",
    "I'm really glad you shared that with me 🌸 Feeling disconnected from others can be deeply painful. You matter, and you deserve connection. What's been making you feel lonely lately?",
  ],
  crisis: [
    "I hear you, and what you're going through sounds incredibly painful 💜 I care about you and want you to be safe. Please know that you're not alone.\n\nIf you're in immediate distress, please reach out to a crisis helpline — they have trained people available 24/7 who truly want to help:\n\n📞 **iCall (India):** 9152987821\n📞 **Vandrevala Foundation:** 1860-2662-345\n📞 **SNEHI:** +91-44-24640050\n\nI'm still here with you. Can you tell me more about what's happening?",
  ],
  general: [
    "Thank you for sharing that with me 💜 I can tell this has been weighing on you. You don't have to figure everything out at once — just one small step at a time. What feels most important to you right now?",
    "I really appreciate you opening up 🌸 It sounds like you've been going through a lot. How long have you been feeling this way?",
    "That makes a lot of sense given what you're describing 💙 Your feelings are completely understandable. What kind of support do you feel like you need most right now — do you want to vent, explore strategies, or maybe connect with a professional?",
    "I hear you 🌿 Sometimes just being heard is what we need most. I'm right here — take all the time you need. What would feel most helpful to talk about?",
    "Thank you for trusting me with this 💜 I want to make sure you feel truly understood. Can you help me understand a bit more about what you're going through?",
  ],
  recommend_doctor: [
    "Based on what you've shared, I think talking to a mental health professional could really help 💜 Our platform has wonderful, compassionate doctors who specialize in exactly what you're going through. Would you like me to help you find someone? You can check out our **Doctors** page — just click 'Find Support' in the navigation. You deserve proper care. 🌸",
  ],
  games: [
    "That sounds like a great idea 🌟 Sometimes a little playful distraction is exactly what we need! Head over to the **Games** tab — there's a calming bubble game, a breathing exercise, and more. Each one is designed to help you relax and earn some points too! 🎮",
  ],
  tasks: [
    "Small daily actions can make a real difference over time 🌿 Our **Daily Tasks** page has gentle activities — from mindful moments to short walks — that can help lift your mood and build healthy habits. Plus you earn points for each one! Want to check them out?",
  ]
};

function detectIntent(msg) {
  const m = msg.toLowerCase();
  if (/die|kill|suicide|end my life|not want to live|hurt myself|self.harm/i.test(m)) return 'crisis';
  if (/doctor|therapist|professional|help|recommend/i.test(m)) return 'recommend_doctor';
  if (/game|play|distract/i.test(m)) return 'games';
  if (/task|habit|routine|daily/i.test(m)) return 'tasks';
  if (/sad|cry|depressed|hopeless|worthless|empty|numb/i.test(m)) return 'sad';
  if (/anxious|anxiety|panic|worry|scared|nervous|stress/i.test(m)) return 'anxious';
  if (/angry|furious|frustrated|mad|rage/i.test(m)) return 'angry';
  if (/lonely|alone|isolated|no one|no friends/i.test(m)) return 'lonely';
  if (/hi|hello|hey|hola|good morning|good evening/i.test(m)) return 'greet';
  return 'general';
}

function getAIResponse(intent) {
  const pool = aiResponses[intent] || aiResponses.general;
  return pool[Math.floor(Math.random() * pool.length)];
}

function renderMessage(role, text, time) {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  const avatar = role === 'ai' ? '🤖' : '🙂';
  const timeStr = time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  // Convert **bold** markdown
  const formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
  div.innerHTML = `
    <div class="msg-avatar">${avatar}</div>
    <div>
      <div class="msg-bubble">${formatted}</div>
      <div class="msg-time">${timeStr}</div>
    </div>`;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function showTyping() {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'msg ai'; div.id = 'typing-indicator';
  div.innerHTML = `
    <div class="msg-avatar">🤖</div>
    <div>
      <div class="msg-bubble" style="padding:16px 18px">
        <div class="typing-indicator">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
      </div>
    </div>`;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

async function sendMessage(text) {
  if (!text.trim() || state.isTyping) return;
  state.isTyping = true;

  const input = document.getElementById('chat-input');
  if (input) input.value = '';

  renderMessage('user', text);
  state.messages.push({ role: 'user', text });

  showTyping();

  const delay = 1200 + Math.random() * 800;
  await new Promise(r => setTimeout(r, delay));
  removeTyping();

  const intent = detectIntent(text);
  const response = getAIResponse(intent);
  renderMessage('ai', response);
  state.messages.push({ role: 'ai', text: response });
  state.isTyping = false;

  // Award points for chatting
  if (state.messages.filter(m => m.role === 'user').length % 3 === 0) {
    awardPoints(5, 'Sharing your feelings');
  }

  // Update quick replies based on context
  updateQuickReplies(intent);
}

function updateQuickReplies(intent) {
  const qr = document.getElementById('quick-replies');
  if (!qr) return;
  const sets = {
    sad: ['Tell me more 💬', 'I feel empty', 'I need help', 'Show me coping tips'],
    anxious: ['What helps anxiety?', 'I can\'t stop worrying', 'Breathing exercise 🫧', 'Talk to a doctor'],
    crisis: ['I need crisis help 🆘', 'Find a doctor nearby', 'Talk to someone now'],
    general: ['I feel sad', 'I\'m anxious', 'I\'m lonely', 'Suggest games 🎮', 'Daily tasks 📋']
  };
  const replies = sets[intent] || sets.general;
  qr.innerHTML = replies.map(r => `<button class="qr-btn" onclick="sendMessage('${r}')">${r}</button>`).join('');
}

function selectMood(mood, emoji) {
  state.currentMood = mood;
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
  event.target.closest('.mood-btn').classList.add('selected');
  sendMessage(`I'm feeling ${mood} ${emoji}`);
}

// ════════════════════════════════════════
//  GAMES
// ════════════════════════════════════════

function openGame(type) {
  const modal = document.getElementById('game-modal');
  const content = document.getElementById('game-content');
  modal.classList.add('open');

  if (type === 'bubble') renderBubbleGame(content);
  else if (type === 'breathe') renderBreathGame(content);
  else if (type === 'gratitude') renderGratitudeGame(content);
  else if (type === 'doodle') renderDoodleGame(content);
}

function closeGame() {
  document.getElementById('game-modal').classList.remove('open');
  if (state.bubbleInterval) { clearInterval(state.bubbleInterval); state.bubbleInterval = null; }
  const area = document.getElementById('bubble-game-area');
  if (area) area.innerHTML = '';
}

function renderBubbleGame(el) {
  state.bubbleScore = 0;
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <div>
        <div style="font-family:var(--font-head);font-size:1.2rem;font-weight:800;color:var(--slate)">🫧 Pop the Bubbles!</div>
        <div style="font-size:0.85rem;color:var(--slate-light)">Pop bubbles to release stress. 30 seconds!</div>
      </div>
      <div style="text-align:right">
        <div style="font-family:var(--font-head);font-size:1.5rem;font-weight:800;color:var(--lavender)" id="bubble-score">0</div>
        <div style="font-size:0.75rem;color:var(--slate-light)">popped</div>
      </div>
    </div>
    <div id="bubble-timer-bar" style="background:var(--lavender-pale);border-radius:20px;height:8px;margin-bottom:12px;overflow:hidden">
      <div id="bubble-timer-fill" style="height:100%;background:linear-gradient(90deg,var(--lavender),var(--sage));border-radius:20px;width:100%;transition:width 0.5s linear"></div>
    </div>
    <div id="bubble-game-area"></div>
    <div id="bubble-result" style="text-align:center;padding:16px 0;display:none">
      <div style="font-family:var(--font-head);font-size:1.5rem;font-weight:800;color:var(--lavender)">Great job! 🌟</div>
      <div style="color:var(--slate-light);margin:8px 0">You popped <strong id="final-score">0</strong> bubbles!</div>
      <button class="btn btn-primary" onclick="openGame('bubble')">Play Again</button>
    </div>`;

  const area = document.getElementById('bubble-game-area');
  const colors = [
    ['rgba(124,111,196,0.7)', 'rgba(170,159,216,0.8)'],
    ['rgba(107,158,120,0.7)', 'rgba(168,201,175,0.8)'],
    ['rgba(242,196,206,0.9)', 'rgba(224,138,156,0.8)'],
    ['rgba(245,200,66,0.7)', 'rgba(245,163,35,0.8)']
  ];
  const emojis = ['😌', '💆', '🌸', '✨', '💜', '🌿', '😊', '🦋'];

  function spawnBubble() {
    const b = document.createElement('div');
    const size = 44 + Math.random() * 36;
    const color = colors[Math.floor(Math.random() * colors.length)];
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    const left = 5 + Math.random() * 80;
    const dur = 3.5 + Math.random() * 3;
    b.className = 'bubble';
    b.style.cssText = `
      width:${size}px;height:${size}px;
      left:${left}%;
      background:radial-gradient(circle at 35% 35%, ${color[1]}, ${color[0]});
      border: 1.5px solid rgba(255,255,255,0.6);
      animation-duration:${dur}s;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08), inset 0 -3px 6px rgba(255,255,255,0.3);
    `;
    b.textContent = emoji;
    b.addEventListener('click', () => {
      b.style.transform = 'scale(1.4)';
      b.style.opacity = '0';
      b.style.transition = 'all 0.15s';
      setTimeout(() => b.remove(), 150);
      state.bubbleScore++;
      document.getElementById('bubble-score').textContent = state.bubbleScore;
    });
    area.appendChild(b);
    setTimeout(() => { if (b.parentNode) b.remove(); }, dur * 1000);
  }

  let timeLeft = 30;
  state.bubbleInterval = setInterval(() => {
    spawnBubble();
    if (Math.random() > 0.5) spawnBubble();
    timeLeft -= 0.5;
    const fill = document.getElementById('bubble-timer-fill');
    if (fill) fill.style.width = `${(timeLeft / 30) * 100}%`;
    if (timeLeft <= 0) {
      clearInterval(state.bubbleInterval);
      area.innerHTML = '';
      const result = document.getElementById('bubble-result');
      if (result) result.style.display = 'block';
      document.getElementById('final-score').textContent = state.bubbleScore;
      const pts = Math.max(10, Math.floor(state.bubbleScore * 1.5));
      awardPoints(pts, `Bubble game — ${state.bubbleScore} bubbles popped`);
    }
  }, 500);

  for (let i = 0; i < 5; i++) setTimeout(spawnBubble, i * 200);
}

function renderBreathGame(el) {
  let phase = 'ready', cycles = 0, timer = null;
  el.innerHTML = `
    <div id="breathing-game">
      <div style="font-family:var(--font-head);font-size:1.2rem;font-weight:800;color:var(--slate);margin-bottom:6px">🌬️ Guided Breathing</div>
      <div style="font-size:0.87rem;color:var(--slate-light);margin-bottom:16px">Follow the orb to calm your nervous system. 5 deep cycles = 25 pts</div>
      <div class="breath-counter" id="breath-cycles">0 / 5</div>
      <div class="breath-orb-game" id="breath-orb" onclick="startBreath()">
        Tap to Start
      </div>
      <div style="font-family:var(--font-head);font-size:1.1rem;font-weight:700;color:var(--lavender);height:28px" id="breath-label">Ready when you are 🌿</div>
      <div style="font-size:0.82rem;color:var(--slate-light);margin-top:8px">Inhale 4s · Hold 4s · Exhale 6s</div>
    </div>`;

  window.startBreath = function () {
    if (phase !== 'ready' && phase !== 'done') return;
    phase = 'running'; cycles = 0;
    runCycle();
  };

  function runCycle() {
    if (cycles >= 5) {
      phase = 'done';
      document.getElementById('breath-orb').textContent = 'Well done! 🌟';
      document.getElementById('breath-label').textContent = 'You did it! 5 full cycles 💜';
      document.getElementById('breath-cycles').textContent = '5 / 5';
      awardPoints(25, 'Breathing exercise');
      return;
    }

    const orb = document.getElementById('breath-orb');
    const label = document.getElementById('breath-label');

    // Inhale 4s
    orb.className = 'breath-orb-game inhale';
    orb.textContent = 'Breathe In...';
    if (label) label.textContent = '😮‍💨 Inhale slowly...';

    setTimeout(() => {
      // Hold 4s
      if (orb) { orb.textContent = 'Hold...'; orb.className = 'breath-orb-game inhale'; }
      if (label) label.textContent = '⏸️ Hold it...';

      setTimeout(() => {
        // Exhale 6s
        if (orb) { orb.className = 'breath-orb-game exhale'; orb.textContent = 'Breathe Out...'; }
        if (label) label.textContent = '🌬️ Exhale slowly...';

        setTimeout(() => {
          cycles++;
          const cntEl = document.getElementById('breath-cycles');
          if (cntEl) cntEl.textContent = `${cycles} / 5`;
          if (orb) orb.textContent = '';
          runCycle();
        }, 6000);
      }, 4000);
    }, 4000);
  }
}

function renderGratitudeGame(el) {
  const prompts = [
    'Name one person who made you smile recently',
    'What\'s a small thing you\'re grateful for today?',
    'Describe a moment this week that felt peaceful',
    'What\'s something about yourself you appreciate?',
    'Name a place that makes you feel safe and happy'
  ];
  let current = 0;
  const entries = [];

  function renderPrompt() {
    el.innerHTML = `
      <div style="font-family:var(--font-head);font-size:1.2rem;font-weight:800;color:var(--slate);margin-bottom:6px">🙏 Gratitude Journal</div>
      <div style="font-size:0.85rem;color:var(--slate-light);margin-bottom:20px">Answer ${prompts.length} quick gratitude prompts</div>
      <div style="background:var(--lavender-pale);border-radius:var(--radius-sm);padding:20px;margin-bottom:16px">
        <div style="font-size:0.75rem;font-weight:700;color:var(--lavender);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px">Prompt ${current + 1} of ${prompts.length}</div>
        <div style="font-family:var(--font-head);font-weight:700;color:var(--slate);font-size:1rem">${prompts[current]}</div>
      </div>
      <textarea id="gratitude-input" placeholder="Write your thoughts here..." style="width:100%;min-height:100px;border:1.5px solid var(--lavender-pale);border-radius:12px;padding:14px;font-family:var(--font-body);font-size:0.92rem;color:var(--slate);resize:none;outline:none;transition:border-color 0.2s" onfocus="this.style.borderColor='var(--lavender)'" onblur="this.style.borderColor='var(--lavender-pale)'"></textarea>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px">
        <div style="font-size:0.8rem;color:var(--slate-light)">${current + 1} / ${prompts.length}</div>
        <button class="btn btn-primary" onclick="nextGratitude()">Next →</button>
      </div>`;
  }

  window.nextGratitude = function () {
    const input = document.getElementById('gratitude-input');
    if (!input || !input.value.trim()) { showToast('Please write something first 💜'); return; }
    entries.push(input.value.trim());
    current++;
    if (current >= prompts.length) {
      el.innerHTML = `
        <div style="text-align:center;padding:20px 0">
          <div style="font-size:3rem;margin-bottom:12px">🌟</div>
          <div style="font-family:var(--font-head);font-size:1.4rem;font-weight:800;color:var(--slate);margin-bottom:8px">Beautiful! 💜</div>
          <div style="color:var(--slate-light);margin-bottom:20px">You've completed your gratitude journal. Reflecting on good things is a powerful way to shift your mood.</div>
          <div style="background:var(--lavender-pale);border-radius:12px;padding:16px;text-align:left;margin-bottom:20px">
            ${entries.map((e, i) => `<div style="margin-bottom:8px"><strong style="color:var(--lavender)">Q${i + 1}:</strong> ${e}</div>`).join('')}
          </div>
          <button class="btn btn-primary" onclick="openGame('gratitude')">Journal Again</button>
        </div>`;
      awardPoints(30, 'Gratitude journaling');
    } else {
      renderPrompt();
    }
  };

  renderPrompt();
}

function renderDoodleGame(el) {
  el.innerHTML = `
    <div style="font-family:var(--font-head);font-size:1.2rem;font-weight:800;color:var(--slate);margin-bottom:6px">🎨 Mindful Doodle</div>
    <div style="font-size:0.85rem;color:var(--slate-light);margin-bottom:12px">Draw freely — no rules, just expression. Drawing is calming for the mind.</div>
    <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;align-items:center">
      <div id="doodle-colors" style="display:flex;gap:6px">
        ${['#7C6FC4', '#6B9E78', '#E08A9C', '#F5C842', '#FF8B6A', '#2D2B47', '#F8F7FF'].map(c => `<div onclick="setDoodleColor('${c}')" style="width:28px;height:28px;border-radius:50%;background:${c};cursor:pointer;border:2px solid transparent;transition:0.2s" title="${c}"></div>`).join('')}
      </div>
      <input type="range" id="brush-size" min="2" max="20" value="6" style="width:80px;accent-color:var(--lavender)">
      <button onclick="clearDoodle()" style="padding:5px 12px;border-radius:20px;border:1px solid var(--lavender-pale);background:#fff;cursor:pointer;font-size:0.8rem;color:var(--slate-mid)">Clear</button>
    </div>
    <canvas id="doodle-canvas" width="450" height="260" style="width:100%;border-radius:12px;background:#fff;border:1.5px solid var(--lavender-pale);cursor:crosshair;touch-action:none"></canvas>
    <div style="text-align:center;margin-top:14px">
      <button class="btn btn-secondary" onclick="finishDoodle()">I'm Done ✓</button>
    </div>`;

  let drawing = false, color = '#7C6FC4', size = 6;
  const canvas = document.getElementById('doodle-canvas');
  const ctx = canvas.getContext('2d');

  window.setDoodleColor = (c) => {
    color = c;
    document.querySelectorAll('#doodle-colors div').forEach(d => d.style.border = '2px solid transparent');
    event.target.style.border = '2px solid var(--slate)';
  };
  document.querySelectorAll('#doodle-colors div')[0].style.border = '2px solid var(--slate)';
  document.getElementById('brush-size').addEventListener('input', e => size = e.target.value);
  window.clearDoodle = () => ctx.clearRect(0, 0, canvas.width, canvas.height);
  window.finishDoodle = () => {
    awardPoints(15, 'Mindful doodling');
    showToast('Beautiful creation! 🎨');
    closeGame();
  };

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - rect.left) * scaleX, y: (src.clientY - rect.top) * scaleY };
  }

  canvas.addEventListener('mousedown', e => { drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); });
  canvas.addEventListener('mousemove', e => {
    if (!drawing) return;
    const p = getPos(e);
    ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineTo(p.x, p.y); ctx.stroke();
  });
  canvas.addEventListener('mouseup', () => drawing = false);
  canvas.addEventListener('mouseleave', () => drawing = false);
  canvas.addEventListener('touchstart', e => { e.preventDefault(); drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }, { passive: false });
  canvas.addEventListener('touchmove', e => { e.preventDefault(); if (!drawing) return; const p = getPos(e); ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineTo(p.x, p.y); ctx.stroke(); }, { passive: false });
  canvas.addEventListener('touchend', () => drawing = false);
}

// ════════════════════════════════════════
//  DAILY TASKS
// ════════════════════════════════════════

const tasks = [
  { id: 0, title: 'Morning Mindfulness', desc: '5 minutes of quiet breathing after waking up', pts: 20, cat: 'mind', catLabel: 'Mind', emoji: '🧘' },
  { id: 1, title: 'Hydration Check', desc: 'Drink a full glass of water and track your intake today', pts: 10, cat: 'body', catLabel: 'Body', emoji: '💧' },
  { id: 2, title: 'Gratitude Note', desc: 'Write down 3 things you\'re grateful for today', pts: 15, cat: 'mind', catLabel: 'Mind', emoji: '🙏' },
  { id: 3, title: 'Connect with Someone', desc: 'Send a kind message or call someone you care about', pts: 20, cat: 'social', catLabel: 'Social', emoji: '💌' },
  { id: 4, title: '10-Minute Walk', desc: 'Step outside for fresh air and gentle movement', pts: 25, cat: 'body', catLabel: 'Body', emoji: '🚶' },
  { id: 5, title: 'Digital Detox', desc: '30 minutes away from all screens — just be present', pts: 20, cat: 'mind', catLabel: 'Mind', emoji: '📵' },
  { id: 6, title: 'Kind Act', desc: 'Do one small thing to brighten someone else\'s day', pts: 15, cat: 'social', catLabel: 'Social', emoji: '🤝' },
  { id: 7, title: 'Deep Work Block', desc: '25 minutes of focused, undistracted work on one task', pts: 20, cat: 'focus', catLabel: 'Focus', emoji: '🎯' },
  { id: 8, title: 'Stretch & Move', desc: '5 minutes of gentle stretching to release tension', pts: 15, cat: 'body', catLabel: 'Body', emoji: '🤸' },
  { id: 9, title: 'Journal Entry', desc: 'Write freely for 5 minutes — whatever is on your mind', pts: 20, cat: 'mind', catLabel: 'Mind', emoji: '📓' },
  { id: 10, title: 'Healthy Snack', desc: 'Choose a nutritious snack instead of processed food', pts: 10, cat: 'body', catLabel: 'Body', emoji: '🍎' },
  { id: 11, title: 'Learn Something', desc: 'Read or watch something educational for 10 minutes', pts: 15, cat: 'focus', catLabel: 'Focus', emoji: '📚' },
];

function renderTasks(filter) {
  const list = document.getElementById('tasks-list');
  if (!list) return;
  const filtered = filter === 'all' ? tasks : tasks.filter(t => t.cat === filter);
  list.innerHTML = filtered.map(task => {
    const done = state.completedTasks.has(task.id);
    return `
    <div class="task-item ${done ? 'done' : ''}" onclick="toggleTask(${task.id})" id="task-${task.id}">
      <div class="task-check">${done ? '✓' : ''}</div>
      <div style="font-size:1.4rem">${task.emoji}</div>
      <div class="task-content">
        <div class="task-title">${task.title}</div>
        <div class="task-desc">${task.desc}</div>
      </div>
      <div class="task-right">
        <div class="task-pts-badge">⭐ ${task.pts}</div>
        <div class="task-cat-tag tag-${task.cat}">${task.catLabel}</div>
      </div>
    </div>`;
  }).join('');
  updateTasksProgress();
}

function toggleTask(id) {
  if (state.completedTasks.has(id)) {
    state.completedTasks.delete(id);
  } else {
    state.completedTasks.add(id);
    const task = tasks.find(t => t.id === id);
    if (task) awardPoints(task.pts, task.title);
  }
  renderTasks(state.activeFilter);
}

function updateTasksProgress() {
  const completed = state.completedTasks.size;
  const total = tasks.length;
  const pct = Math.round((completed / total) * 100);

  const bar = document.getElementById('tasks-progress-bar');
  const label = document.getElementById('tasks-progress-label');
  if (bar) bar.style.width = `${pct}%`;
  if (label) label.textContent = `${completed} / ${total} tasks completed today`;

  updateStreak();
}

function updateStreak() {
  if (state.completedTasks.size >= 3 && state.streak < 8) {
    // Already handled in state init
  }
  const el = document.getElementById('streak-num');
  if (el) el.textContent = state.streak;
}

function filterTasks(cat) {
  state.activeFilter = cat;
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.cat-btn[data-cat="${cat}"]`)?.classList.add('active');
  renderTasks(cat);
}

// ════════════════════════════════════════
//  DOCTORS
// ════════════════════════════════════════

const doctors = [
  { id: 1, name: 'Dr. Priya Sharma', specialty: 'Clinical Psychologist', rating: 4.9, reviews: 124, tags: ['Depression', 'Anxiety', 'CBT'], avail: 'Available Today', avatar: '👩‍⚕️', bg: 'linear-gradient(135deg, var(--lavender-pale), #D8D0F5)' },
  { id: 2, name: 'Dr. Arjun Mehta', specialty: 'Psychiatrist', rating: 4.8, reviews: 98, tags: ['Trauma', 'PTSD', 'Medication'], avail: 'Available Tomorrow', avatar: '👨‍⚕️', bg: 'linear-gradient(135deg, var(--sage-pale), #C0DEC8)' },
  { id: 3, name: 'Dr. Sunita Patel', specialty: 'Therapist & Counselor', rating: 4.9, reviews: 203, tags: ['Relationships', 'Stress', 'Grief'], avail: 'Available Today', avatar: '👩‍⚕️', bg: 'linear-gradient(135deg, #FEE8EC, #F5D0D8)' },
  { id: 4, name: 'Dr. Ravi Kumar', specialty: 'Child & Adolescent Psychiatrist', rating: 4.7, reviews: 87, tags: ['Youth', 'ADHD', 'Family'], avail: 'Available in 2 days', avatar: '👨‍⚕️', bg: 'linear-gradient(135deg, #FEF5D0, #F5E8A0)' },
  { id: 5, name: 'Dr. Meera Iyer', specialty: 'Mindfulness & Wellness Coach', rating: 4.8, reviews: 156, tags: ['Mindfulness', 'Burnout', 'Self-care'], avail: 'Available Today', avatar: '👩‍⚕️', bg: 'linear-gradient(135deg, var(--lavender-pale), var(--sage-pale))' },
  { id: 6, name: 'Dr. Ankit Joshi', specialty: 'Behavioral Therapist', rating: 4.6, reviews: 72, tags: ['OCD', 'Phobias', 'DBT'], avail: 'Available Tomorrow', avatar: '👨‍⚕️', bg: 'linear-gradient(135deg, #FFE8F0, #F5D0E0)' },
];

function renderDoctors(filter) {
  const grid = document.getElementById('doctors-grid');
  if (!grid) return;
  const filtered = filter === 'all' ? doctors :
    filter === 'today' ? doctors.filter(d => d.avail.includes('Today')) :
      doctors.filter(d => d.specialty.toLowerCase().includes(filter) || d.tags.some(t => t.toLowerCase().includes(filter)));

  grid.innerHTML = filtered.map(doc => `
    <div class="doctor-card">
      <div class="doctor-top">
        <div class="doctor-avatar" style="background:${doc.bg}">${doc.avatar}</div>
        <div class="doctor-info">
          <h3>${doc.name}</h3>
          <div class="doctor-specialty">${doc.specialty}</div>
          <div class="doctor-rating">
            <span class="star">★</span> ${doc.rating} (${doc.reviews} reviews)
          </div>
        </div>
      </div>
      <div class="doctor-tags">${doc.tags.map(t => `<span class="doctor-tag">${t}</span>`).join('')}</div>
      <div class="doctor-avail"><div class="avail-dot"></div>${doc.avail}</div>
      <div class="doctor-actions">
        <button class="btn btn-primary" style="padding:8px 16px;font-size:0.85rem" onclick="bookDoctor('${doc.name}')">Book Session</button>
        <button class="btn btn-ghost" style="padding:8px 16px;font-size:0.85rem" onclick="viewProfile('${doc.name}')">View Profile</button>
      </div>
    </div>`).join('');
}

function bookDoctor(name) {
  showToast(`Booking session with ${name}... 📅`);
  setTimeout(() => showToast(`Session request sent! ${name} will confirm shortly. ✅`), 1500);
}

function viewProfile(name) {
  showToast(`Opening profile for ${name} 👤`);
}

function filterDoctors(filter) {
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  event.target.classList.add('active');
  renderDoctors(filter);
}

// ════════════════════════════════════════
//  PROFILE
// ════════════════════════════════════════

function updateProfile() {
  const xpEl = document.getElementById('profile-xp');
  const levelEl = document.getElementById('profile-level-num');
  const levelNameEl = document.getElementById('profile-level-name');
  const xpBar = document.getElementById('level-bar');
  const ptsEl = document.getElementById('profile-pts');
  const streakEl = document.getElementById('profile-streak');

  const levelNames = ['Seedling 🌱', 'Sprout 🌿', 'Blossom 🌸', 'Sunflower 🌻', 'Sage 🌳', 'Guardian 🌟'];
  const name = levelNames[Math.min(state.level - 1, levelNames.length - 1)];

  if (xpEl) xpEl.textContent = `${state.xp} / ${state.xpMax} XP`;
  if (levelEl) levelEl.textContent = state.level;
  if (levelNameEl) levelNameEl.textContent = name;
  if (xpBar) xpBar.style.width = `${(state.xp / state.xpMax) * 100}%`;
  if (ptsEl) ptsEl.textContent = state.points;
  if (streakEl) streakEl.textContent = state.streak;

  // Render streak dots dynamically
  const dotsEl = document.getElementById('streak-dots');
  if (dotsEl) {
    const total = Math.max(state.streak, 7);
    dotsEl.innerHTML = Array.from({ length: total }, (_, i) =>
      `<div style="flex:1;height:6px;border-radius:3px;background:${i < state.streak ? 'var(--coral)' : 'var(--lavender-pale)'}"></div>`
    ).join('');
  }

  // Sync second streak display
  const s2 = document.getElementById('profile-streak-2');
  if (s2) s2.textContent = state.streak;

  updatePointsDisplay();
}

// ════════════════════════════════════════
//  INIT
// ════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  // Nav
  document.querySelectorAll('.nav-links a[data-page]').forEach(a => {
    a.addEventListener('click', e => { e.preventDefault(); showPage(a.dataset.page); });
  });

  // Hamburger
  const ham = document.getElementById('hamburger');
  const navLinks = document.getElementById('nav-links');
  if (ham) ham.addEventListener('click', () => navLinks.classList.toggle('open'));

  // Chat send
  const chatInput = document.getElementById('chat-input');
  const chatSend = document.getElementById('chat-send');
  if (chatSend) chatSend.addEventListener('click', () => sendMessage(chatInput.value));
  if (chatInput) {
    chatInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(chatInput.value); }
    });
  }

  // Task filters
  document.querySelectorAll('.cat-btn').forEach(b => {
    b.addEventListener('click', () => filterTasks(b.dataset.cat));
  });

  // Init pages
  renderTasks('all');
  renderDoctors('all');
  updateProfile();
  updatePointsDisplay();

  // Initial chat greeting
  setTimeout(() => {
    renderMessage('ai', aiResponses.greet[Math.floor(Math.random() * aiResponses.greet.length)]);
    updateQuickReplies('general');
  }, 500);

  // Show home page
  showPage('home');
});