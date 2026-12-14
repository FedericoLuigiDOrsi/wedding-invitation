'use client'
import { useEffect, useState } from 'react'
import { SectionWrapper } from '@/components/ui/SectionWrapper'
import { BotanicDivider } from '@/components/ui/BotanicDivider'
import { motion } from 'framer-motion'

interface AlbumState {
  unlocked: boolean
  url: string | null
  loading: boolean
}

export function AlbumSection() {
  const [album, setAlbum] = useState<AlbumState>({ unlocked: false, url: null, loading: true })

  useEffect(() => {
    fetch('/api/album')
      .then(r => r.json())
      .then(data => setAlbum({ ...data, loading: false }))
      .catch(() => setAlbum({ unlocked: false, url: null, loading: false }))
  }, [])

  return (
    <SectionWrapper id="album" className="text-center">
      <BotanicDivider />
      <h2 className="font-[family-name:var(--font-script)] text-salmon text-4xl mb-3 mt-2">Le foto del giorno</h2>

      {album.loading ? (
        <div className="py-8 text-moka/90 text-sm">Caricamento...</div>
      ) : album.unlocked && album.url ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-4"
        >
          <p className="font-serif italic text-moka/90 text-sm">
            L&apos;album si è aperto — condividi i tuoi scatti!
          </p>
          <a
            href={album.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-salmon text-white font-medium shadow-md hover:bg-[#e07a5a] transition-colors"
          >
            📸 Apri l&apos;album condiviso
          </a>
          <p className="text-xs text-moka/90 mt-2">Puoi vedere e caricare le tue foto</p>
        </motion.div>
      ) : (
        <div className="py-6 space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full bg-[#F5F0E8] border border-[#ece8e0] flex items-center justify-center">
            <span className="text-3xl opacity-50">🔒</span>
          </div>
          <p className="font-serif italic text-moka/90 text-sm max-w-xs mx-auto leading-relaxed">
            L&apos;album si aprirà durante il matrimonio.<br />
            Torna qui il 22 Maggio!
          </p>
        </div>
      )}
      <BotanicDivider />
    </SectionWrapper>
  )
}
