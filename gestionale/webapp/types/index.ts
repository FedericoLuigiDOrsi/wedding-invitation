export interface RsvpPayload {
  nome: string
  cognome: string
  n_persone: number
  partecipa: boolean
  allergie?: string
  messaggio?: string
}

export interface CountdownValues {
  days: number
  hours: number
  minutes: number
  seconds: number
}
