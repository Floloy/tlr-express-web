# TLR Express Web

Sitio web corporativo de TLR Express, una empresa peruana dedicada al transporte
de carga, almacenaje y distribución.

La idea del proyecto fue crear una presencia web rápida, clara y fácil de
mantener. Desde la portada se puede conocer la empresa, revisar los servicios,
ver las sedes disponibles y enviar una solicitud de cotización.

## Tecnologías

- **Astro:** permite generar las páginas como HTML estático. Esto ayuda a que el
  sitio cargue rápido y que el contenido sea fácil de encontrar en buscadores.
- **Tailwind CSS:** se usa para los estilos y para mantener una apariencia
  consistente en todas las páginas, tanto en celular como en computadora.
- **TypeScript:** ayuda a validar datos y reducir errores al trabajar con
  formularios y configuración compartida.
- **Vitest:** sirve para probar las reglas de validación del proyecto.
- **Playwright:** permite revisar el sitio desde el navegador, probar los
  formularios y comprobar la accesibilidad.
- **Cloudflare Pages Functions:** se prepararon para el formulario de
  cotización y su almacenamiento. El proyecto puede publicar las páginas
  estáticas en Vercel y adaptar el envío del formulario según el hosting.

No usamos React, Vue u otro framework del lado del navegador. Para este sitio no
era necesario: Astro entrega contenido rápido sin cargar una aplicación pesada.

## Qué incluye

- Inicio con carrusel de servicios.
- Información de transporte y almacenaje.
- Página de servicios y tipos de unidad.
- Página de contacto y sedes.
- Formulario de cotización.
- Políticas de privacidad, términos y cookies.
- Numeración de WhatsApp.
- Enlaces a Instagram y TikTok.
- Banner de consentimiento de cookies.

## Sedes

Actualmente el proyecto contempla:

- Lima
- Trujillo
- Trujillo - El Porvenir

Las direcciones exactas se irán agregando cuando estén confirmadas.

## Requisitos

- Node.js 20 o superior
- npm

## Cómo ejecutarlo

```bash
npm install
npm run dev
```

Por defecto, Astro levantará el sitio en `http://localhost:4321`.

## Variables públicas

Las variables públicas se pueden configurar en un archivo `.env` local o dentro
de las variables de entorno del hosting:

```env
PUBLIC_SITE_URL=
PUBLIC_WHATSAPP_NUMBER=51989163661
PUBLIC_CONTACT_PHONE=+51 989 163 661
PUBLIC_CONTACT_EMAIL=
PUBLIC_QUOTE_ENDPOINT=/api/quote
PUBLIC_COMPLAINTS_URL=
```

`PUBLIC_SITE_URL` puede quedar vacío mientras se usa una URL de Vercel. Después
se puede colocar el dominio definitivo, por ejemplo
`https://tlrexpress.pe`.

Las variables públicas son añadidas al momento de construir el sitio. Si se
modifican en Vercel, hay que volver a desplegar.

## Comandos útiles

```bash
npm run dev
npm run build
npm run preview
npm run check
npm test
npm run test:e2e
```

## Alcance del formulario

El formulario de cotización valida los datos en el navegador y vuelve a
validarlos en el servidor. Su respuesta confirma si la solicitud fue recibida
sin simular un envío exitoso.

La versión incluida está preparada para Cloudflare Pages Functions. Al desplegar
solo las páginas estáticas en otro proveedor, el endpoint debe estar disponible
o debe adaptarse el formulario a una función serverless de ese proveedor.
