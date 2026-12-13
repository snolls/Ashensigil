## 🧩 Novedades de Sanctuary Codex v1.0.44

### 🛡️ Comparador Equipado vs Bolsa / Baúl (escritorio y Android)
- **Asignación correcta de Equipado vs Candidato**: se respeta el tag `EQUIPADO` detectado por OCR para decidir qué objeto es el equipado y cuál el de bolsa/baúl, evitando comparaciones desajustadas cuando ambos objetos llegan sin tag claro.
- **Convención OCR consistente**: cuando ambos lados comparten el mismo estado `isEquipped`, se sigue la misma convención del motor OCR (primario = candidato/nuevo, secundario = equipado), igual en escritorio y Android.

### 🔄 Actualización desacoplada por plataforma
- **Android solo se actualiza si hay APK**: el motor de actualización de Android ahora verifica que el release de GitHub contenga un asset `.apk` real antes de anunciar "nueva versión". Si solo se publica un cambio de escritorio (`.exe` sin APK), Android **no** detectará nueva versión ni intentará instalar algo que no existe (y viceversa para escritorio).

