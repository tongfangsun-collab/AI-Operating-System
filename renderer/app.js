const ICONS = {
  cloudBlog: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a6 6 0 1 1 1.4-11.8A5 5 0 0 1 19.5 10a4.5 4.5 0 0 1-2 9z"/><line x1="9" y1="15" x2="15" y2="15"/></svg>',
  portfolio: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="10" x2="9" y2="20"/></svg>',
  brave: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7.5 3v6.5c0 4.5-3.2 7.5-7.5 8.5-4.3-1-7.5-4-7.5-8.5V6L12 3z"/><polygon points="12 8 15 12 12 16 9 12 12 8"/></svg>',
  figma: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/></svg>',
  drive: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  github: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="12" r="2.5"/><path d="M6 8.5v7"/><path d="M8.5 6h4a3.5 3.5 0 0 1 3.5 3.5"/></svg>',
  sheets: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="10" y1="4" x2="10" y2="20"/></svg>',
  plus: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>'
};

const TINTS = {
  blogBlue: 'linear-gradient(145deg, rgba(56, 189, 248, 0.58), rgba(37, 99, 235, 0.44))',
  portfolioViolet: 'linear-gradient(145deg, rgba(167, 139, 250, 0.58), rgba(99, 102, 241, 0.44))',
  braveOrange: 'linear-gradient(145deg, rgba(251, 146, 60, 0.68), rgba(239, 68, 68, 0.5))',
  figmaRose: 'linear-gradient(145deg, rgba(251, 113, 133, 0.58), rgba(192, 38, 211, 0.44))',
  driveAmber: 'linear-gradient(145deg, rgba(251, 191, 36, 0.56), rgba(16, 185, 129, 0.44))',
  githubSlate: 'linear-gradient(145deg, rgba(148, 163, 184, 0.42), rgba(30, 41, 59, 0.55))'
};

let BACKEND_URL = 'http://127.0.0.1:8765';
let projects = [];
let catalog = { desktopMcpApps: [], skills: [], skillGroups: [], mcpConfig: { servers: [] } };
let installedMacApps = [];
let activeProject = null;
let activeThreadId = null;
let activeMcp = null;
let activeWebview = null;
let currentPageTitle = '';
let currentPageUrl = '';
let activeSkillCategory = 'all';

const mcpChats = {
  brave: [{ role: 'agent', text: 'Brave live browser is ready. Type youtube.com or any URL in the address bar — I can read the live page context and help you right here.' }],
  figma: [{ role: 'agent', text: 'Figma is loaded with persistent login. Open any file on the left and ask me to extract tokens or generate code.' }],
  gdrive: [{ role: 'agent', text: 'Google Drive is loaded with persistent login. Open any document and ask me to summarize, rewrite, or export it.' }],
  github: [{ role: 'agent', text: 'GitHub is loaded. Browse any repo or PR and ask me to review or summarize changes.' }],
  gsheets: [{ role: 'agent', text: 'Google Sheets is loaded. Open a spreadsheet and ask me to write formulas or summarize tables.' }]
};

function updateClock() {
  const now = new Date();
  document.getElementById('status-time').textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  document.getElementById('status-date').textContent = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

async function init() {
  updateClock();
  setInterval(updateClock, 30000);

  if (window.antigravityBridge) {
    BACKEND_URL = await window.antigravityBridge.getBackendUrl();
    try {
      const scan = await window.antigravityBridge.scanMacApps();
      installedMacApps = scan.installedApps || [];
      if (installedMacApps.length > 0) {
        document.getElementById('mac-apps-badge').textContent = `${installedMacApps.length} Mac Apps`;
      }
    } catch {
      // Ignore outside Electron
    }
  }

  await Promise.all([refreshHealth(), loadProjects(), loadCatalog()]);
  renderHome();
}

async function refreshHealth() {
  const dot = document.getElementById('sdk-status-dot');
  const txt = document.getElementById('sdk-status-text');
  try {
    const res = await fetch(`${BACKEND_URL}/api/health`);
    const data = await res.json();
    if (data.sdkInstalled && data.apiKeyConfigured) {
      dot.className = 'status-dot';
      txt.textContent = 'Antigravity SDK Ready';
    } else if (data.sdkInstalled) {
      dot.className = 'status-dot warn';
      txt.textContent = 'Set GEMINI_API_KEY';
    } else {
      dot.className = 'status-dot warn';
      txt.textContent = 'Backend Connected';
    }
  } catch {
    dot.className = 'status-dot warn';
    txt.textContent = 'Backend Offline';
  }
}

async function loadProjects() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/projects`);
    const data = await res.json();
    projects = data.projects || [];
  } catch {
    projects = [];
  }
}

async function loadCatalog() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/catalog`);
    catalog = await res.json();
  } catch {
    catalog = { desktopMcpApps: [], skills: [], skillGroups: [], mcpConfig: { servers: [] } };
  }
}

