/* ============================================================
   בלשי הבעיות — לוגיקת המשחק
   ============================================================ */

/* ---------- הגדרת המשימה והרמזים ---------- */
/* קואורדינטות hotspot באחוזים מהמפה (x%, y%) — מתאימות לתמונה הנוכחית */
const MISSION = {
  title: 'הסבתא והקניות',
  character: 'אישה מבוגרת עם עגלת קניות',
  steps: [
    {
      title: 'רמז 1: יציאה מהבית',
      clue: 'חפשו אישה מבוגרת שיוצאת מבניין מגורים בצד ימין של המפה. שימו לב לעגלת הקניות שלה.',
      questions: [
        'מה היא לוקחת איתה?',
        'איך היא נראית — נינוחה? ממהרת? עייפה?',
        'לאן אתם חושבים שהיא הולכת?'
      ],
      hotspot: { x: 67.49, y: 18.58 } // ליד הכניסה לבניין המגורים בצד ימין
    },
    {
      title: 'רמז 2: בחנות',
      clue: 'נסו למצוא אותה שוב ליד אזור החנויות / Grocery Market. שימו לב מה היא לוקחת איתה החוצה.',
      questions: [
        'כמה מוצרים היא קונה?',
        'איך היא נושאת אותם?',
        'האם יש מישהו שעוזר לה?'
      ],
      hotspot: { x: 37.83, y: 51.32 } // ליד הכניסה לחנות המכולת
    },
    {
      title: 'רמז 3: הדרך הופכת קשה',
      clue: 'חפשו איפה הדרך שלה הופכת לקשה יותר — מדרגות, מדרכה, מעבר חציה או תחנת אוטובוס.',
      questions: [
        'מה המכשול שעומד בדרכה?',
        'איך נראית שפת המדרכה / המדרגות?',
        'האם הסביבה ידידותית לאדם עם עגלה?'
      ],
      hotspot: { x: 24.82, y: 60.38 } // ליד מעבר החציה והרכב באמצע
    },
    {
      title: 'רמז 4: רגע הקושי האמיתי',
      clue: 'הבעיה היא לא רק "קניות". נסו לחשוב מה קשה לה באמת: משקל? מרחק? נגישות? זמן? תלות באחרים?',
      questions: [
        'איך היא נראית עכשיו לעומת בהתחלה?',
        'מה הקושי המרכזי שלה?',
        'מי עוד בעיר יכול להיתקל באותה בעיה?'
      ],
      hotspot: { x: 56.17, y: 87.26 } // הסבתא עם השקיות הכבדות למטה במרכז
    }
  ],
  problemSummary:
    'אנשים מבוגרים שמבצעים קניות לבד מתקשים לסחוב מוצרים כבדים, להתמודד עם מדרכות ומדרגות, ולהחזיר את הקניות הביתה בצורה נוחה ובטוחה.'
};

/* ---------- ברירות מחדל לקואורדינטות (לאיפוס) ---------- */
const DEFAULT_HOTSPOTS = MISSION.steps.map(s => ({ ...s.hotspot }));

/* ---------- טעינת מיקומים שמורים מ-localStorage ---------- */
(function loadSavedHotspots() {
  try {
    const saved = JSON.parse(localStorage.getItem('mm_hotspots') || 'null');
    if (Array.isArray(saved) && saved.length === MISSION.steps.length) {
      saved.forEach((h, i) => {
        if (h && typeof h.x === 'number' && typeof h.y === 'number') {
          MISSION.steps[i].hotspot = { x: h.x, y: h.y };
        }
      });
    }
  } catch {}
})();

/* ---------- מצב ---------- */
const state = {
  currentStep: 0,
  notes: [],
  foundSteps: new Set(),
  editMode: false
};

/* ---------- ניווט בין מסכים ---------- */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

