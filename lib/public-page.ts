import { lookup } from 'node:dns'
import { isIP } from 'node:net'
import ipaddr from 'ipaddr.js'
import { Agent, fetch as get } from 'undici'

export function publicAddress(address: string) {
  if (!isIP(address)) return false
  const ip = ipaddr.parse(address)
  if (ip.range() !== 'unicast') return false
  return ip.kind() === 'ipv4' || (ip.toByteArray()[0] & 0xe0) === 0x20
}

// Check the actual addresses handed to the socket, including after redirects.
const dispatcher = new Agent({
  connect: {
    lookup(host, options, done) {
      lookup(host, { ...options, all: true }, (err, rows) => {
        if (err) return done(err, [])
        if (!rows.length || rows.some(row => !publicAddress(row.address))) {
          return done(new Error('A public address is required'), [])
        }
        if (options.all) return done(null, rows)
        done(null, rows[0].address, rows[0].family)
      })
    }
  }
})

export async function publicPage(input: string, signal: AbortSignal) {
  const url = new URL(input)
  if (!['http:', 'https:'].includes(url.protocol) || url.port || url.username || url.password ||
      !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/.test(url.hostname)) {
    throw new Error('A public website is required')
  }
  return get(url, {
    dispatcher, signal, redirect: 'manual',
    headers: { Accept: 'text/html,application/xhtml+xml' }
  })
}
