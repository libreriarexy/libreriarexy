# 📌 MARCADOR (*) CONFIGURACIÓN DEL SISTEMA DE CORREOS (GMAIL SMTP)

> **NOTA IMPORTANTE:** Esta sección quedó pausada temporalmente a pedido del administrador. Cuando quieras retomarla, solo pedí *"mostrame la info del asterisco de los mails"* y la activamos en 2 minutos.

---

## 🔑 Credenciales Requeridas
Para que la web envíe correos automáticos (campañas masivas, avisos de nuevos pedidos y notificaciones de nuevos usuarios) se requieren dos variables:

1. `EMAIL_USER`: La casilla de Gmail de la librería (ej: `libreriarexy@gmail.com`).
2. `EMAIL_PASSWORD`: La **Contraseña de Aplicación de 16 letras** de Google (ej: `abcd efgh ijkl mnop`).

---

## 🛠️ Cómo Generar la Contraseña de Aplicación en Google (Paso a Paso)

1. Ingresá a tu cuenta de Google en: [myaccount.google.com/security](https://myaccount.google.com/security).
2. Verificá que la **"Verificación en dos pasos"** esté activada.
3. En la barra de búsqueda de tu cuenta de Google arriba, escribí: **"Contraseñas de aplicaciones"** (o ingresá directo a [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)).
4. Creá una nueva app con el nombre `WebRexy`.
5. Google te mostrará una clave amarilla de 16 caracteres. Copiala sin espacios.

---

## 🌐 Dónde Cargarlas

### 1. En tu computadora (Local)
Abrí el archivo `.env.local` en la carpeta `WebRexy` y agregá:
```env
EMAIL_USER="tu-correo@gmail.com"
EMAIL_PASSWORD="las-16-letras-de-google"
```

### 2. En la web online (Vercel)
1. Entrá a [vercel.com](https://vercel.com) -> Proyecto `libreriarexy`.
2. Andá a **Settings** -> **Environment Variables**.
3. Hacé clic en **Add Environment Variable** y agregá:
   * Key: `EMAIL_USER` | Value: `tu-correo@gmail.com`
   * Key: `EMAIL_PASSWORD` | Value: `las-16-letras-de-google`
4. Hacé un **Redeploy** en Vercel.

---

## 🧪 Prueba en 1 Clic
Una vez guardadas las claves, vas al panel admin de la web (`/admin`) y hacés clic en el botón superior **"Probar Envío de Correo"**. Si está todo correcto, recibirás un correo de prueba de inmediato confirmando la conexión.
