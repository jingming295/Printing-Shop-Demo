// 浏览器自带的 IndexedDB，薄薄包一层。所有资料只存在访客自己的浏览器里
const NAME = "printing-shop-demo";
const VERSION = 1;

export const TABLES = {
    settings: "key",
    products: "id",
    categories: "id",
    designs: "id",
    files: "id",
    basket: "id",
    orders: "no",
} as const;
export type Table = keyof typeof TABLES;

let opening: Promise<IDBDatabase> | null = null;

const done = <T>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) =>
{
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
});

function open()
{
    opening ??= new Promise<IDBDatabase>((resolve, reject) =>
    {
        // 无痕窗口、禁用存储时这里可能直接抛错，也可能一直没有回应
        const timer = setTimeout(() => reject(new Error("IndexedDB does not answer")), 4000);
        const request = indexedDB.open(NAME, VERSION);
        request.onupgradeneeded = () =>
        {
            for (const [table, keyPath] of Object.entries(TABLES))
            {
                if (!request.result.objectStoreNames.contains(table)) request.result.createObjectStore(table, { keyPath });
            }
        };
        request.onsuccess = () =>
        {
            clearTimeout(timer);
            const db = request.result;
            // 另一个标签页要升级或删除资料库时让路，下次用到再打开
            db.onversionchange = () => { db.close(); opening = null; };
            db.onclose = () => { opening = null; };
            resolve(db);
        };
        request.onerror = () => { clearTimeout(timer); reject(request.error); };
    });
    opening.catch(() => { opening = null; });
    return opening;
}

export async function readAll<T>(table: Table)
{
    const db = await open();
    return done(db.transaction(table).objectStore(table).getAll() as IDBRequest<T[]>);
}

export async function readOne<T>(table: Table, key: string)
{
    const db = await open();
    return done(db.transaction(table).objectStore(table).get(key) as IDBRequest<T | undefined>);
}

export interface Change
{
    table: Table;
    put?: object;
    remove?: string;
}

// 一组改动要么全部写进去，要么一个都不写
export async function write(changes: Change[])
{
    const db = await open();
    const tables = [...new Set(changes.map((change) => change.table))];
    const work = db.transaction(tables, "readwrite");
    const finished = new Promise<void>((resolve, reject) =>
    {
        work.oncomplete = () => resolve();
        work.onabort = () => reject(work.error);
        work.onerror = () => reject(work.error);
    });
    for (const { table, put, remove } of changes)
    {
        if (put) work.objectStore(table).put(put);
        if (remove !== undefined) work.objectStore(table).delete(remove);
    }
    // 不等浏览器自己收尾：页面正在关掉时，这样也写得进去
    work.commit();
    return finished;
}

export async function clearAll()
{
    const db = await open();
    const tables = Object.keys(TABLES);
    const work = db.transaction(tables, "readwrite");
    const finished = new Promise<void>((resolve, reject) =>
    {
        work.oncomplete = () => resolve();
        work.onabort = () => reject(work.error);
    });
    for (const table of tables) work.objectStore(table).clear();
    return finished;
}
