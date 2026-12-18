const mongoose = require('mongoose');
const { createApp } = require('./app');

const port = process.env.PORT || 3002;
const mongoUrl = process.env.MONGO_URL || 'mongodb://localhost:27017/catalog_service';

mongoose
  .connect(mongoUrl)
  .then(async () => {
    const Restaurant = require('./restaurant');
    if ((await Restaurant.countDocuments()) === 0) {
      await Restaurant.insertMany([
        {
          name: 'Pizzería El Lobo',
          address: 'Centro',
          ownerId: 'demo',
          menu: [
            { name: 'Pizza clásica', description: 'Mozzarella y tomate', price: 12 },
            { name: 'Empanadas', description: 'Porción de 3', price: 6 },
          ],
        },
        {
          name: 'Tacos Norte',
          address: 'Zona norte',
          ownerId: 'demo',
          menu: [
            { name: 'Tacos al pastor', description: 'Orden de 3', price: 9 },
            { name: 'Agua fresca', description: 'Jamaica o limón', price: 3 },
          ],
        },
      ]);
    }
    createApp().listen(port, () => console.log('catalog-service escuchando en ' + port));
  })
  .catch((err) => {
    console.error('Error conectando a MongoDB', err);
    process.exit(1);
  });