function renderHome() {
  document.getElementById('project-count-label').textContent = `${projects.length} Projects`;

  // Recent chats widget
  const recentEl = document.getElementById('recent-chats-list');
  recentEl.innerHTML = '';
  const flatRecent = [];
  projects.forEach(p => {
    (p.threads || []).slice(0, 2).forEach(t => flatRecent.push({ proj: p, thread: t }));
  });
  flatRecent.slice(0, 3).forEach(({ proj, thread }) => {
    const btn = document.createElement('button');
    btn.className = 'recent-item';
    btn.type = 'button';
    btn.innerHTML = `
      <div style="min-width:0;">
        <div class="recent-item-title">${escapeHtml(thread.title)}</div>
        <div class="recent-item-sub">${escapeHtml(proj.fullTitle)}</div>
      </div>
      <span style="font-size:12px; opacity:0.65; flex-shrink:0;">${escapeHtml(thread.time)}</span>
    `;
    btn.onclick = () => openProject(proj.id, thread.id);
    recentEl.appendChild(btn);
  });

  // Zone 1: My Projects
  const projGrid = document.getElementById('projects-icon-grid');
  projGrid.innerHTML = '';
  projects.forEach(p => {
    projGrid.appendChild(makeHomeTile({
      name: p.name,
      icon: p.icon || 'cloudBlog',
      tint: p.tint || 'blogBlue',
      badge: String((p.threads || []).length),
      title: `${p.fullTitle} • ${(p.skills || []).length} 个已挂载 Skills`,
      onClick: () => openProject(p.id)
    }));
  });
  projGrid.appendChild(makeHomeTile({
    name: 'Add Project',
    icon: 'plus',
    tint: 'githubSlate',
    onClick: openAddProject
  }));

  // Zone 2: My Mac Desktop MCP Apps
  const mcpGrid = document.getElementById('mcp-apps-grid');
  mcpGrid.innerHTML = '';
  (catalog.desktopMcpApps || []).forEach(m => {
    const isInstalled = installedMacApps.some(a => a.toLowerCase().includes((m.macAppMatch || '').toLowerCase()));
    mcpGrid.appendChild(makeHomeTile({
      name: m.name,
      icon: m.icon,
      tint: m.tint,
      liveDot: true,
      title: `${m.fullTitle}${isInstalled ? ' (已安装在你的 Mac)' : ''} — ${m.summary}`,
      onClick: () => openMcpApp(m.id)
    }));
  });

  // Zone 3: Project Agent Skills Folders (4 semantic groups per P1)
  const skillsGrid = document.getElementById('skills-folders-grid');
  skillsGrid.innerHTML = '';
  (catalog.skillGroups || []).forEach(group => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'app-tile';
    btn.title = `${group.label} (${group.count} skills): ${group.subtitle}`;
    btn.onclick = () => openSkillsView(group.id);

    const previewNames = (group.skills || []).slice(0, 4);
    const miniHtml = previewNames
      .map(n => `<div class="folder-mini-dot">${escapeHtml(n.slice(0, 2).toUpperCase())}</div>`)
      .join('');

    btn.innerHTML = `
      <div class="app-squircle-wrap">
        <div class="app-squircle" style="background: ${TINTS[group.tint] || TINTS.portfolioViolet};">
          <div class="folder-mini-grid">${miniHtml}</div>
        </div>
        <span class="badge-count" style="background: rgba(15, 23, 42, 0.85);">${group.count}</span>
      </div>
      <span class="app-label">${escapeHtml(group.label)}</span>
    `;
    skillsGrid.appendChild(btn);
  });

  // Dock
  const dp = document.getElementById('dock-projects');
  const dm = document.getElementById('dock-mcps');
  dp.innerHTML = '';
  dm.innerHTML = '';
  projects.slice(0, 3).forEach(p => dp.appendChild(makeDockBtn(p.fullTitle, p.icon || 'cloudBlog', p.tint || 'blogBlue', () => openProject(p.id))));
  (catalog.desktopMcpApps || []).slice(0, 4).forEach(m => dm.appendChild(makeDockBtn(m.fullTitle, m.icon, m.tint, () => openMcpApp(m.id))));
}

