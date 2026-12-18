import test from 'node:test';
import assert from 'node:assert/strict';

test('fetchRestaurants devuelve la colección GraphQL', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      data: {
        restaurants: [{ id: '1', name: 'Pizzería', address: 'Centro', menu: [] }],
      },
    }),
  });

  const { fetchRestaurants } = await import('../src/api.js');
  const restaurants = await fetchRestaurants();

  assert.equal(restaurants.length, 1);
  assert.equal(restaurants[0].name, 'Pizzería');
});
