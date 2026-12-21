# Acetato Creativo

Sitio estático desarrollado en Astro y Tailwind CSS v4 a partir del diseño original de Acetato Creativo. Los recursos gráficos provienen de los archivos suministrados y se optimizaron en WebP. El papel se reconstruyó a partir de las dos imágenes y sus transformaciones del SVG recuperado, conservando la posición del original y suavizando las uniones de la textura para evitar cortes visibles entre secciones. Los archivos de presentación y díptico confirman la familia tipográfica Poppins.

## Desarrollo

Requiere Node.js 24 LTS y npm.

```bash
npm ci
npm run dev
```

## Verificación y producción

```bash
npm run check
npm run format:check
npm run build
npm run preview
```

La compilación ejecuta primero la comprobación de tipos de Astro. La salida de producción se genera en `dist/` y se puede desplegar en un alojamiento estático con HTTPS. Activa la compresión Brotli o gzip y la caché de larga duración para los recursos con hash de `_astro/`.

La publicación en GitHub Pages se ejecuta mediante GitHub Actions. El flujo obtiene el origen y la ruta base del sitio, ejecuta las verificaciones contra la compilación de producción y publica `dist/` si las pruebas pasan.
Puedes reproducir esa compilación localmente con `SITE_URL=https://israelmora.github.io BASE_PATH=/acetato-creativo npm run build`. Astro genera las URLs canónicas y los recursos locales con la ruta base correcta. La compilación local sin esas variables funciona en la raíz.

El árbol de dependencias fija temporalmente CSS Select 7 y CSS What 8.1 para SVGO 4.1, debido a las correcciones de seguridad de CSS What. Se comprobó la optimización de los SVG locales y la compilación completa. Al actualizar Astro y SVGO, revisa si las dependencias corregidas ya se incorporaron de forma nativa.

## Estructura

La interfaz sigue Atomic Design respetando la estructura de rutas y layouts de Astro.

```text
src/
├── components/
│   ├── atoms/          # Enlaces icónicos accesibles
│   ├── molecules/      # Campos y tarjetas reutilizables
│   └── organisms/      # Secciones, navegación, formulario y presentación
├── data/               # Contenido, contactos y recursos responsivos
├── layouts/            # Base HTML y plantilla HomeTemplate
├── lib/                # Lógica independiente de la interfaz
├── pages/              # Rutas de Astro y composición de página
└── styles/             # Tema Tailwind v4 y estilos base compartidos
public/images/          # Recursos gráficos optimizados
tests/                 # Pruebas funcionales, accesibilidad y regresión visual
```

Los átomos y moléculas reciben propiedades tipadas. Los organismos componen estos elementos e incluyen sus estilos específicos y scripts de interacción. La plantilla define la estructura común y la ruta organiza las secciones. Los tokens de marca y la jerarquía tipográfica se mantienen en `src/styles/theme.css` mediante `@theme`. Los tamaños se definen según la función de cada texto (lectura, títulos, navegación, controles y datos de contacto), con límites fluidos y una longitud de línea cómoda. Los estilos compartidos están en `src/styles/global.css`. Los datos repetidos se editan en `src/data/`.

En escritorio, los bloques visuales conservan las proporciones del diseño y el documento mantiene su altura natural. La ilustración de servicios conserva su proporción y la extensión de la franja hasta el borde. En pantallas estrechas o con texto ampliado los contenidos se reorganizan y pueden crecer en altura.

El diseño prioriza espaciados fluidos y relaciones relativas (`rem`, `em`, `%`, `fr`, `cqw`, `clamp()`), con márgenes compartidos y límites máximos documentados en el tema. Los recursos gráficos anclados a los bordes del prototipo llegan a los extremos de la ventana. El contenido legible utiliza márgenes fluidos y una anchura de lectura limitada.

Referencias oficiales y metodología:

- [Atomic Design, Brad Frost](https://atomicdesign.bradfrost.com/chapter-2/)
- [Estructura de proyectos Astro](https://docs.astro.build/en/basics/project-structure/)
- [Componentes y scripts de Astro](https://docs.astro.build/en/guides/client-side-scripts/)
- [Tokens de tema Tailwind CSS v4](https://tailwindcss.com/docs/theme)
- [Lucide para Astro](https://lucide.dev/guide/astro)
- [Precarga de fuentes Fontsource](https://fontsource.org/docs/getting-started/preload)
- [Skill oficial de Playwright CLI](https://github.com/microsoft/playwright.dev/blob/main/agent-cli/skills.mdx)

El formulario valida los campos y redirige al WhatsApp de Acetato Creativo con la consulta, el nombre, el correo y el teléfono opcional preparados. El visitante confirma el envío desde WhatsApp. El enlace a servicios completa una consulta inicial en el formulario. El control de reproducción de la sección institucional abre la presentación corporativa suministrada, con navegación por diapositivas.

## Animaciones

La entrada de marca utiliza CSS nativo activado por un observador de visibilidad ligero en `src/lib/entrance.ts`. Las revelaciones se coordinan en `src/lib/motion.ts` con GSAP 3.15.1. `IntersectionObserver` activa las transiciones cuando los elementos entran en el área visible y ScrollTrigger aporta profundidad a los recursos gráficos de las secciones, con desplazamientos más suaves en pantallas compactas. El motor se carga ante una interacción inicial o al aproximarse a las secciones animadas y el complemento de desplazamiento se solicita después de la primera interacción en todos los tamaños. Las microinteracciones y la apertura del menú y la presentación utilizan CSS nativo en `src/styles/motion.css`.

Toda la composición conserva su estado final con JavaScript deshabilitado o con movimiento reducido. Las entradas empiezan cuando al menos el 12 % del elemento está visible debajo de la cabecera, se pausan al salir y se completan una sola vez por visita. Cada elemento recibe una única animación automática: las ilustraciones con paralaje se desplazan con el scroll y las entradas se reservan para el contenido y los detalles sin paralaje. Los estilos temporales se liberan al finalizar. Los anclajes laterales y los márgenes fluidos del diseño se mantienen.

- [Skills oficiales de GSAP](https://github.com/greensock/gsap-skills)
- [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)
- [Animaciones y rendimiento, web.dev](https://web.dev/articles/animations-and-performance)
- [Animación y movimiento reducido, Tailwind CSS](https://tailwindcss.com/docs/animation)
- [Enlaces de WhatsApp con mensajes preparados](https://faq.whatsapp.com/5913398998672934/)

## Pruebas de navegador

Instala los navegadores oficiales de prueba con `npx playwright install chromium firefox`. Usa `npm run test:e2e` para ejecutar las pruebas de Chromium y Firefox sobre una compilación de producción. Playwright inicia y detiene su propio servidor en el puerto 4324. Puedes indicar una compilación servida en otro puerto mediante `PLAYWRIGHT_BASE_URL`. Para WebKit en un sistema compatible, instala el navegador con `npx playwright install webkit` y ejecuta `npm run test:webkit`.

En Fedora y otras distribuciones sin soporte nativo de WebKit, se puede ejecutar la imagen oficial de Playwright correspondiente a la versión instalada:

```bash
podman run --rm --init --network=none --security-opt label=disable \
  -v "$PWD:/work:ro" -w /work \
  -e PLAYWRIGHT_BASE_URL=http://127.0.0.1:4324 \
  mcr.microsoft.com/playwright:v1.62.1-noble \
  bash -lc 'python3 -m http.server 4324 --bind 127.0.0.1 --directory dist &
    until curl -fsS -o /dev/null http://127.0.0.1:4324/; do sleep 1; done
    npm run test:webkit -- --output=/tmp/webkit-test-results --workers=1'
```

Usa `npm run test:visual` para comparar las capturas por sección con sus referencias en Chromium. Actualiza las imágenes de referencia mediante `npm run test:visual -- --update-snapshots` únicamente cuando revises y aceptes cambios visuales deliberados. Consulta `specs/site-testing.plan.md` para ver los escenarios y las fuentes oficiales del plan de pruebas.