function makeHomeTile({ name, icon, tint, badge, liveDot, title, onClick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'app-tile';
  if (title) btn.title = title;
  btn.onclick = onClick;
  btn.innerHTML = `
    <div class="app-squircle-wrap">
      <div class="app-squircle" style="background: ${TINTS[tint] || TINTS.blogBlue};">
        ${ICONS[icon] || ICONS.cloudBlog}
      </div>
      ${badge ? `<span class="badge-count">${escapeHtml(badge)}</span>` : ''}
      ${liveDot ? '<span class="badge-live"></span>' : ''}
    </div>
    <span class="app-label">${escapeHtml(name)}</span>
  `;
  return btn;
}

function makeDockBtn(title, icon, tint, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dock-btn';
  btn.title = title;
  btn.style.background = TINTS[tint] || TINTS.blogBlue;
  btn.innerHTML = (ICONS[icon] || ICONS.cloudBlog).replaceAll('32', '26');
  btn.onclick = onClick;
  return btn;
}

function closeAllViews() {
  ['project-view', 'mcp-view', 'skills-view'].forEach(id => {
    document.getElementById(id).classList.remove('open');
  });
}

// ==================== PROJECT SPLIT-VIEW ====================
function openProject(projectId, threadId = null) {
  activeProject = projects.find(p => p.id === projectId);
  if (!activeProject) return;
  activeThreadId = threadId || (activeProject.threads[0] && activeProject.threads[0].id) || null;
  closeAllViews();

  const ic = document.getElementById('proj-header-icon');
  ic.style.background = TINTS[activeProject.tint] || TINTS.blogBlue;
  ic.innerHTML = (ICONS[activeProject.icon] || ICONS.cloudBlog).replaceAll('32', '18');
  document.getElementById('proj-header-title').textContent = activeProject.fullTitle;
  document.getElementById('proj-header-sub').textContent = activeProject.workspacePath || activeProject.subtitle;

  renderProjectMountedSkills();
  renderProjectThreads();
  renderProjectMessages();
  document.getElementById('project-view').classList.add('open');
}

function renderProjectMountedSkills() {
  const el = document.getElementById('proj-mounted-skills');
  el.innerHTML = '';
  const mounted = activeProject.skills || [];
  if (!mounted.length) {
    el.innerHTML = '<span class="skill-pill">未挂载 Skills</span>';
    return;
  }
  mounted.forEach(s => {
    const span = document.createElement('span');
    span.className = 'skill-pill local';
    span.textContent = `✦ ${s}`;
    el.appendChild(span);
  });
}

function renderProjectThreads(q = '') {
  const list = document.getElementById('proj-thread-list');
  list.innerHTML = '';
  const filtered = (activeProject.threads || []).filter(t => !q || t.title.toLowerCase().includes(q.toLowerCase()));
  filtered.forEach(t => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `thread-row ${t.id === activeThreadId ? 'active' : ''}`;
    btn.innerHTML = `
      <div style="display:flex; justify-content:space-between; gap:8px;">
        <span style="font-size:13px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(t.title)}</span>
        <span style="font-size:11px; opacity:0.6; flex-shrink:0;">${escapeHtml(t.time)}</span>
      </div>
      <div style="font-size:12px; opacity:0.65; margin-top:3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(t.preview || '')}</div>
    `;
    btn.onclick = () => {
      activeThreadId = t.id;
      renderProjectThreads(q);
      renderProjectMessages();
    };
    list.appendChild(btn);
  });
}

