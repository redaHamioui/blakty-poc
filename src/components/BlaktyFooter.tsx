import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { CONTACT_PHONE_DISPLAY, WHATSAPP_NUMBER } from '../data/catalog';
import { type LogoMotif } from '../data/codeSnippets';
import { BlaktyFullLogo } from './BlaktyLogos';
import { type InfoModalKey } from './InfoLegalModal';

interface BlaktyFooterProps {
  darkMode: boolean;
  motif: LogoMotif;
  onStartJourney: () => void;
  onOpenB2b: () => void;
  onOpenInfo: (key: InfoModalKey) => void;
  onOpenAdmin: () => void;
  lang?: 'fr' | 'ar';
}

export function BlaktyFooter({
  darkMode,
  motif,
  onStartJourney,
  onOpenB2b,
  onOpenInfo,
  onOpenAdmin,
  lang = 'fr',
}: BlaktyFooterProps) {
  const isAr = lang === 'ar';

  return (
    <footer className="border-t border-sand-border dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Colonne Marque */}
          <div className="sm:col-span-2 lg:col-span-5 space-y-3">
            <a href="#accueil" className="min-h-[44px] inline-flex items-center" aria-label="BLAKTY Accueil">
              <BlaktyFullLogo
                variant={darkMode ? 'dark' : 'light'}
                motif={motif}
                className="h-10 sm:h-11 w-auto max-w-[230px]"
              />
            </a>
            <p className="text-sm text-stone dark:text-sand-soft leading-relaxed max-w-sm">
              {isAr
                ? 'منصة مغربية مستقلة للتحقق من أهلية اللوحات وتخصيص لوحات الترقيم وإكسسوارات السيارات.'
                : 'Plateforme privée marocaine pour vérifier votre situation, configurer vos plaques et commander des accessoires compatibles.'}
            </p>
            <p className="text-xs text-brass-text dark:text-brass-pale">
              {isAr
                ? 'منصة خاصة مستقلة · غير تابعة لوكالة نارسا'
                : 'Plateforme privée indépendante · Non affiliée à la NARSA'}
            </p>
          </div>

          {/* Colonne Navigation essentielle */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-bold text-charcoal dark:text-ivory">
              {isAr ? 'تصفح سريع' : 'Navigation'}
            </h3>
            <ul className="space-y-2 text-sm text-stone dark:text-sand-soft">
              <li>
                <button
                  type="button"
                  onClick={onStartJourney}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center hover:text-burgundy dark:hover:text-brass-pale transition-colors"
                >
                  {isAr ? 'اللوحات والأهلية' : 'Plaques'}
                </button>
              </li>
              <li>
                <a
                  href="#accessoires"
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center hover:text-burgundy dark:hover:text-brass-pale transition-colors"
                >
                  {isAr ? 'إكسسوارات' : 'Accessoires'}
                </a>
              </li>
              <li>
                <a
                  href="#suivi-portal"
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center hover:text-burgundy dark:hover:text-brass-pale transition-colors"
                >
                  {isAr ? 'تتبع الطلب' : 'Suivi de commande'}
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenB2b}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center hover:text-burgundy dark:hover:text-brass-pale transition-colors"
                >
                  {isAr ? 'المهنيون' : 'Professionnels'}
                </button>
              </li>
            </ul>
          </div>

          {/* Colonne Informations & Légal */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-bold text-charcoal dark:text-ivory">
              {isAr ? 'معلومات وقانون' : 'Informations & Légal'}
            </h3>
            <ul className="space-y-2 text-sm text-stone dark:text-sand-soft">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('delivery')}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center hover:text-burgundy dark:hover:text-brass-pale transition-colors"
                >
                  {isAr ? 'التوصيل والتركيب بوجدة' : 'Livraison & pose à Oujda'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('payment')}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center hover:text-burgundy dark:hover:text-brass-pale transition-colors"
                >
                  {isAr ? 'طرق الدفع' : 'Modes de paiement'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('privacy')}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center hover:text-burgundy dark:hover:text-brass-pale transition-colors"
                >
                  {isAr ? 'حماية المعطيات (09-08)' : 'Confidentialité (Loi 09-08)'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfo('cgv')}
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center hover:text-burgundy dark:hover:text-brass-pale transition-colors"
                >
                  {isAr ? 'شروط البيع والمعلومات القانونية' : 'Conditions & mentions légales'}
                </button>
              </li>
            </ul>
          </div>

          {/* Colonne Contact vérifié uniquement */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-bold text-charcoal dark:text-ivory">
              {isAr ? 'اتصل بنا' : 'Contact'}
            </h3>
            <ul className="space-y-2.5 text-sm text-stone dark:text-sand-soft">
              <li>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 hover:text-burgundy dark:hover:text-brass-pale font-mono text-xs font-medium transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale shrink-0" />
                  <span>{CONTACT_PHONE_DISPLAY}</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:contact@blakty.ma"
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 hover:text-burgundy dark:hover:text-brass-pale text-xs transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale shrink-0" />
                  <span>contact@blakty.ma</span>
                </a>
              </li>
              <li className="inline-flex items-center gap-2 text-xs">
                <MapPin className="h-3.5 w-3.5 text-brass-text dark:text-brass-pale shrink-0" />
                <span>{isAr ? 'وجدة، المغرب' : 'Oujda, Maroc'}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Barre inférieure discrète */}
        <div className="mt-6 pt-4 border-t border-sand dark:border-walnut-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-stone dark:text-sand-soft">
          <p>© {new Date().getFullYear()} BLAKTY · blakty.com</p>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 font-semibold text-burgundy dark:text-brass-pale hover:underline underline-offset-4"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {isAr ? 'إدارة الطلبات والأسعار' : 'Espace administration'}
          </button>
        </div>
      </div>
    </footer>
  );
}
