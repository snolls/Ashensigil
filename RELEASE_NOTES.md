## 🧩 Novedades de Sanctuary Codex v1.0.45

### 🔧 Instalador Windows: actualización sin reinstalar manualmente
- **Actualización silenciosa in-place**: el instalador NSIS ahora usa `oneClick: true` y `allowToChangeInstallationDirectory: false` para evitar el error "Fallo al desinstalar archivos antiguos" al actualizar. No hace falta desinstalar la versión anterior a mano.
- **runAfterFinish desactivado**: el instalador no lanza la app automáticamente tras actualizar, evitando bloqueos de archivo durante el reemplazo.

### 🛡️ Comparador Equipado vs Bolsa / Baúl (escritorio y Android)
- **Asignación correcta de Equipado vs Candidato**: se respeta el tag `EQUIPADO` detectado por OCR para decidir qué objeto es el equipado y cuál el de bolsa/baúl, evitando comparaciones desajustadas cuando ambos objetos llegan sin tag claro.
- **Convención OCR consistente**: cuando ambos lados comparten el mismo estado `isEquipped`, se sigue la misma convención del motor OCR (primario = candidato/nuevo, secundario = equipado), igual en escritorio y Android.

### 🔄 Actualización desacoplada por plataforma
- **Android solo se actualiza si hay APK**: el motor de actualización de Android ahora verifica que el release de GitHub contenga un asset `.apk` real antes de anunciar "nueva versión". Si solo se publica un cambio de escritorio (`.exe` sin APK), Android **no** detectará nueva versión ni intentará instalar algo que no existe (y viceversa para escritorio).

