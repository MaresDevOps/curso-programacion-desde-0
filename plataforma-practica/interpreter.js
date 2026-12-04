/**
 * Intérprete ligero de Pseudocódigo en Español (estilo PSeInt)
 * Soporta: INICIO/FIN, DEFINIR, LEER, ESCRIBIR/IMPRIMIR, asignaciones (<- y =),
 * SI/ENTONCES/SINO SI/SINO/FINSI, MIENTRAS/HACER/FINMIENTRAS,
 * PARA/HASTA/CON PASO/HACER/FINPARA, FUNCION/RETORNAR/FINFUNCION,
 * operadores aritméticos (+ - * / % MOD ^), relacionales y lógicos (Y O NO).
 */
(function (global) {
  'use strict';

  const MAX_STEPS = 5000;

  function stripComments(line) {
    let inStr = false;
    let quote = '';
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inStr) {
        if (ch === quote && line[i - 1] !== '\\') inStr = false;
      } else {
        if (ch === '"' || ch === "'") {
          inStr = true;
          quote = ch;
        } else if (ch === '/' && line[i + 1] === '/') {
          return line.slice(0, i);
        }
      }
    }
    return line;
  }

  function splitTopLevel(str, delimiter = ',') {
    const parts = [];
    let current = '';
    let depth = 0;
    let inStr = false;
    let quote = '';
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inStr) {
        current += ch;
        if (ch === quote && str[i - 1] !== '\\') inStr = false;
      } else if (ch === '"' || ch === "'") {
        inStr = true;
        quote = ch;
        current += ch;
      } else if (ch === '(') {
        depth++;
        current += ch;
      } else if (ch === ')') {
        depth--;
        current += ch;
      } else if (ch === delimiter && depth === 0) {
        parts.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim().length > 0) parts.push(current.trim());
    return parts;
  }

  function normalizeExpr(expr, isCondition) {
    // Protect string literals while replacing Spanish keywords/operators
    const strings = [];
    let safe = expr.replace(/(["'])(?:\\.|(?!\1).)*\1/g, (m) => {
      const idx = strings.length;
      strings.push(m);
      return `__STR_${idx}__`;
    });

    const W_PRE = '(?<![A-Za-z0-9_ÁÉÍÓÚÜáéíóúüÑñ])';
    const W_POST = '(?![A-Za-z0-9_ÁÉÍÓÚÜáéíóúüÑñ])';
    safe = safe
      .replace(/<>/g, '!=')
      .replace(/\^/g, '**')
      .replace(new RegExp(`${W_PRE}MOD${W_POST}`, 'gi'), '%')
      .replace(new RegExp(`${W_PRE}VERDADERO${W_POST}`, 'gi'), 'true')
      .replace(new RegExp(`${W_PRE}FALSO${W_POST}`, 'gi'), 'false')
      .replace(new RegExp(`${W_PRE}Y${W_POST}`, 'gi'), '&&')
      .replace(new RegExp(`${W_PRE}O${W_POST}`, 'gi'), '||')
      .replace(new RegExp(`${W_PRE}NO${W_POST}`, 'gi'), '!');

    if (isCondition) {
      // Allow single '=' as equality in conditions (avoiding <=, >=, !=, ==)
      safe = safe.replace(/(?<![<>!=])=(?!=)/g, '==');
    }

    safe = safe.replace(/__STR_(\d+)__/g, (_, i) => strings[Number(i)]);
    return safe;
  }

  function parseProgram(source) {
    const rawLines = source.replace(/\r\n/g, '\n').split('\n');
    const lines = [];
    for (let i = 0; i < rawLines.length; i++) {
      const cleaned = stripComments(rawLines[i]).trim();
      if (!cleaned) continue;
      lines.push({ num: i + 1, text: cleaned });
    }
    return lines;
  }

  const IDENT = '[A-Za-z_ÁÉÍÓÚÜáéíóúüÑñ][A-Za-z0-9_ÁÉÍÓÚÜáéíóúüÑñ]*';
  const FN_RE = new RegExp(`^FUNCION\\s+(${IDENT})\\s*\\(([^)]*)\\)\\s*$`, 'i');
  const FOR_RE = new RegExp(
    `^PARA\\s+(${IDENT})\\s*(?:<-|=)\\s*(.+?)\\s+HASTA\\s+(.+?)(?:\\s+CON\\s+PASO\\s+(.+?))?(?:\\s+HACER)?\\s*$`,
    'i'
  );
  const ASSIGN_RE = new RegExp(`^(${IDENT})\\s*(?:<-|=)\\s*(.+)$`);
  const CALL_RE = new RegExp(`^(${IDENT})\\s*\\((.*)\\)$`);

  function buildAST(lines) {
    let pos = 0;
    const functions = {};

    function parseBlock(stopKeywords) {
      const stmts = [];
      while (pos < lines.length) {
        const line = lines[pos];
        const upper = line.text.toUpperCase().replace(/\s+/g, ' ');

        if (stopKeywords.some((kw) => upper === kw || upper.startsWith(kw + ' '))) {
          break;
        }

        // Skip delimiters like INICIO / FIN / ALGORITMO / FINALGORITMO / PROCESO / FINPROCESO
        if (
          upper === 'INICIO' ||
          upper === 'FIN' ||
          upper.startsWith('ALGORITMO ') ||
          upper === 'ALGORITMO' ||
          upper === 'FINALGORITMO' ||
          upper === 'FIN ALGORITMO' ||
          upper === 'FIN_ALGORITMO' ||
          upper.startsWith('PROCESO ') ||
          upper === 'FINPROCESO' ||
          upper === 'FIN PROCESO' ||
          upper === 'FIN_PROCESO'
        ) {
          pos++;
          continue;
        }

        // FUNCION nombre(a, b)
        const fnMatch = line.text.match(FN_RE);
        if (fnMatch) {
          const name = fnMatch[1];
          const params = fnMatch[2].trim() ? fnMatch[2].split(',').map((s) => s.trim()) : [];
          pos++;
          const body = parseBlock(['FINFUNCION', 'FIN FUNCION', 'FIN_FUNCION']);
          if (pos >= lines.length) {
            throw new Error(`Línea ${line.num}: Falta cerrar la función "${name}" con FINFUNCION.`);
          }
          pos++; // consume FINFUNCION
          functions[name] = { name, params, body };
          continue;
        }

        // DEFINIR x, y COMO Tipo
        const defMatch = line.text.match(/^DEFINIR\s+(.+?)(?:\s+COMO\s+([A-Za-zÁÉÍÓÚáéíóúÑñ]+))?\s*$/i);
        if (defMatch) {
          const vars = defMatch[1].split(',').map((s) => s.trim()).filter(Boolean);
          const type = (defMatch[2] || '').toUpperCase();
          stmts.push({ type: 'DEFINE', vars, dataType: type, line: line.num });
          pos++;
          continue;
        }

        // LEER x, y
        const readMatch = line.text.match(/^LEER\s+(.+)$/i);
        if (readMatch) {
          const vars = readMatch[1].split(',').map((s) => s.trim()).filter(Boolean);
          stmts.push({ type: 'READ', vars, line: line.num });
          pos++;
          continue;
        }

        // ESCRIBIR / IMPRIMIR / MOSTRAR
        const writeMatch = line.text.match(/^(?:ESCRIBIR|IMPRIMIR|MOSTRAR)\s+(.+)$/i);
        if (writeMatch) {
          const args = splitTopLevel(writeMatch[1], ',');
          stmts.push({ type: 'WRITE', args, line: line.num });
          pos++;
          continue;
        }

        // RETORNAR / DEVOLVER
        const retMatch = line.text.match(/^(?:RETORNAR|DEVOLVER)\s*(.*)$/i);
        if (retMatch) {
          stmts.push({ type: 'RETURN', expr: retMatch[1].trim(), line: line.num });
          pos++;
          continue;
        }

        // SI <cond> [ENTONCES]
        const ifMatch = line.text.match(/^SI\s+(.+?)(?:\s+ENTONCES)?\s*$/i);
        if (ifMatch && !/^SI\s+NO\b/i.test(line.text)) {
          const branches = [];
          let elseBody = [];
          branches.push({ cond: ifMatch[1].trim(), body: null, line: line.num });
          pos++;
          branches[0].body = parseBlock(['SINO SI', 'SI NO SI', 'SINO', 'SI NO', 'FINSI', 'FIN SI', 'FIN_SI']);

          while (pos < lines.length) {
            const cur = lines[pos];
            const curUpper = cur.text.toUpperCase().replace(/\s+/g, ' ');
            const elifMatch = cur.text.match(/^(?:SINO|SI\s+NO)\s+SI\s+(.+?)(?:\s+ENTONCES)?\s*$/i);
            if (elifMatch) {
              pos++;
              const bBody = parseBlock(['SINO SI', 'SI NO SI', 'SINO', 'SI NO', 'FINSI', 'FIN SI', 'FIN_SI']);
              branches.push({ cond: elifMatch[1].trim(), body: bBody, line: cur.num });
            } else if (curUpper === 'SINO' || curUpper === 'SI NO') {
              pos++;
              elseBody = parseBlock(['FINSI', 'FIN SI', 'FIN_SI']);
            } else if (curUpper === 'FINSI' || curUpper === 'FIN SI' || curUpper === 'FIN_SI') {
              pos++;
              break;
            } else {
              throw new Error(`Línea ${line.num}: Falta cerrar el bloque SI con FINSI.`);
            }
          }
          stmts.push({ type: 'IF', branches, elseBody, line: line.num });
          continue;
        }

        // MIENTRAS <cond> [HACER]
        const whileMatch = line.text.match(/^MIENTRAS\s+(.+?)(?:\s+HACER)?\s*$/i);
        if (whileMatch) {
          pos++;
          const body = parseBlock(['FINMIENTRAS', 'FIN MIENTRAS', 'FIN_MIENTRAS']);
          if (pos >= lines.length) {
            throw new Error(`Línea ${line.num}: Falta cerrar el ciclo MIENTRAS con FINMIENTRAS.`);
          }
          pos++; // consume FINMIENTRAS
          stmts.push({ type: 'WHILE', cond: whileMatch[1].trim(), body, line: line.num });
          continue;
        }

        // PARA i <- 1 HASTA 10 [CON PASO 2] [HACER]
        const forMatch = line.text.match(FOR_RE);
        if (forMatch) {
          pos++;
          const body = parseBlock(['FINPARA', 'FIN PARA', 'FIN_PARA']);
          if (pos >= lines.length) {
            throw new Error(`Línea ${line.num}: Falta cerrar el ciclo PARA con FINPARA.`);
          }
          pos++; // consume FINPARA
          stmts.push({
            type: 'FOR',
            varName: forMatch[1],
            startExpr: forMatch[2].trim(),
            endExpr: forMatch[3].trim(),
            stepExpr: forMatch[4] ? forMatch[4].trim() : null,
            body,
            line: line.num,
          });
          continue;
        }

        // Assignment: x <- expr  OR  x = expr
        const assignMatch = line.text.match(ASSIGN_RE);
        if (assignMatch) {
          stmts.push({
            type: 'ASSIGN',
            varName: assignMatch[1],
            expr: assignMatch[2].trim(),
            line: line.num,
          });
          pos++;
          continue;
        }

        // Standalone function call
        const callMatch = line.text.match(CALL_RE);
        if (callMatch) {
          stmts.push({ type: 'EXPR', expr: line.text, line: line.num });
          pos++;
          continue;
        }

        throw new Error(`Línea ${line.num}: Instrucción no reconocida: "${line.text}"`);
      }
      return stmts;
    }

    const body = parseBlock([]);
    return { body, functions };
  }

  function parseInputValue(raw) {
    if (raw === undefined || raw === null) return '';
    const trimmed = String(raw).trim();
    if (trimmed === '') return '';
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
    if (trimmed.toUpperCase() === 'VERDADERO' || trimmed.toLowerCase() === 'true') return true;
    if (trimmed.toUpperCase() === 'FALSO' || trimmed.toLowerCase() === 'false') return false;
    return trimmed;
  }

  function runPseudocode(source, inputs = [], options = {}) {
    const lines = parseProgram(source);
    const ast = buildAST(lines);
    const output = [];
    const providedInputs = Array.isArray(inputs) ? inputs.slice() : [];
    const collectedInputs = [];
    let inputIdx = 0;
    let steps = 0;

    const builtins = {
      REDONDEAR: (x, d = 0) => {
        const f = Math.pow(10, d);
        return Math.round(Number(x) * f) / f;
      },
      RAIZ: (x) => Math.sqrt(Number(x)),
      ABS: (x) => Math.abs(Number(x)),
      LONGITUD: (s) => String(s).length,
      MAYUS: (s) => String(s).toUpperCase(),
      MINUS: (s) => String(s).toLowerCase(),
      ENTERO: (x) => parseInt(x, 10),
      TEXTO: (x) => String(x),
    };

    function createCallableFunctions(globalEnv) {
      const callables = { ...builtins };
      for (const fnName of Object.keys(ast.functions)) {
        const fnDef = ast.functions[fnName];
        callables[fnName] = (...args) => {
          const localEnv = Object.create(globalEnv);
          fnDef.params.forEach((p, idx) => {
            localEnv[p] = args[idx];
          });
          const res = execBlock(fnDef.body, localEnv);
          return res && res.returned ? res.value : undefined;
        };
      }
      return callables;
    }

    function evalExpr(expr, env, isCondition, lineNum) {
      const normalized = normalizeExpr(expr, isCondition);
      const callables = createCallableFunctions(env);
      const scopeKeys = [];
      const scopeVals = [];

      // Collect inherited + own keys from env
      const seen = new Set();
      let cur = env;
      while (cur && cur !== Object.prototype) {
        for (const k of Object.keys(cur)) {
          if (!seen.has(k)) {
            seen.add(k);
            scopeKeys.push(k);
            scopeVals.push(cur[k]);
          }
        }
        cur = Object.getPrototypeOf(cur);
      }
      for (const k of Object.keys(callables)) {
        if (!seen.has(k)) {
          seen.add(k);
          scopeKeys.push(k);
          scopeVals.push(callables[k]);
        }
      }

      try {
        const fn = new Function(...scopeKeys, `"use strict"; return (${normalized});`);
        return fn(...scopeVals);
      } catch (err) {
        throw new Error(`Línea ${lineNum}: Error al evaluar "${expr}" (${err.message})`);
      }
    }

    function formatValue(val) {
      if (val === true) return 'VERDADERO';
      if (val === false) return 'FALSO';
      if (val === undefined || val === null) return '';
      if (typeof val === 'number' && !Number.isInteger(val)) {
        return Number(val.toFixed(6)).toString();
      }
      return String(val);
    }

    function execBlock(stmts, env) {
      for (const stmt of stmts) {
        steps++;
        if (steps > MAX_STEPS) {
          throw new Error(
            'Posible ciclo infinito detectado (más de 5,000 pasos). Revisa la condición de tu ciclo MIENTRAS o PARA.'
          );
        }

        switch (stmt.type) {
          case 'DEFINE': {
            const defVal =
              stmt.dataType === 'TEXTO' || stmt.dataType === 'CADENA'
                ? ''
                : stmt.dataType === 'LOGICO' || stmt.dataType === 'BOOLEANO'
                ? false
                : 0;
            for (const v of stmt.vars) {
              if (!(v in env)) env[v] = defVal;
            }
            break;
          }
          case 'READ': {
            for (const v of stmt.vars) {
              let rawVal;
              if (inputIdx < providedInputs.length) {
                rawVal = providedInputs[inputIdx++];
              } else if (options.promptMissing && typeof global.prompt === 'function') {
                const entered = global.prompt(`Ingresa el valor para "${v}":`, '');
                if (entered === null) {
                  throw new Error(`Línea ${stmt.line}: Se canceló la entrada para "${v}".`);
                }
                rawVal = entered;
                collectedInputs.push(entered);
              } else {
                throw new Error(
                  `Línea ${stmt.line}: Se intentó LEER "${v}", pero faltan datos de entrada. Agrega un valor por línea en el cuadro "Entradas para LEER".`
                );
              }
              env[v] = parseInputValue(rawVal);
            }
            break;
          }
          case 'WRITE': {
            const rendered = stmt.args.map((a) => formatValue(evalExpr(a, env, false, stmt.line))).join('');
            output.push(rendered);
            break;
          }
          case 'ASSIGN': {
            env[stmt.varName] = evalExpr(stmt.expr, env, false, stmt.line);
            break;
          }
          case 'EXPR': {
            evalExpr(stmt.expr, env, false, stmt.line);
            break;
          }
          case 'RETURN': {
            const val = stmt.expr ? evalExpr(stmt.expr, env, false, stmt.line) : undefined;
            return { returned: true, value: val };
          }
          case 'IF': {
            let matched = false;
            for (const br of stmt.branches) {
              if (evalExpr(br.cond, env, true, br.line)) {
                matched = true;
                const r = execBlock(br.body, env);
                if (r && r.returned) return r;
                break;
              }
            }
            if (!matched && stmt.elseBody.length > 0) {
              const r = execBlock(stmt.elseBody, env);
              if (r && r.returned) return r;
            }
            break;
          }
          case 'WHILE': {
            while (evalExpr(stmt.cond, env, true, stmt.line)) {
              steps++;
              if (steps > MAX_STEPS) {
                throw new Error(
                  `Línea ${stmt.line}: Posible ciclo infinito en MIENTRAS. Asegúrate de modificar la variable de control.`
                );
              }
              const r = execBlock(stmt.body, env);
              if (r && r.returned) return r;
            }
            break;
          }
          case 'FOR': {
            const start = Number(evalExpr(stmt.startExpr, env, false, stmt.line));
            const end = Number(evalExpr(stmt.endExpr, env, false, stmt.line));
            const step = stmt.stepExpr ? Number(evalExpr(stmt.stepExpr, env, false, stmt.line)) : start <= end ? 1 : -1;
            if (step === 0) {
              throw new Error(`Línea ${stmt.line}: El paso del ciclo PARA no puede ser 0.`);
            }
            for (let v = start; step > 0 ? v <= end : v >= end; v += step) {
              env[stmt.varName] = v;
              steps++;
              if (steps > MAX_STEPS) {
                throw new Error(`Línea ${stmt.line}: Posible ciclo infinito en PARA.`);
              }
              const r = execBlock(stmt.body, env);
              if (r && r.returned) return r;
            }
            break;
          }
        }
      }
      return { returned: false };
    }

    const globalEnv = {};
    execBlock(ast.body, globalEnv);
    return { output, env: globalEnv, steps, collectedInputs };
  }

  global.PseudocodeEngine = { run: runPseudocode };
})(typeof window !== 'undefined' ? window : globalThis);
