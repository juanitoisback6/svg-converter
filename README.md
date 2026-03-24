# Quitar Fondo y Convertir a SVG

Aplicación web que permite subir imágenes, quitar el fondo con IA y convertirlas a SVG sin perder colores ni calidad.

## Cómo ejecutar

La aplicación debe servirse por HTTP (no funciona con `file://`). Opciones:

### Opción 1: npx serve
```bash
npx serve svg
```

### Opción 2: Extensión Live Server (VS Code)
Abre `index.html` y usa "Go Live" en la barra inferior.

### Opción 3: Python
```bash
cd svg
python -m http.server 8080
```

Luego abre http://localhost:3000 (o 8080 con Python) en el navegador.

## Uso

1. Arrastra una imagen o haz clic para seleccionar (PNG, JPG, WebP)
2. **Quitar fondo**: Procesa la imagen con IA para eliminar el fondo (primera vez descarga ~40MB)
3. **Convertir a SVG**: Incrusta la imagen actual en formato SVG preservando colores y calidad
4. Descarga el resultado en PNG o SVG

## Tecnologías

- HTML/CSS/JS vanilla
- [@imgly/background-removal](https://github.com/imgly/background-removal-js) para quitar fondos en el navegador
- SVG con imagen incrustada en base64 (máxima fidelidad)
