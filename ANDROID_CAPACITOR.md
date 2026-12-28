# Empaquetado Android con Capacitor — DINKY

Guía práctica para abrir, compilar, firmar y publicar la versión Android de **DINKY** generada con **Capacitor 8** (API objetivo `36`, `minSdkVersion 24`).

> **Nota sobre este entorno:** el proyecto Android ya está creado y sincronizado con `dist/`. La compilación nativa de APK/AAB con Gradle requiere un equipo local con **JDK 21** y **Android Studio / Android SDK**, ya que el entorno en la nube no incluye Java ni el SDK de Android.

---

## 1. Requisitos previos en tu equipo

- **Node.js 22 o superior** y **npm**
- **JDK 21** (incluido en Android Studio moderno)
- **Android Studio** (con **Android SDK Platform 36**, **Build-Tools** y **Command-line Tools**)

Clona o actualiza tu repositorio de GitHub y luego instala dependencias:

```bash
npm install
```

---

## 2. Marca blanca (`appId`, `appName` y servidor)

`capacitor.config.ts` lee por defecto el nombre y color base desde `src/config/marca.ts` (`BRAND_CONFIG`):
- `appName`: `DINKY` (`NOMBRE_CORTO`)
- `appId`: `com.dinky.app`
- `backgroundColor`: `#141517` (`fondoOscuro`)

Puedes sobrescribir estos valores sin tocar el código usando variables de entorno al sincronizar:

```bash
CAP_APP_NAME="Mi Estudio" CAP_APP_ID="com.miestudio.app" npm run cap:sync
```

> Si necesitas apuntar temporalmente a una URL HTTPS remota en lugar de los archivos empaquetados en `dist/`, define `CAP_SERVER_URL="https://tu-dominio.com"`.

---

## 3. Compilar la web, sincronizar y abrir en Android Studio

Cada vez que modifiques el código web:

```bash
npm run cap:sync
```

Este comando ejecuta `npm run build` (`vite build` → `dist/`) y luego `npx cap sync android`.

Para abrir el proyecto nativo en Android Studio:

```bash
npm run cap:android
```

(Equivale a `npx cap open android`.)

---

## 4. Ícono y Splash Screen

- **Ícono adaptativo provisional**: configurado con el emblema vectorial `android/app/src/main/res/drawable/ic_dinky_mark.xml` y fondo `#141517` (`android/app/src/main/res/values/ic_launcher_background.xml`).
- **Splash screen**: configurado en `android/app/src/main/res/drawable/splash_screen.xml` y `android/app/src/main/res/values/styles.xml` para Android 12+ (`Theme.SplashScreen`) y versiones anteriores.
- Para reemplazar el ícono por una imagen final (PNG), abre **Android Studio → clic derecho en `app` → New → Image Asset** y selecciona tu emblema cuadrado de `1024×1024 px` (o usa `@capacitor/assets` localmente con `assets/icon.png` y `assets/splash.png`).

---

## 5. Compilar el APK de depuración (debug)

### Opción A — Desde terminal

```bash
cd android
./gradlew assembleDebug
```

(En Windows PowerShell usa `.\gradlew.bat assembleDebug`.)

El archivo generado estará en:
`android/app/build/outputs/apk/debug/app-debug.apk`

Puedes instalarlo en un teléfono conectado con depuración USB:

```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

### Opción B — Desde Android Studio

1. Abre el proyecto con `npm run cap:android`.
2. Espera a que termine **Gradle Sync**.
3. Menú **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

## 6. Crear tu keystore y configurar la firma

> **Importante:** guarda tu archivo `.jks` y sus contraseñas en un lugar seguro (gestor de contraseñas + respaldo privado). **Nunca** los subas a Git. Tanto `*.jks`, `*.keystore` como `android/keystore.properties` ya están excluidos en `.gitignore`.

### Crear un keystore de lanzamiento

```bash
keytool -genkeypair -v -keystore android/release-dinky.jks \
  -keyalg RSA -keysize 2048 -validity 10000 -alias dinky-release
```

### Configurar `android/keystore.properties`

Copia la plantilla y completa tus datos reales:

```bash
cp android/keystore.properties.example android/keystore.properties
```

Contenido esperado de `android/keystore.properties`:

```properties
storeFile=release-dinky.jks
storePassword=TU_CLAVE_STORE
keyAlias=dinky-release
keyPassword=TU_CLAVE_KEY
```

`android/app/build.gradle` detectará automáticamente este archivo y firmará las compilaciones de lanzamiento (`release`).

---

## 7. Compilar y firmar el AAB de lanzamiento (release)

Antes de cada nueva publicación, incrementa `versionCode` y `versionName` en `android/app/build.gradle`:

```gradle
versionCode 1
versionName "1.0"
```

### Opción A — Desde terminal (usando `android/keystore.properties`)

```bash
npm run cap:sync
cd android
./gradlew bundleRelease
```

El bundle firmado se genera en:
`android/app/build/outputs/bundle/release/app-release.aab`

Puedes verificar la firma del AAB con:

```bash
jarsigner -verify -verbose -certs app/build/outputs/bundle/release/app-release.aab
```

### Opción B — Desde Android Studio

1. Menú **Build → Generate Signed Bundle / APK...**
2. Selecciona **Android App Bundle** y pulsa **Next**.
3. Elige tu keystore (`release-dinky.jks`), alias y contraseñas.
4. Selecciona la variante **release** y pulsa **Create**.

---

## 8. Subir a Google Play Console

1. Entra a [Google Play Console](https://play.google.com/console) y crea la app (**DINKY** — *com.dinky.app*, idioma principal Español).
2. **Play App Signing**: acepta que Google administre la clave de firma de distribución (subirás tu AAB firmado con tu clave de subida / *upload key*).
3. **Pruebas internas primero**: ve a **Release → Testing → Internal testing**, crea un lanzamiento y sube `app-release.aab`. Prueba inicio de sesión, catálogo, consultas y diseño móvil en un dispositivo real antes de pasar a producción.
4. **Ficha de la tienda y cumplimiento**:
   - Nombre, descripción breve y completa, ícono `512×512`, gráfico destacado `1024×500` y capturas de pantalla móvil.
   - **Política de privacidad**: enlaza la URL pública de tu Política de Privacidad.
   - **Seguridad de los datos (Data Safety)**: declara los datos que recopila la app (nombre, correo, teléfono opcional, mensajes de consulta y autenticación).
   - **Clasificación de contenido** y público objetivo.
5. **Firebase / Google Auth en Android**:
   - Verifica que `https://localhost` esté autorizado si usas Firebase Auth con WebView, o configura el dominio real si utilizas `CAP_SERVER_URL`.
   - Para Google Sign-In nativo en el futuro, registra las huellas **SHA-1** y **SHA-256** (tanto de tu *upload key* como de la *App signing key* de Play Console) en tu proyecto Firebase.
   - Recuerda que los endpoints `/api/*` (`server.ts`, como el envío de consultas con SendGrid) requieren apuntar a tu servidor desplegado si no usas llamadas directas al cliente o un backend HTTPS público.
6. Cuando las pruebas internas estén validadas, promueve el lanzamiento a **Closed testing / Production** y envíalo a revisión.
