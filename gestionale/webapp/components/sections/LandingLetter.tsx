'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { IconArrowDown } from '@/components/ui/icons'

export function LandingLetter() {
  const [opened, setOpened] = useState(false)

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-linen px-6 relative overflow-hidden">
      {/* Dot grid texture */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none select-none"
        style={{
          backgroundImage: 'radial-gradient(circle, #8B9E6A 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.div
            key="closed"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center gap-8"
          >
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="font-[family-name:var(--font-script)] text-moka/90 text-2xl tracking-wide"
            >
              — per voi —
            </motion.p>

            {/* Envelope */}
            <motion.button
              onClick={() => setOpened(true)}
              className="relative w-[280px] h-[180px] cursor-pointer focus:outline-none"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              aria-label="Apri l'invito"
            >
              {/* Envelope body */}
              <div className="absolute inset-0 bg-white rounded-sm shadow-xl border border-[#E8DFD0]" />

              {/* V-fold top flap via SVG */}
              <svg
                className="absolute top-0 left-0 w-full"
                viewBox="0 0 280 90"
                preserveAspectRatio="none"
                style={{ height: '90px' }}
                aria-hidden="true"
              >
                <polygon points="0,0 280,0 140,90" fill="#F5F0E8" />
                <polyline points="0,0 140,90 280,0" fill="none" stroke="#E8DFD0" strokeWidth="1" />
              </svg>

              {/* Bottom left fold */}
              <svg
                className="absolute bottom-0 left-0"
                viewBox="0 0 140 80"
                preserveAspectRatio="none"
                style={{ width: '140px', height: '80px' }}
                aria-hidden="true"
              >
                <polygon points="0,80 140,0 0,0" fill="#EDE8DE" />
              </svg>

              {/* Bottom right fold */}
              <svg
                className="absolute bottom-0 right-0"
                viewBox="0 0 140 80"
                preserveAspectRatio="none"
                style={{ width: '140px', height: '80px' }}
                aria-hidden="true"
              >
                <polygon points="140,80 0,0 140,0" fill="#EDE8DE" />
              </svg>

              {/* Wax seal */}
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <div className="w-10 h-10 rounded-full bg-[#EE9070] flex items-center justify-center shadow-md">
                  <span className="font-[family-name:var(--font-script)] text-white text-sm leading-none">
                    A & K
                  </span>
                </div>
              </div>
            </motion.button>

            {/* CTA */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="flex flex-col items-center gap-2 text-moka/90"
              onClick={() => setOpened(true)}
            >
              <span className="font-sans text-xs tracking-[0.2em] uppercase cursor-pointer">
                tocca per aprire
              </span>
              <motion.div
                animate={{ y: [0, 4, 0] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              >
                <IconArrowDown size={18} className="text-moka/90" />
              </motion.div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="opened"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="text-center"
          >
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="font-[family-name:var(--font-script)] text-salmon text-5xl mb-4"
            >
              Arturo & Kira
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="font-serif italic text-moka/90 text-sm tracking-widest"
            >
              vi invitano al loro matrimonio
            </motion.p>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-8 flex flex-col items-center gap-2 text-moka/90"
            >
              <span className="font-sans text-xs tracking-widest uppercase">scorri per scoprire</span>
              <motion.div animate={{ y: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                <IconArrowDown size={18} className="text-moka/90" />
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
