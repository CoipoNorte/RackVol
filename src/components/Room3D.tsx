import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  ajustarPosicion,
  colisiona,
  geometriaPared,
  puertaEfectiva,
  type Pared,
  type Puerta,
  type Rack,
  type Terrario,
} from "../lib/calc";

export interface SolicitudVista {
  tipo: "3d" | "superior";
  n: number;
}

interface Props {
  terrario: Terrario;
  puerta: Puerta;
  alturaProtegida: number;
  racks: Rack[];
  seleccionado: string | null;
  vista: SolicitudVista;
  onSeleccionar: (id: string | null) => void;
  onMover: (id: string, x: number, z: number) => void;
}

interface Arrastre {
  id: string;
  malla: THREE.Mesh;
  offX: number;
  offZ: number;
  x: number;
  z: number;
  inicioX: number;
  inicioY: number;
  movido: boolean;
}

interface Escena {
  renderer: THREE.WebGLRenderer;
  camara: THREE.PerspectiveCamera;
  controles: OrbitControls;
  escena: THREE.Scene;
  grupoSala: THREE.Group;
  grupoRacks: THREE.Group;
  aspas: THREE.Group | null;
  plano: THREE.Plane;
  rayo: THREE.Raycaster;
  ndc: THREE.Vector2;
  arrastre: Arrastre | null;
  pulsado: { x: number; y: number } | null;
}

const COLOR_SALA = 0x38bdf8;
const COLOR_RACK = "#334155";
const COLOR_RACK_SEL = "#0ea5e9";
const COLOR_RACK_ALTO = "#b45309";
const UMBRAL_CLIC = 5; // px

/** Libera geometrías, materiales y texturas de un grupo. */
function limpiar(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const malla = o as THREE.Mesh;
    malla.geometry?.dispose();
    const mat = malla.material;
    if (mat) {
      const lista = Array.isArray(mat) ? mat : [mat];
      lista.forEach((m) => {
        (m as THREE.MeshBasicMaterial).map?.dispose();
        m.dispose();
      });
    }
  });
  obj.clear();
}

/** Textura de tela aluminica: rojo con trama y rótulo. */
function texturaTela(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#dc2626";
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(127,29,29,0.55)";
  g.lineWidth = 3;
  for (let i = 0; i <= 512; i += 16) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 512);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(512, i);
    g.stroke();
  }
  g.strokeStyle = "rgba(254,202,202,0.22)";
  for (let i = -512; i <= 512; i += 24) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 512, 512);
    g.stroke();
  }
  g.fillStyle = "rgba(255,255,255,0.92)";
  g.font = "bold 46px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("TELA ALUMÍNICA", 256, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Etiqueta N/S/E/O fuera de cada pared. */
function etiqueta(texto: string): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(15,23,42,0.85)";
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#38bdf8";
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = "#e0f2fe";
  g.font = "bold 72px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(texto, 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }),
  );
  sprite.scale.set(0.8, 0.8, 1);
  sprite.renderOrder = 10;
  return sprite;
}