function renderProjectMessages() {
  const thread = (activeProject.threads || []).find(t => t.id === activeThreadId);
  const el = document.getElementById('proj-messages');
  el.innerHTML = '';
  if (!thread) return;

  document.getElementById('proj-active-title').textContent = thread.title;
  document.getElementById('proj-active-meta').textContent = `${activeProject.fullTitle} • ${thread.time}`;
  (thread.messages || []).forEach(m => el.appendChild(makeBubble(m.role, m.text)));
  el.scrollTop = el.scrollHeight;
}

async function createNewProjectThread() {
  if (!activeProject) return;
  try {
    const res = await fetch(`${BACKEND_URL}/api/projects/${activeProject.id}/threads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json();
    if (data.thread) {
      activeProject.threads.unshift(data.thread);
      activeThreadId = data.thread.id;
      renderProjectThreads();
      renderProjectMessages();
      renderHome();
      document.getElementById('proj-qa-input').focus();
    }
  } catch (err) {
    console.error(err);
  }
}

document.getElementById('proj-thread-search').addEventListener('input', e => renderProjectThreads(e.target.value));

document.getElementById('proj-qa-form').addEventListener('submit', async e => {
  e.preventDefault();
  const input = document.getElementById('proj-qa-input');
  const prompt = input.value.trim();
  if (!prompt || !activeProject) return;
  const thread = activeProject.threads.find(t => t.id === activeThreadId);
  if (!thread) return;

  const historySnapshot = [...thread.messages];
  thread.messages.push({ role: 'user', text: prompt });
  thread.preview = prompt;
  thread.time = 'Now';
  input.value = '';
  renderProjectThreads();
  renderProjectMessages();

  const agentMsg = { role: 'agent', text: '' };
  thread.messages.push(agentMsg);
  const msgContainer = document.getElementById('proj-messages');
  const bubbleWrap = makeBubble('agent', 'Thinking...');
  const bubbleEl = bubbleWrap.querySelector('.msg-bubble');
  msgContainer.appendChild(bubbleWrap);
  msgContainer.scrollTop = msgContainer.scrollHeight;

  await streamBackendChat(
    { mode: 'project', prompt, projectId: activeProject.id, threadId: thread.id, history: historySnapshot },
    token => {
      agentMsg.text += token;
      bubbleEl.textContent = agentMsg.text;
      msgContainer.scrollTop = msgContainer.scrollHeight;
    },
    err => {
      agentMsg.text = err;
      bubbleEl.textContent = err;
    }
  );
});

// ==================== PROJECT AGENT SKILLS LIBRARY (P1 + P2 + G3) ====================
function openSkillsView(categoryId = 'all') {
  activeSkillCategory = categoryId;
  closeAllViews();
  document.getElementById('skills-search-input').value = '';
  renderSkillsLibrary();
  document.getElementById('skills-view').classList.add('open');
}

function renderSkillsLibrary() {
  const tabsEl = document.getElementById('skills-category-tabs');
  tabsEl.innerHTML = '';

  const tabs = [{ id: 'all', label: `全部 Skills (${(catalog.skills || []).length})` }]
    .concat((catalog.skillGroups || []).map(g => ({ id: g.id, label: `${g.label} (${g.count})` })));

  tabs.forEach(t => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = t.id === activeSkillCategory ? 'btn-primary' : 'btn-glass';
    b.textContent = t.label;
    b.onclick = () => { activeSkillCategory = t.id; renderSkillsLibrary(); };
    tabsEl.appendChild(b);
  });

  const q = (document.getElementById('skills-search-input').value || '').toLowerCase().trim();
  const filtered = (catalog.skills || []).filter(s => {
    if (activeSkillCategory !== 'all' && s.category !== activeSkillCategory) return false;
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.shortPurpose || '').toLowerCase().includes(q) ||
      (s.whenToUse || '').toLowerCase().includes(q)
    );
  });

  const grid = document.getElementById('skills-cards-grid');
  grid.innerHTML = '';

  filtered.forEach(skill => {
    const card = document.createElement('div');
    card.className = 'skill-card';
    const isLocal = skill.scope === 'local' || skill.scope === 'workspace';
    const scopeLabel = skill.scope === 'workspace' ? '项目本机 Skill' : isLocal ? '本机已安装' : '内置目录';

    card.innerHTML = `
      <div class="skill-card-head">
        <div>
          <div style="font-size:15px; font-weight:600; color:#fff;">${escapeHtml(skill.name)}</div>
          <div style="font-size:12px; color:#94a3b8; margin-top:2px;">${escapeHtml(skill.categoryLabel)} • 维护文档: ${escapeHtml(skill.artifact)}</div>
        </div>
        <span class="skill-pill ${isLocal ? 'local' : ''}">${scopeLabel}</span>
      </div>
      <div style="font-size:13px; color:#e2e8f0; line-height:1.5;">${escapeHtml(skill.shortPurpose)}</div>
      <div style="font-size:12px; color:#94a3b8;"><strong>何时使用：</strong>${escapeHtml(skill.whenToUse)}</div>
      <div class="mount-row" data-mount-skill="${escapeHtml(skill.name)}"></div>
      <details>
        <summary style="font-size:12px; color:#7dd3fc; cursor:pointer;">查看 SKILL.md 原文摘要</summary>
        <div class="skill-raw">${escapeHtml(skill.rawExcerpt || skill.description)}</div>
      </details>
    `;

    const mountRow = card.querySelector('.mount-row');
    projects.forEach(p => {
      const mounted = (p.skills || []).includes(skill.name);
      const mb = document.createElement('button');
      mb.type = 'button';
      mb.className = `mount-btn ${mounted ? 'mounted' : ''}`;
      mb.textContent = mounted ? `✓ 已挂载到 ${p.name}` : `+ 挂载到 ${p.name}`;
      mb.onclick = () => toggleSkillMount(p.id, skill.name, !mounted);
      mountRow.appendChild(mb);
    });

    grid.appendChild(card);
  });
}

async function toggleSkillMount(projectId, skillName, enabled) {
  try {
    const res = await fetch(`${BACKEND_URL}/api/projects/${projectId}/skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skillName, enabled })
    });
    const data = await res.json();
    const proj = projects.find(p => p.id === projectId);
    if (proj && Array.isArray(data.skills)) {
      proj.skills = data.skills;
      renderSkillsLibrary();
      renderHome();
    }
  } catch (err) {
    console.error(err);
  }
}

