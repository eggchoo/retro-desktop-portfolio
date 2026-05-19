(() => {
  const desktop = document.getElementById('desktop');
  const taskbarApps = document.getElementById('taskbar-apps');
  const clockEl = document.getElementById('clock');

  let zCounter = 100;
  const openWindows = new Map();

  function focusWindow(win) {
    document.querySelectorAll('.window.focused').forEach(w => w.classList.remove('focused'));
    win.classList.add('focused');
    win.style.zIndex = ++zCounter;
    const id = win.dataset.windowId;
    document.querySelectorAll('.taskbar-app').forEach(b => b.classList.remove('active'));
    const tab = taskbarApps.querySelector(`[data-window-id="${id}"]`);
    if (tab) tab.classList.add('active');
  }

  function openWindow(appName) {
    if (openWindows.has(appName)) {
      const existing = openWindows.get(appName);
      existing.classList.remove('minimized');
      focusWindow(existing);
      return;
    }
    const tpl = document.getElementById(`window-${appName}`);
    if (!tpl) return;
    const win = tpl.content.firstElementChild.cloneNode(true);
    const id = `w-${appName}-${Date.now()}`;
    win.dataset.windowId = id;
    desktop.appendChild(win);
    openWindows.set(appName, win);

    wireWindow(win, appName);
    addTaskbarApp(win, appName);
    focusWindow(win);
  }

  function closeWindow(win, appName) {
    win.remove();
    openWindows.delete(appName);
    const tab = taskbarApps.querySelector(`[data-window-id="${win.dataset.windowId}"]`);
    if (tab) tab.remove();
  }

  function wireWindow(win, appName) {
    const titleBar = win.querySelector('.title-bar');
    const titleText = win.querySelector('.title-text').textContent;

    win.addEventListener('mousedown', () => focusWindow(win));

    // drag
    let dragging = false, offsetX = 0, offsetY = 0;
    titleBar.addEventListener('mousedown', (e) => {
      if (e.target.closest('.ctrl-btn')) return;
      dragging = true;
      const rect = win.getBoundingClientRect();
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      document.body.style.cursor = 'move';
    });
    document.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const x = Math.max(0, e.clientX - offsetX);
      const y = Math.max(0, e.clientY - offsetY);
      win.style.left = x + 'px';
      win.style.top = y + 'px';
    });
    document.addEventListener('mouseup', () => {
      dragging = false;
      document.body.style.cursor = '';
    });

    // double-click title bar = maximize toggle
    titleBar.addEventListener('dblclick', (e) => {
      if (e.target.closest('.ctrl-btn')) return;
      toggleMaximize(win);
    });

    // controls
    win.querySelectorAll('.ctrl-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        if (action === 'close') closeWindow(win, appName);
        else if (action === 'minimize') {
          win.classList.add('minimized');
          const tab = taskbarApps.querySelector(`[data-window-id="${win.dataset.windowId}"]`);
          if (tab) tab.classList.remove('active');
        }
        else if (action === 'maximize') toggleMaximize(win);
      });
    });
  }

  function toggleMaximize(win) {
    if (win.dataset.maxed === '1') {
      Object.assign(win.style, JSON.parse(win.dataset.prevRect));
      win.dataset.maxed = '0';
    } else {
      win.dataset.prevRect = JSON.stringify({
        left: win.style.left, top: win.style.top,
        width: win.style.width, height: win.style.height
      });
      Object.assign(win.style, {
        left: '0px', top: '0px',
        width: '100vw', height: 'calc(100vh - 30px)'
      });
      win.dataset.maxed = '1';
    }
  }

  function addTaskbarApp(win, appName) {
    const id = win.dataset.windowId;
    const title = win.querySelector('.title-text').textContent;
    const btn = document.createElement('button');
    btn.className = 'taskbar-app';
    btn.dataset.windowId = id;
    btn.textContent = title;
    btn.addEventListener('click', () => {
      if (win.classList.contains('minimized') || !win.classList.contains('focused')) {
        win.classList.remove('minimized');
        focusWindow(win);
      } else {
        win.classList.add('minimized');
        btn.classList.remove('active');
      }
    });
    taskbarApps.appendChild(btn);
  }

  // wire desktop icons
  document.querySelectorAll('.desktop-icon').forEach(icon => {
    icon.addEventListener('dblclick', () => openWindow(icon.dataset.window));
    // also support single-click for touch / convenience
    let clickTimer = null;
    icon.addEventListener('click', () => {
      if (clickTimer) return;
      clickTimer = setTimeout(() => { clickTimer = null; }, 250);
    });
  });

  // start button (placeholder for now)
  document.getElementById('start-button').addEventListener('click', () => {
    openWindow('about');
  });

  // clock
  function tickClock() {
    const d = new Date();
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = ((h + 11) % 12) + 1;
    clockEl.textContent = `${h12}:${m} ${ampm}`;
  }
  tickClock();
  setInterval(tickClock, 15000);

  // open About on first load so the site doesn't feel empty
  openWindow('about');
})();
