/*
  Flag heredado del modo "login desactivado" (se dejó en false deliberadamente).

  Ahora el botón "Configuración" del header solo se muestra al profesor con sesión
  iniciada, y sus páginas (colores, fuentes) exigen rol teacher. Ponlo en true solo
  si quieres volver a abrir la configuración a todos sin iniciar sesión.
*/
export const LOGIN_ENABLED = false
