const fs = require('fs');
const path = require('path');

const docsDir = path.join(__dirname, '..', 'jassdocs');
console.log("Searching in:", docsDir);
const outputFile = path.join(__dirname, '..', 'src', 'data', 'jassdoc-map.json');

const map = {};
const fileRegex = /\.(ai|j)$/i;

// Multiple regex patterns to capture different JASS/vJass constructs
const patterns = [
    // Native functions (with optional constant modifier)
    { regex: /^\s*(constant\s+)?native\s+([A-Za-z0-9_]+)\b/gm, group: 2, type: 'native' },
    // Function definitions
    { regex: /^\s*function\s+([A-Za-z0-9_]+)\b/gm, group: 1, type: 'function' },
    // Type definitions
    { regex: /^\s*type\s+([A-Za-z0-9_]+)\b/gm, group: 1, type: 'type' },
    // Global constants (e.g., constant abilityintegerlevelfield ABILITY_ILF_SHIELD_LIFE)
    { regex: /^\s*constant\s+[A-Za-z0-9_]+\s+([A-Z][A-Z0-9_]*)\b/gm, group: 1, type: 'constant' },
    // Simple global variables (e.g., boolean FALSE, integer bj_MAX_PLAYERS)
    { regex: /^\s*(?:constant\s+)?(?:integer|real|boolean|string)\s+([A-Za-z0-9_]+)\s*=/gm, group: 1, type: 'global' }
];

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
            const relPath = path.relative(path.join(__dirname, '..'), fullPath).replace(/\\/g, '/');
            let foundInFile = 0;
            const seenInFile = new Set(); // Track items seen in this file to avoid duplicate warnings

            // Process each pattern
            for (const pattern of patterns) {
                pattern.regex.lastIndex = 0; // Reset regex state
                let match;

                while ((match = pattern.regex.exec(content)) !== null) {
                    const name = match[pattern.group];

                    // Skip if we've already seen this name in this file
                    if (seenInFile.has(name)) {
                        continue;
                    }

                    seenInFile.add(name);
                    foundInFile++;

                    // Calculate line number by counting newlines before the match
                    const lineNumber = content.substring(0, match.index).split('\n').length;

                    // Avoid overwriting duplicates from different files
                    if (!map[name]) {
                        map[name] = {
                            file: relPath,
                            line: lineNumber,
                            type: pattern.type
                        };
                    } else if (map[name].file !== relPath) {
                        console.warn(`Warning: Duplicate '${name}' (${pattern.type}) found in '${relPath}' at line ${lineNumber}, already mapped to '${map[name].file}:${map[name].line}'`);
                    }
                }
            }

            if (foundInFile === 0) {
                console.warn("⚠️ No definitions found in:", fullPath);
            }
        }
    }
}

scanDir(docsDir);

// Write JSON output
fs.writeFileSync(outputFile, JSON.stringify(map, null, 2), 'utf-8');

console.log(`Generated ${Object.keys(map).length} mappings.`);
console.log(`Saved to: ${outputFile}`);
