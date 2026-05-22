const GEMINI_API_KEY = 'DIN_GEMINI_API_KEY';

let activeStudent = null;
let isTyping = false;
let secretRevealed = false;

const STUDENTS = [
  {
    id:'math',
    name:'Berk',
    emoji:'🧮',
    subject:'Matematik',
    personality:'Logisk & tålmodig',

    color:'#4d9fff',

    quickPrompts:[
      'Vad är pi?',
      'Förklara Pythagoras',
      'Hjälp med ekvation'
    ],

    systemPrompt:
`Du är Berk, en matematikelev.
Du hjälper bara med matte.
Svara på svenska.`
  },

  {
    id:'coding',
    name:'Waleed',
    emoji:'💻',
    subject:'Programmering',
    personality:'Cool & pragmatisk',

    color:'#40d8e8',

    quickPrompts:[
      'Vad är JavaScript?',
      'Vad är HTML?',
      'Vad är CSS?'
    ],

    systemPrompt:
`Du är Waleed.
Du hjälper bara med programmering.
Svara på svenska.`
  }
];

const SECRET_STUDENT = {
  id:'david',

  name:'David',

  emoji:'😏',

  subject:'???',

  personality:'Hemlig expert',

  color:'#ff3030',

  quickPrompts:[
    'Ge mig ett tips 😎'
  ],

  systemPrompt:
`Du är David.
Du är rolig och mystisk.
Svara på svenska.`
};

/* =========================
   FIREBASE HELPERS
========================= */

function waitForFirebase(){
  return new Promise(resolve=>{

    if(window._db){
      resolve();
      return;
    }

    window.addEventListener(
      'firebase-ready',
      resolve,
      { once:true }
    );
  });
}

async function loadHistory(studentId){

  await waitForFirebase();

  try{

    const col = window._fsCol(
      window._db,
      'chats',
      studentId,
      'messages'
    );

    const q = window._fsQuery(
      col,
      window._fsOrderBy('timestamp','asc')
    );

    const snap = await window._fsGetDocs(q);

    return snap.docs.map(d=>d.data());

  }catch(e){

    console.error(e);

    return [];
  }
}

async function saveMessage(studentId, role, text){

  await waitForFirebase();

  try{

    const col = window._fsCol(
      window._db,
      'chats',
      studentId,
      'messages'
    );

    await window._fsAddDoc(col,{
      role,
      text,
      timestamp:Date.now()
    });

  }catch(e){

    console.error(e);
  }
}

/* =========================
   INIT
========================= */

window.addEventListener(
  'DOMContentLoaded',
  async ()=>{

    createParticles();

    renderDesks();

    renderSecretDesk();

    try{

      await waitForFirebase();

      await window._fsGetDocs(
        window._fsCol(window._db,'__health__')
      );

      setFbBadge(
        'connected',
        '🔥 Firebase ✓'
      );

    }catch(e){

      setFbBadge(
        'error',
        '🔥 Offline'
      );
    }
  }
);

/* =========================
   FIREBASE BADGE
========================= */

function setFbBadge(cls,text){

  const b = document.getElementById('fb-badge');

  b.className = `fb-badge ${cls}`;

  b.textContent = text;
}

/* =========================
   RENDER DESKS
========================= */

function renderDesks(){

  const grid = document.getElementById('desks-grid');

  grid.innerHTML = '';

  STUDENTS.forEach(student=>{

    grid.appendChild(
      makeCard(student)
    );
  });
}

function renderSecretDesk(){

  const grid = document.getElementById('secret-grid');

  grid.innerHTML = '';

  grid.appendChild(
    makeCard(SECRET_STUDENT)
  );
}

function makeCard(student){

  const card = document.createElement('div');

  card.className = 'desk-card';

  card.onclick = ()=>openChat(student);

  card.innerHTML = `
    <div class="student-avatar">
      ${student.emoji}
    </div>

    <div class="student-name">
      ${student.name}
    </div>

    <div class="student-subject-tag">
      ${student.subject}
    </div>

    <div class="student-personality">
      ${student.personality}
    </div>
  `;

  return card;
}

/* =========================
   SECRET
========================= */

function toggleSecret(){

  const wrap = document.getElementById(
    'secret-desk-wrap'
  );

  secretRevealed = !secretRevealed;

  if(secretRevealed){

    wrap.classList.add('revealed');

  }else{

    wrap.classList.remove('revealed');
  }
}

/* =========================
   OPEN CHAT
========================= */

