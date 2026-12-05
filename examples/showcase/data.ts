// Sample data for the showcase: ~1,300 fictional orders over 25 weeks. It is
// generated from a fixed seed, so every run (and every screenshot) draws the
// same numbers. Nothing here is real.

export interface Order {
    [key: string]: unknown;
    order_id: string;
    order_date: string; // YYYY-MM-DD
    week: string; // YYYY-MM-DD, the Monday the order's week starts on
    region: string;
    channel: string;
    category: string;
    units: number;
    discount: number;
    revenue: number;
    rating: number;
    ship_days: number;
}

// mulberry32: a tiny seeded PRNG, so the sample is stable.
function mulberry32(seed: number) {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const rnd = mulberry32(20260105);

function pick<T>(items: readonly T[], weights: readonly number[]): T {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rnd() * total;
    for (let i = 0; i < items.length; i++) {
        r -= weights[i];
        if (r <= 0) return items[i];
    }
    return items[items.length - 1];
}

export const REGIONS = ['North America', 'Europe', 'Asia Pacific', 'Latin America'] as const;
export const CHANNELS = ['Web', 'Mobile', 'Partner', 'Retail'] as const;
export const CATEGORIES = ['Software', 'Hardware', 'Services', 'Support'] as const;

const PRICE: Record<string, number> = { Software: 120, Hardware: 340, Services: 95, Support: 60 };
const SHIP: Record<string, [number, number]> = { Software: [0, 1], Hardware: [2, 9], Services: [1, 4], Support: [0, 2] };

const iso = (d: Date) => d.toISOString().slice(0, 10);

function generate(): Order[] {
    const start = Date.UTC(2026, 0, 5); // a Monday
    const days = 25 * 7;
    const out: Order[] = [];
    let id = 1;
    for (let d = 0; d < days; d++) {
        const date = new Date(start + d * 86400000);
        const weekday = date.getUTCDay();
        const weekStart = new Date(start + Math.floor(d / 7) * 7 * 86400000);
        const weekend = weekday === 0 || weekday === 6;
        const n = Math.round((weekend ? 4 : 7) + d * 0.025 + rnd() * 3);
        // Asia Pacific grows through the half; Latin America stays small.
        const regionWeights = [36, 30, 18 + d * 0.06, 10];
        for (let i = 0; i < n; i++) {
            const region = pick(REGIONS, regionWeights);
            const channel = pick(CHANNELS, [42, 28, 18, 12]);
            const category = pick(CATEGORIES, [35, 25, 25, 15]);
            const units = 1 + Math.floor(rnd() ** 2 * (category === 'Services' ? 24 : 12));
            const price = PRICE[category] * (0.8 + rnd() * 0.4);
            const discount = Math.round((channel === 'Partner' ? 0.08 + rnd() * 0.17 : rnd() * 0.12) * 100) / 100;
            const [lo, hi] = SHIP[category];
            const shipDays = lo + Math.floor(rnd() * (hi - lo + 1));
            const rating = Math.min(5, Math.max(1, 4.6 - shipDays * 0.12 - (category === 'Support' ? 0.4 : 0) + (rnd() - 0.5) * 1.4));
            out.push({
                order_id: `ORD-${String(id++).padStart(5, '0')}`,
                order_date: iso(date),
                week: iso(weekStart),
                region,
                channel,
                category,
                units,
                discount,
                revenue: Math.round(units * price * (1 - discount) * 100) / 100,
                rating: Math.round(rating * 10) / 10,
                ship_days: shipDays,
            });
        }
    }
    return out;
}

export const ORDERS: Order[] = generate();

/** Column descriptors in the { name, type } shape ChartBuilder / SqlConsole / DataExplorer take. */
export const COLUMNS = [
    { name: 'order_id', type: 'string' },
    { name: 'order_date', type: 'string' },
    { name: 'week', type: 'string' },
    { name: 'region', type: 'string' },
    { name: 'channel', type: 'string' },
    { name: 'category', type: 'string' },
    { name: 'units', type: 'int64' },
    { name: 'discount', type: 'float64' },
    { name: 'revenue', type: 'float64' },
    { name: 'rating', type: 'float64' },
    { name: 'ship_days', type: 'int64' },
];

/** A DatasetProfile for DataExplorer, computed from the sample. */
export function profileOf(rows: Order[]) {
    return {
        total_rows: rows.length,
        columns: COLUMNS.map((c) => {
            const vals = rows.map((r) => r[c.name]);
            const distinct = new Set(vals.map(String));
            if (c.type === 'string') {
                const lens = vals.map((v) => String(v).length);
                const counts = new Map<string, number>();
                vals.forEach((v) => counts.set(String(v), (counts.get(String(v)) ?? 0) + 1));
                const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
                return {
                    name: c.name, type: c.type, distinct_count: distinct.size, null_count: 0,
                    avg_length: lens.reduce((a, b) => a + b, 0) / lens.length,
                    min_length: Math.min(...lens), max_length: Math.max(...lens), top_values: top.slice(0, 3),
                };
            }
            const nums = vals.map(Number);
            return { name: c.name, type: c.type, distinct_count: distinct.size, null_count: 0, min: Math.min(...nums), max: Math.max(...nums) };
        }),
    };
}
