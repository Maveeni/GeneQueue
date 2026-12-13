/** A fake @forge/kvs that keeps values in memory. */

export const store = new Map();

export const kvs = {
  get: async (key) => store.get(key),
  set: async (key, value) => {
    store.set(key, value);
  },
  query: () => makeQuery('', 0),
};

// Pages hold two results, so tests exercise the cursor.
const PAGE_SIZE = 2;

function makeQuery(prefix, start) {
  return {
    where: (field, condition) => makeQuery(condition.beginsWith, start),
    limit: () => makeQuery(prefix, start),
    cursor: (after) => makeQuery(prefix, Number(after)),
    getMany: async () => {
      const keys = [...store.keys()].filter((key) => key.startsWith(prefix)).sort();
      const end = start + PAGE_SIZE;
      return {
        results: keys.slice(start, end).map((key) => ({ key, value: store.get(key) })),
        nextCursor: end < keys.length ? String(end) : undefined,
      };
    },
  };
}

export const WhereConditions = { beginsWith: (value) => ({ beginsWith: value }) };
