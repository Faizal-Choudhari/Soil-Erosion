// =========================================================================
    // 1. EDUCATIONAL SIMULATION DATA (Illustrative Estimates)
    // =========================================================================
    const ZONES = [
      {
        id: 0,
        name: '1. Dense Forest',
        shortName: 'Dense Forest',
        subtitle: 'Multi-layered canopy & deep interlocking woody roots',
        badge: 'Minimal Erosion',
        badgeClass: 'bg-emerald-100 text-emerald-800',
        vegCover: 95,
        soilProtection: 94,
        erosionRisk: 6,
        erosionLabel: 'Very Low (6%)',
        lossRate: 0.08, // grams/sec at base intensity
        roots: 'Deep tap & lateral woody roots (2–4 m)',
        turbidity: 'Crystal clear water',
        process: 'Canopy interception & high infiltration',
        description: 'Dense tree canopies absorb raindrop kinetic energy before water strikes the ground. Organic leaf litter slows runoff while deep interlocking woody roots bind soil aggregates tightly.',
        waterColor: 0x7dd3fc,
        sedimentColor: 0x3b2f24,
        xCenter: -6.0
      },
      {
        id: 1,
        name: '2. Grassland',
        shortName: 'Grassland',
        subtitle: 'Continuous green turf & dense fibrous root mat',
        badge: 'Low Erosion',
        badgeClass: 'bg-lime-100 text-lime-800',
        vegCover: 84,
        soilProtection: 82,
        erosionRisk: 18,
        erosionLabel: 'Low (18%)',
        lossRate: 0.24,
        roots: 'Dense shallow fibrous grass root mat',
        turbidity: 'Slightly cloudy water',
        process: 'Minor sheet wash, strong root binding',
        description: 'Continuous grass blades cushion rainfall and slow surface water movement. Its tightly woven fibrous root mat holds topsoil together effectively, allowing only minor sediment loss.',
        waterColor: 0xa3c293,
        sedimentColor: 0x5c4632,
        xCenter: -2.0
      },
      {
        id: 2,
        name: '3. Agricultural Land',
        shortName: 'Agricultural',
        subtitle: 'Row crops with partially exposed tilled soil furrows',
        badge: 'Moderate Erosion',
        badgeClass: 'bg-amber-100 text-amber-800',
        vegCover: 46,
        soilProtection: 48,
        erosionRisk: 52,
        erosionLabel: 'Moderate–High (52%)',
        lossRate: 0.78,
        roots: 'Shallow seasonal crop roots',
        turbidity: 'Light brown silty runoff',
        process: 'Rill erosion channeled along furrows',
        description: 'Parallel crop rows leave strips of loosened, tilled soil exposed to direct rainfall. Runoff channels rapidly down the furrows, carrying fertile topsoil away unless contour plowing or cover crops are used.',
        waterColor: 0xb88958,
        sedimentColor: 0x6e4726,
        xCenter: 2.0
      },
      {
        id: 3,
        name: '4. Barren / Deforested Land',
        shortName: 'Barren Land',
        subtitle: 'No vegetation, deep cracks & active erosion gullies',
        badge: 'Severe Erosion',
        badgeClass: 'bg-red-100 text-red-800',
        vegCover: 4,
        soilProtection: 8,
        erosionRisk: 92,
        erosionLabel: 'Extreme (92%)',
        lossRate: 1.65,
        roots: 'Absent (only dead cut tree stumps)',
        turbidity: 'Dark muddy sediment-heavy water',
        process: 'Heavy splash, rill & deep gully erosion',
        description: 'Without canopy cover or living roots, raindrops dislodge soil particles immediately. Fast surface runoff carves deep V-shaped gullies, washing massive volumes of muddy topsoil into waterways.',
        waterColor: 0x6b4423,
        sedimentColor: 0x4a2c12,
        xCenter: 6.0
      }
    ];

    const state = {
      isRaining: false,
      rainIntensity: 65, // mm/h (15 - 120)
      selectedZone: 0,
      comparisonMode: false,
      xrayRoots: false,
      elapsedSeconds: 0,
      soilLoss: [0, 0, 0, 0],
      waterLevel: [0.04, 0.04, 0.04, 0.04] // 0 to 1
    };

    // =========================================================================
    // 2. THREE.JS SCENE SETUP & CUSTOM SMOOTH ORBIT/PAN/ZOOM CONTROLLER
    // =========================================================================
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeafe);
    scene.fog = new THREE.Fog(0xdbeafe, 32, 68);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 150);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x6b4f35, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff8eb, 1.05);
    sunLight.position.set(14, 24, 16);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 60;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xc7e6ff, 0.35);
    fillLight.position.set(-14, 10, -10);
    scene.add(fillLight);

    // Smooth Orbit Controller State
    const camCtrl = {
      target: new THREE.Vector3(0, 1.8, 0.8),
      desiredTarget: new THREE.Vector3(0, 1.8, 0.8),
      theta: 0.28,
      desiredTheta: 0.28,
      phi: 1.08,
      desiredPhi: 1.08,
      radius: 23.0,
      desiredRadius: 23.0,
      isDragging: false,
      isPanning: false,
      prevX: 0,
      prevY: 0,
      dragDistance: 0
    };

    function setCameraPreset(preset) {
      document.querySelectorAll('.cam-btn').forEach(b => b.classList.toggle('active', b.dataset.cam === preset));
      if (preset === 'overview') {
        camCtrl.desiredTarget.set(0, 1.8, 0.8);
        camCtrl.desiredTheta = 0.28;
        camCtrl.desiredPhi = 1.08;
        camCtrl.desiredRadius = 23.0;
      } else if (preset === 'front') {
        camCtrl.desiredTarget.set(0, 1.7, 1.2);
        camCtrl.desiredTheta = 0.0;
        camCtrl.desiredPhi = 1.38;
        camCtrl.desiredRadius = 19.5;
      } else if (preset === 'top') {
        camCtrl.desiredTarget.set(0, 1.2, 0.6);
        camCtrl.desiredTheta = 0.0;
        camCtrl.desiredPhi = 0.22;
        camCtrl.desiredRadius = 21.0;
      } else if (preset === 'side') {
        camCtrl.desiredTarget.set(0, 2.0, 0.5);
        camCtrl.desiredTheta = Math.PI / 2 - 0.14;
        camCtrl.desiredPhi = 1.26;
        camCtrl.desiredRadius = 19.5;
      }
    }

    function focusZoneCamera(zoneIndex) {
      if (state.comparisonMode) return;
      const z = ZONES[zoneIndex];
      camCtrl.desiredTarget.set(z.xCenter, 1.7, 0.8);
      camCtrl.desiredTheta = z.xCenter * 0.04;
      camCtrl.desiredPhi = 1.12;
      camCtrl.desiredRadius = 13.5;
    }

    // Pointer Controls (Mouse & Touch)
    const domEl = renderer.domElement;
    domEl.addEventListener('contextmenu', e => e.preventDefault());

    domEl.addEventListener('pointerdown', e => {
      camCtrl.isDragging = true;
      camCtrl.isPanning = (e.button === 2 || e.shiftKey);
      camCtrl.prevX = e.clientX;
      camCtrl.prevY = e.clientY;
      camCtrl.dragDistance = 0;
    });

    window.addEventListener('pointermove', e => {
      if (!camCtrl.isDragging) return;
      const dx = e.clientX - camCtrl.prevX;
      const dy = e.clientY - camCtrl.prevY;
      camCtrl.dragDistance += Math.abs(dx) + Math.abs(dy);
      camCtrl.prevX = e.clientX;
      camCtrl.prevY = e.clientY;

      if (camCtrl.isPanning) {
        const panSpeed = camCtrl.desiredRadius * 0.0014;
        const right = new THREE.Vector3(Math.cos(camCtrl.theta), 0, -Math.sin(camCtrl.theta));
        camCtrl.desiredTarget.addScaledVector(right, -dx * panSpeed);
        camCtrl.desiredTarget.y = Math.max(0.2, Math.min(6, camCtrl.desiredTarget.y + dy * panSpeed));
      } else {
        camCtrl.desiredTheta -= dx * 0.0065;
        camCtrl.desiredPhi = Math.max(0.18, Math.min(1.48, camCtrl.desiredPhi - dy * 0.0065));
      }
    });

    window.addEventListener('pointerup', e => {
      if (camCtrl.isDragging && camCtrl.dragDistance < 6) {
        handleCanvasClick(e);
      }
      camCtrl.isDragging = false;
      camCtrl.isPanning = false;
    });

    domEl.addEventListener('wheel', e => {
      e.preventDefault();
      camCtrl.desiredRadius = Math.max(9.5, Math.min(34, camCtrl.desiredRadius + e.deltaY * 0.014));
    }, { passive: false });

    // =========================================================================
    // 3. BUILD 3D EXHIBITION BASE, SLOPED LANDSCAPE & 4 VEGETATION ZONES
    // =========================================================================
    // Exhibition wooden table & base platform
    const tableGeo = new THREE.BoxGeometry(36, 0.8, 22);
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x8c6239, roughness: 0.82 });
    const tableMesh = new THREE.Mesh(tableGeo, tableMat);
    tableMesh.position.set(0, -0.8, 1.2);
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    const baseGeo = new THREE.BoxGeometry(17.6, 0.45, 13.0);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.65 });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.set(0, -0.18, 0.9);
    baseMesh.receiveShadow = true;
    baseMesh.castShadow = true;
    scene.add(baseMesh);

    // Helper: slope surface height y(z) for z in [-4.5, 4.5]
    // Back (z = -4.5) is high (y = 3.8), Front (z = 4.5) is lower (y = 1.6)
    function slopeY(z) {
      const t = (z + 4.5) / 9.0; // 0 at back, 1 at front
      return 3.8 - t * 2.2;
    }

    // Build custom sloped terrain block geometry for each of the 4 zones
    const clickableZoneMeshes = [];
    const topsoilMaterials = [];
    const subsoilMaterials = [];
    const zoneHighlightFrames = [];
    const grassBlades = [];

    function createTerrainLayerGeometry(zoneIndex, yOffsetTop, yOffsetBottom, hasGully, hasFurrows) {
      const segX = 24;
      const segZ = 28;
      const width = 3.74;
      const depth = 9.0;
      const geo = new THREE.BoxGeometry(width, 1, depth, segX, 1, segZ);
      const pos = geo.attributes.position;

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i); // +0.5 (top) or -0.5 (bottom)
        const z = pos.getZ(i);
        const surface = slopeY(z);

        let mod = 0;
        if (y > 0) {
          // Top surface sculpting
          if (hasFurrows) {
            mod += Math.sin(x * 7.2) * 0.11;
          }
          if (hasGully) {
            const gullyCenter = Math.sin(z * 0.45) * 0.42;
            const dist = Math.abs(x - gullyCenter);
            const gullyDepth = Math.max(0, 1 - dist / 0.78) * 0.55;
            const sideCrack = Math.max(0, 1 - Math.abs(x + 0.95 - z * 0.06) / 0.32) * 0.24;
            mod -= (gullyDepth + sideCrack);
          }
          // Subtle natural micro-undulation
          mod += Math.sin(x * 2.7 + z * 1.9 + zoneIndex) * 0.04;
          pos.setY(i, surface + yOffsetTop + mod);
        } else {
          pos.setY(i, Math.max(0.05, surface + yOffsetBottom));
        }
      }
      geo.computeVertexNormals();
      return geo;
    }

    // Create 3D underground roots
    function addRootBranch(parent, start, end, radiusTop, radiusBot, color) {
      const dir = new THREE.Vector3().subVectors(end, start);
      const len = dir.length();
      const geo = new THREE.CylinderGeometry(radiusTop, radiusBot, len, 6);
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(start).add(end).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      parent.add(mesh);
    }

    const rootsGroup = new THREE.Group();
    scene.add(rootsGroup);

    // Build all 4 zones
    ZONES.forEach((zone, idx) => {
      const group = new THREE.Group();
      group.position.set(zone.xCenter, 0, 0);
      scene.add(group);

      // 1. Sandy/Gravel Parent Layer (Bottom)
      const sandGeo = createTerrainLayerGeometry(idx, -0.95, -1.65, false, false);
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xc2a378, roughness: 0.95 });
      const sandMesh = new THREE.Mesh(sandGeo, sandMat);
      sandMesh.receiveShadow = true;
      group.add(sandMesh);

      // 2. Reddish-Brown Subsoil Layer (Middle)
      const subGeo = createTerrainLayerGeometry(idx, -0.32, -0.98, false, false);
      const subMat = new THREE.MeshStandardMaterial({
        color: 0x8b4c2b,
        roughness: 0.92,
        transparent: true,
        opacity: 1.0
      });
      subsoilMaterials.push(subMat);
      const subMesh = new THREE.Mesh(subGeo, subMat);
      subMesh.receiveShadow = true;
      group.add(subMesh);

      // 3. Topsoil Surface Layer (Top)
      const topColors = [0x3d2e1e, 0x436e2c, 0x6b472a, 0x9c7651];
      const topGeo = createTerrainLayerGeometry(idx, 0.0, -0.35, idx === 3, idx === 2);
      const topMat = new THREE.MeshStandardMaterial({
        color: topColors[idx],
        roughness: 0.9,
        transparent: true,
        opacity: 1.0
      });
      topsoilMaterials.push(topMat);
      const topMesh = new THREE.Mesh(topGeo, topMat);
      topMesh.receiveShadow = true;
      topMesh.castShadow = true;
      topMesh.userData.zoneIndex = idx;
      clickableZoneMeshes.push(topMesh);
      group.add(topMesh);

      // Selection highlight outline around zone
      const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.86, 0.14, 9.12));
      const frameMat = new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: idx === 0 ? 0.95 : 0.0 });
      const frameLine = new THREE.LineSegments(frameGeo, frameMat);
      frameLine.position.set(0, 0.1, 0);
      group.add(frameLine);
      zoneHighlightFrames.push(frameMat);

      // Vegetation & Underground Roots per Zone
      if (idx === 0) {
        // DENSE FOREST: Trees, bushes, leaf litter & deep woody roots
        const treeCoords = [
          [-1.1, -3.4, 1.15], [0.8, -3.2, 1.25], [-0.2, -2.1, 1.05],
          [1.2, -1.5, 0.95], [-1.2, -0.8, 1.1], [0.3, -0.2, 1.2],
          [-0.9, 1.1, 1.0], [1.0, 1.2, 1.12], [-0.1, 2.3, 0.95],
          [-1.2, 3.1, 0.85], [0.95, 3.3, 0.92]
        ];
        treeCoords.forEach(([tx, tz, sc]) => {
          const ty = slopeY(tz);
          const trunkGeo = new THREE.CylinderGeometry(0.08 * sc, 0.14 * sc, 1.15 * sc, 7);
          const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95 });
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.set(tx, ty + 0.52 * sc, tz);
          trunk.castShadow = true;
          trunk.userData.zoneIndex = idx;
          clickableZoneMeshes.push(trunk);
          group.add(trunk);

          // Multi-tier lush foliage
          const leafColors = [0x1b5e20, 0x2e7d32, 0x388e3c];
          [0, 1, 2].forEach(tier => {
            const fGeo = new THREE.DodecahedronGeometry((0.68 - tier * 0.14) * sc, 1);
            const fMat = new THREE.MeshStandardMaterial({ color: leafColors[tier], roughness: 0.82 });
            const foliage = new THREE.Mesh(fGeo, fMat);
            foliage.position.set(tx + (tier === 1 ? 0.1 : 0), ty + (1.15 + tier * 0.38) * sc, tz);
            foliage.castShadow = true;
            foliage.userData.zoneIndex = idx;
            clickableZoneMeshes.push(foliage);
            group.add(foliage);
          });

          // Deep underground woody root network
          const rootStart = new THREE.Vector3(zone.xCenter + tx, ty - 0.05, tz);
          for (let r = 0; r < 4; r++) {
            const angle = (r / 4) * Math.PI * 2 + tx;
            const mid = new THREE.Vector3(
              rootStart.x + Math.cos(angle) * 0.45,
              rootStart.y - 0.55,
              rootStart.z + Math.sin(angle) * 0.45
            );
            const tip = new THREE.Vector3(
              mid.x + Math.cos(angle + 0.4) * 0.45,
              mid.y - 0.55,
              mid.z + Math.sin(angle + 0.4) * 0.45
            );
            addRootBranch(rootsGroup, rootStart, mid, 0.045, 0.025, 0x6d4c41);
            addRootBranch(rootsGroup, mid, tip, 0.025, 0.01, 0x8d6e63);
          }
        });

        // Bushes & leaf litter
        for (let b = 0; b < 24; b++) {
          const bx = -1.55 + Math.random() * 3.1;
          const bz = -3.9 + Math.random() * 7.8;
          const bush = new THREE.Mesh(
            new THREE.SphereGeometry(0.18 + Math.random() * 0.16, 7, 6),
            new THREE.MeshStandardMaterial({ color: b % 2 ? 0x2e7d32 : 0x558b2f, roughness: 0.88 })
          );
          bush.position.set(bx, slopeY(bz) + 0.1, bz);
          bush.scale.y = 0.65;
          bush.castShadow = true;
          group.add(bush);
        }

        // Front cutaway visible roots pressed right behind acrylic
        for (let fr = -1.3; fr <= 1.3; fr += 0.52) {
          const start = new THREE.Vector3(zone.xCenter + fr, slopeY(4.45) - 0.02, 4.515);
          const mid = new THREE.Vector3(start.x + (Math.random() - 0.5) * 0.35, start.y - 0.52, 4.515);
          const end1 = new THREE.Vector3(mid.x - 0.25, mid.y - 0.55, 4.515);
          const end2 = new THREE.Vector3(mid.x + 0.28, mid.y - 0.48, 4.515);
          addRootBranch(rootsGroup, start, mid, 0.038, 0.022, 0xd7b899);
          addRootBranch(rootsGroup, mid, end1, 0.022, 0.008, 0xc4a484);
          addRootBranch(rootsGroup, mid, end2, 0.02, 0.008, 0xc4a484);
        }
      } else if (idx === 1) {
        // GRASSLAND: Dense grass blades & shallow fibrous root mat
        const bladeGeo = new THREE.ConeGeometry(0.045, 0.42, 4);
        const bladeMat1 = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.8 });
        const bladeMat2 = new THREE.MeshStandardMaterial({ color: 0x66bb6a, roughness: 0.8 });
        for (let g = 0; g < 220; g++) {
          const gx = -1.72 + Math.random() * 3.44;
          const gz = -4.25 + Math.random() * 8.5;
          const blade = new THREE.Mesh(bladeGeo, g % 2 === 0 ? bladeMat1 : bladeMat2);
          blade.position.set(gx, slopeY(gz) + 0.18, gz);
          blade.rotation.z = (Math.random() - 0.5) * 0.35;
          blade.rotation.x = (Math.random() - 0.5) * 0.25;
          blade.userData.baseRotZ = blade.rotation.z;
          blade.userData.phase = Math.random() * Math.PI * 2;
          group.add(blade);
          grassBlades.push(blade);
        }

        // Dense shallow fibrous grass roots (underground + cutaway)
        for (let rx = -1.55; rx <= 1.55; rx += 0.24) {
          const start = new THREE.Vector3(zone.xCenter + rx, slopeY(4.45) - 0.02, 4.515);
          const end = new THREE.Vector3(start.x + (Math.random() - 0.5) * 0.22, start.y - 0.45 - Math.random() * 0.2, 4.515);
          addRootBranch(rootsGroup, start, end, 0.015, 0.005, 0xe6d5b8);
        }
        for (let gr = 0; gr < 42; gr++) {
          const rx = -1.5 + Math.random() * 3.0;
          const rz = -3.8 + Math.random() * 7.6;
          const s = new THREE.Vector3(zone.xCenter + rx, slopeY(rz) - 0.04, rz);
          const e = new THREE.Vector3(s.x + (Math.random() - 0.5) * 0.35, s.y - 0.45, s.z + (Math.random() - 0.5) * 0.35);
          addRootBranch(rootsGroup, s, e, 0.014, 0.005, 0xd8c3a5);
        }
      } else if (idx === 2) {
        // AGRICULTURAL LAND: 4 parallel rows of crop plants + shallow roots
        const rowXs = [-1.25, -0.42, 0.42, 1.25];
        const stemMat = new THREE.MeshStandardMaterial({ color: 0x558b2f, roughness: 0.78 });
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x7cb342, roughness: 0.75 });
        rowXs.forEach(rx => {
          for (let rz = -3.8; rz <= 3.8; rz += 0.78) {
            const ry = slopeY(rz) + 0.08;
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.55, 5), stemMat);
            stem.position.set(rx, ry + 0.26, rz);
            stem.castShadow = true;
            group.add(stem);

            // Pair of crop leaves
            [-1, 1].forEach(side => {
              const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.09), leafMat);
              leaf.position.set(rx + side * 0.11, ry + 0.36, rz);
              leaf.rotation.z = side * -0.4;
              group.add(leaf);
            });

            // Shallow crop roots
            if (Math.abs(rz - 3.8) < 0.5 || Math.random() < 0.35) {
              const s = new THREE.Vector3(zone.xCenter + rx, ry - 0.08, Math.min(4.42, rz));
              const e = new THREE.Vector3(s.x + (Math.random() - 0.5) * 0.16, s.y - 0.28, s.z);
              addRootBranch(rootsGroup, s, e, 0.013, 0.005, 0xc8b08a);
            }
          }
        });
      } else if (idx === 3) {
        // BARREN / DEFORESTED LAND: Cut tree stumps, scattered rocks & cracks
        const stumpPositions = [[-1.1, -2.5], [1.05, -0.8], [-0.95, 1.6]];
        stumpPositions.forEach(([sx, sz]) => {
          const sy = slopeY(sz);
          const stump = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.23, 0.42, 7),
            new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.95 })
          );
          stump.position.set(sx, sy + 0.16, sz);
          stump.castShadow = true;
          group.add(stump);
        });

        // Exposed stones & pebbles
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x8d8273, roughness: 0.95 });
        for (let k = 0; k < 22; k++) {
          const kx = -1.6 + Math.random() * 3.2;
          const kz = -4.0 + Math.random() * 8.0;
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08 + Math.random() * 0.11, 0), rockMat);
          rock.position.set(kx, slopeY(kz) - 0.02, kz);
          rock.scale.y = 0.6;
          rock.castShadow = true;
          group.add(rock);
        }
      }
    });

    // White Divider Walls between the 4 zones + Outer Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const dividerXs = [-8.0, -4.0, 0.0, 4.0, 8.0];
    dividerXs.forEach((dx, i) => {
      const shape = new THREE.Shape();
      shape.moveTo(-4.5, 0);
      shape.lineTo(4.5, 0);
      shape.lineTo(4.5, 1.85);
      shape.lineTo(-4.5, 4.05);
      shape.closePath();
      const extrudeGeo = new THREE.ExtrudeGeometry(shape, { depth: i === 0 || i === 4 ? 0.22 : 0.16, bevelEnabled: false });
      extrudeGeo.rotateY(Math.PI / 2);
      const wall = new THREE.Mesh(extrudeGeo, wallMat);
      wall.position.set(dx - (i === 0 || i === 4 ? 0.11 : 0.08), 0, 0);
      wall.castShadow = true;
      wall.receiveShadow = true;
      scene.add(wall);
    });

    // Back Wall & Exhibition Backdrop Title Board
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(16.24, 5.9, 0.24), wallMat);
    backWall.position.set(0, 2.95, -4.62);
    backWall.castShadow = true;
    scene.add(backWall);

    // Canvas-textured 3D Title Board mounted above back wall
    function makeTitleBoardTexture() {
      const c = document.createElement('canvas');
      c.width = 1200; c.height = 240;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = '#1b4332';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
      ctx.fillStyle = '#1b4332';
      ctx.font = '800 46px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOIL EROSION IN DIFFERENT VEGETATION PLACES', c.width / 2, 108);
      ctx.fillStyle = '#5c3d25';
      ctx.font = '600 28px Inter, Arial, sans-serif';
      ctx.fillText('INTERACTIVE 3D ENVIRONMENTAL STUDIES (EVS) EXHIBITION MODEL', c.width / 2, 168);
      return new THREE.CanvasTexture(c);
    }

    const titleBoard = new THREE.Mesh(
      new THREE.BoxGeometry(16.2, 2.6, 0.18),
      [
        wallMat, wallMat, wallMat, wallMat,
        new THREE.MeshStandardMaterial({ map: makeTitleBoardTexture(), roughness: 0.45 }),
        wallMat
      ]
    );
    titleBoard.position.set(0, 7.1, -4.62);
    titleBoard.castShadow = true;
    scene.add(titleBoard);

    // Clear Acrylic Front Cutaway Glass Panel
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      metalness: 0.05
    });
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.85, 0.08), glassMat);
    frontGlass.position.set(0, 0.92, 4.57);
    scene.add(frontGlass);

    // =========================================================================
    // 4. FRONT SPOUTS, 4 COLLECTION BEAKERS & RISING TURBID WATER
    // =========================================================================
    const beakerWaterMeshes = [];
    const beakerSedimentMeshes = [];
    const pourStreamMeshes = [];

    ZONES.forEach((zone, idx) => {
      // Spout tube
      const spout = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.9, 10),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.5 })
      );
      spout.rotation.x = Math.PI / 2 + 0.25;
      spout.position.set(zone.xCenter, 1.48, 4.88);
      scene.add(spout);

      // Animated pouring stream from spout into beaker
      const pourGeo = new THREE.CylinderGeometry(0.055, 0.07, 1.15, 8);
      const pourMat = new THREE.MeshStandardMaterial({
        color: zone.waterColor,
        transparent: true,
        opacity: 0.0
      });
      const pourStream = new THREE.Mesh(pourGeo, pourMat);
      pourStream.position.set(zone.xCenter, 0.82, 5.26);
      scene.add(pourStream);
      pourStreamMeshes.push(pourStream);

      // Clear Glass Beaker
      const beakerGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.66, 1.45, 22, 1, true),
        new THREE.MeshPhysicalMaterial({
          color: 0xe2f1ff,
          transparent: true,
          opacity: 0.35,
          roughness: 0.08,
          side: THREE.DoubleSide
        })
      );
      beakerGlass.position.set(zone.xCenter, 0.78, 5.42);
      scene.add(beakerGlass);

      // Beaker base disc
      const beakerBottom = new THREE.Mesh(
        new THREE.CylinderGeometry(0.66, 0.66, 0.06, 22),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.5 })
      );
      beakerBottom.position.set(zone.xCenter, 0.08, 5.42);
      scene.add(beakerBottom);

      // Dynamic Water Cylinder inside beaker
      const waterMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.63, 0.61, 1.2, 20),
        new THREE.MeshStandardMaterial({
          color: zone.waterColor,
          transparent: true,
          opacity: idx === 0 ? 0.58 : idx === 1 ? 0.74 : idx === 2 ? 0.86 : 0.95,
          roughness: 0.25
        })
      );
      waterMesh.position.set(zone.xCenter, 0.14, 5.42);
      waterMesh.scale.y = 0.04;
      scene.add(waterMesh);
      beakerWaterMeshes.push(waterMesh);

      // Dynamic Settled Sediment Layer at bottom of beaker
      const sedMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.61, 0.6, 0.55, 20),
        new THREE.MeshStandardMaterial({ color: zone.sedimentColor, roughness: 0.95 })
      );
      sedMesh.position.set(zone.xCenter, 0.11, 5.42);
      sedMesh.scale.y = 0.01;
      scene.add(sedMesh);
      beakerSedimentMeshes.push(sedMesh);

      // Small 3D Label Plaque in front of beaker
      const lc = document.createElement('canvas');
      lc.width = 256; lc.height = 64;
      const lctx = lc.getContext('2d');
      lctx.fillStyle = '#ffffff';
      lctx.fillRect(0, 0, 256, 64);
      lctx.strokeStyle = '#1f513b';
      lctx.lineWidth = 6;
      lctx.strokeRect(3, 3, 250, 58);
      lctx.fillStyle = '#1f2937';
      lctx.font = '800 24px Inter, Arial, sans-serif';
      lctx.textAlign = 'center';
      lctx.fillText(zone.shortName.toUpperCase(), 128, 41);
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(2.3, 0.58),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lc) })
      );
      plaque.rotation.x = -Math.PI / 2.6;
      plaque.position.set(zone.xCenter, 0.12, 6.45);
      plaque.userData.zoneIndex = idx;
      clickableZoneMeshes.push(plaque);
      scene.add(plaque);
    });

    // =========================================================================
    // 5. VOLUMETRIC CLOUDS, ANIMATED RAIN, SURFACE RUNOFF & SOIL PARTICLES
    // =========================================================================
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
    for (let cx = -6.8; cx <= 6.8; cx += 1.25) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.75 + Math.random() * 0.35, 12, 10), cloudMat);
      puff.position.set(cx, 5.55 + (Math.random() - 0.5) * 0.2, 0.35 + (Math.random() - 0.5) * 1.1);
      puff.scale.set(1.25, 0.72, 1.15);
      cloudGroup.add(puff);
    }
    scene.add(cloudGroup);

    // Animated Raindrops (LineSegments)
    const RAIN_COUNT = 900;
    const rainPos = new Float32Array(RAIN_COUNT * 6);
    const rainVel = new Float32Array(RAIN_COUNT);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = -7.6 + Math.random() * 15.2;
      const rz = -4.2 + Math.random() * 8.4;
      const ry = 2.0 + Math.random() * 4.5;
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx;
      rainPos[i * 6 + 4] = ry - 0.38;
      rainPos[i * 6 + 5] = rz;
      rainVel[i] = 0.18 + Math.random() * 0.14;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    scene.add(rainLines);

    // Animated Surface Runoff Water Droplets & Eroded Soil Particles per Zone
    const runoffParticles = [];
    const soilParticles = [];
    const waterDropGeo = new THREE.SphereGeometry(0.055, 6, 5);
    const soilGrainGeo = new THREE.DodecahedronGeometry(0.065, 0);

    ZONES.forEach((zone, idx) => {
      const runoffCount = idx === 0 ? 12 : idx === 1 ? 24 : idx === 2 ? 42 : 68;
      const soilCount = idx === 0 ? 4 : idx === 1 ? 12 : idx === 2 ? 32 : 70;

      const rMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 });
      for (let i = 0; i < runoffCount; i++) {
        const mesh = new THREE.Mesh(waterDropGeo, rMat);
        const startZ = -4.0 + Math.random() * 8.2;
        const laneX = idx === 3
          ? Math.sin(startZ * 0.45) * 0.42 + (Math.random() - 0.5) * 0.45
          : idx === 2
            ? [-0.84, 0, 0.84][i % 3] + (Math.random() - 0.5) * 0.18
            : (Math.random() - 0.5) * 3.1;
        mesh.position.set(zone.xCenter + laneX, slopeY(startZ) + 0.06, startZ);
        mesh.userData = {
          zoneIdx: idx,
          laneX,
          speed: (idx === 0 ? 0.025 : idx === 1 ? 0.04 : idx === 2 ? 0.075 : 0.12) * (0.8 + Math.random() * 0.4)
        };
        scene.add(mesh);
        runoffParticles.push(mesh);
      }

      const sMat = new THREE.MeshStandardMaterial({ color: zone.sedimentColor, roughness: 0.9, transparent: true, opacity: 0.0 });
      for (let i = 0; i < soilCount; i++) {
        const mesh = new THREE.Mesh(soilGrainGeo, sMat);
        const startZ = -3.8 + Math.random() * 8.0;
        const laneX = idx === 3
          ? Math.sin(startZ * 0.45) * 0.42 + (Math.random() - 0.5) * 0.55
          : idx === 2
            ? [-0.84, 0, 0.84][i % 3] + (Math.random() - 0.5) * 0.22
            : (Math.random() - 0.5) * 2.9;
        mesh.position.set(zone.xCenter + laneX, slopeY(startZ) + 0.07, startZ);
        mesh.userData = {
          zoneIdx: idx,
          laneX,
          speed: (idx === 0 ? 0.018 : idx === 1 ? 0.032 : idx === 2 ? 0.065 : 0.115) * (0.75 + Math.random() * 0.5)
        };
        scene.add(mesh);
        soilParticles.push(mesh);
      }
    });

    // =========================================================================
    // 6. RAYCASTING (CLICK ANY ZONE IN 3D)
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    function handleCanvasClick(event) {
      const rect = domEl.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(clickableZoneMeshes, false);
      if (hits.length > 0) {
        const zIdx = hits[0].object.userData.zoneIndex;
        if (typeof zIdx === 'number') {
          selectZone(zIdx, true);
        }
      }
    }

    // =========================================================================
    // 7. CHARTS (CHART.JS)
    // =========================================================================
    const protCtx = document.getElementById('chart-protection').getContext('2d');
    const protectionChart = new Chart(protCtx, {
      type: 'bar',
      data: {
        labels: ZONES.map(z => z.shortName),
        datasets: [
          {
            label: 'Soil Protection (%)',
            data: ZONES.map(z => z.soilProtection),
            backgroundColor: '#2d6a4f',
            borderRadius: 6
          },
          {
            label: 'Erosion Risk (%)',
            data: ZONES.map(z => z.erosionRisk),
            backgroundColor: '#b45309',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
        scales: { y: { beginAtZero: true, max: 100, ticks: { callback: v => v + '%', font: { size: 10 } } }, x: { ticks: { font: { size: 10 } } } }
      }
    });

    const lossCtx = document.getElementById('chart-loss').getContext('2d');
    const lossChart = new Chart(lossCtx, {
      type: 'bar',
      data: {
        labels: ZONES.map(z => z.shortName),
        datasets: [{
          label: 'Simulated Soil Loss (g)',
          data: [0, 0, 0, 0],
          backgroundColor: ['#059669', '#65a30d', '#d97706', '#dc2626'],
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 150 },
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, suggestedMax: 25, ticks: { font: { size: 10 } } }, x: { ticks: { font: { size: 10 } } } }
      }
    });

    // =========================================================================
    // 8. UI STATE SYNCHRONIZATION & EVENT HANDLERS
    // =========================================================================
    function selectZone(idx, focusCam) {
      state.selectedZone = idx;
      const z = ZONES[idx];

      document.querySelectorAll('.zone-pill').forEach(p => {
        p.classList.toggle('active', Number(p.dataset.zone) === idx);
      });

      zoneHighlightFrames.forEach((mat, i) => {
        mat.opacity = state.comparisonMode ? 0.55 : (i === idx ? 0.95 : 0.0);
      });

      document.getElementById('zone-title').textContent = z.name;
      document.getElementById('zone-subtitle').textContent = z.subtitle;
      const badge = document.getElementById('zone-badge');
      badge.textContent = z.badge;
      badge.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ' + z.badgeClass;

      document.getElementById('kpi-veg').textContent = z.vegCover + '%';
      document.getElementById('kpi-prot').textContent = z.soilProtection + '%';
      document.getElementById('kpi-erosion').textContent = z.erosionLabel;
      document.getElementById('kpi-loss').textContent = state.soilLoss[idx].toFixed(1) + ' g';
      document.getElementById('zone-roots').textContent = z.roots;
      document.getElementById('zone-turbidity').textContent = z.turbidity;
      document.getElementById('zone-process').textContent = z.process;
      document.getElementById('zone-desc').textContent = z.description;

      if (focusCam) focusZoneCamera(idx);
    }

    function switchTab(tabName) {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
      ['monitor', 'charts', 'guide'].forEach(t => {
        document.getElementById('tab-' + t).classList.toggle('hidden', t !== tabName);
      });
      if (tabName === 'charts') {
        protectionChart.resize();
        lossChart.resize();
      }
    }

    function updateRainUI() {
      const startBtn = document.getElementById('btn-start-rain');
      const stopBtn = document.getElementById('btn-stop-rain');
      const dot = document.getElementById('rain-status-dot');
      const txt = document.getElementById('rain-status-text');
      const readout = document.getElementById('live-rain-readout');

      startBtn.disabled = state.isRaining;
      stopBtn.disabled = !state.isRaining;

      if (state.isRaining) {
        dot.className = 'w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse';
        txt.textContent = `Raining (${state.rainIntensity} mm/h)`;
        readout.textContent = `Active · ${state.rainIntensity} mm/h`;
        cloudMat.color.setHex(state.rainIntensity > 80 ? 0x94a3b8 : 0xcbd5e1);
      } else {
        dot.className = 'w-2.5 h-2.5 rounded-full bg-stone-400';
        txt.textContent = 'Dry Conditions';
        readout.textContent = 'Rain: Off';
        cloudMat.color.setHex(0xf8fafc);
      }
    }

    function resetSimulation() {
      state.isRaining = false;
      state.elapsedSeconds = 0;
      state.soilLoss = [0, 0, 0, 0];
      state.waterLevel = [0.04, 0.04, 0.04, 0.04];

      beakerWaterMeshes.forEach(m => { m.scale.y = 0.04; m.position.y = 0.14; });
      beakerSedimentMeshes.forEach(m => { m.scale.y = 0.01; m.position.y = 0.11; });
      pourStreamMeshes.forEach(m => { m.material.opacity = 0; });
      rainMat.opacity = 0;
      runoffParticles.forEach(p => { p.material.opacity = 0; });
      soilParticles.forEach(p => { p.material.opacity = 0; });

      document.getElementById('sim-timer').textContent = '00:00';
      updateMetricsUI();
      updateRainUI();
    }

    function updateMetricsUI() {
      const maxLoss = Math.max(10, state.soilLoss[3] * 1.05);
      for (let i = 0; i < 4; i++) {
        const val = state.soilLoss[i].toFixed(1) + ' g';
        document.getElementById('meter-val-' + i).textContent = val;
        document.getElementById('hud-loss-' + i).textContent = val;
        const pct = Math.min(100, (state.soilLoss[i] / maxLoss) * 100);
        document.getElementById('meter-bar-' + i).style.width = pct.toFixed(1) + '%';
        document.getElementById('hud-bar-' + i).style.width = Math.max(3, pct).toFixed(1) + '%';
      }
      document.getElementById('kpi-loss').textContent = state.soilLoss[state.selectedZone].toFixed(1) + ' g';
      lossChart.data.datasets[0].data = state.soilLoss.map(v => Number(v.toFixed(1)));
      lossChart.update('none');
    }

    // Wire up all controls
    document.querySelectorAll('.zone-pill').forEach(btn => {
      btn.addEventListener('click', () => selectZone(Number(btn.dataset.zone), true));
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll('.cam-btn').forEach(btn => {
      btn.addEventListener('click', () => setCameraPreset(btn.dataset.cam));
    });

    document.getElementById('btn-start-rain').addEventListener('click', () => {
      state.isRaining = true;
      updateRainUI();
    });

    document.getElementById('btn-stop-rain').addEventListener('click', () => {
      state.isRaining = false;
      updateRainUI();
    });

    document.getElementById('btn-reset').addEventListener('click', resetSimulation);

    document.getElementById('rain-slider').addEventListener('input', e => {
      state.rainIntensity = Number(e.target.value);
      document.getElementById('rain-intensity-val').textContent = state.rainIntensity + ' mm/h';
      updateRainUI();
    });

    document.getElementById('btn-compare').addEventListener('click', () => {
      state.comparisonMode = !state.comparisonMode;
      const btn = document.getElementById('btn-compare');
      const hud = document.getElementById('comparison-hud');
      hud.classList.toggle('hidden', !state.comparisonMode);
      btn.classList.toggle('ring-2', state.comparisonMode);
      btn.classList.toggle('ring-emerald-200', state.comparisonMode);
      zoneHighlightFrames.forEach((mat, i) => {
        mat.opacity = state.comparisonMode ? 0.55 : (i === state.selectedZone ? 0.95 : 0.0);
      });
      if (state.comparisonMode) setCameraPreset('overview');
    });

    document.getElementById('btn-xray').addEventListener('click', () => {
      state.xrayRoots = !state.xrayRoots;
      const btn = document.getElementById('btn-xray');
      btn.classList.toggle('bg-emerald-600', state.xrayRoots);
      btn.classList.toggle('bg-forest-700', !state.xrayRoots);
      topsoilMaterials.forEach(m => { m.opacity = state.xrayRoots ? 0.34 : 1.0; });
      subsoilMaterials.forEach(m => { m.opacity = state.xrayRoots ? 0.25 : 1.0; });
    });

    document.getElementById('btn-guide-quick').addEventListener('click', () => switchTab('guide'));

    // =========================================================================
    // 9. ANIMATION LOOP & RESIZE HANDLING
    // =========================================================================
    function resizeRenderer() {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', resizeRenderer);

    let lastTime = performance.now();
    let uiSyncAccum = 0;

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Smooth camera interpolation
      camCtrl.theta += (camCtrl.desiredTheta - camCtrl.theta) * 0.09;
      camCtrl.phi += (camCtrl.desiredPhi - camCtrl.phi) * 0.09;
      camCtrl.radius += (camCtrl.desiredRadius - camCtrl.radius) * 0.09;
      camCtrl.target.lerp(camCtrl.desiredTarget, 0.09);

      camera.position.set(
        camCtrl.target.x + camCtrl.radius * Math.sin(camCtrl.phi) * Math.sin(camCtrl.theta),
        camCtrl.target.y + camCtrl.radius * Math.cos(camCtrl.phi),
        camCtrl.target.z + camCtrl.radius * Math.sin(camCtrl.phi) * Math.cos(camCtrl.theta)
      );
      camera.lookAt(camCtrl.target);

      // Gentle breeze on grassland blades & cloud drift
      const tSec = now * 0.001;
      cloudGroup.position.x = Math.sin(tSec * 0.35) * 0.25;
      for (let i = 0; i < grassBlades.length; i += 2) {
        const b = grassBlades[i];
        b.rotation.z = b.userData.baseRotZ + Math.sin(tSec * 2.2 + b.userData.phase) * 0.07;
      }

      // Active Rainfall Physics
      const intensityFactor = state.rainIntensity / 65;

      if (state.isRaining) {
        state.elapsedSeconds += dt;
        rainMat.opacity = Math.min(0.75, 0.28 + intensityFactor * 0.28);

        // Update raindrop streaks
        const arr = rainGeo.attributes.position.array;
        const speedMult = 0.75 + intensityFactor * 0.65;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const dropY = arr[i * 6 + 1] - rainVel[i] * speedMult;
          const z = arr[i * 6 + 2];
          const floorY = slopeY(z);
          if (dropY < floorY) {
            const newY = 5.2 + Math.random() * 0.5;
            arr[i * 6 + 1] = newY;
            arr[i * 6 + 4] = newY - 0.38;
          } else {
            arr[i * 6 + 1] = dropY;
            arr[i * 6 + 4] = dropY - 0.38;
          }
        }
        rainGeo.attributes.position.needsUpdate = true;

        // Update surface runoff water particles
        for (let i = 0; i < runoffParticles.length; i++) {
          const p = runoffParticles[i];
          p.material.opacity = 0.75;
          p.position.z += p.userData.speed * intensityFactor;
          if (p.position.z > 4.45) {
            p.position.z = -4.1 + Math.random() * 1.5;
          }
          const z = p.position.z;
          const xOff = p.userData.zoneIdx === 3
            ? Math.sin(z * 0.45) * 0.42 + (p.userData.laneX * 0.25)
            : p.userData.laneX;
          p.position.x = ZONES[p.userData.zoneIdx].xCenter + xOff;
          p.position.y = slopeY(z) + 0.05;
        }

        // Update eroded soil particles
        for (let i = 0; i < soilParticles.length; i++) {
          const p = soilParticles[i];
          p.material.opacity = 0.92;
          p.position.z += p.userData.speed * intensityFactor;
          p.rotation.x += 0.12;
          p.rotation.y += 0.09;
          if (p.position.z > 4.45) {
            p.position.z = -3.9 + Math.random() * 2.5;
          }
          const z = p.position.z;
          const xOff = p.userData.zoneIdx === 3
            ? Math.sin(z * 0.45) * 0.42 + (p.userData.laneX * 0.3)
            : p.userData.laneX;
          p.position.x = ZONES[p.userData.zoneIdx].xCenter + xOff;
          p.position.y = slopeY(z) + 0.06;
        }

        // Update beakers, pouring streams, and cumulative simulated soil loss
        for (let i = 0; i < 4; i++) {
          const z = ZONES[i];
          state.soilLoss[i] += z.lossRate * intensityFactor * dt;

          const fillRate = (0.012 + i * 0.008) * intensityFactor * dt;
          state.waterLevel[i] = Math.min(0.95, state.waterLevel[i] + fillRate);

          const wm = beakerWaterMeshes[i];
          wm.scale.y = state.waterLevel[i];
          wm.position.y = 0.11 + (state.waterLevel[i] * 1.2) / 2;

          const sm = beakerSedimentMeshes[i];
          const sedRatio = Math.min(0.95, (state.soilLoss[i] / 65));
          sm.scale.y = Math.max(0.01, sedRatio);
          sm.position.y = 0.11 + (sm.scale.y * 0.55) / 2;

          pourStreamMeshes[i].material.opacity = 0.45 + i * 0.14;
        }

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.2) {
          uiSyncAccum = 0;
          const mins = String(Math.floor(state.elapsedSeconds / 60)).padStart(2, '0');
          const secs = String(Math.floor(state.elapsedSeconds % 60)).padStart(2, '0');
          document.getElementById('sim-timer').textContent = `${mins}:${secs}`;
          updateMetricsUI();
        }
      } else {
        // Fade out rain & streams smoothly
        if (rainMat.opacity > 0.01) rainMat.opacity *= 0.88;
        pourStreamMeshes.forEach(m => { if (m.material.opacity > 0.01) m.material.opacity *= 0.86; });
        runoffParticles.forEach(p => { if (p.material.opacity > 0.01) p.material.opacity *= 0.88; });
        soilParticles.forEach(p => { if (p.material.opacity > 0.01) p.material.opacity *= 0.88; });
      }

      renderer.render(scene, camera);
    }

    window.addEventListener('load', () => {
      if (window.lucide) window.lucide.createIcons();
      resizeRenderer();
      selectZone(0, false);
      updateRainUI();
      requestAnimationFrame(animate);
    });
