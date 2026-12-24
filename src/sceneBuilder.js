import * as THREE from 'three';

function matteMat(color, roughness = 0.88, metalness = 0.04, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness,
    metalness,
    ...extra,
  });
}

function statusColor(status, neutralHex = '#CBCFC9') {
  if (status === 'fail') return '#DC5346';
  if (status === 'warn') return '#E5AE3A';
  if (status === 'ok') return '#44B990';
  return neutralHex;
}

/**
 * Helper to create a dynamic indexed BufferGeometry for a set of quads (or triangles)
 * whose vertices can be updated in-place every time a slider changes (zero GC).
 */
function createDynamicSurface(quadCount, material) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(quadCount * 4 * 3);
  const indices = [];
  for (let q = 0; q < quadCount; q++) {
    const b = q * 4;
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, geo, positions };
}

/**
 * Writes a quad (v0, v1, v2, v3 in CCW order when viewed from outside/above) into a BufferAttribute.
 */
function setQuad(positions, quadIndex, p0, p1, p2, p3) {
  const o = quadIndex * 12;
  positions[o + 0] = p0[0]; positions[o + 1] = p0[1]; positions[o + 2] = p0[2];
  positions[o + 3] = p1[0]; positions[o + 4] = p1[1]; positions[o + 5] = p1[2];
  positions[o + 6] = p2[0]; positions[o + 7] = p2[1]; positions[o + 8] = p2[2];
  positions[o + 9] = p3[0]; positions[o + 10] = p3[1]; positions[o + 11] = p3[2];
}

function finishSurface(surf) {
  surf.geo.attributes.position.needsUpdate = true;
  surf.geo.computeVertexNormals();
  surf.geo.computeBoundingSphere();
}

/**
 * Architectural-Model Sunny Summer Downtown Plaza & Watertight ADA Curb Ramp Diorama.
 * Every concrete surface (sidewalk, landing, ramp run, triangular flares, curb returns,
 * and gutter apron) shares exact mathematical edge vertices so there are ZERO gaps,
 * ZERO overlapping polygons, and ZERO Z-fighting at any slider setting.
 */
