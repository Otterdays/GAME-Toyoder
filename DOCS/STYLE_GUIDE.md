<!-- PRESERVATION RULE: Never delete or replace content. Append or annotate only. -->
# STYLE GUIDE

## Naming Conventions
- **HTML/CSS IDs & Classes:** `camelCase` or `kebab-case`
- **JavaScript Variables & Functions:** `camelCase`
- **Constants:** `UPPER_SNAKE_CASE`

## File Formatting
- **Line Length limit:** 100 characters
- **Function size limit:** 50 lines (where possible, exception for huge procedural groups if needed, but strive for clean split)
- **File size limit:** 400 lines
  - [AMENDED 2026-05-19]: Modularization complete — entry point is `js/main.js` (~300 lines). Watch `js/car.js` (~379) and `js/environment.js` (~353) when adding features; split before exceeding 400.
  - Legacy root `main.js` (~594 lines) is unused and pending removal.

## Commenting Guidelines
- WHY comments only, not WHAT.
- Prefixes: `TODO:`, `FIXME:`, `NOTE:`
- Trace tag format: `// [TRACE: filename.md]`
