/**
 * Editor interactivo de Diagramas de Flujo + Validador + Generador de Pseudocódigo
 */
(function (global) {
  'use strict';

  const NODE_W = 156;
  const NODE_H = 54;

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function nodeCenter(n) {
    return { cx: n.x + NODE_W / 2, cy: n.y + NODE_H / 2 };
  }

  function nodeShapeSvg(n, isSelected, isConnectFrom) {
    const stroke = isConnectFrom
      ? '#fbbf24'
      : isSelected
      ? '#ffffff'
      : n.type === 'start'
      ? '#34d399'
      : n.type === 'end'
      ? '#fb7185'
      : n.type === 'io'
      ? '#38bdf8'
      : n.type === 'decision'
      ? '#fbbf24'
      : '#818cf8';

    const fill =
      n.type === 'start'
        ? 'rgba(52,211,153,0.16)'
        : n.type === 'end'
        ? 'rgba(251,113,133,0.16)'
        : n.type === 'io'
        ? 'rgba(56,189,248,0.16)'
        : n.type === 'decision'
        ? 'rgba(251,191,36,0.16)'
        : 'rgba(129,140,248,0.16)';

    const sw = isSelected || isConnectFrom ? 2.8 : 1.8;
    const x = n.x;
    const y = n.y;
    const w = NODE_W;
    const h = NODE_H;

    let shape = '';
    if (n.type === 'start' || n.type === 'end') {
      shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
    } else if (n.type === 'io') {
      const skew = 16;
      const pts = `${x + skew},${y} ${x + w},${y} ${x + w - skew},${y + h} ${x},${y + h}`;
      shape = `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
    } else if (n.type === 'decision') {
      const dh = h + 14;
      const dy = y - 7;
      const pts = `${x + w / 2},${dy} ${x + w},${dy + dh / 2} ${x + w / 2},${dy + dh} ${x},${dy + dh / 2}`;
      shape = `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
    } else {
      shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`;
    }

    const label = escapeXml(n.label.length > 22 ? n.label.slice(0, 20) + '…' : n.label);
    return `
      <g class="fc-node" data-id="${escapeXml(n.id)}" style="cursor:grab;">
        ${shape}
        <text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" fill="#f8fafc" font-size="13" font-weight="700" font-family="JetBrains Mono, monospace" pointer-events="none">${label}</text>
      </g>
    `;
  }

  function edgeSvg(edge, nodesById, idx, interactive) {
    const a = nodesById[edge.from];
    const b = nodesById[edge.to];
    if (!a || !b) return '';
    const c1 = nodeCenter(a);
    const c2 = nodeCenter(b);

    // Compute trimmed start/end near node border
    const dx = c2.cx - c1.cx;
    const dy = c2.cy - c1.cy;
    const dist = Math.hypot(dx, dy) || 1;
    const padStart = Math.abs(dy) > Math.abs(dx) ? NODE_H / 2 + 4 : NODE_W / 2 + 4;
    const padEnd = Math.abs(dy) > Math.abs(dx) ? NODE_H / 2 + 8 : NODE_W / 2 + 8;

    const x1 = c1.cx + (dx / dist) * Math.min(padStart, dist / 2);
    const y1 = c1.cy + (dy / dist) * Math.min(padStart, dist / 2);
    const x2 = c2.cx - (dx / dist) * Math.min(padEnd, dist / 2);
    const y2 = c2.cy - (dy / dist) * Math.min(padEnd, dist / 2);

    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const color =
      edge.label === 'Sí' ? '#34d399' : edge.label === 'No' ? '#fb7185' : '#94a3b8';

    const labelEl = edge.label
      ? `<rect x="${mx - 16}" y="${my - 11}" width="32" height="20" rx="6" fill="#0b1020" stroke="${color}" stroke-width="1"/>
         <text x="${mx}" y="${my + 3}" text-anchor="middle" fill="${color}" font-size="11" font-weight="700" font-family="Inter, sans-serif">${escapeXml(edge.label)}</text>`
      : '';

    return `
      <g class="fc-edge" data-edge="${idx}" style="${interactive ? 'cursor:pointer;' : ''}">
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="14"/>
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2.2" marker-end="url(#fc-arrow)"/>
        ${labelEl}
      </g>
    `;
  }

  function renderSvgMarkup(nodes, edges, opts = {}) {
    const { selectedId = null, connectFrom = null, interactive = false, width = 720, height = 560 } = opts;
    const nodesById = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const edgesHtml = edges.map((e, idx) => edgeSvg(e, nodesById, idx, interactive)).join('');
    const nodesHtml = nodes
      .map((n) => nodeShapeSvg(n, n.id === selectedId, n.id === connectFrom))
      .join('');

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="${height}" style="background:#070b15; border-radius:12px; display:block;">
        <defs>
          <pattern id="fc-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.07)" stroke-width="1"/>
          </pattern>
          <marker id="fc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8"/>
          </marker>
        </defs>
        <rect width="100%" height="100%" fill="url(#fc-grid)"/>
        ${edgesHtml}
        ${nodesHtml}
      </svg>
    `;
  }

  function validateFlowchart(nodes, edges) {
    const errors = [];
    if (!nodes.length) {
      return { ok: false, errors: ['El diagrama está vacío. Agrega al menos INICIO, un proceso y FIN.'], summary: 'Diagrama vacío.' };
    }

    const starts = nodes.filter((n) => n.type === 'start');
    const ends = nodes.filter((n) => n.type === 'end');

    if (starts.length === 0) errors.push('Falta un nodo de INICIO (óvalo verde).');
    if (starts.length > 1) errors.push('Debe haber solo un nodo de INICIO.');
    if (ends.length === 0) errors.push('Falta al menos un nodo de FIN (óvalo rojo).');

    const outMap = {};
    const inMap = {};
    nodes.forEach((n) => {
      outMap[n.id] = [];
      inMap[n.id] = [];
    });
    edges.forEach((e) => {
      if (outMap[e.from] && inMap[e.to]) {
        outMap[e.from].push(e);
        inMap[e.to].push(e);
      }
    });

    for (const n of nodes) {
      if (!n.label || !n.label.trim()) {
        errors.push(`Un nodo de tipo "${n.type}" no tiene texto.`);
      }
      if (n.type === 'start' && outMap[n.id].length === 0) {
        errors.push('El nodo INICIO no tiene ninguna flecha de salida.');
      }
      if (n.type !== 'end' && n.type !== 'start' && outMap[n.id].length === 0) {
        errors.push(`El nodo "${n.label}" no conecta con ningún siguiente paso.`);
      }
      if (n.type === 'decision' && outMap[n.id].length < 2) {
        errors.push(`La decisión "${n.label}" debe tener al menos 2 salidas (Sí y No).`);
      }
    }

    // BFS reachability from start
    if (starts.length === 1) {
      const visited = new Set([starts[0].id]);
      const queue = [starts[0].id];
      while (queue.length) {
        const cur = queue.shift();
        for (const e of outMap[cur]) {
          if (!visited.has(e.to)) {
            visited.add(e.to);
            queue.push(e.to);
          }
        }
      }
      const unreachable = nodes.filter((n) => !visited.has(n.id));
      if (unreachable.length > 0) {
        errors.push(
          `Hay ${unreachable.length} nodo(s) desconectados desde INICIO: ${unreachable.map((n) => `"${n.label}"`).join(', ')}.`
        );
      }
      const reachesEnd = ends.some((e) => visited.has(e.id));
      if (ends.length > 0 && !reachesEnd) {
        errors.push('El flujo desde INICIO nunca llega al nodo FIN.');
      }
    }

    const ok = errors.length === 0;
    const summary = ok
      ? `Diagrama válido: contiene Inicio, Fin, ${nodes.length} nodos y flujo conectado correctamente.`
      : `Se encontraron ${errors.length} detalle(s) por corregir.`;

    return { ok, errors, summary };
  }

  function flowchartToPseudocode(nodes, edges) {
    const start = nodes.find((n) => n.type === 'start');
    if (!start) return '// Agrega un nodo de INICIO para generar pseudocódigo.';
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const out = {};
    nodes.forEach((n) => (out[n.id] = []));
    edges.forEach((e) => {
      if (out[e.from]) out[e.from].push(e);
    });

    const lines = ['INICIO'];
    const visited = new Set([start.id]);

    function walk(nodeId, indent) {
      const n = byId[nodeId];
      if (!n || n.type === 'end') return;
      if (visited.has(nodeId)) return;
      visited.add(nodeId);

      const pad = '  '.repeat(indent);
      if (n.type === 'decision') {
        const yesEdge = out[nodeId].find((e) => e.label === 'Sí') || out[nodeId][0];
        const noEdge = out[nodeId].find((e) => e.label === 'No') || out[nodeId][1];
        lines.push(`${pad}SI ${n.label} ENTONCES`);
        if (yesEdge) walk(yesEdge.to, indent + 1);
        if (noEdge) {
          lines.push(`${pad}SINO`);
          walk(noEdge.to, indent + 1);
        }
        lines.push(`${pad}FINSI`);
      } else {
        lines.push(`${pad}${n.label}`);
        const next = out[nodeId][0];
        if (next) walk(next.to, indent);
      }
    }

    const first = out[start.id][0];
    if (first) walk(first.to, 1);
    lines.push('FIN');
    return lines.join('\n');
  }

  const TEMPLATES = [
    {
      name: 'Mayor de edad (Decisión)',
      title: 'Verificar mayoría de edad',
      nodes: [
        { id: 'n1', type: 'start', label: 'INICIO', x: 280, y: 24 },
        { id: 'n2', type: 'io', label: 'LEER edad', x: 280, y: 112 },
        { id: 'n3', type: 'decision', label: 'edad >= 18', x: 280, y: 214 },
        { id: 'n4', type: 'io', label: 'ESCRIBIR "Mayor"', x: 75, y: 340 },
        { id: 'n5', type: 'io', label: 'ESCRIBIR "Menor"', x: 485, y: 340 },
        { id: 'n6', type: 'end', label: 'FIN', x: 280, y: 460 },
      ],
      edges: [
        { from: 'n1', to: 'n2', label: '' },
        { from: 'n2', to: 'n3', label: '' },
        { from: 'n3', to: 'n4', label: 'Sí' },
        { from: 'n3', to: 'n5', label: 'No' },
        { from: 'n4', to: 'n6', label: '' },
        { from: 'n5', to: 'n6', label: '' },
      ],
    },
    {
      name: 'Área de triángulo (Secuencial)',
      title: 'Área de un triángulo',
      nodes: [
        { id: 'n1', type: 'start', label: 'INICIO', x: 280, y: 24 },
        { id: 'n2', type: 'io', label: 'LEER base, altura', x: 280, y: 120 },
        { id: 'n3', type: 'process', label: 'area <- base*altura/2', x: 280, y: 220 },
        { id: 'n4', type: 'io', label: 'ESCRIBIR area', x: 280, y: 320 },
        { id: 'n5', type: 'end', label: 'FIN', x: 280, y: 420 },
      ],
      edges: [
        { from: 'n1', to: 'n2', label: '' },
        { from: 'n2', to: 'n3', label: '' },
        { from: 'n3', to: 'n4', label: '' },
        { from: 'n4', to: 'n5', label: '' },
      ],
    },
    {
      name: 'Lienzo en blanco',
      title: 'Nuevo diagrama',
      nodes: [
        { id: 'n1', type: 'start', label: 'INICIO', x: 280, y: 30 },
        { id: 'n2', type: 'end', label: 'FIN', x: 280, y: 440 },
      ],
      edges: [],
    },
  ];

  global.FlowchartKit = {
    NODE_W,
    NODE_H,
    TEMPLATES,
    renderSvgMarkup,
    validateFlowchart,
    flowchartToPseudocode,
  };
})(window);
