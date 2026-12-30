const TINTS = {
  blogBlue: 'linear-gradient(145deg, rgba(56, 189, 248, 0.56), rgba(37, 99, 235, 0.42))',
  portfolioViolet: 'linear-gradient(145deg, rgba(167, 139, 250, 0.56), rgba(99, 102, 241, 0.42))',
  braveGlass: 'linear-gradient(145deg, rgba(255, 255, 255, 0.34), rgba(255, 115, 29, 0.22))',
  figmaGlass: 'linear-gradient(145deg, rgba(44, 44, 52, 0.85), rgba(24, 24, 30, 0.78))',
  driveGlass: 'linear-gradient(145deg, rgba(255, 255, 255, 0.44), rgba(226, 232, 240, 0.22))',
  githubGlass: 'linear-gradient(145deg, rgba(36, 41, 47, 0.85), rgba(13, 17, 23, 0.82))',
  sheetsGlass: 'linear-gradient(145deg, rgba(255, 255, 255, 0.34), rgba(16, 185, 129, 0.22))',
  figmaRose: 'linear-gradient(145deg, rgba(251, 113, 133, 0.46), rgba(168, 85, 247, 0.38))',
  githubSlate: 'linear-gradient(145deg, rgba(148, 163, 184, 0.36), rgba(30, 41, 59, 0.52))'
};

const BRAVE_BOOKMARKS = [
  { label: '▶ YouTube', url: 'https://www.youtube.com' },
  { label: '🦁 Brave Search', url: 'https://search.brave.com' },
  { label: '🎨 Graphite Studio', url: 'https://editor.graphite.art' },
  { label: '✒️ VectorCraft OSS', url: 'https://getartcraft.com/apps/vectorcraft' },
  { label: '📁 Google Drive', url: 'https://drive.google.com' },
  { label: '🐙 GitHub', url: 'https://github.com/tongfangsun-collab' },
  { label: '☁️ Antigravity Cloud', url: 'https://antigravity.google' }
];

const DRIVE_QUICK_LINKS = [
  { label: 'My Drive', url: 'https://drive.google.com/drive/my-drive' },
  { label: 'Recent', url: 'https://drive.google.com/drive/recent' },
  { label: 'Shared with me', url: 'https://drive.google.com/drive/shared-with-me' },
  { label: 'Starred', url: 'https://drive.google.com/drive/starred' },
  { label: '+ New Doc', url: 'https://docs.google.com/document/create' },
  { label: '+ New Sheet', url: 'https://docs.google.com/spreadsheets/create' }
];

let BACKEND_URL = 'http://127.0.0.1:8765';
let projects = [];
let syncMeta = { mirroredCount: 0, scannedRoots: [], agyCliDetected: false };
let catalog = { desktopMcpApps: [], skills: [], skillGroups: [], mcpConfig: { servers: [] } };
let installedMacApps = [];

let activeProject = null;
let activeThreadId = null;
let activeProjectPaneMode = 'local'; // "local" | "cloud"
let cloudWebviewEl = null;

let activeMcp = null;
let activeWebview = null;
let currentPageTitle = '';
let currentPageUrl = '';
let activeSkillCategory = 'all';

// Keep track of which Dock apps have been launched in this session (macOS running dot)
const runningApps = new Set();

// Persistent per-app webviews (so switching away and returning preserves Drive/Figma/GitHub/Sheets state!)
const persistentWebviews = new Map();

// Real Multi-Tab Brave State
let braveTabs = [];
let activeBraveTabId = null;
let braveShieldsState = { enabled: true, blockedCount: 0, recentHosts: [] };
let lastDownloadPath = null;

const mcpChats = {
  brave: [{ role: 'agent', text: 'Real Brave multi-tab browser is ready with live Shields ad/tracker blocking. Open any URL or YouTube tab — I can read the live page and assist right here.' }],
  figma: [{ role: 'agent', text: 'Zero-login Vector Studio (Graphite) is open. Draw, edit layers, and export SVG/PNG directly to ~/Downloads, or switch to VectorCraft / Figma Web in the top bar.' }],
  gdrive: [{ role: 'agent', text: 'Real Google Drive is loaded with a persistent Chrome session and OAuth popup support. Sign in once to access all your files, Docs, and Sheets.' }],
  github: [{ role: 'agent', text: 'Real GitHub is loaded with persistent sign-in. Browse repos, PRs, or Actions and ask me to review changes.' }],
  gsheets: [{ role: 'agent', text: 'Real Google Sheets is loaded with persistent sign-in. Open any spreadsheet and ask me to write formulas or summarize tables.' }]
};

function updateClock() {
  const now = new Date();
  document.getElementById('status-time').textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  document.getElementById('status-date').textContent = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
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

    if (typeof window.antigravityBridge.getBraveShields === 'function') {
      try {
        braveShieldsState = await window.antigravityBridge.getBraveShields();
        updateShieldsBadge();
      } catch {
        // Ignore
      }
    }

    if (typeof window.antigravityBridge.onBraveShieldsUpdate === 'function') {
      window.antigravityBridge.onBraveShieldsUpdate((payload) => {
        braveShieldsState = payload;
        updateShieldsBadge();
      });
    }

    if (typeof window.antigravityBridge.onWebviewNewTab === 'function') {
      window.antigravityBridge.onWebviewNewTab(({ url }) => {
        if (url && activeMcp && activeMcp.id === 'brave') {
          createBraveTab(url);
        }
      });
    }

    if (typeof window.antigravityBridge.onDownloadStatus === 'function') {
      window.antigravityBridge.onDownloadStatus((dl) => showDownloadToast(dl));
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
      txt.textContent = 'AI Ready';
    } else if (data.sdkInstalled) {
      dot.className = 'status-dot warn';
      txt.textContent = 'Add API Key';
    } else {
      dot.className = 'status-dot warn';
      txt.textContent = 'Connected';
    }
  } catch {
    dot.className = 'status-dot warn';
    txt.textContent = 'Offline';
  }
}

