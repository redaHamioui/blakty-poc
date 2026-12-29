import { EshopProduct } from '../types/order';

export function isCatalogProductPublishable(
  product: Pick<EshopProduct, 'publicationStatus' | 'regulatoryCompliant'>
): boolean {
  return product.publicationStatus === 'published' && product.regulatoryCompliant;
}
