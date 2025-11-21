const fs = require('fs');
const path = require('path');

const docsDir = path.join(__dirname, '..', 'jassdocs');
console.log("Searching in:", docsDir);
const outputFile = path.join(__dirname, '..', 'src', 'data', 'jassdoc-map.json');

const map = {};
const fileRegex = /\.(md|j)$/i;
// Captures multiple native definitions, including optional `constant` modifier
const nativeRegex = /^\s*(constant\s+)?native\s+([A-Za-z0-9_]+)\b/gm;

// Recursively scan directories
function scanDir(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            scanDir(fullPath);
        } else if (fileRegex.test(entry.name)) {
            console.log("Checking file:", fullPath);
            const content = fs.readFileSync(fullPath, 'utf-8');
            const lines = content.split('\n');
            let match;
            const relPath = path.relative(path.join(__dirname, '..'), fullPath).replace(/\\/g, '/');
            let foundInFile = false;

            // Iterate all matches in the file
            while ((match = nativeRegex.exec(content)) !== null) {
                foundInFile = true;
                const funcName = match[2];

                // Calculate line number by counting newlines before the match
                const lineNumber = content.substring(0, match.index).split('\n').length;

                // Avoid overwriting duplicates unless necessary
                if (!map[funcName]) {
                    map[funcName] = {
                        file: relPath,
                        line: lineNumber
                    };
                } else {
                    console.warn(`Warning: Duplicate native '${funcName}' found in '${relPath}' at line ${lineNumber}, already mapped to '${map[funcName].file}:${map[funcName].line}'`);
                }
            }
            if (!foundInFile) {
                console.warn("⚠️ No natives found in:", fullPath);
            }
        }
    }
}

scanDir(docsDir);

// Write JSON output
fs.writeFileSync(outputFile, JSON.stringify(map, null, 2), 'utf-8');

console.log(`Generated ${Object.keys(map).length} native mappings.`);
console.log(`Saved to: ${outputFile}`);
