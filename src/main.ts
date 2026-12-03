import * as THREE from 'three';
import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <div class="hud">
    <div class="brand">MOTOR <span>RASTA</span></div>
    <div class="score-card"><small>RIDE SCORE</small><strong id="score">0000</strong></div>
    <div class="notice" id="notice">Near-miss bonus +50</div>
    <div class="fuel"><div class="fuel-head"><span>FUEL</span><strong id="fuelText">100%</strong></div><div class="fuel-track"><div class="fuel-fill" id="fuelFill"></div></div></div>
    <div class="speed"><strong id="speed">0</strong><small id="speedMode">KM/H</small></div>
  </div>
  <div class="menu" id="menu">
    <div class="menu-card">
      <div class="eyebrow">Night Ride 01</div>
      <h1>MOTOR <span>RASTA</span></h1>
      <p>Dodge the interceptors, collect fuel cans, and stay on the road to finish your ride.</p>
      <label class="player-name-label" for="playerName">RIDER NAME</label>
      <input id="playerName" class="player-name-input" type="text" maxlength="24" autocomplete="nickname" />
      <small class="device-note">Your name is saved for this browser and device.</small>
      <button class="start" id="start">START RIDE</button>
      <button class="secondary" id="menuLeaderboard">LEADERBOARD</button>
      <div class="controls"><span><kbd>W</kbd><kbd>↑</kbd> Accelerate</span><span><kbd>A</kbd><kbd>D</kbd> Steer</span><span><kbd>S</kbd><kbd>↓</kbd> Brake / Reverse</span></div>
    </div>
  </div>
  <div class="mobile-controls">
    <div class="steer"><button data-key="KeyA">◀</button><button data-key="KeyD">▶</button></div>
    <div class="pedals"><button data-key="KeyS">▼</button><button data-key="KeyW">▲</button></div>
  </div>
  <div class="game-over" id="gameOver">
    <div class="menu-card">
      <div class="eyebrow">Ride ended</div>
      <h1>OFF ROAD</h1>
      <p>The pursuit caught up. Refuel, dodge the interceptors, and try again.</p>
      <p class="score-save-status" id="scoreSaveStatus" role="status" aria-live="polite"></p>
      <button class="secondary retry-save" id="retryScoreSave" hidden>RETRY SCORE SAVE</button>
      <button class="secondary" id="gameOverLeaderboard">LEADERBOARD</button>
      <button class="start" id="restart">RIDE AGAIN</button>
    </div>
  </div>
  <div class="leaderboard-page" id="leaderboardPage" aria-hidden="true">
    <section class="leaderboard-card" aria-labelledby="leaderboardTitle">
      <div class="leaderboard-heading">
        <div>
          <div class="eyebrow">Motor Rasta</div>
          <h1 id="leaderboardTitle">Rider board</h1>
        </div>
        <button class="secondary close-leaderboard" id="closeLeaderboard">BACK</button>
      </div>
      <div class="leaderboard-tabs" role="tablist" aria-label="Leaderboard order">
        <button class="active" id="topScoresTab" type="button" role="tab" aria-selected="true">TOP SCORES</button>
        <button id="recentRidersTab" type="button" role="tab" aria-selected="false">RECENT RIDERS</button>
      </div>
      <p class="leaderboard-description" id="leaderboardDescription">Best score per device, with each rider listed once.</p>
      <div class="leaderboard-message" id="leaderboardMessage" role="status" aria-live="polite"></div>
      <div class="leaderboard-table-wrap">
        <table class="leaderboard-table">
          <thead>
            <tr><th>POS.</th><th>RIDER</th><th>BEST SCORE</th><th>PLAYS</th><th>LAST PLAYED</th></tr>
          </thead>
          <tbody id="leaderboardRows"></tbody>
        </table>
      </div>
      <button class="secondary refresh-leaderboard" id="refreshLeaderboard" type="button">REFRESH</button>
    </section>
  </div>