/* ---------- רינדור קלף משימה ---------- */
function renderCard() {
  const cardArea = document.getElementById('card-area');
  const step = MISSION.steps[state.currentStep];
  const isLast = state.currentStep === MISSION.steps.length - 1;
  const found = state.foundSteps.has(state.currentStep);
  const notesText = (state.notes[state.currentStep] || '').trim();
  const hasNotes = notesText.length >= 3;
  const canProceed = found && hasNotes;

  document.getElementById('step-num').textContent = state.currentStep + 1;
  document.getElementById('step-total').textContent = MISSION.steps.length;

  cardArea.innerHTML = `
    <div class="mission-card">
      <div class="card-head">
        <div class="step-label">משימה: ${MISSION.title}</div>
        <h2>${step.title}</h2>
      </div>
      <div class="card-body">
        <div class="clue-box">${step.clue}</div>

        <div class="flow-hint">
          <strong>איך עוברים לקלף הבא?</strong>
          <ol>
            <li>מצאו את הדמות במפה והקליקו עליה 👆</li>
            <li>ענו על שאלות החקירה למטה ✍️</li>
            <li>לחצו "${isLast ? 'נסחו את הבעיה' : 'המשך לרמז הבא'}" ➜</li>
          </ol>
        </div>

        <div class="status-line ${found ? 'found' : 'pending'}">
          <span class="icon">${found ? '✅' : '⏳'}</span>
          <span>${found ? 'מצאתם את הדמות! עכשיו ענו על השאלות.' : 'עוד לא לחצתם על הדמות במפה.'}</span>
        </div>

        <div class="questions">
          <h4>שאלות חקירה:</h4>
          <ul>
            ${step.questions.map(q => `<li>${q}</li>`).join('')}
          </ul>
        </div>
        <div class="notes-area">
          <textarea
            id="notes-${state.currentStep}"
            placeholder="כתבו כאן מה ראיתם / חשבתם..."
          >${state.notes[state.currentStep] || ''}</textarea>
        </div>
      </div>
      <div class="card-foot">
        <button class="btn-hint" id="btn-hint-help" ${found ? 'style="display:none"' : ''}>צריך עוד עזרה</button>
        <button class="btn-found" id="btn-proceed" ${canProceed ? '' : 'disabled'}>
          ${isLast ? 'נסחו את הבעיה ➜' : 'המשך לרמז הבא ➜'}
        </button>
      </div>
    </div>
  `;

  // שמירת תשובות + עדכון כפתור ההמשך לפי כמות הטקסט
  const notesEl = document.getElementById(`notes-${state.currentStep}`);
  if (notesEl) {
    notesEl.addEventListener('input', e => {
      state.notes[state.currentStep] = e.target.value;
      const proceedBtn = document.getElementById('btn-proceed');
      if (proceedBtn) {
        proceedBtn.disabled = !(state.foundSteps.has(state.currentStep) && e.target.value.trim().length >= 3);
      }
    });
  }

  const hintBtn = document.getElementById('btn-hint-help');
  if (hintBtn) {
    hintBtn.addEventListener('click', () => {
      flashHotspot();
      hintBtn.textContent = 'הרמז על המפה ✓';
      hintBtn.disabled = true;
    });
  }

  const proceedBtn = document.getElementById('btn-proceed');
  if (proceedBtn) {
    proceedBtn.addEventListener('click', () => {
      if (isLast) goToSummary(); else goNextStep();
    });
  }

  renderHotspots();
}

/* ---------- רינדור hotspots על המפה ---------- */
function renderHotspots() {
  const layer = document.getElementById('hotspot-layer');
  layer.innerHTML = '';

  MISSION.steps.forEach((step, i) => {
    const el = document.createElement('div');
    el.className = 'hotspot';
    el.dataset.index = i;
    el.dataset.label = `#${i + 1}`;
    if (state.foundSteps.has(i)) el.classList.add('found');
    el.style.left = step.hotspot.x + '%';
    el.style.top = step.hotspot.y + '%';

    el.addEventListener('click', e => {
      if (state.editMode) return; // במצב עריכה לחיצה לא סופרת
      if (i === state.currentStep && !state.foundSteps.has(i)) {
        markFound();
      }
    });

    // גרירה במצב עריכה
    el.addEventListener('mousedown', e => {
      if (!state.editMode) return;
      e.stopPropagation();
      e.preventDefault();
      startHotspotDrag(i, el, e);
    });

    layer.appendChild(el);
  });
}

/* ---------- הבזק על המפה כעזרה ---------- */
function flashHotspot() {
  const layer = document.getElementById('hotspot-layer');
  const hotspot = layer.children[state.currentStep];
  if (!hotspot) return;
  hotspot.classList.add('hint-active');

  // המרכוז על הנקודה
  centerOnHotspot(MISSION.steps[state.currentStep].hotspot);

  setTimeout(() => hotspot.classList.remove('hint-active'), 6000);
}

