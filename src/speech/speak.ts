import { useEffect, useState } from 'react'

// Optional "kuuntele" using the device's own Thai voice (Web Speech API).
// Without a Thai voice the 🔊 buttons turn into 🔇 and explain how to get one.

const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined

/**
 * Best Thai voice: Microsoft's neural ("Online (Natural)") voices in Edge sound far
 * better than the rest, then other Microsoft, then Google, then anything Thai.
 */
export function pickThaiVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const thai = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('th'))
  const rank = (v: SpeechSynthesisVoice) => (/natural|neural|online/i.test(v.name) ? 0 : /microsoft/i.test(v.name) ? 1 : /google/i.test(v.name) ? 2 : 3)
  return [...thai].sort((a, b) => rank(a) - rank(b))[0] ?? null
}

function findThaiVoice(): SpeechSynthesisVoice | null {
  try {
    return synth ? pickThaiVoice(synth.getVoices()) : null
  } catch {
    return null
  }
}

/** The Thai voice, or null. Voices load asynchronously, so this re-checks on voiceschanged. */
export function useThaiVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState(findThaiVoice)
  useEffect(() => {
    if (!synth) return
    const update = () => setVoice(findThaiVoice())
    synth.addEventListener('voiceschanged', update)
    update()
    return () => synth.removeEventListener('voiceschanged', update)
  }, [])
  return voice
}

/** What to tell the user when there is no Thai voice, by platform. */
export function missingVoiceHelp(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
  if (/Android/i.test(ua)) {
    return 'Puhelimestasi puuttuu thai-ääni. Asenna se: Asetukset → Järjestelmä → Kielet → Tekstistä puheeksi → Google → Asenna äänidata → thai. Avaa sovellus sitten uudelleen.'
  }
  if (/iPhone|iPad/i.test(ua)) {
    return 'Laitteestasi puuttuu thai-ääni. Asenna se: Asetukset → Saavutettavuus → Puhuttu sisältö → Äänet → thai. Avaa sovellus sitten uudelleen.'
  }
  if (/Windows/i.test(ua)) {
    return 'Selaimestasi puuttuu thai-ääni. Käytä Edgeä tai asenna Windowsiin thai-kielipaketti (Asetukset → Aika ja kieli → Kieli → Lisää kieli → thai, puhe mukaan).'
  }
  return 'Selaimestasi puuttuu thai-ääni. Kokeile toista selainta, esimerkiksi Edgeä tai Chromea.'
}

export function speak(text: string, voice: SpeechSynthesisVoice) {
  if (!synth) return
  try {
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.voice = voice
    u.lang = voice.lang || 'th-TH'
    u.rate = 0.8
    synth.speak(u)
  } catch {
    // Speech is a nice-to-have; ignore failures.
  }
}
