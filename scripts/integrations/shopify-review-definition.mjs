import { prepareProductReviewStorage } from '../../api/_lib/review-store.js';

try {
  const status = await prepareProductReviewStorage();
  console.log(status === 'created' ? 'Definición de reseñas creada en Shopify.' : 'La definición de reseñas ya existe en Shopify.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
