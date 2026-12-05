// memoryQuery — a stand-in for a real SQL engine, just big enough for the
// showcase. It runs the subset of SQL the components generate (see
// src/sqlgen.ts) plus simple hand-written queries over an in-memory array,
// exposed as the view `data`:
//
//   SELECT <items> FROM data [WHERE ...] [GROUP BY ... | GROUP BY GROUPING SETS (...)]
//          [ORDER BY ...] [LIMIT n]
//
// items: *, columns ("quoted" or bare), numbers, 'strings', TRY_CAST(x AS T),
// ROUND(x, n), COUNT(*), COUNT(DISTINCT x), SUM/AVG/MIN/MAX/MEDIAN/ANY_VALUE(x),
// GROUPING(x). WHERE: AND-ed comparisons, IS [NOT] NULL, [NOT] IN, LIKE.
//
// A real host runs DuckDB (server-side, or DuckDB-WASM in the browser) — this
// file exists so the showcase needs no database. Do not copy it into an app.

import type { QueryResult } from '../../src';

type Row = Record<string, unknown>;

type Node =
    | { k: 'star' }
    | { k: 'col'; name: string }
    | { k: 'lit'; value: unknown }
    | { k: 'cast'; arg: Node; numeric: boolean }
    | { k: 'round'; arg: Node; digits: number }
    | { k: 'agg'; fn: string; arg?: Node }
    | { k: 'grouping'; key: string };

const AGGS = new Set(['sum', 'avg', 'min', 'max', 'median', 'any_value']);

// splitTop splits on `sep` outside parentheses and quotes.
function splitTop(s: string, sep = ','): string[] {
    const out: string[] = [];
    let depth = 0, quote = '', cur = '';
    for (const ch of s) {
        if (quote) {
            cur += ch;
            if (ch === quote) quote = '';
            continue;
        }
        if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '(') depth++;
        else if (ch === ')') depth--;
        if (ch === sep && depth === 0) {
            out.push(cur.trim());
            cur = '';
            continue;
        }
        cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
}

// colKey normalizes a column reference ("a" or a) so GROUP BY matches SELECT.
const colKey = (s: string): string => {
    const t = s.trim();
    const q = /^"((?:[^"]|"")*)"$/.exec(t);
    return q ? q[1].replace(/""/g, '"') : t;
};

function parseExpr(src: string): Node {
    const s = src.trim();
    let m: RegExpExecArray | null;
    if (s === '*') return { k: 'star' };
    if (/^count\(\s*\*\s*\)$/i.test(s)) return { k: 'agg', fn: 'count' };
    if ((m = /^count\(\s*distinct\s+([\s\S]+)\)$/i.exec(s))) return { k: 'agg', fn: 'distinct', arg: parseExpr(m[1]) };
    if ((m = /^count\(([\s\S]+)\)$/i.exec(s))) return { k: 'agg', fn: 'countval', arg: parseExpr(m[1]) };
    if ((m = /^(\w+)\(([\s\S]+)\)$/i.exec(s)) && AGGS.has(m[1].toLowerCase())) return { k: 'agg', fn: m[1].toLowerCase(), arg: parseExpr(m[2]) };
    if ((m = /^grouping\(([\s\S]+)\)$/i.exec(s))) return { k: 'grouping', key: colKey(m[1]) };
    if ((m = /^try_cast\(([\s\S]+?)\s+as\s+([a-z]+)(?:\(\s*\d+\s*(?:,\s*\d+\s*)?\))?\)$/i.exec(s))) {
        return { k: 'cast', arg: parseExpr(m[1]), numeric: !/^(varchar|text|string)$/i.test(m[2]) };
    }
    if ((m = /^round\(([\s\S]+),\s*(\d+)\s*\)$/i.exec(s))) return { k: 'round', arg: parseExpr(m[1]), digits: Number(m[2]) };
    if (/^-?\d+(\.\d+)?$/.test(s)) return { k: 'lit', value: Number(s) };
    if ((m = /^'((?:[^']|'')*)'$/.exec(s))) return { k: 'lit', value: m[1].replace(/''/g, "'") };
    if (/^"(?:[^"]|"")*"$/.test(s) || /^[a-z_]\w*$/i.test(s)) return { k: 'col', name: colKey(s) };
    throw new Error(`memoryQuery: unsupported expression: ${s}`);
}

const hasAgg = (n: Node): boolean =>
    n.k === 'agg' || n.k === 'grouping' || ((n.k === 'cast' || n.k === 'round') && hasAgg(n.arg));

