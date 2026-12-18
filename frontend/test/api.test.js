import test from 'node:test';
import assert from 'node:assert/strict';

test('fetchRestaurants devuelve la colección GraphQL', async () => {
  let requestUrl;
  globalThis.fetch = async (url) => {
    requestUrl = url;
    return {
      ok: true,
      json: async () => ({
        data: {
          restaurants: [{ id: '1', name: 'Pizzería', address: 'Centro', menu: [] }],
        },
      }),
    };
  };

  const { fetchRestaurants } = await import('../src/api.js');
  const restaurants = await fetchRestaurants();

  assert.equal(requestUrl, '/graphql');
  assert.equal(restaurants.length, 1);
  assert.equal(restaurants[0].name, 'Pizzería');
});
