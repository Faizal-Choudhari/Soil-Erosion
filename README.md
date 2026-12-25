# Soil Erosion in Different Vegetation Places (Interactive 3D EVS Project)

Interactive Three.js / WebGL 3D Environmental Studies exhibition model comparing soil erosion across **Dense Forest**, **Grassland**, **Agricultural Land**, and **Barren / Deforested Land**.

## Folder Structure
```
soil-erosion-3d-project/
├── index.html       # Main HTML5 layout & dashboard
├── style.css        # Environmental science green & earth-brown theme
├── main.js          # Three.js 3D scene, rainfall physics & Chart.js dashboard
├── package.json     # Vite dev server & build scripts
├── vercel.json      # Vercel deployment config
├── netlify.toml     # Netlify deployment config
└── README.md        # Setup & deployment guide
```

## Run Locally on Windows 11 (VS Code Terminal)
1. Unzip `soil-erosion-3d-project.zip` and open the folder in VS Code.
2. Press `` Ctrl + ` `` to open the integrated terminal and run:
```powershell
npm install
npm run dev
```
3. Your browser opens automatically at `http://localhost:5173`.

*(Alternative zero-install quick run: `npx serve .` or open `index.html` with the VS Code Live Server extension.)*

## Deploy Online (Public URL)
- **Vercel:** Run `npx vercel` in the VS Code terminal (or push to GitHub and import the repo on vercel.com).
- **Netlify:** Drag and drop the unzipped folder onto [app.netlify.com/drop](https://app.netlify.com/drop), or run `npx netlify-cli deploy --prod --dir=.`.
