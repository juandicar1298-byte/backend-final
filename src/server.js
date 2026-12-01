'use strict';

const app = require('./app');
const env = require('./config/env');

// Un error no controlado se registra, pero no tumba el servicio.
process.on('unhandledRejection', (motivo) => console.error('[Proceso] Promesa rechazada sin manejar:', motivo));

app.listen(env.PORT, () => {
  console.log(`srv-autenticacion escuchando en el puerto ${env.PORT}`);
});
