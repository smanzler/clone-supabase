import fs from "fs";
import path from "path";

const SQL_ROOT = path.resolve("sql");
const MIGRATIONS_DIR = path.resolve("supabase/migrations");

function pad(n: number): string {
    return n.toString().padStart(2, "0");
}

function timestamp() {
    const d = new Date();
    return (
        d.getUTCFullYear() +
        pad(d.getUTCMonth() + 1) +
        pad(d.getUTCDate()) +
        pad(d.getUTCHours()) +
        pad(d.getUTCMinutes()) +
        pad(d.getUTCSeconds())
    );
}

function walk(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) return walk(fullPath);
        if (entry.isFile() && entry.name.endsWith(".sql")) return [fullPath];
        return [];
    });
}

function getExistingSources() {
    if (!fs.existsSync(MIGRATIONS_DIR)) return new Set();

    const sources = new Set();

    const files = fs
        .readdirSync(MIGRATIONS_DIR)
        .filter((f) => f.endsWith(".sql"));

    for (const file of files) {
        const content = fs.readFileSync(
            path.join(MIGRATIONS_DIR, file),
            "utf8"
        );

        const match = content.match(/--\s*source:\s*(.+)/i);
        if (match) {
            sources.add(match[1].trim());
        }
    }

    return sources;
}

const existingSources = getExistingSources();
const sqlFiles = walk(SQL_ROOT);

if (!sqlFiles.length) {
    console.log("No SQL files found.");
    process.exit(0);
}

sqlFiles.sort();

let created = 0;

for (const file of sqlFiles) {
    const rel = path.relative(SQL_ROOT, file).replace(/\\/g, "/");

    if (existingSources.has(rel)) {
        console.log(`Skipping (already migrated): ${rel}`);
        continue;
    }

    const name = rel
        .replace(/\.sql$/, "")
        .replace(/[\/]/g, "_")
        .replace(/[^a-zA-Z0-9_]/g, "")
        .toLowerCase();

    const outFile = `${timestamp()}_${name}.sql`;
    const outPath = path.join(MIGRATIONS_DIR, outFile);

    const content = fs.readFileSync(file, "utf8");

    fs.writeFileSync(
        outPath,
        `-- source: ${rel}\n\n${content.trim()}\n`
    );

    console.log(`Created migration: ${outFile}`);
    created++;
}

if (!created) {
    console.log("No new migrations generated.");
}
