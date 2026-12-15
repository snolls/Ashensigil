## 📱 Novedades de Sanctuary Codex Android v1.0.47

### 🔄 Arreglo definitivo del auto-actualizador en Android
- **Descarga con barra de progreso e instalación nativa real**: solucionado el fallo por el que la actualización en Android iniciaba y no abría el instalador. Ahora descarga el APK mostrando progreso `0–100 %`, comprueba el permiso de *"Instalar aplicaciones desconocidas"* (abriendo Ajustes automáticamente si falta) y lanza el instalador moderno de Android (`ACTION_VIEW`).
- **Firma persistente para futuras actualizaciones**: a partir de esta versión todos los APK se firman con la misma clave persistente, permitiendo actualizar siempre encima sin desinstalar *(nota: si vienes de `v1.0.44`–`v1.0.46`, desinstala esa versión anterior una única vez antes de instalar `v1.0.47` por el cambio de firma)*.
- **Versión independiente del APK**: lee la versión real del archivo `Sanctuary-Codex-Android-X.Y.Z.apk` sin falsos avisos cuando solo cambia la app de PC.
