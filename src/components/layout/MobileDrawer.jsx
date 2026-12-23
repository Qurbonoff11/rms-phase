import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import NavList from './NavList';

export default function MobileDrawer({ isOpen, onClose, ...nav }) {
  const panel = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    panel.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.aside ref={panel} tabIndex={-1} role="dialog" aria-label="Menyu"
            className="h-full w-72 max-w-[85vw] bg-surface" onClick={(e) => e.stopPropagation()}
            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.2 }}>
            <NavList {...nav} onNavigate={onClose} />
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
