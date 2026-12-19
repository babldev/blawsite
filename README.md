# blawsite

Personal website for Brady Law — featuring a sunny, airy, interactive surreal LEGO San Francisco WebGL diorama built with Three.js and Vite.

## Stack

- **Bundler / Dev Server:** [Vite](https://vite.dev/)
- **3D WebGL Scene:** [Three.js](https://threejs.org/) (`InstancedMesh` LEGO brick engine with progressive, non-blocking stage assembly)
- **Styling:** Native modern CSS with inline critical styles for instant first-frame paint on desktop and mobile

## Local Development

```bash
# Install latest dependencies
npm install three
npm install -D vite

# Start dev server (http://localhost:8080)
npm run dev

# Production build (outputs to dist/)
npm run build

# Preview production build
npm run preview
```