/** Puerta de tela aluminica roja con ventilador amarillo en la parte inferior. */
function construirPuerta(grupo: THREE.Group, t: Terrario, p: Puerta): THREE.Group | null {
  const g = geometriaPared(p.pared as Pared, t);
  const { ancho: dw, alto: dh } = puertaEfectiva(t, p);
  const maxDesp = (g.longitud - dw) / 2;
  const desp = Math.min(maxDesp, Math.max(-maxDesp, (p.posicion / 100 - 0.5) * g.longitud));

  // Ejes locales de la pared en el mundo (x: a lo largo, z: normal hacia el interior)
  const ux = Math.cos(g.giro);
  const uz = -Math.sin(g.giro);
  const nx = Math.sin(g.giro);
  const nz = Math.cos(g.giro);

  const pivote = new THREE.Group();
  pivote.position.set(g.base.x + ux * desp + nx * 0.02, 0, g.base.z + uz * desp + nz * 0.02);
  pivote.rotation.y = g.giro;
  grupo.add(pivote);

  const geoTela = new THREE.PlaneGeometry(Math.max(dw, 0.01), Math.max(dh, 0.01));
  const tela = new THREE.Mesh(
    geoTela,
    new THREE.MeshBasicMaterial({ map: texturaTela(), side: THREE.DoubleSide }),
  );
  tela.position.y = dh / 2;
  pivote.add(tela);

  const marco = new THREE.LineSegments(
    new THREE.EdgesGeometry(geoTela),
    new THREE.LineBasicMaterial({ color: "#fecaca" }),
  );
  marco.position.set(0, dh / 2, 0.002);
  pivote.add(marco);

  // Ventilador amarillo en la parte inferior de la puerta
  const R = Math.min(0.3, Math.max(0.08, Math.min(dw * 0.2, dh * 0.16)));
  const ventilador = new THREE.Group();
  ventilador.position.set(0, R * 1.2 + 0.06, 0.02);
  pivote.add(ventilador);

  const amarillo = new THREE.MeshBasicMaterial({ color: "#facc15", side: THREE.DoubleSide });
  ventilador.add(new THREE.Mesh(new THREE.RingGeometry(R * 0.9, R, 48), amarillo));

  const aspas = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const brazo = new THREE.Group();
    brazo.rotation.z = (i * Math.PI * 2) / 5;
    const pala = new THREE.Mesh(new THREE.PlaneGeometry(R * 0.5, R * 0.85), amarillo);
    pala.position.y = R * 0.5;
    brazo.add(pala);
    aspas.add(brazo);
  }
  ventilador.add(aspas);

  const cubo = new THREE.Mesh(
    new THREE.CircleGeometry(R * 0.14, 24),
    new THREE.MeshBasicMaterial({ color: "#b45309", side: THREE.DoubleSide }),
  );
  cubo.position.z = 0.005;
  ventilador.add(cubo);

  return aspas;
}

/** Construye paredes, piso, techo, puerta y plano de altura protegida. */
function construirSala(e: Escena, t: Terrario, p: Puerta, ap: number) {
  limpiar(e.grupoSala);
  e.aspas = null;
  const { ancho: W, largo: L, alto: H } = t;

  const suelo = new THREE.Mesh(
    new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.95 }),
  );
  e.grupoSala.add(suelo);

  const tam = Math.max(W, L) + 2;
  const rejilla = new THREE.GridHelper(tam, Math.ceil(tam), 0x334155, 0x1e293b);
  rejilla.position.y = 0.003;
  e.grupoSala.add(rejilla);

  const matPared = new THREE.MeshBasicMaterial({
    color: COLOR_SALA,
    transparent: true,
    opacity: 0.07,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const paredes: Pared[] = ["N", "S", "E", "O"];
  for (const pared of paredes) {
    const g = geometriaPared(pared, t);
    const malla = new THREE.Mesh(new THREE.PlaneGeometry(g.longitud, H), matPared);
    malla.position.set(g.base.x, H / 2, g.base.z);
    malla.rotation.y = g.giro;
    e.grupoSala.add(malla);

    // Etiqueta fuera de la pared (normal hacia afuera)
    const nx = Math.sin(g.giro);
    const nz = Math.cos(g.giro);
    const lbl = etiqueta(pared);
    lbl.position.set(g.base.x - nx * 0.7, Math.min(0.8, H), g.base.z - nz * 0.7);
    e.grupoSala.add(lbl);
  }

  const techo = new THREE.Mesh(
    new THREE.PlaneGeometry(W, L).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: COLOR_SALA,
      transparent: true,
      opacity: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  techo.position.y = H;
  e.grupoSala.add(techo);

  const caja = new THREE.BoxGeometry(W, H, L);
  const bordes = new THREE.LineSegments(
    new THREE.EdgesGeometry(caja),
    new THREE.LineBasicMaterial({ color: COLOR_SALA }),
  );
  bordes.position.y = H / 2;
  e.grupoSala.add(bordes);
  caja.dispose();

  if (ap > 0.005) {
    const gp = new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2);
    const plano = new THREE.Mesh(
      gp,
      new THREE.MeshBasicMaterial({
        color: "#22d3ee",
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    plano.position.y = ap;
    e.grupoSala.add(plano);
    const borde = new THREE.LineSegments(
      new THREE.EdgesGeometry(gp),
      new THREE.LineBasicMaterial({ color: "#22d3ee" }),
    );
    borde.position.y = ap;
    e.grupoSala.add(borde);
  }

  e.aspas = construirPuerta(e.grupoSala, t, p);
}

/** Construye los racks (cajas) con su huella, rotación y color de estado. */
function construirRacks(e: Escena, racks: Rack[], t: Terrario, seleccionado: string | null) {
  limpiar(e.grupoRacks);
  for (const r of racks) {
    const sel = r.id === seleccionado;
    const alto = r.alto > t.alto + 1e-6;
    const geo = new THREE.BoxGeometry(r.ancho, r.alto, r.largo);
    const mat = new THREE.MeshStandardMaterial({
      color: sel ? COLOR_RACK_SEL : alto ? COLOR_RACK_ALTO : COLOR_RACK,
      metalness: 0.45,
      roughness: 0.5,
      emissive: sel ? "#0369a1" : "#000000",
      emissiveIntensity: 0.45,
    });
    const malla = new THREE.Mesh(geo, mat);
    malla.position.set(r.x, r.alto / 2, r.z);
    malla.rotation.y = THREE.MathUtils.degToRad(r.rot);
    malla.userData.rackId = r.id;
    malla.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: sel ? "#e0f2fe" : "#94a3b8" }),
      ),
    );
    e.grupoRacks.add(malla);
  }
}