async function loadProjects() {
  try {
    const res = await fetch(`${BACKEND_URL}/api/projects`);
    const data = await res.json();
    projects = data.projects || [];
    syncMeta = data.sync || { mirroredCount: 0, scannedRoots: [], agyCliDetected: false };
    updateSyncStatusPill();
  } catch {
    projects = [];
  }
}

function updateSyncStatusPill() {
  const pill = document.getElementById('history-sync-pill');
  if (!pill) return;
  const count = syncMeta.mirroredCount || 0;
  pill.textContent = count > 0
    ? `✓ ${count} chats synced`
    : '↻ Refresh Chats';
}

async function rescanAntigravityHistory(stayInProject = false) {
  const pill = document.getElementById('history-sync-pill');
  if (pill) pill.textContent = 'Refreshing chats...';
  try {
    const res = await fetch(`${BACKEND_URL}/api/history/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const data = await res.json();
    projects = data.projects || [];
    syncMeta = data.sync || syncMeta;
    updateSyncStatusPill();
    renderHome();
    if (stayInProject && activeProject) {
      activeProject = projects.find(p => p.id === activeProject.id) || activeProject;
      if (!activeProject.threads.some(t => t.id === activeThreadId)) {
        activeThreadId = (activeProject.threads[0] && activeProject.threads[0].id) || null;
      }
      renderProjectSyncSummary();
      renderProjectThreads();
      renderProjectMessages();
    }
  } catch (err) {
    console.error(err);
    updateSyncStatusPill();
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

  // Zone 1: My Projects
  const projGrid = document.getElementById('projects-icon-grid');
  projGrid.innerHTML = '';
  projects.forEach(p => {
    const threadCount = (p.threads || []).length;
    projGrid.appendChild(makeHomeTile({
      name: p.name,
      svg: window.APP_ICONS[p.icon] || window.APP_ICONS.cloudBlog,
      tint: p.tint || 'blogBlue',
      badge: threadCount > 0 ? String(threadCount) : '',
      title: `${p.fullTitle} • ${threadCount} chats • ${(p.skills || []).length} active helpers`,
      onClick: () => openProject(p.id)
    }));
  });
  projGrid.appendChild(makeHomeTile({
    name: 'New Project',
    svg: window.APP_ICONS.plus,
    tint: 'githubSlate',
    onClick: openAddProject
  }));

  // Zone 2: Everyday Apps
  const mcpGrid = document.getElementById('mcp-apps-grid');
  mcpGrid.innerHTML = '';
  (catalog.desktopMcpApps || []).forEach(m => {
    const isInstalled = installedMacApps.some(a => a.toLowerCase().includes((m.macAppMatch || '').toLowerCase()));
    mcpGrid.appendChild(makeHomeTile({
      name: m.name,
      svg: window.APP_ICONS[m.icon] || window.APP_ICONS.brave,
      tint: m.tint,
      liveDot: true,
      title: `${m.fullTitle}${isInstalled ? ' (Installed on Mac)' : ''}`,
      onClick: () => openMcpApp(m.id)
    }));
  });

  // Zone 3: AI Helpers (iPadOS Folders with Active/Total count!)
  const skillsGrid = document.getElementById('skills-folders-grid');
  skillsGrid.innerHTML = '';
  const allMounted = new Set(projects.flatMap(p => p.skills || []));
  (catalog.skillGroups || []).forEach(group => {
    const activeInGroup = (group.skills || []).filter(sn => allMounted.has(sn)).length;
    skillsGrid.appendChild(makeHomeTile({
      name: group.label.replace(/\s*Agents$/i, ''),
      svg: window.getPixelSprite(group.pixelSprite || 'bot', 46),
      tint: group.tint || 'portfolioViolet',
      badge: `${activeInGroup}/${group.count}`,
      badgeDark: true,
      title: `${group.label}: ${activeInGroup} of ${group.count} helpers turned ON`,
      onClick: () => openFolderOverlay(group.id)
    }));
  });

  // Restored & Polished Frequent-Apps Dock (P10)
  const dp = document.getElementById('dock-projects');
  const dm = document.getElementById('dock-mcps');
  const du = document.getElementById('dock-utilities');
  dp.innerHTML = '';
  dm.innerHTML = '';
  du.innerHTML = '';

  projects.slice(0, 2).forEach(p => {
    dp.appendChild(makeDockBtn({
      label: p.name,
      svg: window.APP_ICONS[p.icon] || window.APP_ICONS.cloudBlog,
      tint: p.tint || 'blogBlue',
      running: runningApps.has(`proj:${p.id}`),
      onClick: () => openProject(p.id)
    }));
  });

  (catalog.desktopMcpApps || []).slice(0, 5).forEach(m => {
    dm.appendChild(makeDockBtn({
      label: m.name,
      svg: window.APP_ICONS[m.icon] || window.APP_ICONS.brave,
      tint: m.tint,
      running: runningApps.has(`mcp:${m.id}`),
      onClick: () => openMcpApp(m.id)
    }));
  });

  du.appendChild(makeDockBtn({
    label: 'All AI Helpers',
    svg: window.getPixelSprite('knight', 34),
    tint: 'portfolioViolet',
    running: runningApps.has('skills'),
    onClick: () => openFolderOverlay('all')
  }));
}

function makeHomeTile({ name, svg, tint, badge, badgeDark, liveDot, title, onClick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'app-tile';
  if (title) btn.title = title;
  btn.onclick = onClick;
  btn.innerHTML = `
    <div class="app-squircle-wrap">
      <div class="app-squircle" style="background: ${TINTS[tint] || TINTS.blogBlue};">
        ${svg}
      </div>
      ${badge ? `<span class="badge-count" ${badgeDark ? 'style="background:rgba(15,23,42,0.88);"' : ''}>${escapeHtml(badge)}</span>` : ''}
      ${liveDot ? '<span class="badge-live"></span>' : ''}
    </div>
    <span class="app-label">${escapeHtml(name)}</span>
  `;
  return btn;
}

function makeDockBtn({ label, svg, tint, running, onClick }) {
  const wrap = document.createElement('div');
  wrap.className = 'dock-item-wrap';

  const tip = document.createElement('span');
  tip.className = 'dock-tooltip';
  tip.textContent = label;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dock-btn';
  btn.setAttribute('aria-label', label);
  btn.style.background = TINTS[tint] || TINTS.blogBlue;
  btn.innerHTML = svg.replace(/width="\d+"/, 'width="32"').replace(/height="\d+"/, 'height="32"');
  btn.onclick = onClick;

  const dot = document.createElement('span');
  dot.className = `dock-active-dot ${running ? 'running' : ''}`;

  wrap.appendChild(tip);
  wrap.appendChild(btn);
  wrap.appendChild(dot);
  return wrap;
}

function runGuidedRecipe(recipe) {
  if (recipe === 'manga') {
    openProject('tf-blog');
    const inp = document.getElementById('proj-qa-input');
    inp.value = 'Use manga-download and translation skills to prepare the next chapter for TF-personal-blog-online.';
    inp.focus();
  }
}

function closeAllViews() {
  ['project-view', 'mcp-view'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  });
  closeFolderOverlay();
  renderHome();
}

// ==================== 1. PROJECT VIEW (SAVED CHATS + LIVE ANTIGRAVITY CLOUD) ====================
function openProject(projectId, threadId = null) {
  activeProject = projects.find(p => p.id === projectId);
  if (!activeProject) return;
  runningApps.add(`proj:${projectId}`);
  activeThreadId = threadId || (activeProject.threads[0] && activeProject.threads[0].id) || null;
  activeProjectPaneMode = 'local';
  closeAllViews();

  const ic = document.getElementById('proj-header-icon');
  ic.style.background = TINTS[activeProject.tint] || TINTS.blogBlue;
  ic.innerHTML = (window.APP_ICONS[activeProject.icon] || window.APP_ICONS.cloudBlog).replace(/width="\d+"/, 'width="20"').replace(/height="\d+"/, 'height="20"');
  document.getElementById('proj-header-title').textContent = activeProject.fullTitle;
  document.getElementById('proj-header-sub').textContent = 'Your Chats & Voice Assistant';

  setProjectPaneMode('local');
  renderProjectSyncSummary();
  renderProjectMountedSkills();
  renderProjectThreads();
  renderProjectMessages();
  document.getElementById('project-view').classList.add('open');
}

function setProjectPaneMode(mode) {
  activeProjectPaneMode = mode;
  document.getElementById('proj-mode-local-btn').classList.toggle('active', mode === 'local');
  document.getElementById('proj-mode-cloud-btn').classList.toggle('active', mode === 'cloud');
  document.getElementById('proj-local-split').style.display = mode === 'local' ? 'flex' : 'none';
  document.getElementById('proj-cloud-pane').style.display = mode === 'cloud' ? 'flex' : 'none';

  if (mode === 'cloud') {
    ensureCloudWebview();
  }
}

function ensureCloudWebview() {
  const host = document.getElementById('proj-cloud-webview-host');
  if (!cloudWebviewEl) {
    const wv = document.createElement('webview');
    wv.src = (activeProject && activeProject.cloudUrl) || 'https://antigravity.google';
    wv.setAttribute('partition', 'persist:antigravity');
    wv.setAttribute('allowpopups', '');
    wv.style.width = '100%';
    wv.style.height = '100%';
    wv.addEventListener('did-navigate', e => {
      document.getElementById('proj-cloud-url-label').textContent = `${e.url} — Signed-In Account`;
    });
    host.innerHTML = '';
    host.appendChild(wv);
    cloudWebviewEl = wv;
  }
}

function cloudWebviewAction(action) {
  if (!cloudWebviewEl) return;
  if (action === 'back' && cloudWebviewEl.canGoBack()) cloudWebviewEl.goBack();
  else if (action === 'forward' && cloudWebviewEl.canGoForward()) cloudWebviewEl.goForward();
  else if (action === 'reload') cloudWebviewEl.reload();
}

function openCloudExternally() {
  const url = (cloudWebviewEl && typeof cloudWebviewEl.getURL === 'function' && cloudWebviewEl.getURL()) || 'https://antigravity.google';
  if (window.antigravityBridge) window.antigravityBridge.openExternal(url);
}

function renderProjectSyncSummary() {
  const el = document.getElementById('proj-sync-summary');
  if (!el || !activeProject) return;
  const total = (activeProject.threads || []).length;
  el.textContent = `${total} ${total === 1 ? 'chat' : 'chats'}`;
}

function renderProjectMountedSkills() {
  const el = document.getElementById('proj-mounted-skills');
  el.innerHTML = '';
  const mounted = activeProject.skills || [];
  if (!mounted.length) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skill-pill';
    btn.style.cursor = 'pointer';
    btn.textContent = '+ Turn on AI Helpers';
    btn.onclick = () => openFolderOverlay('all');
    el.appendChild(btn);
    return;
  }
  mounted.forEach(s => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skill-pill local';
    btn.style.cursor = 'pointer';
    btn.textContent = `★ ${s}`;
    btn.title = 'Tap to manage AI Helpers';
    btn.onclick = () => openFolderOverlay('all');
    el.appendChild(btn);
  });
}

function sourceLabelForThread(t) {
  if (t.source === 'antigravity_mirror') return 'Synced';
  if (t.source === 'imported') return 'Imported';
  return 'Local';
}

function renderProjectThreads(q = '') {
  const list = document.getElementById('proj-thread-list');
  list.innerHTML = '';
  const filtered = (activeProject.threads || []).filter(t => !q || t.title.toLowerCase().includes(q.toLowerCase()));
  if (!filtered.length) {
    list.innerHTML = `
      <div style="padding:14px 10px; font-size:12px; color:var(--text-muted); line-height:1.5;">
        No saved chats on this Mac yet.<br/>
        Tap <strong>Antigravity Cloud</strong> above to see your cloud chats, or tap <strong>+ New Chat</strong>.
      </div>
    `;
    return;
  }
  filtered.forEach(t => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `thread-row ${t.id === activeThreadId ? 'active' : ''}`;
    btn.innerHTML = `
      <div style="display:flex; justify-content:space-between; gap:8px; align-items:center;">
        <span style="font-size:13px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(t.title)}</span>
        <span style="font-size:11px; opacity:0.65; flex-shrink:0;">${escapeHtml(t.time)}</span>
      </div>
      <div style="display:flex; justify-content:space-between; gap:6px; align-items:center; margin-top:4px;">
        <span style="font-size:12px; opacity:0.65; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(t.preview || '')}</span>
        <span class="skill-pill ${t.source === 'antigravity_mirror' ? 'local' : ''}" style="font-size:10px; flex-shrink:0;">${sourceLabelForThread(t)}</span>
      </div>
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
  const badgeEl = document.getElementById('proj-active-source-badge');
  el.innerHTML = '';

  if (!thread) {
    document.getElementById('proj-active-title').textContent = `Welcome to ${activeProject.name}`;
    document.getElementById('proj-active-meta').textContent = 'Open your Antigravity Cloud chats or start a fresh conversation below.';
    badgeEl.textContent = 'Ready';
    badgeEl.className = 'skill-pill local';

    el.innerHTML = `
      <div class="empty-sync-card">
        <div style="font-size:15px; font-weight:600; color:#fff;">Your ${escapeHtml(activeProject.name)} Space</div>
        <div style="font-size:13px; color:#cbd5e1; line-height:1.6;">
          Your chats for <strong>${escapeHtml(activeProject.fullTitle)}</strong> are stored in your Antigravity Cloud account.
          Open them live with one tap, import a saved chat, or ask anything right below.
        </div>
        <div class="empty-sync-actions">
          <button type="button" class="btn-primary" onclick="setProjectPaneMode('cloud')">☁️ Open Antigravity Cloud</button>
          <button type="button" class="btn-glass" onclick="rescanAntigravityHistory(true)">↻ Refresh from Mac</button>
          <button type="button" class="btn-glass" onclick="openImportHistoryModal()">📥 Import Past Chat</button>
          <button type="button" class="btn-glass" onclick="createNewProjectThread()">+ Start New Chat</button>
        </div>
      </div>
    `;
    return;
  }

  document.getElementById('proj-active-title').textContent = thread.title;
  document.getElementById('proj-active-meta').textContent = `${activeProject.fullTitle} • ${thread.time}`;
  badgeEl.textContent = sourceLabelForThread(thread);
  badgeEl.className = `skill-pill ${thread.source === 'antigravity_mirror' ? 'local' : ''}`;

  (thread.messages || []).forEach(m => el.appendChild(makeBubble(m.role, m.text)));
  el.scrollTop = el.scrollHeight;
}

async function createNewProjectThread() {
  if (!activeProject) return;
  setProjectPaneMode('local');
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
      renderProjectSyncSummary();
      renderProjectThreads();
      renderProjectMessages();
      renderHome();
      document.getElementById('proj-qa-input').focus();
    }
  } catch (err) { console.error(err); }
}

