# Plan de pruebas de Acetato Creativo

La página debe reproducir la composición del prototipo SVG a escala proporcional en escritorio y mantener los contenidos y las acciones utilizables en pantallas estrechas.

## Escenarios

- Cargar la web en 280, 320, 390, 640, 768, 1024, 1280, 1440, 1920 y 2560 píxeles. No debe haber desplazamiento horizontal, encabezados cortados, imágenes rotas ni errores de JavaScript.
- Contrastar en Chromium las medidas del SVG recuperado, cuyo lienzo es de 1828,208 × 6535,04 px. Verificar el encabezado, la portada, los iconos institucionales, la ilustración de servicios, las tarjetas del equipo y los controles de contacto con tolerancias explicadas en la prueba.
- Verificar que la composición de servicios conserva la proporción de la ilustración original, sus bordes y la disposición de las tarjetas en escritorio. Las secciones mantienen su altura natural y sus anclajes de navegación bajo la cabecera.
- Comprobar que la cabecera compacta conserva las dimensiones de los íconos y las áreas táctiles, que los datos de contacto comparten una columna de alineación, que la tarjeta del director Dorian Cardozo queda centrada en todas las resoluciones y que las etiquetas originales del formulario se mantienen.
- Verificar la jerarquía tipográfica y la reorganización de las tarjetas y controles con texto ampliado al 200 %. Medir los rectángulos de las palabras y los límites de la ventana durante el paralaje.
- Conservar una captura de referencia de cada sección en escritorio, escritorio compacto y móvil. Las capturas detectan regresiones futuras de la implementación revisada; la comparación con el prototipo se realiza además mediante las medidas anteriores y las imágenes lado a lado.
- Confirmar el orden semántico, los nombres accesibles, la navegación con Tab y Escape, el foco después de navegar, la presentación con teclado, el formulario en estados vacío, inválido y válido, la conservación de los mensajes escritos por el visitante y la navegación a WhatsApp con todos los campos codificados correctamente mediante una solicitud interceptada.
- Comprobar el comportamiento con movimiento reducido, las áreas táctiles de los controles principales y las infracciones que axe puede detectar automáticamente.
- Comprobar que las animaciones de entrada, revelación y paralaje se ejecutan y terminan, que los elementos fuera del área visible esperan o pausan su entrada, que una entrada completada no se repite, que no existen animaciones automáticas superpuestas y que los cambios de preferencia durante el movimiento restauran los estilos y que el motor no se descarga inicialmente con movimiento reducido. Las capturas y medidas de referencia se evalúan en el estado final.
- Ejecutar los flujos en Chromium, Firefox y WebKit. Las solicitudes iniciales deben utilizar recursos locales dentro de la ruta base configurada. Verificar los recursos, los metadatos y los flujos también al publicar en GitHub Pages.

## Referencias oficiales

- [Microsoft Playwright: skill oficial](https://github.com/microsoft/playwright/tree/main/packages/playwright-core/src/tools/skills/playwright-cli)
- [Microsoft Playwright: buenas prácticas](https://playwright.dev/docs/best-practices)
- [Microsoft Playwright: comparaciones visuales](https://playwright.dev/docs/test-snapshots)
- [Microsoft Playwright: accesibilidad](https://playwright.dev/docs/accessibility-testing)
- [Anthropic: webapp-testing](https://github.com/anthropics/skills/tree/main/skills/webapp-testing)
- [Chrome DevTools: a11y-debugging](https://github.com/ChromeDevTools/chrome-devtools-mcp/tree/main/skills/a11y-debugging)