document.getElementById('skills-search-input').addEventListener('input', renderSkillsLibrary);

// ==================== REAL ELECTRON WEBVIEW MCP APP ====================
function openMcpApp(mcpId) {
  activeMcp = (catalog.desktopMcpApps || []).find(m => m.id === mcpId);
  if (!activeMcp) return;
  closeAllViews();

  const ic = document.getElementById('mcp-header-icon');
  ic.style.background = TINTS[activeMcp.tint] || TINTS.braveOrange;
  ic.innerHTML = (ICONS[activeMcp.icon] || ICONS.brave).replaceAll('32', '18');
  document.getElementById('mcp-header-title').textContent = activeMcp.fullTitle;
  document.getElementById('mcp-header-sub').textContent = `Desktop MCP App • Session: ${activeMcp.partition}`;
  document.getElementById('ai-drawer-title').textContent = `${activeMcp.name} AI Dialog`;

  mountWebview(activeMcp);
  renderMcpChat();
  document.getElementById('mcp-view').classList.add('open');
}

function mountWebview(mcp) {
  const container = document.getElementById('webview-container');
  container.innerHTML = '';

  const wv = document.createElement('webview');
  wv.src = mcp.defaultUrl;
  wv.setAttribute('partition', mcp.partition);
  wv.setAttribute('allowpopups', '');
  wv.style.width = '100%';
  wv.style.height = '100%';

  currentPageUrl = mcp.defaultUrl;
  currentPageTitle = mcp.fullTitle;
  document.getElementById('url-input').value = mcp.defaultUrl;
  document.getElementById('ai-context-bar').textContent = `Page: ${mcp.defaultUrl}`;

  wv.addEventListener('did-navigate', e => {
    currentPageUrl = e.url;
    document.getElementById('url-input').value = e.url;
    document.getElementById('ai-context-bar').textContent = `Page: ${currentPageTitle || e.url}`;
  });
  wv.addEventListener('did-navigate-in-page', e => {
    currentPageUrl = e.url;
    document.getElementById('url-input').value = e.url;
  });
  wv.addEventListener('page-title-updated', e => {
    currentPageTitle = e.title;
    document.getElementById('ai-context-bar').textContent = `Page: ${e.title}`;
  });

  container.appendChild(wv);
  activeWebview = wv;
}