document.getElementById('proj-thread-search').addEventListener('input', e => renderProjectThreads(e.target.value));

document.getElementById('proj-qa-form').addEventListener('submit', async e => {
  e.preventDefault();
  const input = document.getElementById('proj-qa-input');
  const prompt = input.value.trim();
  if (!prompt || !activeProject) return;

  // Auto-create a fresh thread if the project currently has no selected thread
  let thread = (activeProject.threads || []).find(t => t.id === activeThreadId);
  if (!thread) {
    const res = await fetch(`${BACKEND_URL}/api/projects/${activeProject.id}/threads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: prompt.slice(0, 64) })
    });
    const data = await res.json();
    if (!data.thread) return;
    activeProject.threads.unshift(data.thread);
    activeThreadId = data.thread.id;
    thread = data.thread;
  }

  const historySnapshot = [...(thread.messages || [])];
  thread.messages.push({ role: 'user', text: prompt });
  thread.preview = prompt;
  thread.time = 'Now';
  input.value = '';
  renderProjectSyncSummary();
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
    err => { agentMsg.text = err; bubbleEl.textContent = err; }
  );
});

// ==================== IMPORT TRANSCRIPT / CUSTOM SYNC ROOT ====================
function openImportHistoryModal() {
  if (!activeProject) return;
  document.getElementById('import-title-input').value = '';
  document.getElementById('import-content-input').value = '';
  document.getElementById('custom-sync-root-input').value = '';
  document.getElementById('import-history-modal').classList.add('open');
}

function closeImportHistoryModal() {
  document.getElementById('import-history-modal').classList.remove('open');
}

document.getElementById('import-file-input').addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const text = await file.text();
  document.getElementById('import-content-input').value = text;
  if (!document.getElementById('import-title-input').value.trim()) {
    document.getElementById('import-title-input').value = file.name.replace(/\.(jsonl|json|md|txt)$/i, '');
  }
});

async function addCustomSyncRoot() {
  const extraRoot = document.getElementById('custom-sync-root-input').value.trim();
  if (!extraRoot) return;
  try {
    const res = await fetch(`${BACKEND_URL}/api/history/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ extraRoot })
    });
    const data = await res.json();
    projects = data.projects || projects;
    syncMeta = data.sync || syncMeta;
    updateSyncStatusPill();
    closeImportHistoryModal();
    if (activeProject) {
      activeProject = projects.find(p => p.id === activeProject.id) || activeProject;
      activeThreadId = (activeProject.threads[0] && activeProject.threads[0].id) || null;
      renderProjectSyncSummary();
      renderProjectThreads();
      renderProjectMessages();
    }
    renderHome();
  } catch (err) { console.error(err); }
}