/* ---------- סימון שמצאנו ---------- */
function markFound() {
  state.foundSteps.add(state.currentStep);
  renderCard();
  // פוקוס לטקסט כדי לעודד תשובה
  setTimeout(() => {
    const ta = document.getElementById(`notes-${state.currentStep}`);
    if (ta) ta.focus();
  }, 50);
}

function goNextStep() {
  if (state.currentStep < MISSION.steps.length - 1) {
    state.currentStep++;
    renderCard();
  }
}

function goToSummary() {
  document.getElementById('findings-text').textContent = MISSION.problemSummary;
  showScreen('screen-summary');
}

/* ============================================================
   מערכת זום וגרירה למפה
   ============================================================ */
const mapView = {
  scale: 1,
  minScale: 0.3,
  maxScale: 4,
  x: 0,
  y: 0,
  dragging: false,
  startX: 0,
  startY: 0,
  startMapX: 0,
  startMapY: 0,
};

const viewport = () => document.getElementById('map-viewport');
const canvas = () => document.getElementById('map-canvas');
const mapImage = () => document.getElementById('map-image');

function applyTransform() {
  canvas().style.transform =
    `translate(${mapView.x}px, ${mapView.y}px) scale(${mapView.scale})`;
}

function fitMapToViewport() {
  const img = mapImage();
  const vp = viewport();
  if (!img.naturalWidth) return;
  const scaleX = vp.clientWidth / img.naturalWidth;
  const scaleY = vp.clientHeight / img.naturalHeight;
  mapView.scale = Math.min(scaleX, scaleY) * 0.95;
  mapView.minScale = mapView.scale * 0.8;
  mapView.x = (vp.clientWidth - img.naturalWidth * mapView.scale) / 2;
  mapView.y = (vp.clientHeight - img.naturalHeight * mapView.scale) / 2;
  applyTransform();
}

function zoomAt(factor, cx, cy) {
  const newScale = Math.max(mapView.minScale, Math.min(mapView.maxScale, mapView.scale * factor));
  const k = newScale / mapView.scale;
  // השאר את הנקודה (cx,cy) במקום במהלך הזום
  mapView.x = cx - (cx - mapView.x) * k;
  mapView.y = cy - (cy - mapView.y) * k;
  mapView.scale = newScale;
  applyTransform();
}

function centerOnHotspot(pct) {
  const img = mapImage();
  const vp = viewport();
  if (!img.naturalWidth) return;
  // מרכז את הנקודה בויאופורט בזום נוח
  const targetScale = Math.max(mapView.scale, 1.2);
  const px = (pct.x / 100) * img.naturalWidth * targetScale;
  const py = (pct.y / 100) * img.naturalHeight * targetScale;
  mapView.scale = targetScale;
  mapView.x = vp.clientWidth / 2 - px;
  mapView.y = vp.clientHeight / 2 - py;
  applyTransform();
}

function setupMapInteractions() {
  const vp = viewport();

  // גרירה
  vp.addEventListener('mousedown', e => {
    if (e.target.classList.contains('hotspot')) return;
    mapView.dragging = true;
    mapView.startX = e.clientX;
    mapView.startY = e.clientY;
    mapView.startMapX = mapView.x;
    mapView.startMapY = mapView.y;
    vp.classList.add('dragging');
  });

  window.addEventListener('mousemove', e => {
    if (!mapView.dragging) return;
    mapView.x = mapView.startMapX + (e.clientX - mapView.startX);
    mapView.y = mapView.startMapY + (e.clientY - mapView.startY);
    applyTransform();
  });

  window.addEventListener('mouseup', () => {
    mapView.dragging = false;
    vp.classList.remove('dragging');
  });

  // זום עם הגלגלת
  vp.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = vp.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    zoomAt(factor, cx, cy);
  }, { passive: false });

  // מגע — גרירה בסיסית
  vp.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.target.classList.contains('hotspot')) return;
    mapView.dragging = true;
    mapView.startX = t.clientX;
    mapView.startY = t.clientY;
    mapView.startMapX = mapView.x;
    mapView.startMapY = mapView.y;
  });
  vp.addEventListener('touchmove', e => {
    if (!mapView.dragging || e.touches.length !== 1) return;
    const t = e.touches[0];
    mapView.x = mapView.startMapX + (t.clientX - mapView.startX);
    mapView.y = mapView.startMapY + (t.clientY - mapView.startY);
    applyTransform();
    e.preventDefault();
  }, { passive: false });
  vp.addEventListener('touchend', () => { mapView.dragging = false; });

  // כפתורי זום
  document.getElementById('btn-zoom-in').addEventListener('click', () => {
    const r = vp.getBoundingClientRect();
    zoomAt(1.25, r.width / 2, r.height / 2);
  });
  document.getElementById('btn-zoom-out').addEventListener('click', () => {
    const r = vp.getBoundingClientRect();
    zoomAt(1 / 1.25, r.width / 2, r.height / 2);
  });
  document.getElementById('btn-zoom-reset').addEventListener('click', fitMapToViewport);
}

