/**
 * SevakOS Hero 3D Scene
 * Lightweight Three.js visualization — "Heartbeat of Community Relief"
 * Uses a network of pulsing nodes connected by animated lines
 */

class SevakHero3D {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas || typeof THREE === 'undefined') return;

    this.mouse = { x: 0, y: 0 };
    this.targetRotation = { x: 0, y: 0 };
    this.rotation = { x: 0, y: 0 };
    this.nodes = [];
    this.connections = [];
    this.pulses = [];
    this.animFrame = null;
    this.active = true;

    this.init();
    this.createScene();
    this.bindEvents();
    this.animate();
  }

  init() {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.canvas.offsetWidth, this.canvas.offsetHeight);
    this.renderer.setClearColor(0x000000, 0);

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      60,
      this.canvas.offsetWidth / this.canvas.offsetHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 0, 18);

    // Lights
    const ambientLight = new THREE.AmbientLight(0x111122, 2);
    this.scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x00d4ff, 3, 60);
    pointLight1.position.set(8, 8, 8);
    this.scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xbf00ff, 2, 60);
    pointLight2.position.set(-8, -6, 4);
    this.scene.add(pointLight2);

    this.pointLight1 = pointLight1;
  }

  createScene() {
    this.createNetworkNodes();
    this.createConnections();
    this.createParticleField();
    this.createCentralOrb();
  }

  createCentralOrb() {
    // Central pulsing orb — the "heart" of SevakOS
    const geometry = new THREE.SphereGeometry(1.2, 32, 32);
    const material = new THREE.MeshPhongMaterial({
      color: 0x00d4ff,
      emissive: 0x003344,
      shininess: 120,
      transparent: true,
      opacity: 0.85,
      wireframe: false
    });
    this.centralOrb = new THREE.Mesh(geometry, material);
    this.scene.add(this.centralOrb);

    // Wireframe overlay
    const wireGeo = new THREE.SphereGeometry(1.25, 16, 16);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00d4ff,
      wireframe: true,
      transparent: true,
      opacity: 0.15
    });
    this.wireOrb = new THREE.Mesh(wireGeo, wireMat);
    this.scene.add(this.wireOrb);

    // Outer ring
    const ringGeo = new THREE.TorusGeometry(2.2, 0.04, 8, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00d4ff,
      transparent: true,
      opacity: 0.5
    });
    this.ring1 = new THREE.Mesh(ringGeo, ringMat);
    this.ring1.rotation.x = Math.PI / 2;
    this.scene.add(this.ring1);

    const ring2Geo = new THREE.TorusGeometry(2.8, 0.025, 8, 64);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xbf00ff,
      transparent: true,
      opacity: 0.3
    });
    this.ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    this.ring2.rotation.x = Math.PI / 6;
    this.ring2.rotation.z = Math.PI / 4;
    this.scene.add(this.ring2);
  }

  createNetworkNodes() {
    // Layer data — each node represents a module
    const nodeData = [
      { pos: [-5, 3, -2], color: 0x00d4ff, label: 'FieldMind', size: 0.35, module: 'fieldmind' },
      { pos: [4, 3.5, -1], color: 0xffa502, label: 'NeedPulse', size: 0.32, module: 'needpulse' },
      { pos: [5.5, -2, 0], color: 0xff4757, label: 'CrisisGrid', size: 0.38, module: 'crisisgrid' },
      { pos: [-4.5, -3.5, -1], color: 0xbf00ff, label: 'KarmaDAO', size: 0.35, module: 'karmadao' },
      { pos: [-2, 5, 2], color: 0x2ed573, size: 0.22, module: 'sensor' },
      { pos: [3, -5, 1], color: 0x2ed573, size: 0.2, module: 'sensor' },
      { pos: [-6, 0, 0], color: 0x2ed573, size: 0.18, module: 'sensor' },
      { pos: [7, 1, -2], color: 0x2ed573, size: 0.2, module: 'sensor' },
      { pos: [0, -6, 1], color: 0x2ed573, size: 0.22, module: 'sensor' },
      { pos: [-3, -1, 4], color: 0x00d4ff, size: 0.16, module: 'data' },
      { pos: [2, 2, 3], color: 0xffa502, size: 0.14, module: 'data' },
      { pos: [-1, 4, -3], color: 0xbf00ff, size: 0.15, module: 'data' },
      { pos: [4, -2, 3], color: 0xff4757, size: 0.18, module: 'data' },
      { pos: [-4, 2, 3], color: 0x2ed573, size: 0.14, module: 'data' },
      { pos: [1, -3, -4], color: 0x00d4ff, size: 0.12, module: 'data' },
    ];

    nodeData.forEach((nd, i) => {
      const geometry = new THREE.SphereGeometry(nd.size, 16, 16);
      const material = new THREE.MeshPhongMaterial({
        color: nd.color,
        emissive: nd.color,
        emissiveIntensity: 0.4,
        shininess: 80,
        transparent: true,
        opacity: 0.9
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...nd.pos);
      mesh.userData = { ...nd, originalPos: [...nd.pos], phase: Math.random() * Math.PI * 2, speed: 0.3 + Math.random() * 0.4 };
      this.scene.add(mesh);
      this.nodes.push(mesh);

      // Glow sphere
      const glowGeo = new THREE.SphereGeometry(nd.size * 2.5, 8, 8);
      const glowMat = new THREE.MeshBasicMaterial({
        color: nd.color,
        transparent: true,
        opacity: 0.05
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.position.set(...nd.pos);
      this.scene.add(glow);
      mesh.userData.glow = glow;
    });
  }

  createConnections() {
    // Connect main module nodes to center
    const mainModules = [0, 1, 2, 3];
    const sensorNodes = [4, 5, 6, 7, 8];
    const dataNodes = [9, 10, 11, 12, 13, 14];

    // Main modules to center
    mainModules.forEach(i => {
      this.addConnection(this.nodes[i].position, new THREE.Vector3(0, 0, 0), 0x00d4ff, 0.4);
    });

    // Main modules to each other
    const mainPairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
    mainPairs.forEach(([a, b]) => {
      const col = [0x00d4ff, 0xffa502, 0xff4757, 0xbf00ff][Math.floor(Math.random() * 4)];
      this.addConnection(this.nodes[a].position, this.nodes[b].position, col, 0.2);
    });

    // Sensor nodes to nearest main
    sensorNodes.forEach((si, idx) => {
      const mainIdx = idx % mainModules.length;
      this.addConnection(this.nodes[si].position, this.nodes[mainModules[mainIdx]].position, 0x2ed573, 0.15);
    });

    // Data nodes to nearby nodes
    dataNodes.forEach((di, idx) => {
      const targetIdx = mainModules[idx % mainModules.length];
      this.addConnection(this.nodes[di].position, this.nodes[targetIdx].position, 0x2ed573, 0.1);
    });
  }

  addConnection(from, to, color, opacity) {
    const points = [from.clone(), to.clone()];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity
    });
    const line = new THREE.Line(geometry, material);
    this.scene.add(line);
    this.connections.push({ line, from: from.clone(), to: to.clone(), color, opacity });
  }

  createParticleField() {
    const count = 200;
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0x00d4ff,
      size: 0.08,
      transparent: true,
      opacity: 0.4,
      sizeAttenuation: true
    });

    this.particles = new THREE.Points(geometry, material);
    this.scene.add(this.particles);
  }

  spawnPulse(fromNodeIdx, toNodeIdx, color) {
    if (!this.nodes[fromNodeIdx] || !this.nodes[toNodeIdx]) return;
    const from = this.nodes[fromNodeIdx].position.clone();
    const to = this.nodes[toNodeIdx].position.clone();

    const geometry = new THREE.SphereGeometry(0.12, 8, 8);
    const material = new THREE.MeshBasicMaterial({ color: color || 0x00d4ff, transparent: true, opacity: 0.9 });
    const pulse = new THREE.Mesh(geometry, material);
    pulse.position.copy(from);

    this.scene.add(pulse);
    this.pulses.push({
      mesh: pulse,
      from: from.clone(),
      to: to.clone(),
      progress: 0,
      speed: 0.008 + Math.random() * 0.012,
      color
    });
  }

  triggerDataFlow() {
    // Simulate data flowing through the pipeline
    const flows = [
      [4, 0, 0x2ed573],
      [0, 1, 0x00d4ff],
      [1, 2, 0xffa502],
      [2, 3, 0xff4757],
      [3, 1, 0xbf00ff],
      [5, 2, 0x2ed573],
    ];
    flows.forEach(([from, to, color]) => {
      setTimeout(() => this.spawnPulse(from, to, color), Math.random() * 2000);
    });
  }

  bindEvents() {
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    window.addEventListener('resize', () => this.onResize());
  }

  onResize() {
    const w = this.canvas.offsetWidth;
    const h = this.canvas.offsetHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  animate() {
    if (!this.active) return;
    this.animFrame = requestAnimationFrame(() => this.animate());

    const t = Date.now() * 0.001;

    // Smooth mouse follow
    this.targetRotation.x = this.mouse.y * 0.4;
    this.targetRotation.y = this.mouse.x * 0.6;
    this.rotation.x += (this.targetRotation.x - this.rotation.x) * 0.05;
    this.rotation.y += (this.targetRotation.y - this.rotation.y) * 0.05;

    // Scene group rotation
    this.scene.rotation.x = this.rotation.x;
    this.scene.rotation.y = this.rotation.y + t * 0.05;

    // Central orb pulse
    if (this.centralOrb) {
      const pulse = 1 + Math.sin(t * 1.5) * 0.06;
      this.centralOrb.scale.setScalar(pulse);
      this.centralOrb.material.emissiveIntensity = 0.3 + Math.sin(t * 2) * 0.2;
      this.wireOrb.scale.setScalar(pulse * 1.02);
      this.ring1.rotation.y = t * 0.4;
      this.ring2.rotation.z = t * 0.3;
    }

    // Animate nodes
    this.nodes.forEach((node, i) => {
      const ud = node.userData;
      const floatY = Math.sin(t * ud.speed + ud.phase) * 0.15;
      const floatX = Math.cos(t * ud.speed * 0.7 + ud.phase) * 0.1;
      node.position.set(
        ud.originalPos[0] + floatX,
        ud.originalPos[1] + floatY,
        ud.originalPos[2]
      );
      if (ud.glow) {
        ud.glow.position.copy(node.position);
        ud.glow.material.opacity = 0.04 + Math.sin(t * 2 + ud.phase) * 0.02;
      }

      // Pulse emissive for main modules
      if (i < 4) {
        node.material.emissiveIntensity = 0.3 + Math.sin(t * 2 + i * 1.5) * 0.2;
      }
    });

    // Animate pulses
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.progress += p.speed;
      if (p.progress >= 1) {
        this.scene.remove(p.mesh);
        this.pulses.splice(i, 1);
        continue;
      }
      p.mesh.position.lerpVectors(p.from, p.to, p.progress);
      p.mesh.material.opacity = 0.9 * (1 - p.progress * 0.5);
    }

    // Spawn pulses periodically
    if (Math.random() < 0.02) {
      const pairs = [[4, 0], [0, 1], [1, 2], [2, 3], [5, 2], [6, 3], [7, 1]];
      const pair = pairs[Math.floor(Math.random() * pairs.length)];
      const colors = [0x00d4ff, 0xffa502, 0xff4757, 0xbf00ff, 0x2ed573];
      this.spawnPulse(pair[0], pair[1], colors[Math.floor(Math.random() * colors.length)]);
    }

    // Particle rotation
    if (this.particles) {
      this.particles.rotation.y = t * 0.02;
      this.particles.rotation.x = t * 0.01;
    }

    // Moving point light
    if (this.pointLight1) {
      this.pointLight1.position.x = Math.sin(t * 0.5) * 12;
      this.pointLight1.position.y = Math.cos(t * 0.3) * 8;
    }

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this.active = false;
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
  }
}

// Initialize on load
let hero3D;
document.addEventListener('DOMContentLoaded', () => {
  hero3D = new SevakHero3D('heroCanvas');

  // Trigger data flow animation when mock data is generated
  document.addEventListener('sevakos:data-flow', () => {
    if (hero3D) hero3D.triggerDataFlow();
  });
});
