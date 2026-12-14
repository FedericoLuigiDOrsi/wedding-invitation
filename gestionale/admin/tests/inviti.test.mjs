import test from 'node:test'
import assert from 'node:assert/strict'
import { filtraNuclei, riepilogo, testoMessaggio, whatsappUrl, linkInvito, statoRisposta, nuovoToken, TOKEN_RE } from '../lib/inviti.ts'

const family = (id, sent, response, yes=0, no=0) => ({id,cognome_riferimento:id,token:`demo-${id}`,n_persone:3,inviato_il:sent?'2026-10-29T09:00:00Z':null,inviato_da:sent?'l’autore':null,risposta:response,persone_confermate:yes,persone_declinate:no,risposta_il:null})
const records = [family('FamigliaA',true,'in_attesa'),family('FamigliaB',false,'in_attesa'),family('FamigliaC',true,'parziale',2),family('Russo',true,'declinato',0,3)]

test('delivery and reply are independent; a partial reply is not no reply', () => {
  assert.deepEqual(filtraNuclei(records,'da_invitare','').map(n=>n.id),['FamigliaB'])
  assert.deepEqual(filtraNuclei(records,'in_attesa','').map(n=>n.id),['FamigliaA'])
  assert.deepEqual(filtraNuclei(records,'risposto','').map(n=>n.id),['FamigliaC','Russo'])
  assert.deepEqual(riepilogo(records),{totale:4,inviati:3,daInviare:1,risposte:2,personeInvitate:12,personeConfermate:2,personeDeclinate:3,daSollecitare:1})
})
test('search combines the active filter and preserves original ordering', () => {
  const before=records.map(n=>n.id)
  assert.deepEqual(filtraNuclei(records,'inviato','  FAMIGLIAA  ').map(n=>n.id),['FamigliaA'])
  assert.deepEqual(filtraNuclei(records,'da_invitare','FamigliaA'),[])
  assert.deepEqual(records.map(n=>n.id),before)
})
test('the personalized token survives WhatsApp encoding and links are added to custom templates', () => {
  const token='demo &?/#'
  const message=testoMessaggio('Il tuo invito: {link}',token)
  const url=new URL(whatsappUrl('Il tuo invito: {link}',token))
  assert.equal(url.origin,'https://wa.me')
  assert.equal(url.searchParams.get('text'),message)
  assert.ok(message.includes(linkInvito(token)))
  assert.equal(testoMessaggio('Ci vediamo presto',token),`Ci vediamo presto\n${linkInvito(token)}`)
})
test('the latest reply from the site decides; manual guest states only count without one', () => {
  const stati=[{stato:'confermato',persone:2},{stato:'in_attesa',persone:2}]
  assert.deepEqual(statoRisposta(4,stati,{partecipa:true,persone:3}),{risposta:'confermato',persone_confermate:3,persone_declinate:0})
  assert.deepEqual(statoRisposta(4,stati,{partecipa:true,persone:null}),{risposta:'confermato',persone_confermate:4,persone_declinate:0})
  assert.deepEqual(statoRisposta(4,stati,{partecipa:false,persone:2}),{risposta:'declinato',persone_confermate:0,persone_declinate:4})
  assert.deepEqual(statoRisposta(4,stati,null),{risposta:'parziale',persone_confermate:2,persone_declinate:0})
  assert.deepEqual(statoRisposta(4,[{stato:'in_attesa',persone:4}],null),{risposta:'in_attesa',persone_confermate:0,persone_declinate:0})
  assert.deepEqual(statoRisposta(2,[{stato:'declinato',persone:2}],null),{risposta:'declinato',persone_confermate:0,persone_declinate:2})
})
test('a new personal code has the site format and never repeats one in use', () => {
  const usati=new Set(['ABC234'])
  for (let i=0;i<200;i++) { const t=nuovoToken(usati); assert.match(t,TOKEN_RE); assert.ok(!usati.has(t)); assert.ok(!/[ILO01]/.test(t)); usati.add(t) }
})