function webviewBack() { if (activeWebview && activeWebview.canGoBack()) activeWebview.goBack(); }
function webviewForward() { if (activeWebview && activeWebview.canGoForward()) activeWebview.goForward(); }
function webviewReload() { if (activeWebview) activeWebview.reload(); }
function quickGo(url) { if (activeWebview) { activeWebview.loadURL(url); document.getElementById('url-input').value = url; } }
function openCurrentExternally() { if (window.antigravityBridge && currentPageUrl) window.antigravityBridge.openExternal(currentPageUrl); }

document.getElementById('url-form').addEventListener('submit', e => {
  e.preventDefault();
  if (!activeWebview) return;
  let raw = document.getElementById('url-input').value.trim();
  if (!raw) return;
  if (!raw.startsWith('http://') && !raw.startsWith('https://')) {
    raw = raw.includes('.') && !raw.includes(' ')
      ? `https://${raw}`
      : `https://www.google.com/search?q=${encodeURIComponent(raw)}`;
  }
  activeWebview.loadURL(raw);
});

function toggleAiDrawer() { document.getElementById('ai-drawer').classList.toggle('hidden'); }

function renderMcpChat() {
  const el = document.getElementById('ai-messages');
  el.innerHTML = '';
  const list = mcpChats[activeMcp.id] || (mcpChats[activeMcp.id] = []);
  list.forEach(m => el.appendChild(makeBubble(m.role, m.text)));
  el.scrollTop = el.scrollHeight;

  const chips = document.getElementById('ai-chips');
  chips.innerHTML = '';
  (activeMcp.chips || []).forEach(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip-btn';
    b.textContent = c;
    b.onclick = () => sendMcpAiPrompt(c);
    chips.appendChild(b);
  });
}

async function sendMcpAiPrompt(prompt) {
  if (!prompt || !activeMcp) return;
  const list = mcpChats[activeMcp.id] || (mcpChats[activeMcp.id] = []);
  const historySnapshot = [...list];
  list.push({ role: 'user', text: prompt });
  renderMcpChat();

  let pageSnippet = '';
  if (activeWebview && typeof activeWebview.executeJavaScript === 'function') {
    try {
      pageSnippet = await activeWebview.executeJavaScript('(document.body && document.body.innerText ? document.body.innerText.slice(0, 2200) : "")');
    } catch {
      pageSnippet = '';
    }
  }

  const agentMsg = { role: 'agent', text: '' };
  list.push(agentMsg);
  const el = document.getElementById('ai-messages');
  const wrap = makeBubble('agent', 'Thinking...');
  const bubbleEl = wrap.querySelector('.msg-bubble');
  el.appendChild(wrap);
  el.scrollTop = el.scrollHeight;

  await streamBackendChat(
    { mode: 'mcp', prompt, mcpApp: activeMcp.id, pageUrl: currentPageUrl, pageTitle: currentPageTitle, pageSnippet, history: historySnapshot },
    token => {
      agentMsg.text += token;
      bubbleEl.textContent = agentMsg.text;
      el.scrollTop = el.scrollHeight;
    },
    err => {
      agentMsg.text = err;
      bubbleEl.textContent = err;
    }
  );
}

document.getElementById('ai-form').addEventListener('submit', e => {
  e.preventDefault();
  const inp = document.getElementById('ai-input');
  const val = inp.value.trim();
  if (!val) return;
  inp.value = '';
  sendMcpAiPrompt(val);
});