`;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x92b6d4);
scene.fog = new THREE.Fog(0x92b6d4, 90, 260);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 7, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xddeeff, 0x334433, 2));
const sun = new THREE.DirectionalLight(0xfff1c7, 2.5);
sun.position.set(-20, 35, 15);
sun.castShadow = false;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const roadLength = 260;
const roadStartZ = -100;
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(22, roadLength),
  new THREE.MeshStandardMaterial({ color: 0x30343a, roughness: 0.9 })
);
road.rotation.x = -Math.PI / 2;
road.position.z = roadStartZ;
road.receiveShadow = true;
scene.add(road);

const roadDashes: THREE.Mesh[] = [];
const roadsideObjects: THREE.Group[] = [];
const roadsideSurfaces: THREE.Mesh[] = [];
for (let i = 0; i < 32; i++) {
  const dash = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 4),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  dash.rotation.x = -Math.PI / 2;
  dash.position.set(0, 0.012, 25 - i * 8);
  scene.add(dash);
  roadDashes.push(dash);
}

for (const x of [-12.5, 12.5]) {
  const curb = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.25, roadLength),
    new THREE.MeshStandardMaterial({ color: 0xe0c98d })
  );
  curb.position.set(x, 0.12, roadStartZ);
  curb.receiveShadow = true;
  scene.add(curb);
  roadsideSurfaces.push(curb);
}

for (const x of [-15.3, 15.3]) {
  const sidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(4, roadLength),
    new THREE.MeshStandardMaterial({ color: 0xc3b89e, roughness: 0.92 })
  );
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(x, 0.008, roadStartZ);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);
  roadsideSurfaces.push(sidewalk);
}

const towerTrim = new THREE.MeshStandardMaterial({ color: 0xc8d7dc, metalness: 0.65, roughness: 0.28 });
const podiumMaterial = new THREE.MeshStandardMaterial({ color: 0xc1a77d, roughness: 0.72 });
const windowMaterial = new THREE.MeshStandardMaterial({ color: 0x294a60, metalness: 0.35, roughness: 0.2 });
const towerProfiles: Array<Array<[number, number]>> = [
  [[0.28, 1], [0.22, 0.84], [0.2, 0.68], [0.17, 0.52], [0.13, 0.36]],
  [[0.48, 1], [0.3, 0.8], [0.22, 0.62]],
  [[0.72, 1], [0.28, 0.72]],
  [[0.52, 1], [0.28, 0.9], [0.2, 0.72]]
];

function addBuilding(x: number, z: number, width: number, height: number, color: number, style: number) {
  const building = new THREE.Group();
  building.position.set(x, 0, z);
  const depth = width * 0.72;
  const podiumHeight = 1.8;
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(width * 1.04, podiumHeight, depth * 1.04),
    podiumMaterial
  );
  podium.position.y = podiumHeight / 2;
  building.add(podium);

  const glass = new THREE.MeshStandardMaterial({ color, metalness: 0.48, roughness: 0.24 });
  const profiles = style % 7 === 0 ? towerProfiles[0] : towerProfiles[1 + (style % 3)];
  const towerHeight = height - podiumHeight;
  const roadSide = x > 0 ? -1 : 1;
  let baseY = podiumHeight;

  for (const [heightRatio, widthScale] of profiles) {
    const sectionHeight = towerHeight * heightRatio;
    const sectionWidth = width * widthScale;
    const sectionDepth = depth * widthScale;
    const section = new THREE.Mesh(
      new THREE.BoxGeometry(sectionWidth, sectionHeight, sectionDepth),
      glass
    );
    section.position.y = baseY + sectionHeight / 2;
    section.receiveShadow = true;
    building.add(section);

    for (let floor = 3; floor < sectionHeight; floor += 3) {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(sectionWidth + 0.08, 0.08, sectionDepth + 0.08),
        towerTrim
      );
      band.position.y = baseY + floor;
      building.add(band);
    }

    for (let floor = 1.2; floor < sectionHeight - 1; floor += 3) {
      const windows = new THREE.Mesh(
        new THREE.BoxGeometry(sectionWidth * 0.78, 1.35, 0.045),
        windowMaterial
      );
      windows.position.set(0, baseY + floor, sectionDepth / 2 + 0.035);
      building.add(windows);
    }

    for (const zOffset of [-sectionDepth * 0.38, 0, sectionDepth * 0.38]) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, sectionHeight, 0.12),
        towerTrim
      );
      fin.position.set(roadSide * (sectionWidth / 2 + 0.04), baseY + sectionHeight / 2, zOffset);
      building.add(fin);
    }
    baseY += sectionHeight;
  }

  if (style % 7 === 0) {
    const spireHeight = Math.min(14, width * 1.8);
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, width * 0.14, spireHeight, 8),
      towerTrim
    );
    spire.position.y = height + spireHeight / 2;
    building.add(spire);
  }

  scene.add(building);
  roadsideObjects.push(building);
}

const palmTrunk = new THREE.MeshStandardMaterial({ color: 0x795437, roughness: 0.88 });
const palmLeaves = new THREE.MeshStandardMaterial({ color: 0x247052, roughness: 0.72 });
const planterMaterial = new THREE.MeshStandardMaterial({ color: 0xd4c4a0, roughness: 0.8 });

function addPalm(x: number, z: number) {
  const palm = new THREE.Group();
  palm.position.set(x, 0, z);
  const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.36, 16), planterMaterial);
  planter.position.y = 0.2;
  palm.add(planter);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 6, 8), palmTrunk);
  trunk.position.y = 3.2;
  palm.add(trunk);
  const frondOrigin = new THREE.Vector3(0, 5.8, 0);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const direction = new THREE.Vector3(Math.cos(angle), 0.55, Math.sin(angle)).normalize();
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.22, 3.4, 5), palmLeaves);
    frond.position.copy(frondOrigin).addScaledVector(direction, 1.15);
    frond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    palm.add(frond);
  }
  scene.add(palm);
  roadsideObjects.push(palm);
}

const lampPoleMaterial = new THREE.MeshStandardMaterial({ color: 0x566575, metalness: 0.7, roughness: 0.3 });
const lampMaterial = new THREE.MeshStandardMaterial({ color: 0xffe1a1, emissive: 0xffbd55, emissiveIntensity: 1.4 });

function addStreetLight(x: number, z: number) {
  const lamp = new THREE.Group();
  lamp.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 6, 8), lampPoleMaterial);
  pole.position.y = 3;
  lamp.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.09, 0.09), lampPoleMaterial);
  arm.position.set(x > 0 ? -0.5 : 0.5, 5.9, 0);
  lamp.add(arm);
  const light = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.32), lampMaterial);
  light.position.set(x > 0 ? -1 : 1, 5.82, 0);
  lamp.add(light);
  scene.add(lamp);
  roadsideObjects.push(lamp);
}

const towerColors = [0x7197a8, 0x466b85, 0x9aa9a5, 0x668899, 0x8c9fa5];
for (let i = 0; i < 18; i++) {
  const z = 20 - i * 14;
  addBuilding(-22 - (i % 3) * 3, z, 6 + (i % 3) * 1.1, 25 + (i * 11) % 42, towerColors[i % towerColors.length], i);
  addBuilding(22 + (i % 3) * 2, z - 5, 5.8 + (i % 4) * 0.8, 30 + (i * 17) % 44, towerColors[(i + 2) % towerColors.length], i + 2);
}
for (let i = 0; i < 10; i++) {
  const z = 18 - i * 27;
  addPalm(-15.5, z);
  addPalm(15.5, z - 12);
  if (i % 2 === 0) {
    addStreetLight(-13.5, z - 8);
    addStreetLight(13.5, z - 20);
  }
}

const bike = new THREE.Group();
const black = new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.42, metalness: 0.5 });
const orange = new THREE.MeshStandardMaterial({ color: 0xd93624, roughness: 0.4, metalness: 0.2 });
const chrome = new THREE.MeshStandardMaterial({ color: 0xb8c1cc, roughness: 0.25, metalness: 0.8 });
const bikeWheels: Array<{ mesh: THREE.Mesh; radius: number }> = [];

for (const z of [-1.15, 1.15]) {
  const radius = z > 0 ? 0.56 : 0.45;
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.2, 24), black);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, radius, z);
  bike.add(wheel);
  bikeWheels.push({ mesh: wheel, radius });
  for (const side of [-1, 1]) {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 16), chrome);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(side * 0.02, radius, z);
    bike.add(hub);
  }
}

const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.72, 16), chrome);
engine.rotation.z = Math.PI / 2;
engine.position.set(0, 0.9, 0.25);
bike.add(engine);
const tank = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 14), orange);
tank.scale.set(0.78, 0.72, 1.18);
tank.position.set(0, 1.12, -0.28);
bike.add(tank);
const nose = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.96, 7), orange);
nose.rotation.x = -Math.PI / 2;
nose.position.set(0, 1.16, -1.13);
bike.add(nose);
for (const x of [-0.38, 0.38]) {
  const fairing = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), black);
  fairing.scale.set(0.8, 0.9, 1.45);
  fairing.position.set(x, 0.96, -0.52);
  bike.add(fairing);
  const turbine = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.52, 16, 1, true), chrome);
  turbine.rotation.x = Math.PI / 2;
  turbine.position.set(x, 1.04, 0.72);
  bike.add(turbine);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.035, 16), black);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(x, 1.04, 0.99);
  bike.add(exhaust);
}
const headlight = new THREE.Mesh(
  new THREE.BoxGeometry(0.34, 0.13, 0.06),
  new THREE.MeshStandardMaterial({ color: 0xfff1cc, emissive: 0xffd98a, emissiveIntensity: 1.8 })
);
headlight.position.set(0, 1.22, -1.56);
bike.add(headlight);
const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.82), black);
seat.position.set(0, 1.12, 0.65);
bike.add(seat);
const tail = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.3, 0.62), orange);
tail.position.set(0, 1.3, 0.88);
bike.add(tail);
for (const x of [-0.32, 0.32]) {
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.15, 10), chrome);
  fork.position.set(x, 0.95, -0.95);
  fork.rotation.x = -0.12;
  bike.add(fork);
}
const handle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.07), chrome);
handle.position.set(0, 1.38, -1);
bike.add(handle);
const suit = new THREE.MeshStandardMaterial({ color: 0x202832, roughness: 0.68 });
const riderTorso = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12), suit);
riderTorso.scale.set(0.78, 1.28, 0.76);
riderTorso.position.set(0, 1.68, 0.28);
riderTorso.rotation.x = -0.32;
bike.add(riderTorso);
const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.24, roughness: 0.25 }));
helmet.position.set(0, 2.25, 0);
bike.add(helmet);
const helmetNameCanvas = document.createElement('canvas');
helmetNameCanvas.width = 512;
helmetNameCanvas.height = 160;
const helmetNameContext = helmetNameCanvas.getContext('2d');
if (!helmetNameContext) throw new Error('Unable to create helmet name');
helmetNameContext.fillStyle = '#111827';
helmetNameContext.beginPath();
helmetNameContext.roundRect(8, 10, 496, 140, 24);
helmetNameContext.fill();
helmetNameContext.fillStyle = '#fbbf24';
helmetNameContext.font = '900 132px sans-serif';
helmetNameContext.textAlign = 'center';
helmetNameContext.textBaseline = 'middle';
helmetNameContext.fillText('Fahim', 256, 82);
const helmetNameTexture = new THREE.CanvasTexture(helmetNameCanvas);
helmetNameTexture.colorSpace = THREE.SRGBColorSpace;

const helmetNameWidth = 0.62;
const helmetNameHeight = 0.17;
const helmetNameSegmentsX = 24;
const helmetNameSegmentsY = 8;
const helmetNameRadius = 0.383;
const helmetNameCenterY = helmet.position.y + 0.08;
const helmetNamePositions: number[] = [];
const helmetNameUvs: number[] = [];
const helmetNameIndices: number[] = [];
for (let yIndex = 0; yIndex <= helmetNameSegmentsY; yIndex++) {
  const yOffset = -helmetNameHeight / 2 + yIndex / helmetNameSegmentsY * helmetNameHeight;
  for (let xIndex = 0; xIndex <= helmetNameSegmentsX; xIndex++) {
    const xOffset = -helmetNameWidth / 2 + xIndex / helmetNameSegmentsX * helmetNameWidth;
    const surfaceY = helmetNameCenterY - helmet.position.y + yOffset;
    const zOffset = Math.sqrt(helmetNameRadius ** 2 - xOffset ** 2 - surfaceY ** 2);
    helmetNamePositions.push(xOffset, helmetNameCenterY + yOffset, zOffset);
    helmetNameUvs.push(xIndex / helmetNameSegmentsX, yIndex / helmetNameSegmentsY);
  }
}
for (let yIndex = 0; yIndex < helmetNameSegmentsY; yIndex++) {
  for (let xIndex = 0; xIndex < helmetNameSegmentsX; xIndex++) {
    const lowerLeft = yIndex * (helmetNameSegmentsX + 1) + xIndex;
    const upperLeft = lowerLeft + helmetNameSegmentsX + 1;
    helmetNameIndices.push(
      lowerLeft, upperLeft, lowerLeft + 1,
      upperLeft, upperLeft + 1, lowerLeft + 1
    );
  }
}
const helmetNameGeometry = new THREE.BufferGeometry();
helmetNameGeometry.setAttribute('position', new THREE.Float32BufferAttribute(helmetNamePositions, 3));
helmetNameGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(helmetNameUvs, 2));
helmetNameGeometry.setIndex(helmetNameIndices);
helmetNameGeometry.computeVertexNormals();
const helmetName = new THREE.Mesh(
  helmetNameGeometry,
  new THREE.MeshBasicMaterial({ map: helmetNameTexture, transparent: true, side: THREE.DoubleSide, depthWrite: false })
);
helmetName.position.z = 0.005;
bike.add(helmetName);
const helmetStripe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.48, 0.64), orange);
helmetStripe.position.set(0, 2.25, 0.01);
bike.add(helmetStripe);
function addRiderLimb(start: THREE.Vector3, end: THREE.Vector3, radius: number) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const limb = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.8, radius, direction.length(), 8), suit);
  limb.position.copy(start).add(end).multiplyScalar(0.5);
  limb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  bike.add(limb);
}
for (const side of [-1, 1]) {
  addRiderLimb(
    new THREE.Vector3(side * 0.28, 1.92, 0.08),
    new THREE.Vector3(side * 0.38, 1.39, -0.88),
    0.14
  );
  addRiderLimb(
    new THREE.Vector3(side * 0.22, 1.35, 0.5),
    new THREE.Vector3(side * 0.32, 0.72, 0.95),
    0.17
  );
}
bike.position.set(0, 0, 4);
bike.traverse(object => {
  if (object instanceof THREE.Mesh) {
    object.castShadow = false;
    object.receiveShadow = false;
  }
});
scene.add(bike);

type Traffic = {
  mesh: THREE.Group;
  speed: number;
  passed: boolean;
  isChaser: boolean;
  crashed: boolean;
  crashTimer: number;
  crashDirection: number;
  chasePhase: number;
  spawnZ: number;
  spawnX: number;
  policeLights: THREE.Mesh[];
  wheels: THREE.Mesh[];
  generalCarSprite: THREE.Mesh | null;
  carLabel: THREE.Sprite | null;
  spriteVariant: number;
};
const traffic: Traffic[] = [];

const policeMarking = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to create police vehicle markings');
  context.fillStyle = '#10243a';
  context.fillRect(6, 6, 244, 52);
  context.fillStyle = '#f8fafc';
  context.font = 'bold 38px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('POLICE', 128, 34);
  return new THREE.CanvasTexture(canvas);
})();
const policeMarkingMaterial = new THREE.MeshBasicMaterial({
  map: policeMarking,
  side: THREE.DoubleSide,
  transparent: true
});
const policeRed = new THREE.MeshStandardMaterial({ color: 0xff334d, emissive: 0xff1025, emissiveIntensity: 0.3 });
const policeBlue = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x145dff, emissiveIntensity: 0.3 });
const carGlass = new THREE.MeshStandardMaterial({ color: 0x17232e, metalness: 0.35, roughness: 0.2 });
const carChrome = new THREE.MeshStandardMaterial({ color: 0xb8c4ce, metalness: 0.75, roughness: 0.25 });
const carLabelCanvas = document.createElement('canvas');
carLabelCanvas.width = 256;
carLabelCanvas.height = 64;
const carLabelContext = carLabelCanvas.getContext('2d');
if (!carLabelContext) throw new Error('Unable to create civilian car labels');
carLabelContext.fillStyle = '#10243a';
carLabelContext.fillRect(4, 4, 248, 56);
carLabelContext.strokeStyle = '#f8fafc';
carLabelContext.lineWidth = 3;
carLabelContext.strokeRect(4, 4, 248, 56);
carLabelContext.fillStyle = '#f8fafc';
carLabelContext.font = 'bold 34px sans-serif';
carLabelContext.textAlign = 'center';
carLabelContext.textBaseline = 'middle';
carLabelContext.fillText('Carcopolo', 128, 33);
const carLabelTexture = new THREE.CanvasTexture(carLabelCanvas);
carLabelTexture.colorSpace = THREE.SRGBColorSpace;
const carLabelMaterial = new THREE.SpriteMaterial({
  map: carLabelTexture,
  transparent: true,
  depthWrite: false
});

function makeTrafficVehicle(z: number, lane: number, style: number, isChaser: boolean) {
  const g = new THREE.Group();
  const width = style % 3 === 0 ? 2.1 : 1.9;
  const length = style % 2 === 0 ? 4.8 : 4.35;
  const civilianColors = [0x101318, 0xf0f0ed, 0xa31f2a];
  const civilianVariant = (style - 2) % civilianColors.length;
  const color = isChaser
    ? (style % 2 === 0 ? 0x12263a : 0xe7e9ed)
    : civilianColors[civilianVariant];
  const bodyMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.48 });
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1, 18, 12),
    bodyMaterial
  );
  body.scale.set(width * 0.52, 0.43, length * 0.52);
  body.position.y = 0.58;
  g.add(body);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), bodyMaterial);
  hood.scale.set(width * 0.47, 0.16, 0.78);
  hood.position.set(0, 0.9, 1.16);
  g.add(hood);
  const cabin = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), bodyMaterial);
  cabin.scale.set(width * 0.37, 0.36, 0.9);
  cabin.position.set(0, 1.13, -0.26);
  g.add(cabin);
  const roof = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), bodyMaterial);
  roof.scale.set(width * 0.3, 0.13, 0.46);
  roof.position.set(0, 1.43, -0.28);
  g.add(roof);
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.68, 0.48), carGlass);
  windshield.position.set(0, 1.27, 0.59);
  windshield.rotation.x = -0.28;
  g.add(windshield);
  const rearWindow = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.62, 0.42), carGlass);
  rearWindow.position.set(0, 1.26, -1.05);
  rearWindow.rotation.x = Math.PI + 0.28;
  g.add(rearWindow);
  for (const side of [-1, 1]) {
    const sideWindow = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.4), carGlass);
    sideWindow.position.set(side * (width * 0.38 + 0.012), 1.32, -0.24);
    sideWindow.rotation.y = side * Math.PI / 2;
    g.add(sideWindow);

    if (isChaser) {
      const marking = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.28), policeMarkingMaterial);
      marking.position.set(side * (width / 2 + 0.012), 0.78, -0.2);
      marking.rotation.y = side * Math.PI / 2;
      g.add(marking);
    }
  }
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.055), black);
  grille.position.set(0, 0.54, length * 0.42);
  g.add(grille);
  const headlightMaterial = new THREE.MeshStandardMaterial({ color: 0xeaf5ff, emissive: 0x91caff, emissiveIntensity: 1.2 });
  for (const side of [-1, 1]) {
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.06), headlightMaterial);
    headlight.position.set(side * 0.66, 0.77, length * 0.39);
    g.add(headlight);
    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.06), policeRed);
    taillight.position.set(side * 0.64, 0.77, -length * 0.39);
    g.add(taillight);
  }

  const policeLights: THREE.Mesh[] = [];
  let generalCarSprite: THREE.Mesh | null = null;
  let carLabel: THREE.Sprite | null = null;
  const spriteVariant = [2, 1, 0][civilianVariant] ?? 0;
  if (isChaser) {
    const sirenRedMaterial = policeRed.clone();
    const sirenBlueMaterial = policeBlue.clone();
    const lightbar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 0.28), black);
    lightbar.position.set(0, 1.55, -0.25);
    g.add(lightbar);
    for (const [x, material] of [[-0.24, sirenRedMaterial], [0.24, sirenBlueMaterial]] as const) {
      const light = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.24), material);
      light.position.set(x, 1.69, -0.25);
      g.add(light);
      policeLights.push(light);
    }
  } else {
    const spriteMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      alphaTest: 0.04,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    generalCarSprite = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.75), spriteMaterial);
    generalCarSprite.rotation.set(-Math.PI / 2, 0, Math.PI);
    generalCarSprite.position.y = 1.53;
    g.add(generalCarSprite);
    carLabel = new THREE.Sprite(carLabelMaterial);
    carLabel.position.set(0, 2.35, 0);
    carLabel.scale.set(2.3, 0.58, 1);
    carLabel.visible = false;
    g.add(carLabel);
  }

  const wheels: THREE.Mesh[] = [];
  for (const x of [-width * 0.48, width * 0.48]) for (const zz of [-1.35, 1.35]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 16), black);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.42, zz);
    g.add(wheel);
    wheels.push(wheel);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.255, 12), carChrome);
    rim.rotation.z = Math.PI / 2;
    rim.position.copy(wheel.position);
    g.add(rim);
  }
  g.position.set(lane * 5.2, 0, z);
  scene.add(g);
  traffic.push({
    mesh: g,
    speed: 12 + Math.random() * 10,
    passed: false,
    isChaser,
    crashed: false,
    crashTimer: 0,
    crashDirection: 0,
    chasePhase: style * 1.7,
    spawnZ: z,
    spawnX: lane * 5.2,
    policeLights,
    wheels,
    generalCarSprite,
    carLabel,
    spriteVariant
  });
}

[-30, -55, -82, -115, -145, -175].forEach((z, i) =>
  makeTrafficVehicle(z, i % 2 === 0 ? -1 : 1, i, i < 2)
);

new THREE.TextureLoader().load(
  '/assets/general-cars.png',
  sheet => {
    const crops = [
      { x: 26, y: 32, width: 128, height: 256 },
      { x: 195, y: 34, width: 130, height: 252 },
      { x: 365, y: 42, width: 129, height: 244 }
    ];
    const textures = crops.map(crop => {
      const canvas = document.createElement('canvas');
      canvas.width = crop.width;
      canvas.height = crop.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Unable to prepare civilian car images');
      context.drawImage(sheet.image, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
      const pixels = context.getImageData(0, 0, crop.width, crop.height);
      const background = [pixels.data[0], pixels.data[1], pixels.data[2]];
      for (let i = 0; i < pixels.data.length; i += 4) {
        const closeToBackground = Math.abs(pixels.data[i] - background[0]) < 22 &&
          Math.abs(pixels.data[i + 1] - background[1]) < 22 &&
          Math.abs(pixels.data[i + 2] - background[2]) < 22;
        if (pixels.data[i + 3] < 16 || closeToBackground) pixels.data[i + 3] = 0;
      }
      context.putImageData(pixels, 0, 0);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    });

    traffic.forEach(item => {
      if (item.isChaser || !item.generalCarSprite) return;
      const material = item.generalCarSprite.material;
      if (material instanceof THREE.MeshBasicMaterial) {
        material.map = textures[item.spriteVariant];
        material.opacity = 1;
        material.needsUpdate = true;
      }
    });
  },
  undefined,
  error => console.error('Unable to load civilian car images', error)
);

type FuelPickup = { mesh: THREE.Group; active: boolean; respawnTimer: number };
const fuelMaterial = new THREE.MeshStandardMaterial({
  color: 0x65e572,
  emissive: 0x1b8c37,
  emissiveIntensity: 0.8,
  metalness: 0.15,
  roughness: 0.35
});
const fuelPickupMesh = new THREE.Group();
const fuelCan = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.3), fuelMaterial);
fuelCan.position.y = 0.4;
fuelPickupMesh.add(fuelCan);
const fuelCanNeck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), fuelMaterial);
fuelCanNeck.position.set(0.12, 0.84, 0);
fuelPickupMesh.add(fuelCanNeck);
const fuelCanHandle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), black);
fuelCanHandle.position.set(-0.15, 0.77, 0);
fuelPickupMesh.add(fuelCanHandle);
const fuelHalo = new THREE.Mesh(
  new THREE.TorusGeometry(0.62, 0.055, 8, 24),
  new THREE.MeshBasicMaterial({ color: 0x9cff9d })
);
fuelHalo.rotation.x = Math.PI / 2;
fuelHalo.position.y = 0.42;
fuelPickupMesh.add(fuelHalo);
fuelPickupMesh.position.set(-5.2, 0, -75);
scene.add(fuelPickupMesh);
const fuelPickup: FuelPickup = { mesh: fuelPickupMesh, active: true, respawnTimer: 0 };

const keys: Record<string, boolean> = {};
addEventListener('keydown', e => { keys[e.code] = true; });
addEventListener('keyup', e => { keys[e.code] = false; });

document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(button => {
  const code = button.dataset.key!;
  const press = (e: Event) => { e.preventDefault(); keys[code] = true; };
  const release = (e: Event) => { e.preventDefault(); keys[code] = false; };
  button.addEventListener('pointerdown', press);
  button.addEventListener('pointerup', release);
  button.addEventListener('pointerleave', release);
});

const menu = document.querySelector<HTMLDivElement>('#menu')!;
const scoreEl = document.querySelector<HTMLElement>('#score')!;
const speedEl = document.querySelector<HTMLElement>('#speed')!;
const speedModeEl = document.querySelector<HTMLElement>('#speedMode')!;
const fuelEl = document.querySelector<HTMLElement>('#fuelFill')!;
const fuelText = document.querySelector<HTMLElement>('#fuelText')!;
const notice = document.querySelector<HTMLElement>('#notice')!;
const gameOver = document.querySelector<HTMLDivElement>('#gameOver')!;
const playerNameInput = document.querySelector<HTMLInputElement>('#playerName')!;
const scoreSaveStatus = document.querySelector<HTMLElement>('#scoreSaveStatus')!;
const retryScoreSaveButton = document.querySelector<HTMLButtonElement>('#retryScoreSave')!;
const leaderboardPage = document.querySelector<HTMLDivElement>('#leaderboardPage')!;
const leaderboardRows = document.querySelector<HTMLTableSectionElement>('#leaderboardRows')!;
const leaderboardMessage = document.querySelector<HTMLElement>('#leaderboardMessage')!;
const leaderboardDescription = document.querySelector<HTMLElement>('#leaderboardDescription')!;
const topScoresTab = document.querySelector<HTMLButtonElement>('#topScoresTab')!;
const recentRidersTab = document.querySelector<HTMLButtonElement>('#recentRidersTab')!;

const deviceIdStorageKey = 'motor-rasta-device-id';
const usernameStorageKey = 'motor-rasta-username';
let deviceId = localStorage.getItem(deviceIdStorageKey);
if (!deviceId) {
  deviceId = crypto.randomUUID();
  localStorage.setItem(deviceIdStorageKey, deviceId);
}
const defaultUsername = `Rider-${deviceId.slice(0, 4).toUpperCase()}`;
playerNameInput.value = localStorage.getItem(usernameStorageKey) ?? defaultUsername;
localStorage.setItem(usernameStorageKey, playerNameInput.value);

let running = false;
let crashing = false;
let crashDirection = 1;
let speed = 0;
let laneOffset = 0;
let score = 0;
let fuel = 100;
let elapsed = 0;
let runId = crypto.randomUUID();
let rideSaved = false;
let savingRide = false;

type LeaderboardEntry = {
  position: number;
  deviceId: string;
  username: string;
  bestScore: number;
  plays: number;
  lastPlayed: string;
};

function isLeaderboardEntry(value: unknown): value is LeaderboardEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return Number.isInteger(entry.position) &&
    typeof entry.deviceId === 'string' &&
    typeof entry.username === 'string' &&
    Number.isInteger(entry.bestScore) &&
    Number.isInteger(entry.plays) &&
    typeof entry.lastPlayed === 'string';
}

function isLeaderboardResponse(value: unknown): value is { users: LeaderboardEntry[] } {
  if (!value || typeof value !== 'object') return false;
  const users = (value as Record<string, unknown>).users;
  return Array.isArray(users) && users.every(isLeaderboardEntry);
}

function isSaveRideResponse(value: unknown): value is {
  saved: true;
  personalBest: boolean;
  bestScore: number;
  plays: number;
} {
  if (!value || typeof value !== 'object') return false;
  const result = value as Record<string, unknown>;
  return result.saved === true &&
    typeof result.personalBest === 'boolean' &&
    Number.isInteger(result.bestScore) &&
    Number.isInteger(result.plays);
}

type BikeAudio = {
  context: AudioContext;
  engine: OscillatorNode;
  rumble: OscillatorNode;
  filter: BiquadFilterNode;
  output: GainNode;
  lastUpdate: number;
};
let bikeAudio: BikeAudio | null = null;

function startBikeAudio() {
  if (!bikeAudio) {
    if (!window.AudioContext) {
      console.error('Web Audio API is not supported in this browser.');
      return;
    }

    const context = new AudioContext();
    const engine = context.createOscillator();
    const rumble = context.createOscillator();
    const filter = context.createBiquadFilter();
    const output = context.createGain();
    engine.type = 'sawtooth';
    engine.frequency.value = 65;
    rumble.type = 'triangle';
    rumble.frequency.value = 32;
    filter.type = 'lowpass';
    filter.frequency.value = 450;
    filter.Q.value = 1.2;
    output.gain.value = 0.0001;
    engine.connect(filter);
    rumble.connect(filter);
    filter.connect(output);
    output.connect(context.destination);
    engine.start();
    rumble.start();
    bikeAudio = { context, engine, rumble, filter, output, lastUpdate: 0 };
  }

  void bikeAudio.context.resume().catch(error => {
    console.error('Unable to start bike audio.', error);
  });
}

function updateBikeAudio() {
  if (!bikeAudio) return;
  const { context, engine, rumble, filter, output } = bikeAudio;
  const now = context.currentTime;
  if (now - bikeAudio.lastUpdate < 0.06) return;
  bikeAudio.lastUpdate = now;

  const currentSpeed = Math.abs(speed);
  const throttle = keys.KeyW || keys.ArrowUp ? 1 : keys.KeyS || keys.ArrowDown ? 0.65 : 0;
  const active = running || crashing;
  engine.frequency.setTargetAtTime(active ? 55 + currentSpeed * 0.55 + throttle * 30 : 35, now, 0.08);
  rumble.frequency.setTargetAtTime(active ? 28 + currentSpeed * 0.28 + throttle * 12 : 18, now, 0.08);
  filter.frequency.setTargetAtTime(active ? 350 + currentSpeed * 4.5 + throttle * 250 : 250, now, 0.1);
  const volume = active ? 0.018 + Math.min(currentSpeed, 450) * 0.00014 + throttle * 0.01 : 0.0001;
  output.gain.setTargetAtTime(volume, now, 0.12);
}

function saveUsername() {
  const username = playerNameInput.value.trim().slice(0, 24) || defaultUsername;
  playerNameInput.value = username;
  localStorage.setItem(usernameStorageKey, username);
  return username;
}

playerNameInput.addEventListener('change', saveUsername);

function prepareRide() {
  runId = crypto.randomUUID();
  rideSaved = false;
  savingRide = false;
  scoreSaveStatus.textContent = '';
  retryScoreSaveButton.hidden = true;
}

async function saveEndedRide() {
  if (rideSaved || savingRide) return;
  const savedRunId = runId;
  savingRide = true;
  scoreSaveStatus.textContent = 'Saving your score...';
  retryScoreSaveButton.hidden = true;

  try {
    const response = await fetch('/api/rides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId,
        runId: savedRunId,
        username: saveUsername(),
        score: Math.floor(score)
      })
    });
    const payload: unknown = await response.json();
    if (!response.ok) {
      const message = payload && typeof payload === 'object' &&
        typeof (payload as Record<string, unknown>).error === 'string'
        ? (payload as Record<string, string>).error
        : 'The score service returned an error.';
      throw new Error(message);
    }
    if (!isSaveRideResponse(payload)) {
      throw new Error('The score service returned an invalid response.');
    }

    if (runId === savedRunId) {
      rideSaved = true;
      scoreSaveStatus.textContent = payload.personalBest
        ? `Personal best saved: ${payload.bestScore.toLocaleString()} points. Plays: ${payload.plays}.`
        : `Score saved. Personal best: ${payload.bestScore.toLocaleString()} points. Plays: ${payload.plays}.`;
    }
  } catch (error) {
    console.error('Unable to save the ride score.', error);
    if (runId === savedRunId) {
      scoreSaveStatus.textContent = 'Score could not be saved. Check the connection and retry.';
      retryScoreSaveButton.hidden = false;
    }
  } finally {
    if (runId === savedRunId) savingRide = false;
  }
}

retryScoreSaveButton.addEventListener('click', () => {
  void saveEndedRide();
});

type LeaderboardSort = 'score' | 'recent';
let leaderboardSort: LeaderboardSort = 'score';
let leaderboardReturn: 'menu' | 'game-over' = 'menu';

function renderLeaderboard(users: LeaderboardEntry[]) {
  leaderboardRows.replaceChildren();

  if (users.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 5;
    cell.className = 'empty-leaderboard';
    cell.textContent = 'No completed rides yet. Be the first rider!';
    row.append(cell);
    leaderboardRows.append(row);
    return;
  }

  for (const user of users) {
    const row = document.createElement('tr');
    if (user.deviceId === deviceId) row.classList.add('current-rider');

    const position = document.createElement('td');
    position.textContent = String(user.position);
    const name = document.createElement('td');
    name.textContent = user.username;
    const bestScore = document.createElement('td');
    bestScore.textContent = user.bestScore.toLocaleString();
    const plays = document.createElement('td');
    plays.textContent = user.plays.toLocaleString();
    const lastPlayed = document.createElement('td');
    const lastPlayedDate = new Date(user.lastPlayed);
    lastPlayed.textContent = Number.isNaN(lastPlayedDate.getTime())
      ? user.lastPlayed
      : lastPlayedDate.toLocaleString();

    row.append(position, name, bestScore, plays, lastPlayed);
    leaderboardRows.append(row);
  }
}

async function loadLeaderboard() {
  leaderboardMessage.textContent = 'Loading riders...';
  leaderboardDescription.textContent = leaderboardSort === 'score'
    ? 'Best score per device, with each rider listed once.'
    : 'Most recently active devices, with each rider listed once.';

  try {
    const response = await fetch(`/api/leaderboard?sort=${leaderboardSort}`);
    const payload: unknown = await response.json();
    if (!response.ok) {
      throw new Error('The leaderboard could not be loaded.');
    }
    if (!isLeaderboardResponse(payload)) {
      throw new Error('The leaderboard returned invalid data.');
    }
    renderLeaderboard(payload.users);
    leaderboardMessage.textContent = `${payload.users.length.toLocaleString()} unique rider${payload.users.length === 1 ? '' : 's'}`;
  } catch (error) {
    console.error('Unable to load the leaderboard.', error);
    leaderboardRows.replaceChildren();
    leaderboardMessage.textContent = 'Leaderboard is unavailable. Please try again.';
  }
}

function openLeaderboard(returnTo: 'menu' | 'game-over') {
  leaderboardReturn = returnTo;
  menu.classList.add('hidden');
  gameOver.classList.remove('visible');
  leaderboardPage.classList.add('visible');
  leaderboardPage.setAttribute('aria-hidden', 'false');
  void loadLeaderboard();
}

document.querySelector<HTMLButtonElement>('#menuLeaderboard')!.addEventListener('click', () => {
  openLeaderboard('menu');
});
document.querySelector<HTMLButtonElement>('#gameOverLeaderboard')!.addEventListener('click', () => {
  openLeaderboard('game-over');
});
document.querySelector<HTMLButtonElement>('#closeLeaderboard')!.addEventListener('click', () => {
  leaderboardPage.classList.remove('visible');
  leaderboardPage.setAttribute('aria-hidden', 'true');
  if (leaderboardReturn === 'game-over') gameOver.classList.add('visible');
  else menu.classList.remove('hidden');
});

function selectLeaderboardSort(sort: LeaderboardSort) {
  leaderboardSort = sort;
  topScoresTab.classList.toggle('active', sort === 'score');
  recentRidersTab.classList.toggle('active', sort === 'recent');
  topScoresTab.setAttribute('aria-selected', String(sort === 'score'));
  recentRidersTab.setAttribute('aria-selected', String(sort === 'recent'));
  void loadLeaderboard();
}

topScoresTab.addEventListener('click', () => selectLeaderboardSort('score'));
recentRidersTab.addEventListener('click', () => selectLeaderboardSort('recent'));
document.querySelector<HTMLButtonElement>('#refreshLeaderboard')!.addEventListener('click', () => {
  void loadLeaderboard();
});

document.querySelector<HTMLButtonElement>('#start')!.addEventListener('click', () => {
  saveUsername();
  prepareRide();
  menu.classList.add('hidden');
  running = true;
  startBikeAudio();
});

function showNotice(text: string) {
  notice.textContent = text;
  notice.classList.add('show');
  setTimeout(() => notice.classList.remove('show'), 1100);
}

function restartRide() {
  startBikeAudio();
  prepareRide();
  running = true;
  crashing = false;
  crashDirection = 1;
  speed = 0;
  laneOffset = 0;
  score = 0;
  fuel = 100;
  elapsed = 0;
  bike.position.set(0, 0, 4);
  bike.rotation.set(0, 0, 0);
  bikeWheels.forEach(({ mesh }) => mesh.rotation.set(0, 0, Math.PI / 2));
  camera.position.set(0, 7, 12);
  road.position.z = roadStartZ;
  roadDashes.forEach((dash, index) => { dash.position.z = 25 - index * 8; });
  roadsideSurfaces.forEach(surface => { surface.position.z = roadStartZ; });
  traffic.forEach(item => {
    item.mesh.position.set(item.spawnX, 0, item.spawnZ);
    item.mesh.rotation.set(0, 0, 0);
    item.mesh.visible = true;
    item.passed = false;
    item.crashed = false;
    item.crashTimer = 0;
    item.crashDirection = 0;
    if (item.carLabel) item.carLabel.visible = false;
    item.wheels.forEach(wheel => wheel.rotation.set(0, 0, Math.PI / 2));
    item.policeLights.forEach(light => {
      if (light.material instanceof THREE.MeshStandardMaterial) light.material.emissiveIntensity = 0.3;
    });
  });
  fuelPickup.mesh.position.set(-5.2, 0, -75);
  fuelPickup.mesh.visible = true;
  fuelPickup.active = true;
  fuelPickup.respawnTimer = 0;
  Object.keys(keys).forEach(code => { keys[code] = false; });
  gameOver.classList.remove('visible');
  menu.classList.add('hidden');
}

document.querySelector<HTMLButtonElement>('#restart')!.addEventListener('click', restartRide);

function triggerPursuitCrash(item: Traffic) {
  if (!running) return;
  running = false;
  crashing = true;
  crashDirection = bike.position.x <= item.mesh.position.x ? -1 : 1;
  score = Math.max(0, score - 25);
  showNotice('Pursuit crash -25');
}

function resetTraffic() {
  traffic.forEach((item, i) => {
    if (!item.crashed && item.mesh.position.z > 18) {
      item.mesh.position.z = -130 - Math.random()*90;
      item.mesh.position.x = (i % 2 ? -5.2 : 5.2) + (Math.random()-.5)*1.2;
      item.passed = false;
    }
  });
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  if (running) {
    const accelerating = keys.KeyW || keys.ArrowUp;
    const braking = keys.KeyS || keys.ArrowDown;
    if (accelerating) speed += 125 * dt;
    else if (braking) speed -= speed > 0 ? 110 * dt : 75 * dt;
    else if (speed > 0) speed -= 8 * dt;
    else if (speed < 0) speed += 8 * dt;
    speed = THREE.MathUtils.clamp(speed, -90, 450);
    fuel -= (0.45 + Math.abs(speed) * 0.008) * dt;
    fuel = Math.max(0, fuel);
    if (fuel <= 0 && speed > 0) speed = Math.max(0, speed - 18 * dt);
    else if (fuel <= 0 && speed < 0) speed = Math.min(0, speed + 18 * dt);

    const steer = (keys.KeyA || keys.ArrowLeft ? -1 : 0) + (keys.KeyD || keys.ArrowRight ? 1 : 0);
    laneOffset += steer * 6.2 * dt;
    laneOffset = THREE.MathUtils.clamp(laneOffset, -8.2, 8.2);
    bike.position.x = THREE.MathUtils.lerp(bike.position.x, laneOffset, 1 - Math.pow(.04, dt));
    bike.rotation.z = THREE.MathUtils.lerp(bike.rotation.z, -steer * 0.18, 0.12);
    bike.rotation.y = THREE.MathUtils.lerp(bike.rotation.y, steer * 0.06, 0.12);
    bikeWheels.forEach(({ mesh, radius }) => mesh.rotateY(speed * 0.31 * dt / radius));

    traffic.forEach((item) => {
      if (item.crashed) {
        if (item.carLabel) item.carLabel.visible = false;
        item.crashTimer += dt;
        item.mesh.position.x += item.crashDirection * 16 * dt;
        item.mesh.position.z += 5 * dt;
        item.mesh.rotation.z = THREE.MathUtils.lerp(
          item.mesh.rotation.z,
          -item.crashDirection * 0.55,
          1 - Math.exp(-4 * dt)
        );
        if (Math.abs(item.mesh.position.x) > 12) item.mesh.visible = false;
        if (item.crashTimer > 4) {
          item.mesh.position.set(item.spawnX, 0, -180 - Math.random() * 50);
          item.mesh.rotation.set(0, 0, 0);
          item.mesh.visible = true;
          item.crashed = false;
          item.crashTimer = 0;
          item.crashDirection = 0;
          item.passed = false;
        }
        return;
      }

      if (item.carLabel) {
        const distanceAhead = bike.position.z - item.mesh.position.z;
        item.carLabel.visible = distanceAhead > 0 && distanceAhead < 85;
      }

      if (item.isChaser) {
        const targetX = THREE.MathUtils.clamp(
          bike.position.x + Math.sin(elapsed * 1.6 + item.chasePhase) * 0.75,
          -8.2,
          8.2
        );
        item.mesh.position.x = THREE.MathUtils.lerp(
          item.mesh.position.x,
          targetX,
          1 - Math.exp(-1.7 * dt)
        );
      }
      item.mesh.position.z += (speed * 0.12 - item.speed) * dt;
      item.wheels.forEach(wheel => wheel.rotateY(item.speed * dt / 0.42));
      item.policeLights.forEach((light, index) => {
        if (light.material instanceof THREE.MeshStandardMaterial) {
          light.material.emissiveIntensity = Math.floor(elapsed * 8 + index) % 2 === 0 ? 2.8 : 0.15;
        }
      });
      if (!item.passed && item.mesh.position.z > bike.position.z + 2) {
        item.passed = true;
        const distance = Math.abs(item.mesh.position.x - bike.position.x);
        if (distance < 3.2) {
          score += 50;
          showNotice(distance < 2 ? 'Near-miss +50' : 'Traffic pass +25');
        }
      }
      if (Math.abs(item.mesh.position.z - bike.position.z) < 2.1 &&
          Math.abs(item.mesh.position.x - bike.position.x) < 1.7) {
        if (item.isChaser) {
          triggerPursuitCrash(item);
        } else {
          item.crashed = true;
          item.crashTimer = 0;
          item.crashDirection = item.mesh.position.x >= bike.position.x ? 1 : -1;
          score = Math.max(0, score - 25);
          speed *= 0.82;
          showNotice('Collision -25');
        }
      }
    });
    resetTraffic();

    score += Math.max(0, speed) * dt * 0.2;
    const roadTravel = speed * dt * 0.31;
    fuelPickup.mesh.rotation.y += dt * 1.2;
    if (fuelPickup.active) {
      fuelPickup.mesh.position.z += roadTravel;
      if (Math.abs(fuelPickup.mesh.position.z - bike.position.z) < 2.4 &&
          Math.abs(fuelPickup.mesh.position.x - bike.position.x) < 1.8) {
        const refill = Math.min(35, 100 - fuel);
        fuel = Math.min(100, fuel + 35);
        score += 25;
        showNotice(`Fuel +${Math.round(refill)}%  +25`);
        fuelPickup.active = false;
        fuelPickup.mesh.visible = false;
        fuelPickup.respawnTimer = 8;
      }
    } else {
      fuelPickup.respawnTimer -= dt;
      if (fuelPickup.respawnTimer <= 0) {
        fuelPickup.mesh.position.set(Math.random() < 0.5 ? -5.2 : 5.2, 0, -180);
        fuelPickup.mesh.visible = true;
        fuelPickup.active = true;
      }
    }
    road.position.z += roadTravel;
    if (road.position.z > roadStartZ + roadLength) road.position.z -= roadLength;
    else if (road.position.z < roadStartZ - roadLength) road.position.z += roadLength;
    roadDashes.forEach(dash => {
      dash.position.z += roadTravel;
      if (dash.position.z > 25) dash.position.z -= roadDashes.length * 8;
      else if (dash.position.z < -231) dash.position.z += roadDashes.length * 8;
    });
    roadsideObjects.forEach(object => {
      object.position.z += roadTravel;
      if (object.position.z > 24) object.position.z -= roadLength;
      else if (object.position.z < -236) object.position.z += roadLength;
    });
    roadsideSurfaces.forEach(surface => {
      surface.position.z += roadTravel;
      if (surface.position.z > roadStartZ + roadLength) surface.position.z -= roadLength;
      else if (surface.position.z < roadStartZ - roadLength) surface.position.z += roadLength;
    });

  }

  if (crashing) {
    bike.position.x += crashDirection * 12 * dt;
    bike.rotation.z = THREE.MathUtils.lerp(
      bike.rotation.z,
      -crashDirection * 0.72,
      1 - Math.exp(-5 * dt)
    );
    speed = Math.max(0, speed - 220 * dt);
    if (Math.abs(bike.position.x) > 11) {
      crashing = false;
      gameOver.classList.add('visible');
      void saveEndedRide();
    }
  } else if (!running) {
    speed = THREE.MathUtils.lerp(speed, 0, 0.05);
  }

  camera.position.x = THREE.MathUtils.lerp(camera.position.x, bike.position.x * 0.32, 0.06);
  const reversing = speed < -5;
  const cameraOffsetZ = reversing ? -10 + Math.abs(speed) * 0.005 : 10 - speed * 0.005;
  camera.position.z = THREE.MathUtils.lerp(camera.position.z, bike.position.z + cameraOffsetZ, 0.04);
  camera.lookAt(bike.position.x * 0.18, 1.2, bike.position.z + (reversing ? 7 : -7));
  scoreEl.textContent = Math.floor(score).toString().padStart(4,'0');
  speedEl.textContent = Math.abs(Math.floor(speed)).toString();
  speedModeEl.textContent = reversing ? 'REV' : 'KM/H';
  fuelEl.style.width = `${fuel}%`;
  fuelText.textContent = `${Math.floor(fuel)}%`;
  updateBikeAudio();

  renderer.render(scene, camera);
}

const clock = new THREE.Clock();
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