document.getElementById('import-history-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!activeProject) return;
  const content = document.getElementById('import-content-input').value.trim();
  const title = document.getElementById('import-title-input').value.trim();
  if (!content) return;
  try {
    const res = await fetch(`${BACKEND_URL}/api/projects/${activeProject.id}/import-history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, format: 'auto', title: title || null })
    });
    const data = await res.json();
    if (data.thread) {
      activeProject.threads.unshift(data.thread);
      activeThreadId = data.thread.id;
      setProjectPaneMode('local');
      renderProjectSyncSummary();
      renderProjectThreads();
      renderProjectMessages();
      renderHome();
      closeImportHistoryModal();
    }
  } catch (err) { console.error(err); }
});

// ==================== 2. REAL MCP APPS (MULTI-TAB BRAVE / REAL DRIVE / REAL GRAPHITE) ====================
function openMcpApp(mcpId) {
  activeMcp = (catalog.desktopMcpApps || []).find(m => m.id === mcpId);
  if (!activeMcp) return;
  runningApps.add(`mcp:${mcpId}`);
  closeAllViews();

  const ic = document.getElementById('mcp-header-icon');
  ic.style.background = TINTS[activeMcp.tint] || TINTS.braveGlass;
  ic.innerHTML = (window.APP_ICONS[activeMcp.icon] || window.APP_ICONS.brave).replace(/width="\d+"/, 'width="20"').replace(/height="\d+"/, 'height="20"');
  document.getElementById('mcp-header-title').textContent = activeMcp.fullTitle;
  document.getElementById('mcp-header-sub').textContent = activeMcp.id === 'figma' ? 'Zero-Login Vector Studio' : 'Signed In • Private Session';
  document.getElementById('ai-drawer-title').textContent = `${activeMcp.name} AI Assistant`;

  // Engine switcher pills (e.g. Graphite / VectorCraft / Figma Web)
  const altBox = document.getElementById('mcp-alt-urls');
  altBox.innerHTML = '';
  (activeMcp.altUrls || []).forEach(opt => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-glass btn-compact';
    b.textContent = opt.label;
    b.onclick = () => quickGo(opt.url);
    altBox.appendChild(b);
  });

  // Native Mac app handoff button if installed on user's Mac
  const nativeBtn = document.getElementById('mcp-native-btn');
  const macMatch = installedMacApps.find(a => a.toLowerCase().includes((activeMcp.macAppMatch || '').toLowerCase()));
  if (macMatch) {
    nativeBtn.style.display = 'inline-flex';
    nativeBtn.textContent = `Open in ${macMatch}`;
    nativeBtn.dataset.macApp = macMatch;
  } else {
    nativeBtn.style.display = 'none';
  }

  const tabStrip = document.getElementById('brave-tab-strip');
  const shieldsBtn = document.getElementById('brave-shields-btn');
  const quickbar = document.getElementById('app-quickbar');

  if (activeMcp.id === 'brave') {
    tabStrip.style.display = 'flex';
    shieldsBtn.style.display = 'inline-flex';
    updateShieldsBadge();
    renderQuickbar(BRAVE_BOOKMARKS);
    mountBraveBrowser();
  } else {
    tabStrip.style.display = 'none';
    shieldsBtn.style.display = 'none';
    if (activeMcp.id === 'gdrive') {
      renderQuickbar(DRIVE_QUICK_LINKS);
    } else {
      quickbar.style.display = 'none';
    }
    mountSingleAppWebview(activeMcp);
  }

  renderMcpChat();
  document.getElementById('mcp-view').classList.add('open');
}

function renderQuickbar(items) {
  const bar = document.getElementById('app-quickbar');
  bar.innerHTML = '';
  if (!items || !items.length) {
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'flex';
  items.forEach(item => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'quickbar-btn';
    b.textContent = item.label;
    b.onclick = () => quickGo(item.url);
    bar.appendChild(b);
  });
}

function updateShieldsBadge() {
  const btn = document.getElementById('brave-shields-btn');
  if (!btn) return;
  if (braveShieldsState.enabled) {
    btn.classList.remove('off');
    btn.textContent = `🦁 ${braveShieldsState.blockedCount} blocked`;
  } else {
    btn.classList.add('off');
    btn.textContent = '🦁 Shields Off';
  }
}

async function toggleBraveShields() {
  if (window.antigravityBridge && typeof window.antigravityBridge.toggleBraveShields === 'function') {
    braveShieldsState = await window.antigravityBridge.toggleBraveShields();
    updateShieldsBadge();
  }
}

// Keep all live webviews inside #webview-container, hiding inactive ones so logins/videos stay alive!
function showOnlyWebview(targetWv) {
  const container = document.getElementById('webview-container');
  Array.from(container.children).forEach(node => {
    node.style.display = node === targetWv ? 'inline-flex' : 'none';
  });
  activeWebview = targetWv;
}

function mountBraveBrowser() {
  if (!braveTabs.length) {
    createBraveTab(activeMcp.defaultUrl || 'https://www.youtube.com');
  } else {
    activateBraveTab(activeBraveTabId || braveTabs[0].id);
  }
}

function createBraveTab(url = 'https://search.brave.com') {
  const container = document.getElementById('webview-container');
  const tabId = `btab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

  const wv = document.createElement('webview');
  wv.src = url;
  wv.setAttribute('partition', 'persist:brave');
  wv.setAttribute('allowpopups', '');
  wv.style.width = '100%';
  wv.style.height = '100%';

  const tab = { id: tabId, title: 'Loading...', url, webview: wv };
  braveTabs.push(tab);

  wv.addEventListener('did-navigate', e => {
    tab.url = e.url;
    if (activeBraveTabId === tab.id && activeMcp && activeMcp.id === 'brave') {
      currentPageUrl = e.url;
      document.getElementById('url-input').value = e.url;
      document.getElementById('ai-context-bar').textContent = `Tab: ${tab.title} — ${e.url}`;
    }
  });
  wv.addEventListener('did-navigate-in-page', e => {
    tab.url = e.url;
    if (activeBraveTabId === tab.id && activeMcp && activeMcp.id === 'brave') {
      currentPageUrl = e.url;
      document.getElementById('url-input').value = e.url;
    }
  });
  wv.addEventListener('page-title-updated', e => {
    tab.title = e.title || tab.url;
    renderBraveTabs();
    if (activeBraveTabId === tab.id && activeMcp && activeMcp.id === 'brave') {
      currentPageTitle = tab.title;
      document.getElementById('ai-context-bar').textContent = `Tab: ${tab.title}`;
    }
  });

  container.appendChild(wv);
  activateBraveTab(tabId);
}

function activateBraveTab(tabId) {
  const tab = braveTabs.find(t => t.id === tabId);
  if (!tab) return;
  activeBraveTabId = tab.id;
  showOnlyWebview(tab.webview);
  currentPageUrl = tab.url;
  currentPageTitle = tab.title;
  document.getElementById('url-input').value = tab.url;
  document.getElementById('ai-context-bar').textContent = `Tab: ${tab.title}`;
  renderBraveTabs();
}

function closeBraveTab(tabId, ev) {
  if (ev) ev.stopPropagation();
  const idx = braveTabs.findIndex(t => t.id === tabId);
  if (idx === -1) return;
  const [removed] = braveTabs.splice(idx, 1);
  if (removed.webview && removed.webview.parentNode) {
    removed.webview.parentNode.removeChild(removed.webview);
  }
  if (!braveTabs.length) {
    createBraveTab('https://search.brave.com');
    return;
  }
  if (activeBraveTabId === tabId) {
    const nextTab = braveTabs[Math.max(0, idx - 1)];
    activateBraveTab(nextTab.id);
  } else {
    renderBraveTabs();
  }
}

function renderBraveTabs() {
  const list = document.getElementById('brave-tabs-list');
  list.innerHTML = '';
  braveTabs.forEach(t => {
    const el = document.createElement('div');
    el.className = `brave-tab ${t.id === activeBraveTabId ? 'active' : ''}`;
    el.onclick = () => activateBraveTab(t.id);
    el.innerHTML = `
      <span class="brave-tab-title" title="${escapeHtml(t.title)}">${escapeHtml(t.title)}</span>
      <button type="button" class="brave-tab-close" title="Close Tab">×</button>
    `;
    el.querySelector('.brave-tab-close').onclick = (ev) => closeBraveTab(t.id, ev);
    list.appendChild(el);
  });
}

function mountSingleAppWebview(mcp) {
  const container = document.getElementById('webview-container');
  let entry = persistentWebviews.get(mcp.id);

  if (!entry) {
    const wv = document.createElement('webview');
    wv.src = mcp.defaultUrl;
    wv.setAttribute('partition', mcp.partition);
    wv.setAttribute('allowpopups', '');
    wv.style.width = '100%';
    wv.style.height = '100%';

    entry = { webview: wv, url: mcp.defaultUrl, title: mcp.fullTitle };
    persistentWebviews.set(mcp.id, entry);

    wv.addEventListener('did-navigate', e => {
      entry.url = e.url;
      if (activeMcp && activeMcp.id === mcp.id) {
        currentPageUrl = e.url;
        document.getElementById('url-input').value = e.url;
        document.getElementById('ai-context-bar').textContent = `Page: ${entry.title || e.url}`;
      }
    });
    wv.addEventListener('did-navigate-in-page', e => {
      entry.url = e.url;
      if (activeMcp && activeMcp.id === mcp.id) {
        currentPageUrl = e.url;
        document.getElementById('url-input').value = e.url;
      }
    });
    wv.addEventListener('page-title-updated', e => {
      entry.title = e.title || mcp.fullTitle;
      if (activeMcp && activeMcp.id === mcp.id) {
        currentPageTitle = entry.title;
        document.getElementById('ai-context-bar').textContent = `Page: ${entry.title}`;
      }
    });

    container.appendChild(wv);
  }

  showOnlyWebview(entry.webview);
  currentPageUrl = entry.url;
  currentPageTitle = entry.title;
  document.getElementById('url-input').value = entry.url;
  document.getElementById('ai-context-bar').textContent = `Page: ${entry.title}`;
}

function webviewBack() { if (activeWebview && activeWebview.canGoBack()) activeWebview.goBack(); }
function webviewForward() { if (activeWebview && activeWebview.canGoForward()) activeWebview.goForward(); }
function webviewReload() { if (activeWebview) activeWebview.reload(); }
function quickGo(url) {
  if (activeWebview) {
    activeWebview.loadURL(url);
    document.getElementById('url-input').value = url;
  }
}
function openCurrentExternally() {
  if (window.antigravityBridge && currentPageUrl) window.antigravityBridge.openExternal(currentPageUrl);
}
function launchNativeMacApp() {
  const btn = document.getElementById('mcp-native-btn');
  const appName = btn && btn.dataset.macApp;
  if (window.antigravityBridge && appName) {
    window.antigravityBridge.launchNativeApp(appName, currentPageUrl);
  }
}

document.getElementById('url-form').addEventListener('submit', e => {
  e.preventDefault();
  if (!activeWebview) return;
  let raw = document.getElementById('url-input').value.trim();
  if (!raw) return;
  if (!raw.startsWith('http://') && !raw.startsWith('https://')) {
    raw = raw.includes('.') && !raw.includes(' ')
      ? `https://${raw}`
      : (activeMcp && activeMcp.id === 'brave'
        ? `https://search.brave.com/search?q=${encodeURIComponent(raw)}`
        : `https://www.google.com/search?q=${encodeURIComponent(raw)}`);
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
    } catch { pageSnippet = ''; }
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
    err => { agentMsg.text = err; bubbleEl.textContent = err; }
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

// ==================== 3. iPadOS GLASS FOLDER OVERLAY (AI HELPERS + iOS SWITCHES) ====================
function openFolderOverlay(categoryId = 'all') {
  activeSkillCategory = categoryId;
  runningApps.add('skills');
  document.getElementById('skills-search-input').value = '';
  renderFolderOverlay();
  document.getElementById('folder-overlay').classList.add('open');
}

function closeFolderOverlay() {
  const el = document.getElementById('folder-overlay');
  if (el) el.classList.remove('open');
}

function renderFolderOverlay() {
  const group = (catalog.skillGroups || []).find(g => g.id === activeSkillCategory);
  const headIcon = document.getElementById('folder-overlay-icon');
  const headTitle = document.getElementById('folder-overlay-title');
  const headSub = document.getElementById('folder-overlay-sub');

  if (group) {
    headIcon.style.background = TINTS[group.tint] || TINTS.portfolioViolet;
    headIcon.innerHTML = window.getPixelSprite(group.pixelSprite || 'knight', 32);
    headTitle.textContent = `${group.label.replace(/\s*Agents$/i, '')} Folder`;
    headSub.textContent = group.subtitle || 'Flip any green switch to turn a helper ON or OFF for your projects.';
  } else {
    headIcon.style.background = TINTS.portfolioViolet;
    headIcon.innerHTML = window.getPixelSprite('knight', 32);
    headTitle.textContent = 'All AI Helpers';
    headSub.textContent = 'Flip any green switch to turn a helper ON or OFF for your projects.';
  }

  const tabsEl = document.getElementById('skills-category-tabs');
  tabsEl.innerHTML = '';

  const tabs = [{ id: 'all', label: `All (${(catalog.skills || []).length})` }]
    .concat((catalog.skillGroups || []).map(g => ({ id: g.id, label: `${g.label.replace(/\s*Agents$/i, '')} (${g.count})` })));

  tabs.forEach(t => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = t.id === activeSkillCategory ? 'btn-primary btn-compact' : 'btn-glass btn-compact';
    b.textContent = t.label;
    b.onclick = () => { activeSkillCategory = t.id; renderFolderOverlay(); };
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
  const userProjects = projects.filter(p => !p.isAutoDiscovered);

  filtered.forEach(skill => {
    const card = document.createElement('div');
    card.className = 'skill-card';
    const isAnyActive = userProjects.some(p => (p.skills || []).includes(skill.name));

    card.innerHTML = `
      <div class="skill-card-head">
        <div style="display:flex; align-items:center; gap:10px;">
          <div style="width:42px; height:42px; border-radius:12px; background:rgba(255,255,255,0.08); border:0.5px solid rgba(255,255,255,0.16); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
            ${window.getPixelSprite(skill.pixelSprite || 'bot', 34)}
          </div>
          <div>
            <div style="font-size:15px; font-weight:600; color:#fff;">${escapeHtml(skill.name)}</div>
            <div style="font-size:12px; color:#94a3b8; margin-top:2px;">${escapeHtml(skill.whenToUse || skill.categoryLabel)}</div>
          </div>
        </div>
        <span class="skill-pill ${isAnyActive ? 'local' : ''}">${isAnyActive ? 'Active' : 'Off'}</span>
      </div>
      <div style="font-size:13px; color:#e2e8f0; line-height:1.5;">${escapeHtml(skill.shortPurpose)}</div>
      <div class="mount-row" style="flex-direction:column; gap:8px;"></div>
      <button type="button" class="btn-glass btn-compact try-helper-btn" style="justify-content:center; color:#7dd3fc;">Try This Helper in Project ›</button>
    `;

    const mountRow = card.querySelector('.mount-row');
    userProjects.forEach(p => {
      const mounted = (p.skills || []).includes(skill.name);
      const row = document.createElement('div');
      row.className = 'ios-switch-row';
      row.innerHTML = `<span>Enabled on <strong>${escapeHtml(p.name)}</strong></span>`;
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = `ios-switch ${mounted ? 'on' : ''}`;
      sw.setAttribute('aria-label', `Toggle ${skill.name} on ${p.name}`);
      sw.onclick = () => toggleSkillMount(p.id, skill.name, !mounted);
      row.appendChild(sw);
      mountRow.appendChild(row);
    });

    card.querySelector('.try-helper-btn').onclick = () => {
      const targetProj = userProjects.find(p => (p.skills || []).includes(skill.name)) || userProjects[0];
      closeFolderOverlay();
      if (targetProj) {
        openProject(targetProj.id);
        const inp = document.getElementById('proj-qa-input');
        inp.value = `Use ${skill.name} to help me with ${targetProj.name}`;
        inp.focus();
      }
    };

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
      renderFolderOverlay();
      renderHome();
      if (activeProject && activeProject.id === projectId) {
        activeProject.skills = data.skills;
        renderProjectMountedSkills();
      }
    }
  } catch (err) { console.error(err); }
}

document.getElementById('skills-search-input').addEventListener('input', renderFolderOverlay);

// ==================== VOICE INPUT (Web Speech + macOS Dictation Guidance) ====================
let speechRec = null;
let isRecordingVoice = false;

function toggleVoiceInput() {
  const btn = document.getElementById('proj-voice-btn');
  const input = document.getElementById('proj-qa-input');
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    input.placeholder = 'Tip: Press macOS Dictation (Fn twice) to speak directly into this box';
    input.focus();
    return;
  }
  if (isRecordingVoice && speechRec) {
    speechRec.stop();
    isRecordingVoice = false;
    btn.textContent = '🎙️ Voice';
    return;
  }
  try {
    speechRec = new SpeechRec();
    speechRec.lang = 'en-US';
    speechRec.interimResults = true;
    isRecordingVoice = true;
    btn.textContent = '⏹ Stop';
    speechRec.onresult = e => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join('');
      input.value = transcript;
    };
    speechRec.onerror = () => {
      isRecordingVoice = false;
      btn.textContent = '🎙️ Voice';
      input.placeholder = 'Tip: Press macOS Dictation (Fn twice) for offline voice input';
      input.focus();
    };
    speechRec.onend = () => {
      isRecordingVoice = false;
      btn.textContent = '🎙️ Voice';
    };
    speechRec.start();
  } catch {
    isRecordingVoice = false;
    btn.textContent = '🎙️ Voice';
    input.placeholder = 'Tip: Press macOS Dictation (Fn twice) for voice input';
    input.focus();
  }
}

// ==================== REAL DOWNLOAD TOAST ====================
function showDownloadToast(dl) {
  const toast = document.getElementById('download-toast');
  const nameEl = document.getElementById('dl-toast-name');
  const stateEl = document.getElementById('dl-toast-state');
  const revealBtn = document.getElementById('dl-toast-reveal');

  lastDownloadPath = dl.savePath;
  nameEl.textContent = dl.filename || 'Download';
  if (dl.state === 'completed') {
    stateEl.textContent = 'Saved to ~/Downloads';
    revealBtn.style.display = 'inline-flex';
    revealBtn.onclick = () => {
      if (window.antigravityBridge && lastDownloadPath) {
        window.antigravityBridge.revealInFinder(lastDownloadPath);
      }
    };
  } else if (dl.state === 'progressing') {
    const kb = Math.round((dl.receivedBytes || 0) / 1024);
    stateEl.textContent = `Downloading... (${kb} KB)`;
    revealBtn.style.display = 'none';
  } else {
    stateEl.textContent = `Download ${dl.state}`;
    revealBtn.style.display = 'none';
  }
  toast.style.display = 'flex';
}

function hideDownloadToast() {
  document.getElementById('download-toast').style.display = 'none';
}

// ==================== SSE STREAMING ====================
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
      entries.push({ label: p.fullTitle, sub: `Project • ${(p.threads || []).length} chats`, onClick: () => openProject(p.id) });
    }
  });
  (catalog.desktopMcpApps || []).forEach(m => {
    if (!low || m.name.toLowerCase().includes(low)) {
      entries.push({ label: m.fullTitle, sub: 'App', onClick: () => openMcpApp(m.id) });
    }
  });
  (catalog.skills || []).forEach(s => {
    if (!low || s.name.toLowerCase().includes(low) || (s.shortPurpose || '').toLowerCase().includes(low)) {
      entries.push({ label: s.name, sub: `AI Helper • ${s.categoryLabel}`, onClick: () => openFolderOverlay(s.category) });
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
document.getElementById('import-history-modal').addEventListener('click', e => { if (e.target.id === 'import-history-modal') closeImportHistoryModal(); });
document.getElementById('folder-overlay').addEventListener('click', e => { if (e.target.id === 'folder-overlay') closeFolderOverlay(); });
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSpotlight(); }
  else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 't' && activeMcp && activeMcp.id === 'brave' && document.getElementById('mcp-view').classList.contains('open')) {
    e.preventDefault();
    createBraveTab('https://search.brave.com');
  } else if (e.key === 'Escape') {
    closeSpotlight();
    closeAddProject();
    closeImportHistoryModal();
    closeFolderOverlay();
  }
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
