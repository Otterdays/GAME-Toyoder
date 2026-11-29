<!-- PRESERVATION RULE: Never delete or replace content. Append or annotate only. -->
# Software Bill of Materials (SBOM)

## External CDNs & Libraries
- **Three.js** (r128) - 3D Graphics Library
  - URL: `https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`
- **OrbitControls.js** (r128 compatible) - Camera interaction
  - URL: `https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js`
- **Google Fonts** - UI typography (Outfit, Share Tech Mono)
  - URL: `https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&family=Share+Tech+Mono&display=swap`

## Dev Tools (not bundled)
- **serve** (via `npx -y serve`) - Local static file server for ES6 modules
  - Invoked by `start.bat` on port 5000
  - Not installed as a project dependency; fetched on demand by npx

## Security Audit Status
- **Last Checked:** 2026-05-19
- **Issues:** No npm packages are installed in the workspace. Runtime is CDN-only; dev server pulled transiently via npx.
