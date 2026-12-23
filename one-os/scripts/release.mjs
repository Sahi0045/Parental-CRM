#!/usr/bin/env node
// Publish a new ONE OS Android version and email the team.
//   npm run release -- 1.1.0 "Team page updates live" "Founder can't be removed by mistake"
//   npm run release -- 1.1.1 --no-email "Small fix"      (publish without emailing anyone)
// Steps: set the version → build the APK → deploy the website (serves /downloads/ONE-OS.apk) →
// check the live download → record the release in Supabase, which emails everyone on the team.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, statSync } from 'node:fs'

const args = process.argv.slice(2)
const noEmail = args.includes('--no-email')
const [version, ...notes] = args.filter(a => a !== '--no-email')
const die = (m) => { console.error(`\n✗ ${m}`); process.exit(1) }
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) die('Give a version like 1.1.0, then one note per change in quotes.')
const [maj, min, pat] = version.split('.').map(Number)
if (min > 99 || pat > 99) die('Minor and patch must be 0–99.')
if (maj > 209999) die('Major must be at most 209999 (Android build numbers stop at 2,100,000,000).')
// The same rule, with proofs that newer versions always get larger build numbers: verified/src/lib.rt version_code.
const code = maj * 10000 + min * 100 + pat

const run = (cmd, argv, cwd = '.') => execFileSync(cmd, argv, { cwd, stdio: 'inherit' })
const read = (cmd, argv, cwd = '.') => execFileSync(cmd, argv, { cwd, encoding: 'utf8' })
const query = (q, show = false) => (show ? run : read)('supabase', ['db', 'query', '--linked', q], '..')
const lit = (s) => `'${String(s).replaceAll("'", "''")}'`

const SITE = 'https://one-os-gamma.vercel.app'
const APK = `${SITE}/downloads/ONE-OS.apk`

// Refuse to go backwards.
const prev = String(query('select coalesce(max(version_code), 0) as c from public.app_releases_oneos')).match(/"c":\s*(\d+)/)
if (prev && Number(prev[1]) >= code) die(`Version ${version} (${code}) is not newer than the last release (${prev[1]}).`)

console.log(`\n▸ ONE OS ${version} (build ${code})`)
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
pkg.version = version
writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')

console.log('\n▸ Building the Android app')
run('npm', ['run', 'release:apk'])
const size = statSync('public/downloads/ONE-OS.apk').size

console.log('\n▸ Deploying the website with the new APK')
run('npm', ['run', 'build'])
run('vercel', ['--prod', '--yes'])
const head = read('curl', ['-sI', `${APK}?v=${version}`])
const len = Number((head.match(/content-length:\s*(\d+)/i) ?? [])[1])
if (len !== size) die(`The live download is ${len} bytes but the new APK is ${size}. Not emailing anyone — redeploy and run again.`)

console.log(`\n▸ Recording the release${noEmail ? ' (no email)' : ' and emailing the team'}`)
query(`insert into public.app_releases_oneos (version, version_code, notes, apk_url, size_bytes, notify)
  values (${lit(version)}, ${code}, ${lit(notes.join('\n'))}, ${lit(APK)}, ${size}, ${!noEmail})`, true)
console.log(`\n✓ ONE OS ${version} is live: ${SITE}/download${noEmail ? '' : '\n  Everyone on the team is being emailed (see email_log_oneos, kind app_update).'}`)