/* ============================================================
   מצב עריכה — גרירת hotspots וייצוא קוד
   ============================================================ */
function toggleEditMode(force) {
  state.editMode = typeof force === 'boolean' ? force : !state.editMode;
  document.body.classList.toggle('edit-mode', state.editMode);
  document.getElementById('editor-panel').classList.toggle('hidden', !state.editMode);
  document.getElementById('btn-edit-mode').classList.toggle('active', state.editMode);
  refreshEditorPanel();
}

function refreshEditorPanel() {
  const list = document.getElementById('editor-list');
  list.innerHTML = MISSION.steps.map((s, i) => `
    <div class="editor-item">
      <span class="name">#${i + 1} — ${s.title.replace(/^רמז \d+: /, '')}</span>
      <span class="coords">x: ${s.hotspot.x.toFixed(1)}%, y: ${s.hotspot.y.toFixed(1)}%</span>
    </div>
  `).join('');

  const code = MISSION.steps
    .map((s, i) => `  // שלב ${i + 1}: ${s.title}\n  { x: ${s.hotspot.x.toFixed(2)}, y: ${s.hotspot.y.toFixed(2)} }`)
    .join(',\n');
  document.getElementById('editor-output').value =
    `// מיקומי hotspots — הדביקו לתוך MISSION.steps ב-game.js\n[\n${code}\n]`;
}

function startHotspotDrag(index, el, downEvt) {
  el.classList.add('dragging-hotspot');
  const vp = viewport();
  const img = mapImage();

  function pctFromClient(clientX, clientY) {
    const r = vp.getBoundingClientRect();
    const vx = clientX - r.left;
    const vy = clientY - r.top;
    // המרה לקואורדינטות בתוך הקנבס (לפני סקייל)
    const mx = (vx - mapView.x) / mapView.scale;
    const my = (vy - mapView.y) / mapView.scale;
    const xPct = Math.max(0, Math.min(100, (mx / img.naturalWidth) * 100));
    const yPct = Math.max(0, Math.min(100, (my / img.naturalHeight) * 100));
    return { x: xPct, y: yPct };
  }

  function onMove(e) {
    const { x, y } = pctFromClient(e.clientX, e.clientY);
    MISSION.steps[index].hotspot = { x, y };
    el.style.left = x + '%';
    el.style.top = y + '%';
    refreshEditorPanel();
  }

  function onUp() {
    el.classList.remove('dragging-hotspot');
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    saveHotspots();
  }

  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
}

function saveHotspots() {
  try {
    localStorage.setItem(
      'mm_hotspots',
      JSON.stringify(MISSION.steps.map(s => s.hotspot))
    );
  } catch {}

  // ניסיון לשמור גם ל-game.js דרך השרת המקומי
  pushHotspotsToServer();
}

let _saveTimer = null;
function pushHotspotsToServer() {
  // דחיית קצב כדי לא להציף קריאות תוך כדי גרירה
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    const payload = { hotspots: MISSION.steps.map(s => ({ x: s.hotspot.x, y: s.hotspot.y })) };
    setEditorStatus('שומר ל-game.js…', 'pending');
    fetch('/api/hotspots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(r => r.json())
      .then(data => {
        if (data.ok) setEditorStatus(`נשמר ל-game.js ✓ (${data.updated} נקודות)`, 'ok');
        else setEditorStatus(`שגיאה: ${data.error}`, 'error');
      })
      .catch(() => setEditorStatus('שרת לא זמין — נשמר רק מקומית', 'warn'));
  }, 250);
}

