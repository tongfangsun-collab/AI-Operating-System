/* Zero-Login Local Figma-Style Vector & UI Studio (P6: No login wall!) */

window.FigmaStudio = (function () {
  const DEFAULT_NODES = [
    {
      id: 'n1',
      name: 'Hero Glass Card',
      type: 'frame',
      x: 70,
      y: 56,
      w: 380,
      h: 170,
      fill: '#1e3a8a',
      opacity: 0.72,
      radius: 26,
      blur: 20,
      text: ''
    },
    {
      id: 'n2',
      name: 'Headline',
      type: 'text',
      x: 98,
      y: 86,
      w: 320,
      h: 40,
      fill: '#ffffff',
      opacity: 1,
      radius: 0,
      blur: 0,
      text: 'Antigravity Liquid Glass UI'
    },
    {
      id: 'n3',
      name: 'Primary CTA Button',
      type: 'rect',
      x: 98,
      y: 148,
      w: 150,
      h: 44,
      fill: '#0a84ff',
      opacity: 1,
      radius: 14,
      blur: 0,
      text: 'Launch Studio'
    },
    {
      id: 'n4',
      name: 'Status Pill',
      type: 'rect',
      x: 264,
      y: 154,
      w: 120,
      h: 32,
      fill: '#10b981',
      opacity: 0.9,
      radius: 999,
      blur: 0,
      text: 'Zero Login'
    }
  ];

  let nodes = JSON.parse(JSON.stringify(DEFAULT_NODES));
  let selectedId = 'n1';
  let activeTool = 'select';
  let dragState = null;
  let onContextChange = null;
  let onAskAi = null;

  function getSelected() {
    return nodes.find(n => n.id === selectedId) || nodes[0] || null;
  }

  function mount(containerEl, hooks = {}) {
    onContextChange = hooks.onContextChange || null;
    onAskAi = hooks.onAskAi || null;
    render(containerEl);
  }

  function addNode(type) {
    const idx = nodes.length + 1;
    const base = {
      id: 'n' + Date.now(),
      name: `${type.charAt(0).toUpperCase() + type.slice(1)} ${idx}`,
      type,
      x: 100 + (idx * 18) % 140,
      y: 90 + (idx * 18) % 120,
      w: type === 'text' ? 220 : type === 'ellipse' ? 110 : 180,
      h: type === 'text' ? 38 : type === 'ellipse' ? 110 : 100,
      fill: type === 'text' ? '#ffffff' : type === 'ellipse' ? '#a855f7' : '#3b82f6',
      opacity: type === 'frame' ? 0.55 : 0.95,
      radius: type === 'ellipse' ? 999 : type === 'frame' ? 24 : 16,
      blur: type === 'frame' ? 18 : 0,
      text: type === 'text' ? 'Editable Label' : ''
    };
    nodes.push(base);
    selectedId = base.id;
    activeTool = 'select';
    rerender();
  }

  function duplicateSelected() {
    const sel = getSelected();
    if (!sel) return;
    const copy = { ...sel, id: 'n' + Date.now(), name: sel.name + ' Copy', x: sel.x + 24, y: sel.y + 24 };
    nodes.push(copy);
    selectedId = copy.id;
    rerender();
  }

  function deleteSelected() {
    if (nodes.length <= 1) return;
    nodes = nodes.filter(n => n.id !== selectedId);
    selectedId = nodes[0].id;
    rerender();
  }

  function exportHtmlCode() {
    const itemsHtml = nodes.map(n => {
      const style = n.type === 'text'
        ? `position:absolute; left:${n.x}px; top:${n.y}px; width:${n.w}px; color:${n.fill}; opacity:${n.opacity}; font-size:20px; font-weight:700;`
        : `position:absolute; left:${n.x}px; top:${n.y}px; width:${n.w}px; height:${n.h}px; background:${n.fill}; opacity:${n.opacity}; border-radius:${n.radius}px; ${n.blur ? `backdrop-filter:blur(${n.blur}px);` : ''} display:flex; align-items:center; justify-content:center; color:#fff; font-weight:600; font-size:13px; border:0.5px solid rgba(255,255,255,0.28);`;
      return `  <div style="${style}">${n.text || ''}</div>`;
    }).join('\n');
    return `<div style="position:relative; width:640px; height:420px; background:#0f172a; border-radius:24px; overflow:hidden;">\n${itemsHtml}\n</div>`;
  }

  function getCanvasSummary() {
    const sel = getSelected();
    return {
      title: `Figma Studio — ${sel ? sel.name : 'Canvas'}`,
      url: 'local://figma-studio',
      snippet: `Layers (${nodes.length}): ${nodes.map(n => `${n.name}[${n.type} ${n.w}x${n.h} fill=${n.fill}]`).join(', ')}. Selected: ${sel ? JSON.stringify(sel) : 'none'}`
    };
  }

  let rootEl = null;

  function rerender() {
    if (rootEl) render(rootEl);
  }

  function render(containerEl) {
    rootEl = containerEl;
    const sel = getSelected();
    if (onContextChange) onContextChange(getCanvasSummary());

    containerEl.innerHTML = `
      <div class="figma-shell">
        <!-- Figma Native Dark Toolbar -->
        <div class="figma-topbar">
          <div class="figma-tools">
            <button type="button" class="f-tool ${activeTool === 'select' ? 'active' : ''}" data-tool="select">Move (V)</button>
            <button type="button" class="f-tool" data-add="frame">+ Frame</button>
            <button type="button" class="f-tool" data-add="rect">+ Rect</button>
            <button type="button" class="f-tool" data-add="ellipse">+ Ellipse</button>
            <button type="button" class="f-tool" data-add="text">+ Text</button>
          </div>
          <div class="figma-tools">
            <button type="button" class="f-tool" id="f-dup">Duplicate</button>
            <button type="button" class="f-tool" id="f-del">Delete</button>
            <button type="button" class="f-tool accent" id="f-export">Export Code</button>
            <button type="button" class="f-tool" id="f-cloud">Open Live Figma Web</button>
          </div>
        </div>

        <div class="figma-workspace">
          <!-- Left: Layers Tree -->
          <div class="figma-layers">
            <div class="figma-panel-title">Layers (${nodes.length})</div>
            <div class="figma-layer-list">
              ${nodes.map(n => `
                <button type="button" class="f-layer-row ${n.id === selectedId ? 'active' : ''}" data-layer="${n.id}">
                  <span style="opacity:0.65;">${n.type === 'frame' ? '#' : n.type === 'text' ? 'T' : n.type === 'ellipse' ? '○' : '□'}</span>
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeText(n.name)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Center: Interactive Dotted Vector Canvas -->
          <div class="figma-canvas-area" id="figma-canvas-area">
            ${nodes.map(n => {
              const isSel = n.id === selectedId;
              const baseStyle = n.type === 'text'
                ? `left:${n.x}px; top:${n.y}px; width:${n.w}px; min-height:${n.h}px; color:${n.fill}; opacity:${n.opacity}; font-size:22px; font-weight:700; display:flex; align-items:center;`
                : `left:${n.x}px; top:${n.y}px; width:${n.w}px; height:${n.h}px; background:${n.fill}; opacity:${n.opacity}; border-radius:${n.radius}px; backdrop-filter:blur(${n.blur}px); -webkit-backdrop-filter:blur(${n.blur}px); border:0.5px solid rgba(255,255,255,0.3); display:flex; align-items:center; justify-content:center; color:#fff; font-size:13px; font-weight:600;`;
              return `
                <div class="f-node ${isSel ? 'selected' : ''}" data-node-id="${n.id}" style="${baseStyle}">
                  <span>${escapeText(n.text || '')}</span>
                  ${isSel ? '<div class="f-resize-handle" data-resize="1" title="Drag to resize"></div>' : ''}
                </div>
              `;
            }).join('')}
          </div>

          <!-- Right: Design Inspector -->
          <div class="figma-inspector">
            <div class="figma-panel-title">Design Inspector</div>
            ${sel ? `
              <div class="f-prop-group">
                <label>Layer Name</label>
                <input id="fi-name" type="text" value="${escapeText(sel.name)}" />
              </div>
              <div class="f-prop-grid">
                <div><label>X</label><input id="fi-x" type="number" value="${Math.round(sel.x)}" /></div>
                <div><label>Y</label><input id="fi-y" type="number" value="${Math.round(sel.y)}" /></div>
                <div><label>W</label><input id="fi-w" type="number" value="${Math.round(sel.w)}" /></div>
                <div><label>H</label><input id="fi-h" type="number" value="${Math.round(sel.h)}" /></div>
              </div>
              <div class="f-prop-group">
                <label>Fill Color</label>
                <input id="fi-fill" type="color" value="${sel.fill}" style="height:32px; padding:2px;" />
              </div>
              <div class="f-prop-grid">
                <div><label>Radius</label><input id="fi-radius" type="number" min="0" max="999" value="${sel.radius}" /></div>
                <div><label>Blur</label><input id="fi-blur" type="number" min="0" max="60" value="${sel.blur}" /></div>
              </div>
              <div class="f-prop-group">
                <label>Opacity (${Math.round(sel.opacity * 100)}%)</label>
                <input id="fi-opacity" type="range" min="0.1" max="1" step="0.05" value="${sel.opacity}" />
              </div>
              <div class="f-prop-group">
                <label>Text Content</label>
                <input id="fi-text" type="text" value="${escapeText(sel.text || '')}" placeholder="Optional label..." />
              </div>
              <button type="button" id="fi-ai-code" class="btn-primary" style="width:100%; justify-content:center; margin-top:6px;">Ask AI to Refine & Code</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    // Wire toolbar actions
    containerEl.querySelectorAll('[data-add]').forEach(btn => {
      btn.onclick = () => addNode(btn.getAttribute('data-add'));
    });
    containerEl.querySelector('#f-dup').onclick = duplicateSelected;
    containerEl.querySelector('#f-del').onclick = deleteSelected;
    containerEl.querySelector('#f-export').onclick = () => {
      const code = exportHtmlCode();
      if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
      if (onAskAi) onAskAi(`Here is the exported HTML/CSS from my local Figma Studio canvas. Optimize it into clean responsive Tailwind:\n\n${code}`);
    };
    containerEl.querySelector('#f-cloud').onclick = () => {
      if (typeof window.switchFigmaToCloudWebview === 'function') window.switchFigmaToCloudWebview();
    };

    // Wire layer selection
    containerEl.querySelectorAll('[data-layer]').forEach(btn => {
      btn.onclick = () => { selectedId = btn.getAttribute('data-layer'); rerender(); };
    });

    // Wire drag & resize on canvas nodes
    const canvas = containerEl.querySelector('#figma-canvas-area');
    canvas.querySelectorAll('[data-node-id]').forEach(el => {
      el.addEventListener('mousedown', e => {
        e.stopPropagation();
        const id = el.getAttribute('data-node-id');
        selectedId = id;
        const targetNode = nodes.find(n => n.id === id);
        if (!targetNode) return;
        const isResize = e.target && e.target.getAttribute('data-resize') === '1';
        dragState = {
          id,
          mode: isResize ? 'resize' : 'move',
          startX: e.clientX,
          startY: e.clientY,
          origX: targetNode.x,
          origY: targetNode.y,
          origW: targetNode.w,
          origH: targetNode.h
        };
        if (!isResize) rerender();
      });
    });

    // Wire Inspector live inputs
    if (sel) {
      const bind = (id, key, parser = v => v) => {
        const input = containerEl.querySelector('#' + id);
        if (!input) return;
        input.addEventListener('input', e => {
          sel[key] = parser(e.target.value);
          const nodeEl = canvas.querySelector(`[data-node-id="${sel.id}"]`);
          if (nodeEl) {
            nodeEl.style.left = sel.x + 'px';
            nodeEl.style.top = sel.y + 'px';
            nodeEl.style.width = sel.w + 'px';
            if (sel.type !== 'text') {
              nodeEl.style.height = sel.h + 'px';
              nodeEl.style.background = sel.fill;
              nodeEl.style.borderRadius = sel.radius + 'px';
              nodeEl.style.backdropFilter = `blur(${sel.blur}px)`;
            } else {
              nodeEl.style.color = sel.fill;
            }
            nodeEl.style.opacity = sel.opacity;
            const span = nodeEl.querySelector('span');
            if (span) span.textContent = sel.text || '';
          }
          if (onContextChange) onContextChange(getCanvasSummary());
        });
      };
      bind('fi-name', 'name');
      bind('fi-x', 'x', Number);
      bind('fi-y', 'y', Number);
      bind('fi-w', 'w', v => Math.max(24, Number(v)));
      bind('fi-h', 'h', v => Math.max(24, Number(v)));
      bind('fi-fill', 'fill');
      bind('fi-radius', 'radius', Number);
      bind('fi-blur', 'blur', Number);
      bind('fi-opacity', 'opacity', Number);
      bind('fi-text', 'text');

      const aiBtn = containerEl.querySelector('#fi-ai-code');
      if (aiBtn) {
        aiBtn.onclick = () => {
          if (onAskAi) onAskAi(`Generate production-ready HTML/Tailwind code for my selected Figma Studio layer "${sel.name}" (${sel.w}x${sel.h}, fill ${sel.fill}, radius ${sel.radius}px, blur ${sel.blur}px).`);
        };
      }
    }
  }

  window.addEventListener('mousemove', e => {
    if (!dragState || !rootEl) return;
    const node = nodes.find(n => n.id === dragState.id);
    if (!node) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (dragState.mode === 'move') {
      node.x = Math.max(0, Math.round(dragState.origX + dx));
      node.y = Math.max(0, Math.round(dragState.origY + dy));
    } else {
      node.w = Math.max(36, Math.round(dragState.origW + dx));
      node.h = Math.max(28, Math.round(dragState.origH + dy));
    }
    const el = rootEl.querySelector(`[data-node-id="${node.id}"]`);
    if (el) {
      el.style.left = node.x + 'px';
      el.style.top = node.y + 'px';
      el.style.width = node.w + 'px';
      if (node.type !== 'text') el.style.height = node.h + 'px';
    }
  });

  window.addEventListener('mouseup', () => {
    if (dragState) {
      dragState = null;
      rerender();
    }
  });

  function escapeText(str) {
    return String(str || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  }

  return { mount, getCanvasSummary, exportHtmlCode };
})();
