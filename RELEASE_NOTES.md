## 🧩 Novedades de Sanctuary Codex v1.0.48

### 🛠️ Corrección del instalador Windows (error de actualización de escritorio)
- **Fix NSIS `LogicLib.nsh`**: se añadió `!include "LogicLib.nsh"` a `build/installer.nsh` para que el instalador reconozca `${If}`/`${EndIf}` y deje de fallar con `ERR_ELECTRON_BUILDER_CANNOT_EXECUTE` al compilar en GitHub Actions. Esto permite generar un instalador `.exe` válido que `electron-updater` puede descargar e instalar correctamente.

### 🔧 Instalador Windows: actualización silenciosa sin desinstalar previa
- **Actualización in-place con `oneClick: true`**: el instalador NSIS ahora se ejecuta en modo silencioso y detecta la versión previa instalada para hacer upgrade in-place, sin mostrar asistente ni intentar desinstalar la versión antigua. Los usuarios ya no necesitan desinstalar y volver a instalar manualmente al actualizar.
- **runAfterFinish desactivado**: el instalador no lanza la app automáticamente tras actualizar, evitando bloqueos de archivo durante el reemplazo.

### 🛡️ Comparador Equipado vs Bolsa / Baúl (escritorio y Android)
- **Asignación correcta de Equipado vs Candidato**: se respeta el tag `EQUIPADO` detectado por OCR para decidir qué objeto es el equipado y cuál el de bolsa/baúl.
- **Convención OCR consistente**: cuando ambos lados comparten el mismo estado `isEquipped`, se sigue la misma convención del motor OCR (primario = candidato/nuevo, secundario = equipado), igual en escritorio y Android.

### 🔄 Actualización desacoplada por plataforma
- **Android solo se actualiza si hay APK**: el motor de actualización de Android verifica que el release de GitHub contenga un asset `.apk` real antes de anunciar "nueva versión". Si solo se publica un cambio de escritorio (`.exe` sin APK), Android no detectará nueva versión.

