import { EshopProduct } from '../types/order';
import { evaluateCatalogProductCompliance } from '../../packages/contracts/compliance.ts';

export function isCatalogProductPublishable(
  product: Pick<EshopProduct, 'publicationStatus' | 'regulatoryCompliant'>
): boolean {
  return evaluateCatalogProductCompliance(product).allowed;
}