export function buildAdaPlazaDiorama(scene, options = {}) {
  const isMobile = Boolean(options.isMobile);

  // Dark crisp slate void framing the sunlit architectural diorama slab
  scene.background = new THREE.Color('#27343D');
  scene.fog = new THREE.Fog('#27343D', 95, 210);

  const hemiLight = new THREE.HemisphereLight('#F2F7FC', '#876F58', 0.92);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFEED6', 2.35);
  sunLight.position.set(32, 46, 26);
  sunLight.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 125;
  const sd = 25;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);

  const coolFill = new THREE.DirectionalLight('#A9CAE6', 0.48);
  coolFill.position.set(-28, 22, -24);
  scene.add(coolFill);

  // =========================================================================
  // 1. LAYERED DIORAMA STRATA BASE, ASPHALT STREET & REAR BRICK PLAZA
  // =========================================================================
  const SLAB_W = 36;
  const SLAB_D = 30;
  const Y_ROAD = 0.12;
  const Y_FLOW = 0.02;
  const Y_WALK = 0.90;
  const Z_CURB = 2.80;
  const Z_GUTTER_OUT = 4.25;
  const Z_PLAZA_SEAM = -6.80;
  const HALF_W = 2.40; // Main curb ramp width = 4.80 units

  // Subgrade earth + clay + crushed aggregate subbase (cleanly stacked, zero overlap)
  const earthBase = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 2.5, SLAB_D),
    matteMat('#4A3D34', 0.96, 0.02)
  );
  earthBase.position.y = -2.85;
  scene.add(earthBase);

  const clayLayer = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 1.15, SLAB_D),
    matteMat('#8C5B3E', 0.94, 0.02)
  );
  clayLayer.position.y = -1.025;
  scene.add(clayLayer);

  const gravelLayer = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 0.45, SLAB_D),
    matteMat('#8A8E91', 0.93, 0.03)
  );
  gravelLayer.position.y = -0.225;
  scene.add(gravelLayer);

  // Asphalt street strictly from z = Z_GUTTER_OUT (4.25) to +15.0
  const roadDepth = 15.0 - Z_GUTTER_OUT;
  const asphalt = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 0.14, roadDepth),
    matteMat('#43484F', 0.89, 0.04)
  );
  asphalt.position.set(0, 0.05, Z_GUTTER_OUT + roadDepth / 2);
  asphalt.receiveShadow = true;
  scene.add(asphalt);

  // Crisp continental ladder crosswalk, stop bar & double yellow centerline
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#EFF3F6' });
  const yellowMat = new THREE.MeshBasicMaterial({ color: '#E8B838' });
  for (let z = 5.1; z <= 13.0; z += 1.55) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.025, 0.68), stripeMat);
    bar.position.set(0, Y_ROAD + 0.014, z);
    scene.add(bar);
  }
  const stopBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 8.6), stripeMat);
  stopBar.position.set(-4.5, Y_ROAD + 0.014, 9.0);
  scene.add(stopBar);

  [-0.14, 0.14].forEach((dz) => {
    const dblLine = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 0.025, 0.12), yellowMat);
    dblLine.position.set(0, Y_ROAD + 0.014, 14.15 + dz);
    scene.add(dblLine);
  });

  // Rear Brick Plaza strictly from z = -15.0 to Z_PLAZA_SEAM (-6.80) — ZERO overlap with sidewalk!
  const plazaDepth = Z_PLAZA_SEAM - (-15.0);
  const brickMat = matteMat('#AE664A', 0.91, 0.02);
  const rearPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, Y_WALK, plazaDepth),
    brickMat
  );
  rearPlaza.position.set(0, Y_WALK / 2, -15.0 + plazaDepth / 2);
  rearPlaza.receiveShadow = true;
  scene.add(rearPlaza);

  // Crisp limestone banding trim along the plaza-to-sidewalk seam
  const seamTrim = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 0.03, 0.24),
    matteMat('#DDD7CA', 0.88, 0.02)
  );
  seamTrim.position.set(0, Y_WALK + 0.008, Z_PLAZA_SEAM - 0.12);
  seamTrim.receiveShadow = true;
  scene.add(seamTrim);

  // Subtle brick paver joint lines across the rear plaza for architectural craft
  const groutMat = new THREE.MeshBasicMaterial({ color: '#8F5039' });
  for (let z = -14.0; z <= -7.6; z += 1.6) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W - 0.2, 0.015, 0.04), groutMat);
    line.position.set(0, Y_WALK + 0.005, z);
    scene.add(line);
  }
  for (let x = -16; x <= 16; x += 2.0) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, plazaDepth - 0.3), groutMat);
    line.position.set(x, Y_WALK + 0.005, -15.0 + plazaDepth / 2);
    scene.add(line);
  }

  // =========================================================================
  // 2. WATERTIGHT PROCEDURAL SIDEWALK + CURB RAMP + FLARES + GUTTER SURFACES
  // =========================================================================
  const walkMat = matteMat('#D3D3CC', 0.88, 0.03);
  const curbFaceMat = matteMat('#B8B9B3', 0.88, 0.03);
  const rampMat = matteMat('#C8CCC6', 0.84, 0.03);
  const landMat = matteMat('#C8CCC6', 0.84, 0.03);
  const flareMat = matteMat('#C2C6C0', 0.86, 0.03);
  const gutterMat = matteMat('#B9BDB8', 0.86, 0.04);
  const staticGutterMat = matteMat('#B6BAB6', 0.88, 0.04);

  // Concrete backing fill under the sidewalk belt so side-cutaway edges are solid concrete
  const walkCore = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 0.04, Z_GUTTER_OUT - Z_PLAZA_SEAM),
    matteMat('#A5A8A4', 0.92, 0.03)
  );
  walkCore.position.set(0, -0.02, (Z_PLAZA_SEAM + Z_GUTTER_OUT) / 2);
  scene.add(walkCore);

  // Dynamic watertight surfaces:
  // - sidewalkSurf: 11 quads (left deck, right deck, rear strip behind landing, left/right outer side skirts, left/right front curb faces, left/right flare-cheek vertical faces, left/right rear-landing step walls)
  const sidewalkSurf = createDynamicSurface(11, walkMat);
  scene.add(sidewalkSurf.mesh);

  // - curbSurf: 4 quads (left curb front face, right curb front face, left flare curb-return triangle, right flare curb-return triangle)
  const curbSurf = createDynamicSurface(4, curbFaceMat);
  scene.add(curbSurf.mesh);

  // - landingSurf: 1 quad (top turning landing)
  const landingSurf = createDynamicSurface(1, landMat);
  scene.add(landingSurf.mesh);

  // - rampSurf: 1 quad (main sloped curb ramp)
  const rampSurf = createDynamicSurface(1, rampMat);
  scene.add(rampSurf.mesh);

  // - flareSurf: 2 quads (left flared wing, right flared wing — welded edge-to-edge!)
  const flareSurf = createDynamicSurface(2, flareMat);
  scene.add(flareSurf.mesh);

  // - gutterCenterSurf: 3 quads (center gutter pan + left/right triangular gutter transition wedges to static gutter)
  const gutterCenterSurf = createDynamicSurface(3, gutterMat);
  scene.add(gutterCenterSurf.mesh);

  // - gutterSideSurf: 2 quads (left static gutter pan, right static gutter pan)
  const gutterSideSurf = createDynamicSurface(2, staticGutterMat);
  scene.add(gutterSideSurf.mesh);

  // Concrete expansion/control joints on outer sidewalk decks (static, well clear of dynamic flares)
  const jointMat = new THREE.MeshBasicMaterial({ color: '#9EA19C' });
  [-15.0, -12.0, -9.0, 9.0, 12.0, 15.0].forEach((jx) => {
    const j = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.015, Z_CURB - Z_PLAZA_SEAM - 0.1), jointMat);
    j.position.set(jx, Y_WALK + 0.005, (Z_CURB + Z_PLAZA_SEAM) / 2);
    scene.add(j);
  });
  [-12.6, 12.6].forEach((sx) => {
    const j = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.015, 0.045), jointMat);
    j.position.set(sx, Y_WALK + 0.005, -2.0);
    scene.add(j);
  });

  // Cast-iron Storm Drain Drop Inlet neatly embedded in the right gutter at x = 8.4 (zero overlap!)
  const inletGroup = new THREE.Group();
  inletGroup.position.set(8.4, 0.075, 3.45);
  const inletFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 1.18), matteMat('#5F666D', 0.78, 0.25));
  inletGroup.add(inletFrame);
  const inletHole = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.07, 0.86), matteMat('#191D21', 0.95, 0.05));
  inletGroup.add(inletHole);
  for (let i = -0.78; i <= 0.78; i += 0.26) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.085, 0.88), matteMat('#3B4148', 0.65, 0.45));
    bar.position.set(i, 0.01, 0);
    inletGroup.add(bar);
  }
  // Curb throat hood on the curb face behind the grate
  const throat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 0.16), matteMat('#23282E', 0.9, 0.1));
  throat.position.set(0, 0.14, -0.64);
  inletGroup.add(throat);
  scene.add(inletGroup);

  // =========================================================================
  // 3. YELLOW 3D DETECTABLE WARNING PAD (DWP) CONFORMING TO THE RAMP PLANE
  // =========================================================================
  const dwpGroup = new THREE.Group();
  const dwpBase = new THREE.Mesh(
    new THREE.BoxGeometry(4.55, 0.045, 1.32),
    matteMat('#EAB92C', 0.7, 0.06)
  );
  dwpBase.receiveShadow = true;
  dwpGroup.add(dwpBase);

  const domeGeo = new THREE.CylinderGeometry(0.065, 0.105, 0.05, 6);
  const domeMat = matteMat('#D39C18', 0.68, 0.08);
  const domes = new THREE.InstancedMesh(domeGeo, domeMat, 5 * 14);
  const dummy = new THREE.Object3D();
  let di = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 14; c++) {
      dummy.position.set(-2.02 + c * 0.31, 0.042, -0.48 + r * 0.24);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      domes.setMatrixAt(di++, dummy.matrix);
    }
  }
  dwpGroup.add(domes);
  scene.add(dwpGroup);

  // Dynamic rainwater ponding puddle neatly inside the gutter flowline trough
  const pondMat = new THREE.MeshStandardMaterial({
    color: '#3F86B0',
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const pondMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), pondMat);
  pondMesh.position.set(0, Y_FLOW + 0.08, 3.38);
  pondMesh.scale.set(2.55, 1, 0.62);
  pondMesh.visible = false;
  scene.add(pondMesh);

  // =========================================================================
  // 4. HIGH-CRAFT DOWNTOWN STOREFRONTS (MULLIONS, AWNINGS, DOORS, ROOFTOP)
  // =========================================================================
  const glassMat = matteMat('#496E88', 0.22, 0.35);
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: '#D8B97E',
    emissive: '#B8893D',
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.2,
    flatShading: true,
  });
  const creamMat = matteMat('#E6DEC8', 0.88, 0.03);
  const darkMetal = matteMat('#31383F', 0.62, 0.42);
  const woodDoorMat = matteMat('#6E4932', 0.85, 0.05);

  function addStorefront({ x, z, w, h, d, wallHex, awningHex, trimHex = '#E6DEC8', stories = 2, hasSkylight = false }) {
    const g = new THREE.Group();
    g.position.set(x, Y_WALK, z);

    // Main masonry shell
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matteMat(wallHex, 0.9, 0.02));
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Stone base plinth & mid belt course
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.55, d + 0.14), matteMat(trimHex, 0.88, 0.02));
    plinth.position.y = 0.275;
    g.add(plinth);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.24, d + 0.2), matteMat(trimHex, 0.88, 0.02));
    belt.position.y = 3.55;
    g.add(belt);

    // Stepped roof parapet & cornice cap
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.38, d + 0.44), matteMat(trimHex, 0.86, 0.03));
    cornice.position.y = h + 0.16;
    cornice.castShadow = true;
    g.add(cornice);

    const roofTar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.08, d - 0.5), matteMat('#4D5359', 0.94, 0.02));
    roofTar.position.y = h + 0.02;
    g.add(roofTar);

    // Striped awning with valance
    const awW = w - 1.0;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(awW, 0.18, 1.55), matteMat(awningHex, 0.78, 0.05));
    awning.position.set(0, 3.05, d / 2 + 0.72);
    awning.rotation.x = 0.3;
    awning.castShadow = true;
    g.add(awning);

    const valance = new THREE.Mesh(new THREE.BoxGeometry(awW, 0.34, 0.08), matteMat(awningHex, 0.78, 0.05));
    valance.position.set(0, 2.7, d / 2 + 1.44);
    g.add(valance);

    // White stripe accents on awning
    const stripes = Math.floor(awW / 1.4);
    for (let s = 0; s < stripes; s++) {
      const sx = -awW / 2 + (awW / stripes) * (s + 0.5);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 1.56), creamMat);
      st.position.set(sx, 3.055, d / 2 + 0.72);
      st.rotation.x = 0.3;
      g.add(st);
    }

    // Ground-floor bays: center doorway + flanking warm display windows with mullions
    const bays = Math.max(3, Math.round(w / 3.4));
    const doorIdx = Math.floor(bays / 2);
    for (let i = 0; i < bays; i++) {
      const bx = -w / 2 + (w / bays) * (i + 0.5);
      if (i === doorIdx) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.45, 0.16), darkMetal);
        frame.position.set(bx, 1.28, d / 2 + 0.04);
        g.add(frame);
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.25, 0.18), woodDoorMat);
        door.position.set(bx, 1.22, d / 2 + 0.05);
        g.add(door);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.2), warmGlassMat);
        glass.position.set(bx, 1.55, d / 2 + 0.06);
        g.add(glass);
      } else {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.95, 0.14), darkMetal);
        frame.position.set(bx, 1.55, d / 2 + 0.04);
        g.add(frame);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(1.98, 1.68, 0.16), warmGlassMat);
        pane.position.set(bx, 1.55, d / 2 + 0.06);
        g.add(pane);
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.72, 0.19), darkMetal);
        mullion.position.set(bx, 1.55, d / 2 + 0.07);
        g.add(mullion);
      }

      // Upper story windows with stone sills & headers
      for (let st = 0; st < stories - 1; st++) {
        const wy = 5.15 + st * 2.85;
        if (wy + 1.0 > h) continue;
        const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.72, 0.14), creamMat);
        wFrame.position.set(bx, wy, d / 2 + 0.04);
        g.add(wFrame);
        const wPane = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.46, 0.16), glassMat);
        wPane.position.set(bx, wy, d / 2 + 0.06);
        g.add(wPane);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 0.28), creamMat);
        sill.position.set(bx, wy - 0.88, d / 2 + 0.12);
        g.add(sill);
      }
    }

    // Rooftop mechanical details (HVAC unit + fan + optional skylight)
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.92, 1.6), matteMat('#8E969C', 0.78, 0.24));
    hvac.position.set(w * 0.22, h + 0.5, -0.35);
    hvac.castShadow = true;
    g.add(hvac);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 10), darkMetal);
    fan.position.set(w * 0.22, h + 0.98, -0.35);
    g.add(fan);

    if (hasSkylight) {
      const sky = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 1.5), glassMat);
      sky.position.set(-w * 0.18, h + 0.3, 0.1);
      g.add(sky);
    }

    scene.add(g);
  }

  addStorefront({ x: -11.6, z: -12.2, w: 11.6, h: 7.9, d: 4.9, wallHex: '#B66047', awningHex: '#2C6B62', stories: 2 });
  addStorefront({ x: 0.2, z: -12.2, w: 11.0, h: 10.2, d: 4.9, wallHex: '#DDD0B7', awningHex: '#B54738', stories: 3, hasSkylight: true });
  addStorefront({ x: 11.7, z: -12.2, w: 11.2, h: 7.4, d: 4.9, wallHex: '#8498A5', awningHex: '#356088', stories: 2 });

  // =========================================================================
  // 5. DENSE STREETSCAPE PROPS (PLACED CLEAR OF MAX DYNAMIC FLARE EXTENT)
  // =========================================================================
  // 4 Sculpted 3-tone trees in chamfered stone planters
  const planterCoords = [[-14.2, -3.4], [-9.4, -3.4], [9.4, -3.4], [14.2, -3.4]];
  const trunkMat = matteMat('#543E2E', 0.94, 0.02);
  const foliageMats = [
    matteMat('#3A6035', 0.9, 0.02),
    matteMat('#4D7642', 0.9, 0.02),
    matteMat('#2E4E2A', 0.9, 0.02),
  ];

  planterCoords.forEach(([px, pz], idx) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(px, Y_WALK, pz);
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.48, 2.5), creamMat);
    box.position.y = 0.24;
    box.castShadow = true;
    box.receiveShadow = true;
    pGroup.add(box);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.12, 2.68), matteMat('#EFE9D9', 0.86, 0.02));
    rim.position.y = 0.50;
    rim.castShadow = true;
    pGroup.add(rim);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 2.15), matteMat('#594230'));
    soil.position.y = 0.52;
    pGroup.add(soil);

    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.4, 6), trunkMat);
    tr.position.y = 1.65;
    tr.castShadow = true;
    pGroup.add(tr);

    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 0), foliageMats[idx % 3]);
    c1.position.set(0, 3.45, 0);
    c1.castShadow = true;
    pGroup.add(c1);
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 0), foliageMats[(idx + 1) % 3]);
    c2.position.set(0.5, 4.3, -0.35);
    c2.castShadow = true;
    pGroup.add(c2);
    const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), foliageMats[(idx + 2) % 3]);
    c3.position.set(-0.55, 4.0, 0.35);
    c3.castShadow = true;
    pGroup.add(c3);

    scene.add(pGroup);
  });

  // Protective cast-iron bollards (outside max flare extent x = ±6.2)
  [-8.0, -6.9, 6.9, 8.0].forEach((bx) => {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.15, 8), darkMetal);
    bol.position.set(bx, Y_WALK + 0.575, 2.15);
    bol.castShadow = true;
    scene.add(bol);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), matteMat('#C8A24B', 0.4, 0.6));
    cap.position.set(bx, Y_WALK + 1.16, 2.15);
    scene.add(cap);
  });

  // Pedestrian WALK / DON'T WALK signal pole on the west corner
  const pedPole = new THREE.Group();
  pedPole.position.set(-6.75, Y_WALK, 1.0);
  const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.1, 8), darkMetal);
  pPost.position.y = 2.05;
  pPost.castShadow = true;
  pedPole.add(pPost);
  const pHead = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.46), darkMetal);
  pHead.position.set(0, 3.65, 0.25);
  pHead.castShadow = true;
  pedPole.add(pHead);
  const pLens = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.05), new THREE.MeshBasicMaterial({ color: '#F4F8FA' }));
  pLens.position.set(0, 3.65, 0.49);
  pedPole.add(pLens);
  const pBtnBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.18), matteMat('#E6B830', 0.65, 0.2));
  pBtnBox.position.set(0.16, 1.45, 0.08);
  pedPole.add(pBtnBox);
  scene.add(pedPole);

  // Slatted wood benches & vintage streetlamps
  const slatMat = matteMat('#8E623E', 0.88, 0.04);
  [-11.8, 11.8].forEach((bx) => {
    const bench = new THREE.Group();
    bench.position.set(bx, Y_WALK, -5.6);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.72), slatMat);
    seat.position.y = 0.52;
    seat.castShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.52, 0.12), slatMat);
    back.position.set(0, 0.85, -0.32);
    back.rotation.x = -0.15;
    back.castShadow = true;
    bench.add(back);
    [-1.05, 1.05].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.68), darkMetal);
      leg.position.set(lx, 0.27, 0);
      bench.add(leg);
    });
    scene.add(bench);

    // Vintage streetlamp
    const lamp = new THREE.Group();
    lamp.position.set(bx, Y_WALK, 0.65);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.9, 8), darkMetal);
    base.position.y = 0.45;
    base.castShadow = true;
    lamp.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.6, 8), darkMetal);
    shaft.position.y = 3.0;
    shaft.castShadow = true;
    lamp.add(shaft);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFF5D6' }));
    globe.position.y = 5.45;
    lamp.add(globe);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.22, 8), darkMetal);
    cap.position.y = 5.82;
    lamp.add(cap);
    scene.add(lamp);
  });

  // Detailed Fire Hydrant (east corner) & Trash Bin (west)
  const hyd = new THREE.Group();
  hyd.position.set(10.6, Y_WALK, 1.85);
  const hydBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.88, 8), matteMat('#CC3A2D', 0.6, 0.22));
  hydBody.position.y = 0.44;
  hydBody.castShadow = true;
  hyd.add(hydBody);
  const hydCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.18, 8), matteMat('#D84638', 0.55, 0.25));
  hydCap.position.y = 0.94;
  hyd.add(hydCap);
  const hydNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.58, 6).rotateZ(Math.PI / 2), matteMat('#B53024', 0.6, 0.25));
  hydNoz.position.y = 0.66;
  hyd.add(hydNoz);
  scene.add(hyd);

  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 1.05, 8), darkMetal);
  bin.position.set(-9.4, Y_WALK + 0.525, -5.6);
  bin.castShadow = true;
  scene.add(bin);

  // Two Field Inspection Cones & Yellow 4-ft Smart Level resting on the sidewalk edge
  const coneMat = matteMat('#E66C24', 0.72, 0.05);
  [[-6.4, -0.8], [6.4, -0.8]].forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, Y_WALK, cz);
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.52), matteMat('#2C3035'));
    cBase.position.y = 0.03;
    cg.add(cBase);
    const cTop = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.72, 8), coneMat);
    cTop.position.y = 0.42;
    cTop.castShadow = true;
    cg.add(cTop);
    const cBand = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.16, 8), stripeMat);
    cBand.position.y = 0.52;
    cg.add(cBand);
    scene.add(cg);
  });

  // Yellow Digital Smart Level resting directly on the curb ramp to reinforce the inspection theme!
  const smartLevel = new THREE.Group();
  const lvlBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.65), matteMat('#F2C224', 0.5, 0.2));
  smartLevel.add(lvlBar);
  const lvlScreen = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.08, 0.34), new THREE.MeshBasicMaterial({ color: '#1F2C26' }));
  lvlScreen.position.y = 0.03;
  smartLevel.add(lvlScreen);
  scene.add(smartLevel);

  // Detailed Low-Poly Delivery Van stopped politely behind the white stop bar
  const van = new THREE.Group();
  van.position.set(-9.8, Y_ROAD, 8.6);
  const vanShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 3.0).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#1D2227', transparent: true, opacity: 0.42, depthWrite: false })
  );
  vanShadow.position.y = 0.02;
  van.add(vanShadow);

  const vanBox = new THREE.Mesh(new THREE.BoxGeometry(3.7, 2.15, 2.25), matteMat('#EAECEE', 0.65, 0.08));
  vanBox.position.set(-0.75, 1.55, 0);
  vanBox.castShadow = false;
  van.add(vanBox);
  const vanStripe = new THREE.Mesh(new THREE.BoxGeometry(3.74, 0.28, 2.27), matteMat('#356E96', 0.6, 0.1));
  vanStripe.position.set(-0.75, 1.25, 0);
  van.add(vanStripe);
  const vanCab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.55, 2.1), matteMat('#E0E4E8', 0.6, 0.1));
  vanCab.position.set(1.95, 1.22, 0);
  van.add(vanCab);
  const vanWind = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 1.82), glassMat);
  vanWind.position.set(2.81, 1.48, 0);
  van.add(vanWind);
  const vanBumper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 2.18), darkMetal);
  vanBumper.position.set(2.86, 0.56, 0);
  van.add(vanBumper);
  [-0.78, 0.78].forEach((hz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.34), new THREE.MeshBasicMaterial({ color: '#FFF4C2' }));
    hl.position.set(2.84, 0.88, hz);
    van.add(hl);
  });
  const wheelGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.32, 12).rotateX(Math.PI / 2);
  const tireMat = matteMat('#23272C', 0.9, 0.05);
  [[-1.75, -1.06], [-1.75, 1.06], [1.85, -1.06], [1.85, 1.06]].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(wheelGeo, tireMat);
    wh.position.set(wx, 0.44, wz);
    van.add(wh);
  });
  scene.add(van);

  // =========================================================================
  // 6. ANIMATED LOW-POLY WHEELCHAIR USER (CONFORMS TO EXACT RAMP SURFACE!)
  // =========================================================================
  const wcGroup = new THREE.Group();
  const wcShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.75, 14).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#1B2025', transparent: true, opacity: 0.35, depthWrite: false })
  );
  wcShadow.position.y = 0.03;
  wcGroup.add(wcShadow);

  const wcWheelGeo = new THREE.TorusGeometry(0.45, 0.065, 6, 14).rotateY(Math.PI / 2);
  const wcMat = matteMat('#2A3138', 0.58, 0.42);
  const wL = new THREE.Mesh(wcWheelGeo, wcMat);
  wL.position.set(-0.46, 0.46, 0);
  const wR = wL.clone();
  wR.position.x = 0.46;
  wcGroup.add(wL, wR);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.13, 0.76), matteMat('#296C9E'));
  seat.position.set(0, 0.70, 0);
  wcGroup.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.80, 0.12), matteMat('#296C9E'));
  back.position.set(0, 1.10, -0.34);
  wcGroup.add(back);
  const person = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.74, 0.40), matteMat('#E09F26'));
  person.position.set(0, 1.16, 0.04);
  wcGroup.add(person);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.23, 0), matteMat('#DAB292'));
  head.position.set(0, 1.75, 0.06);
  wcGroup.add(head);
  scene.add(wcGroup);

  // World-space anchor positions for projected 3D engineering callout badges
  const anchors = {
    run: new THREE.Vector3(0, 1.1, 0.5),
    cross: new THREE.Vector3(1.6, 1.1, 1.2),
    flare: new THREE.Vector3(-4.0, 1.1, 1.2),
    land: new THREE.Vector3(0, 1.4, -3.5),
    gutter: new THREE.Vector3(0.0, 0.55, 3.8),
  };

  let wcZ = 3.2;
  let wcDir = -1;
  let _lastTime = 0;
  let _lastGeomKey = '';

  // Helper to evaluate exact ramp surface height at any (x, z) inside the ramp/landing/gutter
  let geomCache = {
    zTop: -1.6,
    zLandBack: -4.6,
    yTopL: Y_WALK,
    yTopR: Y_WALK,
    yBotL: Y_FLOW,
    yBotR: Y_FLOW,
    yGutterOut: Y_ROAD,
  };

  function rebuildWatertightGeometry(state) {
    // 1. Exact ramp run length (shorter & steeper as runSlopePct rises)
    const runLen = THREE.MathUtils.clamp((8.3 / state.runSlopePct) * 3.85, 2.05, 4.95);
    const zBot = Z_CURB; // 2.80
    const zTop = zBot - runLen;

    // 2. Exact turning landing depth behind ramp top
    const landLen = THREE.MathUtils.clamp(state.landingWidthFt * 0.56, 1.35, 3.55);
    const zLandBack = Math.max(Z_PLAZA_SEAM + 0.18, zTop - landLen);

    // 3. Exact flared wing width (narrower & steeper as flareSlopePct rises)
    const flareW = THREE.MathUtils.clamp((10.0 / state.flareSlopePct) * 2.45, 1.35, 3.45);
    const xRampL = -HALF_W;
    const xRampR = HALF_W;
    const xFlareL = xRampL - flareW;
    const xFlareR = xRampR + flareW;

    // 4. Exact cross slope tilt across the ramp width (welded smoothly to landing & flares!)
    const crossTilt = (state.crossSlopePct / 100) * 4.8 * 1.45; // visually legible cant
    const yTopL = THREE.MathUtils.clamp(Y_WALK - crossTilt * 0.45, 0.55, Y_WALK + 0.25);
    const yTopR = THREE.MathUtils.clamp(Y_WALK + crossTilt * 0.45, 0.55, Y_WALK + 0.25);
    const yBotL = Y_FLOW;
    const yBotR = Y_FLOW;

    // 5. Gutter counter-slope rise at street edge (z = Z_GUTTER_OUT)
    const gutterRise = THREE.MathUtils.clamp((state.gutterSlopePct / 100) * 1.45 * 2.4, 0.06, 0.34);
    const yGutterOut = Y_FLOW + gutterRise;

    geomCache = { zTop, zLandBack, yTopL, yTopR, yBotL, yBotR, yGutterOut };

    // --- A. SIDEWALK DECKS & OUTER SKIRTS (11 quads, ZERO overlap) ---
    const sp = sidewalkSurf.positions;
    // q0: Left sidewalk top deck (x: -18 to xFlareL, z: Z_PLAZA_SEAM to zBot)
    setQuad(sp, 0, [-18, Y_WALK, Z_PLAZA_SEAM], [-18, Y_WALK, zBot], [xFlareL, Y_WALK, zBot], [xFlareL, Y_WALK, Z_PLAZA_SEAM]);
    // q1: Right sidewalk top deck (x: xFlareR to +18, z: Z_PLAZA_SEAM to zBot)
    setQuad(sp, 1, [xFlareR, Y_WALK, Z_PLAZA_SEAM], [xFlareR, Y_WALK, zBot], [18, Y_WALK, zBot], [18, Y_WALK, Z_PLAZA_SEAM]);
    // q2: Concrete strip directly behind turning landing (x: xRampL to xRampR, z: Z_PLAZA_SEAM to zLandBack)
    setQuad(sp, 2, [xRampL, Y_WALK, Z_PLAZA_SEAM], [xRampL, Y_WALK, zLandBack], [xRampR, Y_WALK, zLandBack], [xRampR, Y_WALK, Z_PLAZA_SEAM]);
    // q3: Left transition concrete flanking landing (x: xFlareL to xRampL, z: Z_PLAZA_SEAM to zTop)
    setQuad(sp, 3, [xFlareL, Y_WALK, Z_PLAZA_SEAM], [xFlareL, Y_WALK, zTop], [xRampL, yTopL, zTop], [xRampL, Y_WALK, Z_PLAZA_SEAM]);
    // q4: Right transition concrete flanking landing (x: xRampR to xFlareR, z: Z_PLAZA_SEAM to zTop)
    setQuad(sp, 4, [xRampR, Y_WALK, Z_PLAZA_SEAM], [xRampR, yTopR, zTop], [xFlareR, Y_WALK, zTop], [xFlareR, Y_WALK, Z_PLAZA_SEAM]);
    // q5: Left outer diorama edge skirt (x = -18)
    setQuad(sp, 5, [-18, 0, Z_PLAZA_SEAM], [-18, 0, zBot], [-18, Y_WALK, zBot], [-18, Y_WALK, Z_PLAZA_SEAM]);
    // q6: Right outer diorama edge skirt (x = +18)
    setQuad(sp, 6, [18, Y_WALK, Z_PLAZA_SEAM], [18, Y_WALK, zBot], [18, 0, zBot], [18, 0, Z_PLAZA_SEAM]);
    // q7: Left transition cheek along landing back-left
    setQuad(sp, 7, [xRampL, Y_WALK, Z_PLAZA_SEAM], [xRampL, Y_WALK, zLandBack], [xRampL, yTopL, zTop], [xRampL, Y_WALK, Z_PLAZA_SEAM]);
    // q8: Right transition cheek along landing back-right
    setQuad(sp, 8, [xRampR, Y_WALK, Z_PLAZA_SEAM], [xRampR, yTopR, zTop], [xRampR, Y_WALK, zLandBack], [xRampR, Y_WALK, Z_PLAZA_SEAM]);
    // q9: Left gutter outer side skirt (x = -18, z: zBot to Z_GUTTER_OUT)
    setQuad(sp, 9, [-18, 0, zBot], [-18, 0, Z_GUTTER_OUT], [-18, Y_ROAD, Z_GUTTER_OUT], [-18, Y_FLOW, zBot]);
    // q10: Right gutter outer side skirt (x = +18, z: zBot to Z_GUTTER_OUT)
    setQuad(sp, 10, [18, Y_FLOW, zBot], [18, Y_ROAD, Z_GUTTER_OUT], [18, 0, Z_GUTTER_OUT], [18, 0, zBot]);
    finishSurface(sidewalkSurf);

    // --- B. CURB FACES & FLARE CURB RETURNS (4 quads along z = zBot) ---
    const cp = curbSurf.positions;
    // q0: Left full-height curb face
    setQuad(cp, 0, [-18, Y_WALK, zBot], [-18, Y_FLOW, zBot], [xFlareL, Y_FLOW, zBot], [xFlareL, Y_WALK, zBot]);
    // q1: Right full-height curb face
    setQuad(cp, 1, [xFlareR, Y_WALK, zBot], [xFlareR, Y_FLOW, zBot], [18, Y_FLOW, zBot], [18, Y_WALK, zBot]);
    // q2: Left flare curb-return wedge (tapers smoothly from Y_WALK down to yBotL!)
    setQuad(cp, 2, [xFlareL, Y_WALK, zBot], [xFlareL, Y_FLOW, zBot], [xRampL, yBotL, zBot], [xRampL, yBotL, zBot]);
    // q3: Right flare curb-return wedge
    setQuad(cp, 3, [xRampR, yBotR, zBot], [xRampR, yBotR, zBot], [xFlareR, Y_FLOW, zBot], [xFlareR, Y_WALK, zBot]);
    finishSurface(curbSurf);

    // --- C. TOP TURNING LANDING (1 quad welded seamlessly to ramp top & rear strip) ---
    const lp = landingSurf.positions;
    setQuad(lp, 0, [xRampL, Y_WALK, zLandBack], [xRampL, yTopL, zTop], [xRampR, yTopR, zTop], [xRampR, Y_WALK, zLandBack]);
    finishSurface(landingSurf);

    // --- D. MAIN CURB RAMP RUN (1 quad welded seamlessly to landing & gutter flowline) ---
    const rp = rampSurf.positions;
    setQuad(rp, 0, [xRampL, yTopL, zTop], [xRampL, yBotL, zBot], [xRampR, yBotR, zBot], [xRampR, yTopR, zTop]);
    finishSurface(rampSurf);

    // --- E. LEFT & RIGHT FLARED WINGS (2 quads welded seamlessly to ramp & sidewalks!) ---
    const fp = flareSurf.positions;
    setQuad(fp, 0, [xFlareL, Y_WALK, zTop], [xFlareL, Y_WALK, zBot], [xRampL, yBotL, zBot], [xRampL, yTopL, zTop]);
    setQuad(fp, 1, [xRampR, yTopR, zTop], [xRampR, yBotR, zBot], [xFlareR, Y_WALK, zBot], [xFlareR, Y_WALK, zTop]);
    finishSurface(flareSurf);

    // --- F. CENTER GUTTER COUNTER-SLOPE APRON & SIDE GUTTERS (ZERO GAP!) ---
    const gp = gutterCenterSurf.positions;
    // q0: Center apron directly in front of ramp (pitches up to yGutterOut at street edge)
    setQuad(gp, 0, [xRampL, yBotL, zBot], [xRampL, yGutterOut, Z_GUTTER_OUT], [xRampR, yGutterOut, Z_GUTTER_OUT], [xRampR, yBotR, zBot]);
    // q1: Left gutter transition wedge (smoothly blends yGutterOut to Y_ROAD)
    setQuad(gp, 1, [xFlareL, Y_FLOW, zBot], [xFlareL, Y_ROAD, Z_GUTTER_OUT], [xRampL, yGutterOut, Z_GUTTER_OUT], [xRampL, yBotL, zBot]);
    // q2: Right gutter transition wedge
    setQuad(gp, 2, [xRampR, yBotR, zBot], [xRampR, yGutterOut, Z_GUTTER_OUT], [xFlareR, Y_ROAD, Z_GUTTER_OUT], [xFlareR, Y_FLOW, zBot]);
    finishSurface(gutterCenterSurf);

    const gsp = gutterSideSurf.positions;
    setQuad(gsp, 0, [-18, Y_FLOW, zBot], [-18, Y_ROAD, Z_GUTTER_OUT], [xFlareL, Y_ROAD, Z_GUTTER_OUT], [xFlareL, Y_FLOW, zBot]);
    setQuad(gsp, 1, [xFlareR, Y_FLOW, zBot], [xFlareR, Y_ROAD, Z_GUTTER_OUT], [18, Y_ROAD, Z_GUTTER_OUT], [18, Y_FLOW, zBot]);
    finishSurface(gutterSideSurf);

    // --- G. ALIGN YELLOW DETECTABLE WARNING PAD & SMART LEVEL FLUSH TO RAMP PLANE ---
    const yTopMid = (yTopL + yTopR) * 0.5;
    const yBotMid = (yBotL + yBotR) * 0.5;
    const runAngle = Math.atan2(yTopMid - yBotMid, zBot - zTop);
    const crossAngle = Math.atan2(yTopR - yTopL, xRampR - xRampL);

    const dwpZ = zBot - 0.80;
    const tDwp = THREE.MathUtils.clamp((zBot - dwpZ) / (zBot - zTop), 0, 1);
    const dwpY = THREE.MathUtils.lerp(yBotMid, yTopMid, tDwp) + 0.032;
    dwpGroup.position.set(0, dwpY, dwpZ);
    dwpGroup.rotation.set(runAngle, 0, crossAngle * tDwp);

    // Place the yellow 4-ft Smart Level cleanly on the right edge of the ramp
    const lvlZ = (zTop + zBot) * 0.5 - 0.15;
    const tLvl = THREE.MathUtils.clamp((zBot - lvlZ) / (zBot - zTop), 0, 1);
    const lvlY = THREE.MathUtils.lerp(yBotMid, yTopMid, tLvl) + (yTopR - yTopMid) * tLvl * 0.78 + 0.075;
    smartLevel.position.set(1.88, lvlY, lvlZ);
    smartLevel.rotation.set(runAngle, 0, crossAngle * tLvl);

    // Update 3D callout anchors cleanly spaced so they don't collide
    anchors.run.set(-0.6, (yTopMid + yBotMid) * 0.5 + 0.82, (zTop + zBot) * 0.5 + 0.15);
    anchors.cross.set(3.85, yTopR + 0.55, zTop + 0.65);
    anchors.flare.set(xRampL - flareW * 0.65, Y_WALK + 0.65, (zTop + zBot) * 0.5 - 0.1);
    anchors.land.set(0.2, Y_WALK + 1.05, (zTop + zLandBack) * 0.5 - 0.35);
    anchors.gutter.set(-0.2, yGutterOut + 0.42, Z_GUTTER_OUT - 0.15);
  }

  return {
    anchors,
    update(state, ada, timeSec) {
      const dt = Math.min(0.05, Math.max(0, timeSec - _lastTime));
      _lastTime = timeSec;

      const geomKey = `${state.runSlopePct}|${state.crossSlopePct}|${state.flareSlopePct}|${state.landingWidthFt}|${state.gutterSlopePct}`;
      if (geomKey !== _lastGeomKey) {
        _lastGeomKey = geomKey;
        rebuildWatertightGeometry(state);
      }

      // Ponding puddle visibility & subtle water height inside gutter trough
      pondMesh.visible = state.showPonding && ada.hasPonding;
      if (pondMesh.visible) {
        pondMesh.position.y = Y_FLOW + 0.06 + Math.sin(timeSec * 2.2) * 0.004;
      }

      // Heatmap colors on each watertight slab surface
      const useHeat = state.showHeatmap;
      rampMat.color.set(useHeat ? statusColor(ada.runStatus) : '#CBCFC9');
      landMat.color.set(useHeat ? statusColor(ada.landStatus) : '#CBCFC9');
      flareMat.color.set(useHeat ? statusColor(ada.flareStatus) : '#C4C8C2');
      gutterMat.color.set(useHeat ? statusColor(ada.gutterStatus) : '#B8BCB7');

      // Wheelchair traverses smoothly along exact interpolated ramp/landing/gutter elevation!
      wcGroup.visible = state.showWheelchair;
      if (state.showWheelchair) {
        const slopePenalty = Math.max(0.45, 1.0 - (state.runSlopePct - 6.0) * 0.06);
        wcZ += wcDir * 2.15 * slopePenalty * dt;
        const zMin = geomCache.zLandBack + 0.45;
        const zMax = 5.4;
        if (wcZ < zMin) { wcZ = zMin; wcDir = 1; }
        if (wcZ > zMax) { wcZ = zMax; wcDir = -1; }

        const yTopMid = (geomCache.yTopL + geomCache.yTopR) * 0.5;
        let wy = Y_ROAD;
        let pitch = 0;
        let roll = 0;

        if (wcZ <= geomCache.zTop) {
          // On top landing
          const tL = THREE.MathUtils.clamp((geomCache.zTop - wcZ) / Math.max(0.2, geomCache.zTop - geomCache.zLandBack), 0, 1);
          wy = THREE.MathUtils.lerp(yTopMid, Y_WALK, tL);
          roll = Math.atan2(geomCache.yTopR - geomCache.yTopL, HALF_W * 2) * (1 - tL);
        } else if (wcZ <= Z_CURB) {
          // On main sloped ramp
          const tR = THREE.MathUtils.clamp((Z_CURB - wcZ) / Math.max(0.2, Z_CURB - geomCache.zTop), 0, 1);
          wy = THREE.MathUtils.lerp(Y_FLOW, yTopMid, tR);
          pitch = Math.atan2(yTopMid - Y_FLOW, Z_CURB - geomCache.zTop);
          roll = Math.atan2(geomCache.yTopR - geomCache.yTopL, HALF_W * 2) * tR;
        } else if (wcZ <= Z_GUTTER_OUT) {
          // Crossing gutter counter-slope apron
          const tG = (wcZ - Z_CURB) / (Z_GUTTER_OUT - Z_CURB);
          wy = THREE.MathUtils.lerp(Y_FLOW, geomCache.yGutterOut, tG);
          pitch = -Math.atan2(geomCache.yGutterOut - Y_FLOW, Z_GUTTER_OUT - Z_CURB);
        } else {
          wy = Y_ROAD;
        }

        wcGroup.position.set(-0.35, wy + 0.02, wcZ);
        wcGroup.rotation.y = wcDir > 0 ? 0 : Math.PI;
        wcGroup.rotation.x = wcDir > 0 ? pitch : -pitch;
        wcGroup.rotation.z = wcDir > 0 ? roll : -roll;
      }
    },
  };
}