const toNum = (v: unknown): number | null => {
    if (v == null || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
};

// evalRow evaluates a non-aggregate expression on one row. `absent` holds the
// columns a GROUPING SETS row rolled up (they read as NULL).
function evalRow(n: Node, row: Row, absent?: Set<string>): unknown {
    switch (n.k) {
        case 'col': return absent?.has(n.name) ? null : row[n.name] ?? null;
        case 'lit': return n.value;
        case 'cast': {
            const v = evalRow(n.arg, row, absent);
            return n.numeric ? toNum(v) : v == null ? null : String(v);
        }
        case 'round': {
            const v = toNum(evalRow(n.arg, row, absent));
            return v == null ? null : Math.round(v * 10 ** n.digits) / 10 ** n.digits;
        }
        default: throw new Error('memoryQuery: aggregate used outside an aggregate query');
    }
}

function evalGroup(n: Node, rows: Row[], set: Set<string>): unknown {
    if (n.k === 'grouping') return set.has(n.key) ? 0 : 1;
    if (n.k === 'round') {
        const v = toNum(evalGroup(n.arg, rows, set));
        return v == null ? null : Math.round(v * 10 ** n.digits) / 10 ** n.digits;
    }
    if (n.k !== 'agg') {
        // A plain column in a grouped query: the group's value, or NULL when
        // this grouping set rolled the column up.
        const absent = new Set<string>();
        if (n.k === 'col' && !set.has(n.name)) absent.add(n.name);
        return rows.length ? evalRow(n, rows[0], absent) : null;
    }
    if (n.fn === 'count') return rows.length;
    const vals = rows.map((r) => evalRow(n.arg!, r)).filter((v) => v != null);
    if (n.fn === 'countval') return vals.length;
    if (n.fn === 'distinct') return new Set(vals.map(String)).size;
    if (n.fn === 'any_value') return vals[0] ?? null;
    const nums = vals.map(toNum).filter((v): v is number => v != null);
    if (!nums.length) return null;
    // Six decimals, like the DECIMAL(18,6) the generated SQL casts to.
    const d6 = (x: number) => Math.round(x * 1e6) / 1e6;
    switch (n.fn) {
        case 'sum': return d6(nums.reduce((a, b) => a + b, 0));
        case 'avg': return d6(nums.reduce((a, b) => a + b, 0) / nums.length);
        case 'min': return Math.min(...nums);
        case 'max': return Math.max(...nums);
        case 'median': {
            const s = [...nums].sort((a, b) => a - b);
            const mid = Math.floor(s.length / 2);
            return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
        }
        default: return null;
    }
}

function compileWhere(src: string | undefined): (row: Row) => boolean {
    if (!src) return () => true;
    const conds = src.split(/\s+and\s+/i).map((c): ((row: Row) => boolean) => {
        let m: RegExpExecArray | null;
        if ((m = /^([\s\S]+?)\s+is\s+(not\s+)?null$/i.exec(c.trim()))) {
            const e = parseExpr(m[1]);
            const not = !!m[2];
            return (r) => (evalRow(e, r) == null) !== not;
        }
        if ((m = /^([\s\S]+?)\s+(not\s+)?in\s*\(([\s\S]*)\)$/i.exec(c.trim()))) {
            const e = parseExpr(m[1]);
            const items = splitTop(m[3]).map((x) => String(evalRow(parseExpr(x), {})));
            const not = !!m[2];
            return (r) => items.includes(String(evalRow(e, r))) !== not;
        }
        if ((m = /^([\s\S]+?)\s+like\s+([\s\S]+)$/i.exec(c.trim()))) {
            const e = parseExpr(m[1]);
            const pat = String(evalRow(parseExpr(m[2]), {})).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
            const re = new RegExp(`^${pat}$`);
            return (r) => re.test(String(evalRow(e, r) ?? ''));
        }
        if ((m = /^([\s\S]+?)\s*(<=|>=|!=|<>|=|<|>)\s*([\s\S]+)$/.exec(c.trim()))) {
            const a = parseExpr(m[1]);
            const b = parseExpr(m[3]);
            const op = m[2];
            return (r) => {
                const x = evalRow(a, r), y = evalRow(b, r);
                if (x == null || y == null) return false;
                const nx = toNum(x), ny = toNum(y);
                const [l, rr] = nx != null && ny != null ? [nx, ny] : [String(x), String(y)];
                switch (op) {
                    case '=': return l === rr;
                    case '!=': case '<>': return l !== rr;
                    case '<': return l < rr;
                    case '<=': return l <= rr;
                    case '>': return l > rr;
                    default: return l >= rr;
                }
            };
        }
        throw new Error(`memoryQuery: unsupported condition: ${c}`);
    });
    return (row) => conds.every((f) => f(row));
}

function compare(a: unknown, b: unknown): number {
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    const na = toNum(a), nb = toNum(b);
    if (na != null && nb != null) return na - nb;
    return String(a).localeCompare(String(b));
}

export function runMemoryQuery(sql: string, data: Row[]): QueryResult {
    const text = sql.trim().replace(/;\s*$/, '');
    const head = /^select\s+([\s\S]+?)\s+from\s+data\b([\s\S]*)$/i.exec(text);
    if (!head) throw new Error('memoryQuery: expected SELECT ... FROM data');
    const tail = /^\s*(?:where\s+([\s\S]+?))?\s*(?:group\s+by\s+([\s\S]+?))?\s*(?:order\s+by\s+([\s\S]+?))?\s*(?:limit\s+(\d+))?\s*$/i.exec(head[2]);
    if (!tail) throw new Error('memoryQuery: unsupported clause after FROM data');
    const [, whereSrc, groupSrc, orderSrc, limitSrc] = tail;

    const items = splitTop(head[1]).map((raw) => {
        const m = /^([\s\S]+?)\s+as\s+("?)(\w+)\2$/i.exec(raw);
        const exprSrc = m ? m[1] : raw;
        const node = parseExpr(exprSrc);
        return { src: exprSrc, node, alias: m ? m[3] : node.k === 'col' ? node.name : exprSrc };
    });

    const rows = data.filter(compileWhere(whereSrc));
    const aggregate = !!groupSrc || items.some((i) => hasAgg(i.node));
    let out: Row[] = [];
    let columns: string[];

    if (!aggregate) {
        columns = items.flatMap((i) => (i.node.k === 'star' ? Object.keys(data[0] ?? {}) : [i.alias]));
        out = rows.map((r) => {
            const o: Row = {};
            for (const i of items) {
                if (i.node.k === 'star') Object.assign(o, r);
                else o[i.alias] = evalRow(i.node, r);
            }
            return o;
        });
    } else {
        columns = items.map((i) => i.alias);
        // Resolve GROUP BY into one or more sets of column keys (ordinals point
        // at SELECT items). GROUPING SETS gives several; a plain list gives one.
        const resolve = (ref: string): string => {
            const t = ref.trim();
            if (/^\d+$/.test(t)) {
                const item = items[Number(t) - 1];
                if (!item) throw new Error(`memoryQuery: GROUP BY ${t} is out of range`);
                return item.node.k === 'col' ? item.node.name : item.src;
            }
            return colKey(t);
        };
        let sets: string[][];
        const gs = groupSrc && /^grouping\s+sets\s*\(([\s\S]*)\)$/i.exec(groupSrc.trim());
        if (gs) {
            sets = splitTop(gs[1]).map((g) => splitTop(g.replace(/^\(|\)$/g, '')).map(resolve));
        } else {
            sets = [groupSrc ? splitTop(groupSrc).map(resolve) : []];
        }
        const keyNode = new Map(items.map((i) => [i.node.k === 'col' ? i.node.name : i.src, i.node]));
        for (const set of sets) {
            const groups = new Map<string, Row[]>();
            for (const r of rows) {
                const key = JSON.stringify(set.map((k) => evalRow(keyNode.get(k) ?? parseExpr(k), r)));
                const g = groups.get(key);
                if (g) g.push(r);
                else groups.set(key, [r]);
            }
            if (!set.length && !groups.size) groups.set('[]', []);
            const present = new Set(set);
            for (const g of groups.values()) {
                const o: Row = {};
                for (const i of items) {
                    o[i.alias] = present.has(i.src) && i.node.k !== 'col' ? evalRow(i.node, g[0]) : evalGroup(i.node, g, present);
                }
                out.push(o);
            }
        }
    }

    if (orderSrc) {
        const keys = splitTop(orderSrc).map((part) => {
            const m = /^([\s\S]+?)(?:\s+(asc|desc))?$/i.exec(part.trim())!;
            const ref = m[1].trim();
            const col = /^\d+$/.test(ref) ? columns[Number(ref) - 1] : colKey(ref);
            return { col, dir: m[2]?.toLowerCase() === 'desc' ? -1 : 1 };
        });
        out.sort((a, b) => {
            for (const k of keys) {
                const c = compare(a[k.col], b[k.col]);
                if (c) return c * k.dir;
            }
            return 0;
        });
    }
    if (limitSrc) out = out.slice(0, Number(limitSrc));
    return { columns, rows: out };
}

/** A runQuery(sql, stateId) for DashboardProvider, over an in-memory array. */
export function memoryRunQuery(data: Row[], delayMs = 40) {
    return (sql: string): Promise<QueryResult> =>
        new Promise((resolve, reject) => {
            setTimeout(() => {
                try {
                    resolve(runMemoryQuery(sql, data));
                } catch (err) {
                    reject(err);
                }
            }, delayMs);
        });
}
