// SketchBoard - 产品创意草图白板
// 使用 rough.js 实现手绘风格

(function () {
  'use strict';

  // ========== 状态管理 ==========
  const state = {
    tool: 'select',
    strokeColor: '#1e1e1e',
    fillColor: 'transparent',
    strokeWidth: 2,
    elements: [],
    selectedElement: null,
    undoStack: [],
    redoStack: [],
    // 画布变换
    panX: 0,
    panY: 0,
    zoom: 1,
    // 交互状态
    isDrawing: false,
    isPanning: false,
    dragStart: null,
    currentPoints: [],
  };

  // ========== 初始化 ==========
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const rc = rough.canvas(canvas);
  const textInput = document.getElementById('textInput');
  const toast = document.getElementById('toast');

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    render();
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // ========== 工具生成唯一ID ==========
  let idCounter = 0;
  function genId() {
    return 'el_' + (++idCounter) + '_' + Date.now();
  }

  // ========== 坐标转换 ==========
  function screenToWorld(sx, sy) {
    return {
      x: (sx - state.panX) / state.zoom,
      y: (sy - state.panY) / state.zoom,
    };
  }

  function worldToScreen(wx, wy) {
    return {
      x: wx * state.zoom + state.panX,
      y: wy * state.zoom + state.panY,
    };
  }

  // ========== 渲染引擎 ==========
  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // 绘制网格（随缩放变化）
    drawGrid();
    ctx.save();
    ctx.translate(state.panX, state.panY);
    ctx.scale(state.zoom, state.zoom);

    // 绘制所有元素
    for (const el of state.elements) {
      drawElement(el, el === state.selectedElement);
    }

    ctx.restore();
  }

  function drawGrid() {
    const gridSize = 20 * state.zoom;
    const offsetX = state.panX % gridSize;
    const offsetY = state.panY % gridSize;

    ctx.fillStyle = '#ddd';
    for (let x = offsetX; x < canvas.width; x += gridSize) {
      for (let y = offsetY; y < canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.arc(x, y, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawElement(el, selected) {
    const options = {
      stroke: el.strokeColor,
      strokeWidth: el.strokeWidth,
      fill: el.fillColor !== 'transparent' ? el.fillColor : undefined,
      fillStyle: el.fillColor !== 'transparent' ? 'hachure' : undefined,
      roughness: 1.2,
      bowing: 1.5,
    };

    switch (el.type) {
      case 'pen':
        drawPenStroke(el, options);
        break;
      case 'line':
        rc.line(el.x1, el.y1, el.x2, el.y2, options);
        break;
      case 'arrow':
        drawArrow(el, options);
        break;
      case 'rectangle':
        rc.rectangle(el.x, el.y, el.width, el.height, options);
        break;
      case 'ellipse':
        rc.ellipse(
          el.x + el.width / 2,
          el.y + el.height / 2,
          Math.abs(el.width),
          Math.abs(el.height),
          options
        );
        break;
      case 'diamond':
        drawDiamond(el, options);
        break;
      case 'text':
        drawText(el);
        break;
      case 'sticky':
        drawSticky(el);
        break;
    }

    // 选中高亮
    if (selected) {
      drawSelectionBox(el);
    }
  }

  function drawPenStroke(el, options) {
    if (!el.points || el.points.length < 2) return;
    const pts = el.points;
    ctx.beginPath();
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = el.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = (pts[i][0] + pts[i + 1][0]) / 2;
      const yc = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
    }
    if (pts.length > 1) {
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    }
    ctx.stroke();
  }

  function drawArrow(el, options) {
    rc.line(el.x1, el.y1, el.x2, el.y2, options);
    // 箭头
    const angle = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
    const headLen = 16;
    const a1 = angle - Math.PI / 6;
    const a2 = angle + Math.PI / 6;
    rc.line(
      el.x2,
      el.y2,
      el.x2 - headLen * Math.cos(a1),
      el.y2 - headLen * Math.sin(a1),
      options
    );
    rc.line(
      el.x2,
      el.y2,
      el.x2 - headLen * Math.cos(a2),
      el.y2 - headLen * Math.sin(a2),
      options
    );
  }

  function drawDiamond(el, options) {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const hw = el.width / 2;
    const hh = el.height / 2;
    rc.polygon(
      [
        [cx, cy - hh],
        [cx + hw, cy],
        [cx, cy + hh],
        [cx - hw, cy],
      ],
      options
    );
  }

  function drawText(el) {
    ctx.font = `${el.fontSize || 18}px "Segoe UI", sans-serif`;
    ctx.fillStyle = el.strokeColor;
    ctx.textBaseline = 'top';
    const lines = (el.text || '').split('\n');
    const lineHeight = (el.fontSize || 18) * 1.4;
    lines.forEach((line, i) => {
      ctx.fillText(line, el.x, el.y + i * lineHeight);
    });
  }

  function drawSticky(el) {
    // 便签背景
    const colors = ['#fff9db', '#d3f9d8', '#dbe4ff', '#ffe3e3', '#f3d9fa'];
    const bgColor = el.stickyColor || colors[0];
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.1)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    roundRect(ctx, el.x, el.y, el.width || 200, el.height || 150, 4);
    ctx.fill();
    ctx.restore();

    // 便签文字
    ctx.font = '15px "Segoe UI", sans-serif';
    ctx.fillStyle = '#333';
    ctx.textBaseline = 'top';
    wrapText(ctx, el.text || '', el.x + 12, el.y + 12, (el.width || 200) - 24, 20);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const lines = text.split('\n');
    let dy = 0;
    for (const line of lines) {
      const words = line.split('');
      let currentLine = '';
      for (const char of words) {
        const testLine = currentLine + char;
        if (ctx.measureText(testLine).width > maxWidth && currentLine) {
          ctx.fillText(currentLine, x, y + dy);
          currentLine = char;
          dy += lineHeight;
        } else {
          currentLine = testLine;
        }
      }
      ctx.fillText(currentLine, x, y + dy);
      dy += lineHeight;
    }
  }

  function drawSelectionBox(el) {
    const bounds = getElementBounds(el);
    if (!bounds) return;
    const pad = 6;
    ctx.strokeStyle = '#1971c2';
    ctx.lineWidth = 1.5 / state.zoom;
    ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
    ctx.strokeRect(
      bounds.x - pad,
      bounds.y - pad,
      bounds.width + pad * 2,
      bounds.height + pad * 2
    );
    ctx.setLineDash([]);

    // 控制点
    const corners = [
      [bounds.x - pad, bounds.y - pad],
      [bounds.x + bounds.width + pad, bounds.y - pad],
      [bounds.x - pad, bounds.y + bounds.height + pad],
      [bounds.x + bounds.width + pad, bounds.y + bounds.height + pad],
    ];
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#1971c2';
    ctx.lineWidth = 1.5 / state.zoom;
    for (const [cx, cy] of corners) {
      const r = 4 / state.zoom;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // ========== 元素边界计算 ==========
  function getElementBounds(el) {
    switch (el.type) {
      case 'pen': {
        if (!el.points || el.points.length === 0) return null;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const [px, py] of el.points) {
          minX = Math.min(minX, px);
          minY = Math.min(minY, py);
          maxX = Math.max(maxX, px);
          maxY = Math.max(maxY, py);
        }
        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
      }
      case 'line':
      case 'arrow':
        return {
          x: Math.min(el.x1, el.x2),
          y: Math.min(el.y1, el.y2),
          width: Math.abs(el.x2 - el.x1),
          height: Math.abs(el.y2 - el.y1),
        };
      case 'rectangle':
      case 'ellipse':
      case 'diamond':
      case 'sticky':
        return {
          x: el.x,
          y: el.y,
          width: el.width || 200,
          height: el.height || 150,
        };
      case 'text': {
        ctx.font = `${el.fontSize || 18}px "Segoe UI", sans-serif`;
        const lines = (el.text || '').split('\n');
        let maxW = 0;
        for (const line of lines) {
          maxW = Math.max(maxW, ctx.measureText(line).width);
        }
        return {
          x: el.x,
          y: el.y,
          width: maxW,
          height: lines.length * (el.fontSize || 18) * 1.4,
        };
      }
      default:
        return null;
    }
  }

  // ========== 碰撞检测 ==========
  function hitTest(wx, wy) {
    // 从上到下（后绘制的在上面）
    for (let i = state.elements.length - 1; i >= 0; i--) {
      const el = state.elements[i];
      const bounds = getElementBounds(el);
      if (!bounds) continue;
      const pad = 8;
      if (
        wx >= bounds.x - pad &&
        wx <= bounds.x + bounds.width + pad &&
        wy >= bounds.y - pad &&
        wy <= bounds.y + bounds.height + pad
      ) {
        return el;
      }
    }
    return null;
  }

  // ========== 撤销/重做 ==========
  function pushUndo() {
    state.undoStack.push(JSON.parse(JSON.stringify(state.elements)));
    state.redoStack = [];
    if (state.undoStack.length > 50) state.undoStack.shift();
  }

  function undo() {
    if (state.undoStack.length === 0) return;
    state.redoStack.push(JSON.parse(JSON.stringify(state.elements)));
    state.elements = state.undoStack.pop();
    state.selectedElement = null;
    render();
  }

  function redo() {
    if (state.redoStack.length === 0) return;
    state.undoStack.push(JSON.parse(JSON.stringify(state.elements)));
    state.elements = state.redoStack.pop();
    state.selectedElement = null;
    render();
  }

  // ========== 鼠标/触摸事件 ==========
  let startX, startY;
  let moveOffsetX, moveOffsetY;

  canvas.addEventListener('mousedown', onPointerDown);
  canvas.addEventListener('mousemove', onPointerMove);
  canvas.addEventListener('mouseup', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  // 触摸支持
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    onPointerDown({ clientX: t.clientX, clientY: t.clientY, button: 0 });
  });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    onPointerMove({ clientX: t.clientX, clientY: t.clientY });
  });
  canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    onPointerUp({});
  });

  function onPointerDown(e) {
    const sx = e.clientX;
    const sy = e.clientY;
    const world = screenToWorld(sx, sy);
    startX = world.x;
    startY = world.y;

    // 中键或空格平移
    if (e.button === 1 || state.tool === 'hand') {
      state.isPanning = true;
      state.dragStart = { x: sx - state.panX, y: sy - state.panY };
      document.body.classList.add('panning');
      return;
    }

    if (state.tool === 'select') {
      const hit = hitTest(world.x, world.y);
      state.selectedElement = hit;
      if (hit) {
        moveOffsetX = world.x - (hit.x || hit.x1 || 0);
        moveOffsetY = world.y - (hit.y || hit.y1 || 0);
        state.isDrawing = true; // 用于拖拽
      }
      render();
      return;
    }

    state.isDrawing = true;
    pushUndo();

    if (state.tool === 'pen') {
      const newEl = {
        id: genId(),
        type: 'pen',
        points: [[world.x, world.y]],
        strokeColor: state.strokeColor,
        fillColor: state.fillColor,
        strokeWidth: state.strokeWidth,
      };
      state.elements.push(newEl);
    } else if (state.tool === 'text') {
      showTextInput(sx, sy, world.x, world.y);
      state.isDrawing = false;
      return;
    } else if (state.tool === 'sticky') {
      const stickyColors = ['#fff9db', '#d3f9d8', '#dbe4ff', '#ffe3e3', '#f3d9fa'];
      const newEl = {
        id: genId(),
        type: 'sticky',
        x: world.x,
        y: world.y,
        width: 200,
        height: 150,
        text: '',
        stickyColor: stickyColors[Math.floor(Math.random() * stickyColors.length)],
        strokeColor: state.strokeColor,
        strokeWidth: state.strokeWidth,
      };
      state.elements.push(newEl);
      state.isDrawing = false;
      render();
      // 立即进入编辑
      showTextInput(sx, sy, world.x + 12, world.y + 12, newEl);
      return;
    } else if (['line', 'arrow'].includes(state.tool)) {
      const newEl = {
        id: genId(),
        type: state.tool,
        x1: world.x,
        y1: world.y,
        x2: world.x,
        y2: world.y,
        strokeColor: state.strokeColor,
        fillColor: state.fillColor,
        strokeWidth: state.strokeWidth,
      };
      state.elements.push(newEl);
    } else if (['rectangle', 'ellipse', 'diamond'].includes(state.tool)) {
      const newEl = {
        id: genId(),
        type: state.tool,
        x: world.x,
        y: world.y,
        width: 0,
        height: 0,
        strokeColor: state.strokeColor,
        fillColor: state.fillColor,
        strokeWidth: state.strokeWidth,
      };
      state.elements.push(newEl);
    }
  }

  function onPointerMove(e) {
    const sx = e.clientX;
    const sy = e.clientY;

    if (state.isPanning) {
      state.panX = sx - state.dragStart.x;
      state.panY = sy - state.dragStart.y;
      render();
      return;
    }

    if (!state.isDrawing) return;

    const world = screenToWorld(sx, sy);
    const el = state.elements[state.elements.length - 1];

    if (state.tool === 'select' && state.selectedElement) {
      // 拖拽移动
      const sel = state.selectedElement;
      const dx = world.x - moveOffsetX;
      const dy = world.y - moveOffsetY;
      if (sel.type === 'pen') {
        const origBounds = getElementBounds(sel);
        if (origBounds) {
          const ox = dx - origBounds.x;
          const oy = dy - origBounds.y;
          for (const pt of sel.points) {
            pt[0] += ox;
            pt[1] += oy;
          }
          moveOffsetX = world.x - dx;
          moveOffsetY = world.y - dy;
        }
      } else if (sel.type === 'line' || sel.type === 'arrow') {
        const prevX1 = sel.x1;
        const prevY1 = sel.y1;
        sel.x1 = dx;
        sel.y1 = dy;
        sel.x2 += sel.x1 - prevX1;
        sel.y2 += sel.y1 - prevY1;
      } else {
        sel.x = dx;
        sel.y = dy;
      }
      render();
      return;
    }

    if (!el) return;

    if (state.tool === 'pen') {
      el.points.push([world.x, world.y]);
    } else if (['line', 'arrow'].includes(state.tool)) {
      el.x2 = world.x;
      el.y2 = world.y;
    } else if (['rectangle', 'ellipse', 'diamond'].includes(state.tool)) {
      el.width = world.x - startX;
      el.height = world.y - startY;
      // Shift 保持正方形/圆形
      if (e.shiftKey) {
        const size = Math.max(Math.abs(el.width), Math.abs(el.height));
        el.width = el.width >= 0 ? size : -size;
        el.height = el.height >= 0 ? size : -size;
      }
    }

    render();
  }

  function onPointerUp() {
    if (state.isPanning) {
      state.isPanning = false;
      document.body.classList.remove('panning');
      return;
    }

    if (state.isDrawing && state.tool === 'select' && state.selectedElement) {
      // 移动结束
    }

    state.isDrawing = false;
    autoSave();
  }

  // ========== 缩放 ==========
  function onWheel(e) {
    e.preventDefault();
    const delta = -e.deltaY * 0.001;
    const newZoom = Math.min(5, Math.max(0.1, state.zoom * (1 + delta)));
    const mx = e.clientX;
    const my = e.clientY;
    // 以鼠标为中心缩放
    state.panX = mx - (mx - state.panX) * (newZoom / state.zoom);
    state.panY = my - (my - state.panY) * (newZoom / state.zoom);
    state.zoom = newZoom;
    updateZoomDisplay();
    render();
  }

  function updateZoomDisplay() {
    document.getElementById('zoomLevel').textContent =
      Math.round(state.zoom * 100) + '%';
  }

  // ========== 文字输入 ==========
  function showTextInput(sx, sy, wx, wy, stickyEl) {
    textInput.style.display = 'block';
    textInput.style.left = sx + 'px';
    textInput.style.top = sy + 'px';
    textInput.style.fontSize = '18px';
    textInput.value = stickyEl ? stickyEl.text || '' : '';
    textInput.focus();

    textInput.onblur = function () {
      const text = textInput.value.trim();
      if (text) {
        if (stickyEl) {
          pushUndo();
          stickyEl.text = text;
        } else {
          pushUndo();
          state.elements.push({
            id: genId(),
            type: 'text',
            x: wx,
            y: wy,
            text: text,
            fontSize: 18,
            strokeColor: state.strokeColor,
          });
        }
        render();
        autoSave();
      }
      textInput.style.display = 'none';
      textInput.value = '';
      textInput.onblur = null;
    };

    textInput.onkeydown = function (e) {
      if (e.key === 'Escape') {
        textInput.style.display = 'none';
        textInput.value = '';
        textInput.onblur = null;
      }
    };
  }

  // ========== 工具栏交互 ==========
  // 工具切换
  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.tool = btn.dataset.tool;
      state.selectedElement = null;
      // 更新光标
      document.body.className = '';
      if (state.tool === 'select') document.body.classList.add('tool-select');
      else if (state.tool === 'hand') document.body.classList.add('tool-hand');
      else if (state.tool === 'text') document.body.classList.add('tool-text');
      render();
    });
  });

  // 颜色选择
  document.querySelectorAll('.color-swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.color-swatch').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.strokeColor = btn.dataset.color;
      // 更新选中元素的颜色
      if (state.selectedElement) {
        pushUndo();
        state.selectedElement.strokeColor = state.strokeColor;
        render();
      }
    });
  });

  // 填充选择
  document.querySelectorAll('.fill-swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.fill-swatch').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.fillColor = btn.dataset.fill;
      if (state.selectedElement) {
        pushUndo();
        state.selectedElement.fillColor = state.fillColor;
        render();
      }
    });
  });

  // 线宽选择
  document.querySelectorAll('.stroke-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.stroke-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.strokeWidth = parseInt(btn.dataset.width);
      if (state.selectedElement) {
        pushUndo();
        state.selectedElement.strokeWidth = state.strokeWidth;
        render();
      }
    });
  });

  // 撤销/重做
  document.getElementById('undoBtn').addEventListener('click', undo);
  document.getElementById('redoBtn').addEventListener('click', redo);

  // 清空画布
  document.getElementById('clearBtn').addEventListener('click', () => {
    if (state.elements.length === 0) return;
    if (!confirm('确定要清空画布吗？')) return;
    pushUndo();
    state.elements = [];
    state.selectedElement = null;
    render();
    autoSave();
    showToast('画布已清空');
  });

  // 导出PNG
  document.getElementById('exportBtn').addEventListener('click', exportPNG);

  // 保存
  document.getElementById('saveBtn').addEventListener('click', () => {
    saveToLocalStorage();
    showToast('已保存到本地');
  });

  // 缩放控制
  document.getElementById('zoomIn').addEventListener('click', () => {
    setZoom(state.zoom * 1.2);
  });
  document.getElementById('zoomOut').addEventListener('click', () => {
    setZoom(state.zoom / 1.2);
  });
  document.getElementById('zoomReset').addEventListener('click', () => {
    state.panX = 0;
    state.panY = 0;
    setZoom(1);
  });

  function setZoom(z) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const newZoom = Math.min(5, Math.max(0.1, z));
    state.panX = cx - (cx - state.panX) * (newZoom / state.zoom);
    state.panY = cy - (cy - state.panY) * (newZoom / state.zoom);
    state.zoom = newZoom;
    updateZoomDisplay();
    render();
  }

  // ========== 键盘快捷键 ==========
  document.addEventListener('keydown', (e) => {
    // 如果文字输入框可见，不处理快捷键
    if (textInput.style.display !== 'none') return;

    const key = e.key.toLowerCase();

    // Ctrl 组合键
    if (e.ctrlKey || e.metaKey) {
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        redo();
      } else if (key === 's') {
        e.preventDefault();
        saveToLocalStorage();
        showToast('已保存到本地');
      }
      return;
    }

    // 删除选中元素
    if ((key === 'delete' || key === 'backspace') && state.selectedElement) {
      e.preventDefault();
      pushUndo();
      state.elements = state.elements.filter((el) => el !== state.selectedElement);
      state.selectedElement = null;
      render();
      autoSave();
      return;
    }

    // 工具快捷键
    const toolMap = {
      v: 'select',
      p: 'pen',
      l: 'line',
      a: 'arrow',
      r: 'rectangle',
      o: 'ellipse',
      d: 'diamond',
      t: 'text',
      s: 'sticky',
      h: 'hand',
    };

    if (toolMap[key]) {
      const btn = document.querySelector(`.tool-btn[data-tool="${toolMap[key]}"]`);
      if (btn) btn.click();
    }
  });

  // 空格键平移
  let spaceDown = false;
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !spaceDown && textInput.style.display === 'none') {
      e.preventDefault();
      spaceDown = true;
      document.body.classList.add('tool-hand');
      state._prevTool = state.tool;
      state.tool = 'hand';
    }
  });
  document.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && spaceDown) {
      spaceDown = false;
      state.tool = state._prevTool || 'select';
      document.body.classList.remove('tool-hand');
      document.body.classList.remove('panning');
    }
  });

  // ========== 导出PNG ==========
  function exportPNG() {
    // 计算所有元素的边界
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const el of state.elements) {
      const bounds = getElementBounds(el);
      if (!bounds) continue;
      minX = Math.min(minX, bounds.x);
      minY = Math.min(minY, bounds.y);
      maxX = Math.max(maxX, bounds.x + bounds.width);
      maxY = Math.max(maxY, bounds.y + bounds.height);
    }

    if (state.elements.length === 0) {
      showToast('画布为空，无法导出');
      return;
    }

    const padding = 40;
    const w = maxX - minX + padding * 2;
    const h = maxY - minY + padding * 2;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = w;
    exportCanvas.height = h;
    const exportCtx = exportCanvas.getContext('2d');
    const exportRc = rough.canvas(exportCanvas);

    // 白色背景
    exportCtx.fillStyle = '#fff';
    exportCtx.fillRect(0, 0, w, h);

    exportCtx.translate(-minX + padding, -minY + padding);

    // 重绘所有元素
    for (const el of state.elements) {
      const options = {
        stroke: el.strokeColor,
        strokeWidth: el.strokeWidth,
        fill: el.fillColor !== 'transparent' ? el.fillColor : undefined,
        fillStyle: el.fillColor !== 'transparent' ? 'hachure' : undefined,
        roughness: 1.2,
        bowing: 1.5,
      };

      switch (el.type) {
        case 'pen':
          if (el.points && el.points.length >= 2) {
            exportCtx.beginPath();
            exportCtx.strokeStyle = el.strokeColor;
            exportCtx.lineWidth = el.strokeWidth;
            exportCtx.lineCap = 'round';
            exportCtx.lineJoin = 'round';
            const pts = el.points;
            exportCtx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length - 1; i++) {
              const xc = (pts[i][0] + pts[i + 1][0]) / 2;
              const yc = (pts[i][1] + pts[i + 1][1]) / 2;
              exportCtx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
            }
            exportCtx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
            exportCtx.stroke();
          }
          break;
        case 'line':
          exportRc.line(el.x1, el.y1, el.x2, el.y2, options);
          break;
        case 'arrow': {
          exportRc.line(el.x1, el.y1, el.x2, el.y2, options);
          const angle = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
          const headLen = 16;
          exportRc.line(el.x2, el.y2, el.x2 - headLen * Math.cos(angle - Math.PI / 6), el.y2 - headLen * Math.sin(angle - Math.PI / 6), options);
          exportRc.line(el.x2, el.y2, el.x2 - headLen * Math.cos(angle + Math.PI / 6), el.y2 - headLen * Math.sin(angle + Math.PI / 6), options);
          break;
        }
        case 'rectangle':
          exportRc.rectangle(el.x, el.y, el.width, el.height, options);
          break;
        case 'ellipse':
          exportRc.ellipse(el.x + el.width / 2, el.y + el.height / 2, Math.abs(el.width), Math.abs(el.height), options);
          break;
        case 'diamond': {
          const cx = el.x + el.width / 2;
          const cy = el.y + el.height / 2;
          exportRc.polygon([[cx, cy - el.height / 2], [cx + el.width / 2, cy], [cx, cy + el.height / 2], [cx - el.width / 2, cy]], options);
          break;
        }
        case 'text':
          exportCtx.font = `${el.fontSize || 18}px "Segoe UI", sans-serif`;
          exportCtx.fillStyle = el.strokeColor;
          exportCtx.textBaseline = 'top';
          (el.text || '').split('\n').forEach((line, i) => {
            exportCtx.fillText(line, el.x, el.y + i * (el.fontSize || 18) * 1.4);
          });
          break;
        case 'sticky':
          exportCtx.save();
          exportCtx.fillStyle = el.stickyColor || '#fff9db';
          exportCtx.beginPath();
          roundRect(exportCtx, el.x, el.y, el.width || 200, el.height || 150, 4);
          exportCtx.fill();
          exportCtx.restore();
          exportCtx.font = '15px "Segoe UI", sans-serif';
          exportCtx.fillStyle = '#333';
          exportCtx.textBaseline = 'top';
          wrapText(exportCtx, el.text || '', el.x + 12, el.y + 12, (el.width || 200) - 24, 20);
          break;
      }
    }

    // 下载
    const link = document.createElement('a');
    link.download = 'sketchboard-' + new Date().toISOString().slice(0, 10) + '.png';
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    showToast('已导出为 PNG');
  }

  // ========== 本地存储 ==========
  function saveToLocalStorage() {
    const data = {
      elements: state.elements,
      panX: state.panX,
      panY: state.panY,
      zoom: state.zoom,
    };
    localStorage.setItem('sketchboard_data', JSON.stringify(data));
  }

  function loadFromLocalStorage() {
    const raw = localStorage.getItem('sketchboard_data');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      if (data.elements) state.elements = data.elements;
      if (data.panX !== undefined) state.panX = data.panX;
      if (data.panY !== undefined) state.panY = data.panY;
      if (data.zoom !== undefined) {
        state.zoom = data.zoom;
        updateZoomDisplay();
      }
      render();
    } catch (e) {
      console.error('加载数据失败:', e);
    }
  }

  let autoSaveTimer;
  function autoSave() {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      saveToLocalStorage();
    }, 1000);
  }

  // ========== 提示框 ==========
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
  }

  // ========== 初始加载 ==========
  loadFromLocalStorage();
  showToast('欢迎使用 SketchBoard！按 H 平移，滚轮缩放');
})();
