# RackVol · Calculador de volumen para supresión con gas inerte

**RackVol** es una herramienta web para calcular el volumen de un **terrario** (una sala de servidores o una habitación que será protegida con un sistema de supresión de incendios por gas inerte). Permite dibujar la sala en 3D, ubicar la puerta, colocar racks, descontar su volumen y tener a la vista todos los datos calculados, con un botón de copiar para cada uno.

Está pensada como **software complementario al sistema Fan Testic Integrity**: los datos se muestran en todo momento para que puedas copiarlos y reutilizarlos.

🌐 **Sitio publicado:** https://coiponorte.github.io/RackVol/
📦 **Repositorio:** https://github.com/CoipoNorte/RackVol

---

## Índice

1. [Qué puedes hacer](#qué-puedes-hacer)
2. [Guía rápida de uso](#guía-rápida-de-uso)
3. [Datos que maneja el programa](#datos-que-maneja-el-programa)
4. [Cómo se calculan los valores](#cómo-se-calculan-los-valores)
5. [Uso en escritorio y en móvil](#uso-en-escritorio-y-en-móvil)
6. [Instalación y desarrollo local](#instalación-y-desarrollo-local)
7. [Despliegue en GitHub Pages](#despliegue-en-github-pages)
8. [Estructura del proyecto](#estructura-del-proyecto)
9. [Aviso importante](#aviso-importante)

---

## Qué puedes hacer

- **Definir el terrario** indicando Ancho, Largo y Alto en metros.
- **Visualizar la sala en 3D** (con Three.js): paredes transparentes, piso con rejilla, etiquetas N/S/E/O y plano de la **altura protegida**.
- **Ubicar la puerta** en cualquiera de las cuatro paredes, con posición, ancho y alto ajustables.
- **Puerta de Tela Aluminica**: se dibuja como una tela roja con un **ventilador amarillo en la parte inferior** que gira.
- **Agregar racks**: el primero aparece con medidas estándar (0.60 × 1.00 × 2.00 m) y se colocan **ordenados en filas** desde la pared trasera, sin superponerse.
- **Editar un rack** haciendo clic sobre él: nombre, ancho, largo, alto y rotación. También puedes girarlo 90° o eliminarlo.
- **Mover racks** arrastrándolos sobre el piso. Se deslizan por las paredes y no atraviesan otros racks.
- **Organizar** todos los racks de nuevo en filas con un solo botón.
- **Ver todos los datos calculados en todo momento**: la cabecera muestra los indicadores principales y el panel lateral contiene el detalle completo.
- **Copiar al portapapeles** cualquier dato (medidas, volúmenes, áreas, condiciones ambientales…) con el icono 📋 que aparece junto a cada valor.
- **Vistas de cámara**: 3D (isométrica) o Planta (desde arriba). Puedes orbitar con el mouse o con el dedo.

---

## Guía rápida de uso

1. **Define el terrario** en el bloque *Dimensiones del terrario* (Ancho, Largo, Alto).
2. **Configura la puerta** en el bloque *Puerta · Tela aluminica*: elige la pared, la posición (%), el ancho y el alto.
3. **Indica la altura protegida** en *Protección contra incendios*. Por defecto es la altura total del terrario.
4. **Completa las condiciones ambientales** en el bloque *Ambiente*.
5. **Agrega racks** con el botón **+ Rack** (barra superior o panel lateral).
   - Se coloca un rack estándar en el primer hueco libre y se abre su editor.
6. **Edita el rack** haciendo clic sobre él en la sala o con el botón **Editar** de la lista. Cambia sus medidas y, si lo necesitas, pulsa **Girar 90°**.
7. **Mueve el rack** arrastrándolo sobre el piso.
8. **Copia los datos** que necesites con el icono 📋 de cada valor.

> 💡 Si un rack supera la altura del terrario o colisiona con otro, verás una advertencia en su editor y en la sala (el rack se pinta en naranja cuando supera la altura).

---

## Datos que maneja el programa

### Datos de entrada

| Dato | Unidad | Descripción |
|---|---|---|
| Ancho, Largo, Alto del terrario | m | Dimensiones interiores de la sala |
| Pared, posición, ancho y alto de la puerta | –, %, m | Ubicación y tamaño de la puerta de tela aluminica |
| Altura protegida | m | Altura hasta la que el gas inerte debe proteger el volumen |
| Altura geológica | msnm | Altitud sobre el nivel del mar del sitio |
| Humedad mediana del año | % | Humedad relativa mediana anual |
| Temperatura mediana del año | °C | Temperatura mediana anual |
| Temperatura actual | °C | Temperatura en el momento de la medición |
| Humedad actual | % | Humedad relativa en el momento de la medición |
| Racks (nombre, ancho, largo, alto, rotación) | m, ° | Equipos que ocupan volumen dentro de la sala |

### Datos calculados

| Dato | Unidad |
|---|---|
| Volumen total del terrario | m³ |
| Volumen perdido por racks | m³ |
| Volumen neto (total − racks) | m³ |
| Porcentaje de volumen perdido | % |
| Volumen protegido (hasta la altura protegida) | m³ |
| Volumen de racks dentro de la zona protegida | m³ |
| Volumen neto protegido | m³ |
| Área de piso, techo, paredes y total | m² |
| Área de puerta | m² |
| Presión atmosférica estimada (según altitud) | kPa |
| Diferencia de temperatura (actual − mediana) | °C |
| Diferencia de humedad (actual − mediana) | % |

---

## Cómo se calculan los valores

Sea **W** = ancho, **L** = largo y **H** = alto del terrario, y **Ap** la altura protegida (limitada a H).

- **Volumen total** = W × L × H
- **Volumen perdido (racks)** = Σ (ancho × largo × min(alto del rack, H))
- **Volumen neto** = Volumen total − Volumen perdido
- **% perdido** = Volumen perdido ÷ Volumen total × 100
- **Volumen protegido** = (W × L) × Ap
- **Volumen neto protegido** = Volumen protegido − Σ (ancho × largo × min(alto del rack, Ap))
- **Área de piso** = W × L · **Área de techo** = W × L
- **Área de paredes** = 2 × (W + L) × H · **Área total** = piso + techo + paredes
- **Área de puerta** = ancho efectivo × alto efectivo (no puede superar la pared ni la altura)
- **Presión atmosférica (kPa)** = 101.325 × (1 − 2.25577·10⁻⁵ × altitud)^5.25588

> Los racks se consideran como prismas rectangulares (la huella se mantiene al rotarlos).

---

## Uso en escritorio y en móvil

- **Escritorio (pantallas anchas):** la sala 3D ocupa la parte izquierda y el panel de datos se mantiene a la derecha, con desplazamiento independiente.
- **Móvil en vertical:** la sala aparece arriba y los datos debajo; la cabecera con los indicadores principales permanece fija al desplazarte.
- Los racks se editan en una tarjeta flotante sobre la sala (abajo en móvil, a la derecha en escritorio).

**Controles 3D**

| Acción | Mouse / Teclado | Pantalla táctil |
|---|---|---|
| Orbitar la sala | Arrastrar el fondo | Arrastrar con un dedo |
| Acercar / alejar | Rueda del mouse | Pellizcar |
| Mover un rack | Arrastrar el rack | Arrastrar el rack |
| Editar un rack | Clic sobre el rack | Toque sobre el rack |
| Deseleccionar | Clic en el fondo | Toque en el fondo |

---

## Instalación y desarrollo local

Requisitos: **Node.js 18+** y **npm**.

```bash
# 1. Clonar el repositorio
git clone https://github.com/CoipoNorte/RackVol.git
cd RackVol

# 2. Instalar dependencias
npm install

# 3. Modo desarrollo (http://localhost:5173)
npm run dev

# 4. Compilar para producción (genera dist/index.html)
npm run build
```

---

## Despliegue en GitHub Pages

El archivo **`deploy.sh`** hace todo el proceso automáticamente:

1. Crea el commit con los cambios del código y lo sube a `main` en https://github.com/CoipoNorte/RackVol.git.
2. Compila el proyecto (`npm run build`).
3. Publica la carpeta `dist/` en la rama **`gh-pages`**.

```bash
# Desde la raíz del proyecto (Linux, macOS, o Git Bash / WSL en Windows)
bash deploy.sh

# Con un mensaje de commit propio
bash deploy.sh "feat: nuevo cálculo de presión"
```

**Requisitos previos (solo la primera vez):**

1. Tener sesión iniciada en Git con permisos de escritura sobre el repositorio (`git config --global user.name` y `user.email`, y credenciales de GitHub).
2. En GitHub: **Settings → Pages → Build and deployment → Source: "Deploy from a branch"**, rama **`gh-pages`**, carpeta **`/ (root)`**.

Después de unos minutos, el sitio estará disponible en **https://coiponorte.github.io/RackVol/**.

> La aplicación se compila en un único archivo HTML autocontenido (gracias a `vite-plugin-singlefile`), por lo que no depende de rutas relativas en GitHub Pages.

---

## Estructura del proyecto

```
RackVol/
├── index.html            # Página base (título de la app)
├── deploy.sh             # Subida a GitHub + publicación en gh-pages
├── README.md             # Esta guía
├── .gitignore            # Archivos excluidos de git
├── package.json
├── vite.config.ts
└── src/
    ├── main.tsx          # Punto de entrada de React
    ├── App.tsx           # Estado general, cabecera y disposición responsiva
    ├── index.css         # Estilos base (Tailwind CSS)
    ├── lib/
    │   ├── calc.ts       # Modelo de datos, cálculos, colisiones y colocación de racks
    │   └── format.ts     # Formato numérico y copiar al portapapeles
    └── components/
        ├── Room3D.tsx    # Escena 3D (Three.js): sala, puerta, racks, interacción
        ├── RackEditor.tsx# Editor flotante de un rack
        ├── Sidebar.tsx   # Panel de datos, entradas y lista de racks
        └── Field.tsx     # Campos de formulario y datos con botón de copiar
```

---

## Aviso importante

RackVol **calcula volúmenes, áreas y condiciones de referencia**. No reemplaza el diseño del sistema de supresión: la cantidad de agente limpio o gas inerte, las concentraciones de diseño, el factor de corrección por altitud y los tiempos de descarga deben determinarse según la norma aplicable (por ejemplo, NFPA 2001 o ISO 14520) por personal técnico calificado.