async function streamBackendChat(payload, onToken, onError) {
  try {
    const res = await fetch(`${BACKEND_URL}/api/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok || !res.body) { onError(`Backend HTTP ${res.status}`); return; }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';
      for (const chunk of lines) {
        const line = chunk.trim();
        if (!line.startsWith('data:')) continue;
        const evt = JSON.parse(line.slice(5).trim());
        if (evt.type === 'token' && evt.text) onToken(evt.text);
        else if (evt.type === 'error') onError(evt.message || 'Unknown error');
      }
    }
  } catch (err) {
    onError(`Could not reach backend (${BACKEND_URL}): ${err.message}`);
  }
}

// ==================== SPOTLIGHT & ADD PROJECT ====================
function openSpotlight() {
  document.getElementById('spotlight-modal').classList.add('open');
  const inp = document.getElementById('spotlight-input');
  inp.value = '';
  renderSpotlight('');
  inp.focus();
}
function closeSpotlight() { document.getElementById('spotlight-modal').classList.remove('open'); }
function renderSpotlight(q) {
  const el = document.getElementById('spotlight-results');
  el.innerHTML = '';
  const low = q.toLowerCase().trim();
  const entries = [];
  projects.forEach(p => {
    if (!low || p.name.toLowerCase().includes(low) || p.fullTitle.toLowerCase().includes(low)) {
      entries.push({ label: p.fullTitle, sub: 'Project', onClick: () => openProject(p.id) });
    }
  });
  (catalog.desktopMcpApps || []).forEach(m => {
    if (!low || m.name.toLowerCase().includes(low)) {
      entries.push({ label: m.fullTitle, sub: 'Mac MCP App', onClick: () => openMcpApp(m.id) });
    }
  });
  (catalog.skills || []).forEach(s => {
    if (!low || s.name.toLowerCase().includes(low) || (s.shortPurpose || '').toLowerCase().includes(low)) {
      entries.push({ label: s.name, sub: `Project Skill • ${s.categoryLabel}`, onClick: () => openSkillsView(s.category) });
    }
  });
  entries.slice(0, 10).forEach(item => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'thread-row';
    b.innerHTML = `<div style="font-size:13px;font-weight:600;">${escapeHtml(item.label)}</div><div style="font-size:11px;opacity:0.65;">${escapeHtml(item.sub)}</div>`;
    b.onclick = () => { closeSpotlight(); item.onClick(); };
    el.appendChild(b);
  });
}

function openAddProject() {
  document.getElementById('add-project-modal').classList.add('open');
  document.getElementById('new-proj-name').focus();
}
function closeAddProject() { document.getElementById('add-project-modal').classList.remove('open'); }
document.getElementById('add-project-form').addEventListener('submit', async e => {
  e.preventDefault();
  const name = document.getElementById('new-proj-name').value.trim();
  const workspacePath = document.getElementById('new-proj-path').value.trim();
  if (!name || !workspacePath) return;
  try {
    const res = await fetch(`${BACKEND_URL}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, workspacePath })
    });
    const data = await res.json();
    if (data.project) { projects.push(data.project); renderHome(); }
  } catch (err) { console.error(err); }
  e.target.reset();
  closeAddProject();
});

document.getElementById('spotlight-trigger').addEventListener('click', openSpotlight);
document.getElementById('spotlight-input').addEventListener('input', e => renderSpotlight(e.target.value));
document.getElementById('spotlight-modal').addEventListener('click', e => { if (e.target.id === 'spotlight-modal') closeSpotlight(); });
document.getElementById('add-project-modal').addEventListener('click', e => { if (e.target.id === 'add-project-modal') closeAddProject(); });
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSpotlight(); }
  else if (e.key === 'Escape') { closeSpotlight(); closeAddProject(); }
});

function makeBubble(role, text) {
  const row = document.createElement('div');
  row.className = `msg-row ${role}`;
  const b = document.createElement('div');
  b.className = 'msg-bubble';
  b.textContent = text;
  row.appendChild(b);
  return row;
}

function escapeHtml(str) {
  return String(str || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

init();