function setEditorStatus(text, kind) {
  const el = document.getElementById('editor-status');
  if (!el) return;
  el.textContent = text;
  el.className = 'editor-status ' + (kind || '');
}

function resetHotspots() {
  MISSION.steps.forEach((s, i) => {
    s.hotspot = { ...DEFAULT_HOTSPOTS[i] };
  });
  localStorage.removeItem('mm_hotspots');
  renderHotspots();
  refreshEditorPanel();
}

function copyHotspotsCode() {
  const out = document.getElementById('editor-output');
  out.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {}
  if (!copied && navigator.clipboard) {
    navigator.clipboard.writeText(out.value).then(() => showEditorToast()).catch(() => {});
  } else {
    showEditorToast();
  }
}

function showEditorToast() {
  const t = document.getElementById('editor-toast');
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 2200);
}

function setupEditor() {
  document.getElementById('btn-edit-mode').addEventListener('click', () => toggleEditMode());
  document.getElementById('btn-close-editor').addEventListener('click', () => toggleEditMode(false));
  document.getElementById('btn-copy-code').addEventListener('click', copyHotspotsCode);
  document.getElementById('btn-reset-positions').addEventListener('click', () => {
    if (confirm('להחזיר את כל ה-hotspots למיקום ברירת המחדל?')) resetHotspots();
  });
}

/* ============================================================
   טופס סיכום יזמי
   ============================================================ */
function setupSummaryForm() {
  const form = document.getElementById('venture-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    renderFinalCard(data);
  });

  document.getElementById('btn-edit-summary').addEventListener('click', () => {
    document.getElementById('final-card').classList.add('hidden');
    document.querySelector('.venture-form').scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('btn-new-mission').addEventListener('click', resetGame);
}

function renderFinalCard(data) {
  const audience = data.audience?.trim() || 'אנשים מבוגרים';
  const problem = data.problem?.trim() || 'קושי לסחוב קניות הביתה';
  const when = data.when?.trim() || 'אחרי קניות בחנות השכונתית';

  document.getElementById('final-sentence').innerHTML =
    `גילינו ש־<strong>${escapeHtml(audience)}</strong> מתקשים ב־<strong>${escapeHtml(problem)}</strong> ` +
    `כאשר <strong>${escapeHtml(when)}</strong>.<br/>` +
    `<span class="final-note">זו בעיה אמיתית — וזיהיתם אותה בעצמכם 🎯</span>`;

  const grid = document.getElementById('final-grid');
  const fields = [
    ['קהל יעד', data.audience],
    ['הבעיה', data.problem],
    ['מתי', data.when],
    ['למה זה חשוב', data.why],
    ['פתרונות קיימים', data.existing]
  ];
  grid.innerHTML = fields
    .filter(([_, v]) => v && v.trim())
    .map(([k, v]) => `<div class="item"><div class="k">${k}</div><div class="v">${escapeHtml(v)}</div></div>`)
    .join('');

  document.getElementById('final-card').classList.remove('hidden');
  document.getElementById('final-card').scrollIntoView({ behavior: 'smooth' });
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ============================================================
   איפוס משחק
   ============================================================ */
function resetGame() {
  state.currentStep = 0;
  state.notes = [];
  state.foundSteps = new Set();
  document.getElementById('venture-form').reset();
  document.getElementById('final-card').classList.add('hidden');
  showScreen('screen-intro');
}

/* ============================================================
   אתחול
   ============================================================ */
function init() {
  document.getElementById('btn-start').addEventListener('click', () => {
    showScreen('screen-game');
    requestAnimationFrame(() => {
      fitMapToViewport();
      renderCard();
    });
  });

  document.getElementById('btn-restart').addEventListener('click', resetGame);

  setupMapInteractions();
  setupSummaryForm();
  setupEditor();

  // התאמה לשינוי גודל
  window.addEventListener('resize', () => {
    if (document.getElementById('screen-game').classList.contains('active')) {
      // לא לאפס מיקום ידני, רק לוודא שהמפה לא נחתכת לגמרי
      applyTransform();
    }
  });

  // טעינת תמונת המפה
  mapImage().addEventListener('load', fitMapToViewport);
  // אם התמונה כבר נטענה (cache)
  if (mapImage().complete && mapImage().naturalWidth > 0) {
    fitMapToViewport();
  }
}

document.addEventListener('DOMContentLoaded', init);
