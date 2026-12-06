# Honeyglass · AB AI Lab
A browser visualizer with a Blender-rendered coastline and local Web Audio processing. The TV opens on a clean welcome screen. Use P for Party Mode and F for fullscreen. Real stems should all start at the same timestamp. A microphone or single song instead uses frequency-based effects. Audio stays in the browser.

Live display: https://ab-ai-lab-honeyglass.pages.dev/

## Work locally
Serve the static folder with `python3 -m http.server 8000 --directory public` and open http://localhost:8000/. No framework or build step required. Edit `public/index.html`, `public/assets/app.css`, and `public/assets/app.js`.

## Publish
This existing Cloudflare Pages project was created by Direct Upload. The Actions workflow sends the static directory to it using Wrangler. Configure repository Actions secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. For the token, use the minimum Cloudflare Pages Edit permission and restrict it to the owning account; never commit or message the token. Once configured, run Publish Honeyglass on main once and check the live site. Future pushes to main deploy automatically. No pull-request workflow receives the secrets.