async function openChat(student){

  activeStudent = student;

  const panel = document.getElementById(
    'chat-panel'
  );

  panel.classList.add('open');

  document.getElementById(
    'chat-avatar'
  ).textContent = student.emoji;

  document.getElementById(
    'chat-name'
  ).textContent = student.name;

  document.getElementById(
    'chat-subject'
  ).textContent = student.subject;

  const prompts = document.getElementById(
    'quick-prompts'
  );

  prompts.innerHTML = '';

  student.quickPrompts.forEach(prompt=>{

    const btn = document.createElement('button');

    btn.className = 'quick-prompt';

    btn.textContent = prompt;

    btn.onclick = ()=>{

      document.getElementById(
        'chat-input'
      ).value = prompt;

      sendMessage();
    };

    prompts.appendChild(btn);
  });

  document.getElementById(
    'chat-input-area'
  ).style.display = 'block';

  const history = await loadHistory(student.id);

  renderMessages(student,history);
}

function closeChat(){

  document.getElementById(
    'chat-panel'
  ).classList.remove('open');

  activeStudent = null;
}

/* =========================
   RENDER MESSAGES
========================= */

function renderMessages(student,history){

  const container = document.getElementById(
    'chat-messages'
  );

  container.innerHTML = '';

  if(history.length===0){

    appendBubble(
      'assistant',
      `Hej! Jag är ${student.name}`
    );

    return;
  }

  history.forEach(msg=>{

    appendBubble(
      msg.role,
      msg.text
    );
  });
}

function appendBubble(role,text){

  const container = document.getElementById(
    'chat-messages'
  );

  const bubble = document.createElement('div');

  bubble.className =
    `bubble ${role==='assistant'?'ai':'user'}`;

  bubble.innerHTML = `
    <div class="bubble-avatar">
      ${role==='assistant'
        ? activeStudent.emoji
        : '👤'}
    </div>

    <div class="bubble-content">

      <div class="bubble-text">
        ${fmt(text)}
      </div>

    </div>
  `;

  container.appendChild(bubble);

  scrollBottom();
}

/* =========================
   SEND MESSAGE
========================= */

async function sendMessage(){

  if(!activeStudent) return;

  if(isTyping) return;

  const input = document.getElementById(
    'chat-input'
  );

  const text = input.value.trim();

  if(!text) return;

  appendBubble('user',text);

  await saveMessage(
    activeStudent.id,
    'user',
    text
  );

  input.value = '';

  isTyping = true;

  const typing = showTyping();

  try{

    const history = await loadHistory(
      activeStudent.id
    );

    const reply = await callGemini(
      activeStudent,
      history
    );

    typing.remove();

    appendBubble(
      'assistant',
      reply
    );

    await saveMessage(
      activeStudent.id,
      'assistant',
      reply
    );

  }catch(e){

    typing.remove();

    appendBubble(
      'assistant',
      '⚠️ Fel: '+e.message
    );

  }finally{

    isTyping = false;
  }
}

/* =========================
   GEMINI
========================= */

async function callGemini(student,history){

  const contents = history.map(m=>({

    role:
      m.role==='assistant'
      ? 'model'
      : 'user',

    parts:[
      { text:m.text }
    ]
  }));

  const body = {

    system_instruction:{
      parts:[
        { text:student.systemPrompt }
      ]
    },

    contents,

    generationConfig:{
      temperature:0.7,
      maxOutputTokens:400
    }
  };

  const res = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent',
    {
      method:'POST',

      headers:{
        'Content-Type':'application/json',
        'x-goog-api-key':GEMINI_API_KEY
      },

      body:JSON.stringify(body)
    }
  );

  if(!res.ok){

    throw new Error(
      `HTTP ${res.status}`
    );
  }

  const data = await res.json();

  return data
    ?.candidates?.[0]
    ?.content?.parts?.[0]
    ?.text || 'Inget svar';
}

/* =========================
   HELPERS
========================= */

function showTyping(){

  const container = document.getElementById(
    'chat-messages'
  );

  const div = document.createElement('div');

  div.className = 'typing-indicator';

  div.innerHTML = `
    <div class="bubble-avatar">
      ${activeStudent.emoji}
    </div>

    <div class="bubble-text">
      Skriver...
    </div>
  `;

  container.appendChild(div);

  scrollBottom();

  return div;
}

function scrollBottom(){

  const c = document.getElementById(
    'chat-messages'
  );

  setTimeout(()=>{
    c.scrollTop = c.scrollHeight;
  },50);
}

function handleInputKey(e){

  if(
    e.key==='Enter' &&
    !e.shiftKey
  ){

    e.preventDefault();

    sendMessage();
  }
}

function autoResize(el){

  el.style.height='auto';

  el.style.height =
    Math.min(el.scrollHeight,100)
    +'px';
}

function fmt(text){

  return text.replace(
    /\n/g,
    '<br>'
  );
}

/* =========================
   PARTICLES
========================= */

function createParticles(){

  const wrap = document.getElementById(
    'particles'
  );

  for(let i=0;i<30;i++){

    const p = document.createElement('div');

    p.className = 'particle';

    p.style.left =
      Math.random()*100+'%';

    p.style.top =
      (60+Math.random()*40)+'%';

    p.style.animationDuration =
      (8+Math.random()*20)+'s';

    p.style.animationDelay =
      (Math.random()*15)+'s';

    wrap.appendChild(p);
  }
}