export default function Room3D({
  terrario,
  puerta,
  alturaProtegida,
  racks,
  seleccionado,
  vista,
  onSeleccionar,
  onMover,
}: Props) {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const escenaRef = useRef<Escena | null>(null);
  // Siempre apunta a las props más recientes (los handlers de puntero las leen)
  const propsRef = useRef({ terrario, racks, onSeleccionar, onMover });
  propsRef.current = { terrario, racks, onSeleccionar, onMover };

  // Inicialización única del renderer, cámara, controles y bucle de animación
  useEffect(() => {
    const contenedor = contenedorRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(contenedor.clientWidth || 1, contenedor.clientHeight || 1);
    renderer.domElement.style.display = "block";
    contenedor.appendChild(renderer.domElement);

    const escena = new THREE.Scene();
    escena.background = new THREE.Color("#0b1120");

    const camara = new THREE.PerspectiveCamera(
      45,
      (contenedor.clientWidth || 1) / (contenedor.clientHeight || 1),
      0.1,
      500,
    );

    const controles = new OrbitControls(camara, renderer.domElement);
    controles.enableDamping = true;
    controles.dampingFactor = 0.08;
    controles.maxPolarAngle = Math.PI * 0.495;
    controles.minDistance = 1.5;
    controles.maxDistance = 200;

    escena.add(new THREE.AmbientLight(0xffffff, 0.85));
    const luz = new THREE.DirectionalLight(0xffffff, 1.1);
    luz.position.set(8, 14, 10);
    escena.add(luz);

    const grupoSala = new THREE.Group();
    const grupoRacks = new THREE.Group();
    escena.add(grupoSala, grupoRacks);

    const e: Escena = {
      renderer,
      camara,
      controles,
      escena,
      grupoSala,
      grupoRacks,
      aspas: null,
      plano: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      rayo: new THREE.Raycaster(),
      ndc: new THREE.Vector2(),
      arrastre: null,
      pulsado: null,
    };
    escenaRef.current = e;

    // Ajuste de tamaño según el contenedor (responsive)
    const ro = new ResizeObserver(() => {
      const w = Math.max(1, contenedor.clientWidth);
      const h = Math.max(1, contenedor.clientHeight);
      renderer.setSize(w, h);
      camara.aspect = w / h;
      camara.updateProjectionMatrix();
    });
    ro.observe(contenedor);

    const apuntar = (ev: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      e.ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      e.rayo.setFromCamera(e.ndc, camara);
    };

    const puntoEnPiso = (): THREE.Vector3 | null => {
      const out = new THREE.Vector3();
      return e.rayo.ray.intersectPlane(e.plano, out);
    };

    const golpeRack = () =>
      e.rayo.intersectObjects(e.grupoRacks.children, false).find((h) => h.object.userData.rackId);

    const alPresionar = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      apuntar(ev);
      e.pulsado = { x: ev.clientX, y: ev.clientY };
      const golpe = golpeRack();
      if (!golpe) return;
      const malla = golpe.object as THREE.Mesh;
      const p = puntoEnPiso();
      if (!p) return;
      e.arrastre = {
        id: malla.userData.rackId as string,
        malla,
        offX: p.x - malla.position.x,
        offZ: p.z - malla.position.z,
        x: malla.position.x,
        z: malla.position.z,
        inicioX: ev.clientX,
        inicioY: ev.clientY,
        movido: false,
      };
      controles.enabled = false;
      renderer.domElement.setPointerCapture(ev.pointerId);
    };

    const alMover = (ev: PointerEvent) => {
      const a = e.arrastre;
      if (!a) {
        // Cursor de mano sobre racks
        apuntar(ev);
        renderer.domElement.style.cursor = golpeRack() ? "pointer" : "";
        return;
      }
      if (!a.movido && Math.hypot(ev.clientX - a.inicioX, ev.clientY - a.inicioY) < UMBRAL_CLIC) return;
      a.movido = true;
      apuntar(ev);
      const p = puntoEnPiso();
      const rack = propsRef.current.racks.find((r) => r.id === a.id);
      if (!p || !rack) return;

      const otros = propsRef.current.racks.filter((r) => r.id !== a.id);
      const obj = ajustarPosicion(p.x - a.offX, p.z - a.offZ, rack, propsRef.current.terrario);
      // Intenta la posición completa y luego deslizamiento por cada eje
      const candidatos: [number, number][] = [
        [obj.x, obj.z],
        [obj.x, a.z],
        [a.x, obj.z],
      ];
      for (const [x, z] of candidatos) {
        const libre = !otros.some((o) => colisiona({ ...rack, x, z }, o));
        if (libre) {
          a.x = x;
          a.z = z;
          a.malla.position.x = x;
          a.malla.position.z = z;
          break;
        }
      }
    };

    const alSoltar = (ev: PointerEvent) => {
      const a = e.arrastre;
      const pulsado = e.pulsado;
      e.arrastre = null;
      e.pulsado = null;
      controles.enabled = true;
      if (renderer.domElement.hasPointerCapture(ev.pointerId)) {
        renderer.domElement.releasePointerCapture(ev.pointerId);
      }
      if (a) {
        if (a.movido) propsRef.current.onMover(a.id, a.x, a.z);
        else propsRef.current.onSeleccionar(a.id);
        return;
      }
      if (pulsado && Math.hypot(ev.clientX - pulsado.x, ev.clientY - pulsado.y) < UMBRAL_CLIC) {
        propsRef.current.onSeleccionar(null);
      }
    };

    renderer.domElement.addEventListener("pointerdown", alPresionar);
    renderer.domElement.addEventListener("pointermove", alMover);
    renderer.domElement.addEventListener("pointerup", alSoltar);
    renderer.domElement.addEventListener("pointercancel", alSoltar);

    // Bucle de render: el ventilador gira y se pausa cuando la pestaña está oculta
    let raf = 0;
    let ultimo = performance.now();
    const bucle = () => {
      raf = requestAnimationFrame(bucle);
      const ahora = performance.now();
      const dt = Math.min(0.1, (ahora - ultimo) / 1000);
      ultimo = ahora;
      if (e.aspas) e.aspas.rotation.z -= dt * 6;
      controles.update();
      renderer.render(escena, camara);
    };
    bucle();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", alPresionar);
      renderer.domElement.removeEventListener("pointermove", alMover);
      renderer.domElement.removeEventListener("pointerup", alSoltar);
      renderer.domElement.removeEventListener("pointercancel", alSoltar);
      controles.dispose();
      limpiar(grupoSala);
      limpiar(grupoRacks);
      renderer.dispose();
      renderer.domElement.remove();
      escenaRef.current = null;
    };
  }, []);

  // Sala, puerta y altura protegida
  useEffect(() => {
    const e = escenaRef.current;
    if (!e) return;
    construirSala(e, terrario, puerta, Math.min(Math.max(alturaProtegida, 0), terrario.alto));
  }, [terrario, puerta, alturaProtegida]);

  // Racks
  useEffect(() => {
    const e = escenaRef.current;
    if (!e) return;
    construirRacks(e, racks, terrario, seleccionado);
  }, [racks, seleccionado, terrario]);

  // Cambio de vista (3D isométrica o planta)
  useEffect(() => {
    const e = escenaRef.current;
    if (!e) return;
    const { ancho: W, largo: L, alto: H } = propsRef.current.terrario;
    const d = Math.max(W, L) * 1.15 + H + 2;
    if (vista.tipo === "superior") {
      e.camara.position.set(0, d * 1.7, 0.001);
      e.controles.target.set(0, 0, 0);
    } else {
      e.controles.target.set(0, H * 0.3, 0);
      e.camara.position.set(d * 0.72, d * 0.55 + H * 0.4, d * 0.9);
    }
    e.controles.update();
  }, [vista]);

  return <div ref={contenedorRef} className="absolute inset-0 overflow-hidden" />;
}
