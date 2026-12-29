# RTL Logical Properties Migration — Phase E (`R6`)

- **Classes directionnelles migrées :** 154
- **Classes micro-texte (`<11px` & `13px`) normalisées (`R5`) :** 116
- **Fichiers modifiés :** 35

## Répartition par fichier

| Fichier | Remplacements directionnels | Statut |
|---|---:|---|
| `src/App.tsx` | 3 | Migrated to logical properties |
| `src/components/AccessoriesSection.tsx` | 2 | Migrated to logical properties |
| `src/components/AdminDashboard.tsx` | 28 | Migrated to logical properties |
| `src/components/AdminPaymentsPanel.tsx` | 6 | Migrated to logical properties |
| `src/components/AdminPricingPanel.tsx` | 14 | Migrated to logical properties |
| `src/components/BrandToast.tsx` | 1 | Migrated to logical properties |
| `src/components/CheckoutFunnel.tsx` | 4 | Migrated to logical properties |
| `src/components/ClientTrustPreview.tsx` | 2 | Migrated to logical properties |
| `src/components/CodeExportSection.tsx` | 1 | Migrated to logical properties |
| `src/components/ColorPaletteSection.tsx` | 1 | Migrated to logical properties |
| `src/components/ComplianceAuditSection.tsx` | 8 | Migrated to logical properties |
| `src/components/ComponentShowcase.tsx` | 4 | Migrated to logical properties |
| `src/components/EshopSection.tsx` | 7 | Migrated to logical properties |
| `src/components/HeaderModals.tsx` | 3 | Migrated to logical properties |
| `src/components/InteractivePlateConfigurator.tsx` | 3 | Migrated to logical properties |
| `src/components/MoroccoInteractiveMap.tsx` | 7 | Migrated to logical properties |
| `src/components/PlateConfigurator.tsx` | 11 | Migrated to logical properties |
| `src/components/TrackingPortalSection.tsx` | 3 | Migrated to logical properties |
| `src/components/admin/AdminOrderOpsPanel.tsx` | 9 | Migrated to logical properties |
| `src/components/admin/AdminSettingsPage.tsx` | 25 | Migrated to logical properties |
| `src/components/admin/AdminVehicleDocumentsPanel.tsx` | 5 | Migrated to logical properties |
| `src/components/journey/GuidedOrderJourney.tsx` | 1 | Migrated to logical properties |
| `src/components/journey/StepCheckout.tsx` | 3 | Migrated to logical properties |
| `src/components/journey/StepUnifiedConfigurator.tsx` | 2 | Migrated to logical properties |
| `src/components/network/PartnerNetworkMap.tsx` | 1 | Migrated to logical properties |

## Exceptions classifiées `DECORATIVE` / hors Tailwind
- `src/components/TrackingPortalSection.tsx` : styles CSS de la facture HTML imprimable (`text-align: right;`, etc.).
- `src/data/codeSnippets.ts` : extraits CSS/SVG documentaires copiables.
- `src/components/MoroccoReferenceExplorer.tsx` : conteneur carte vectorielle `dir="ltr"` (géographie nationale invariante).
