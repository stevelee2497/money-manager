export const newId = () => crypto.randomUUID();
export const now = () => new Date().toISOString();

export type Params = Record<string, unknown>;

// Matches a quoted string literal (kept as is) or an @name param.
const TOKEN = /'(?:[^']|'')*'|@([A-Za-z_]\w*)/g;

/** Turns `@name` params into `?` and returns the values in bind order. Arrays expand to `?,?,?` (empty becomes NULL); undefined binds as NULL. */
export const parseSql = (sql: string, params: Params) => {
  const values: unknown[] = [];
  const text = sql.replace(TOKEN, (token, name?: string) => {
    if (!name) return token;
    if (!(name in params)) throw new Error(`Missing SQL param @${name}`);
    const value = params[name];
    if (!Array.isArray(value)) { values.push(value ?? null); return "?"; }
    if (!value.length) return "NULL";
    values.push(...value);
    return value.map(() => "?").join(",");
  });
  return { sql: text, values };
};

export const stmt = (db: D1Database, sql: string, params: Params = {}) => {
  const query = parseSql(sql, params);
  return db.prepare(query.sql).bind(...query.values);
};
export const first = <T>(db: D1Database, sql: string, params: Params = {}) => stmt(db, sql, params).first<T>();
export const all = async <T>(db: D1Database, sql: string, params: Params = {}) => (await stmt(db, sql, params).all<T>()).results;
export const run = (db: D1Database, sql: string, params: Params = {}) => stmt(db, sql, params).run();
