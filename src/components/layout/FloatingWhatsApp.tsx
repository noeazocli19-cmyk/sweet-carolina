import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import { BrandIcon } from '@/components/ui/BrandIcon';

/** Bouton WhatsApp flottant. Sans numéro officiel configuré, il ouvre le canal officiel et explique pourquoi. */
export function FloatingWhatsApp() {
  const { settings, whatsappConfigured } = useSettings();
  const [notice, setNotice] = useState(false);
  const href = whatsappConfigured ? `https://wa.me/${settings.whatsapp.number.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour ${settings.brand.name} 👋 Je souhaite des informations sur vos parfums.`)}` : settings.socials.whatsapp || settings.whatsapp.channelUrl;
  return (
    <>
      <motion.a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={whatsappConfigured ? 'Discuter sur WhatsApp' : 'Canal WhatsApp officiel'}
        onClick={(e) => {
          if (!whatsappConfigured) {
            e.preventDefault();
            setNotice(true);
          }
        }}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-noir shadow-[0_10px_30px_rgba(37,211,102,0.35)] transition-transform duration-300 hover:scale-105 sm:bottom-7 sm:right-7"
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366]/30 [animation-duration:2.6s]" aria-hidden="true" />
        <BrandIcon name="whatsapp" className="relative h-7 w-7" />
      </motion.a>
      <AnimatePresence>
        {notice && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="fixed bottom-24 right-5 z-40 w-[calc(100%-2.5rem)] max-w-xs rounded-xl glass-noir border border-white/10 p-4 shadow-card sm:right-7" role="dialog" aria-live="polite">
            <button onClick={() => setNotice(false)} className="absolute right-3 top-3 text-cream/50 hover:text-cream" aria-label="Fermer"><X className="h-4 w-4" /></button>
            <p className="pr-6 text-sm font-medium text-cream">Canal WhatsApp officiel</p>
            <p className="mt-1 text-xs leading-relaxed text-cream/60">Le numéro de commande direct n'est pas encore publié. Rejoignez notre canal pour être informé dès son activation.</p>
            <a href={settings.socials.whatsapp || settings.whatsapp.channelUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm mt-3">Ouvrir le canal</a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
