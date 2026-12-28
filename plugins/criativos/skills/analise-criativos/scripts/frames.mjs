#!/usr/bin/env node
// Extrai quadros de vídeos já salvos em pesquisa/fontes/ para a análise do gancho.
// Precisa do ffmpeg instalado. Sem ffmpeg, sai 0 com {"ok":false,"motivo":"sem_ffmpeg"}.
// Uso: node frames.mjs --raiz <raiz do cliente> [--max-videos 10]
// Grava em <raiz>/criativos/frames/<nome-do-video>/t00.jpg, t01.jpg, t02.jpg, t03.jpg e um a cada 5 s até 30 s.
import { spawnSync } from 'node:child_process'
import { readdirSync, mkdirSync, existsSync, statSync } from 'node:fs'
import { join, basename, extname } from 'node:path'
import { argumentos, resolverRaiz } from '../../../scripts/lib/raiz.mjs'

const a = argumentos()
const r = a.raiz ? { ok: true, raiz: a.raiz } : resolverRaiz()
const sair = o => { process.stdout.write(JSON.stringify(o) + '\n'); process.exit(0) }
if (!r.ok) sair({ ok: false, motivo: r.motivo, mensagem: r.mensagem })

const teste = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' })
if (teste.error || teste.status !== 0) sair({ ok: false, motivo: 'sem_ffmpeg', mensagem: 'ffmpeg não está instalado. A análise segue só com o texto dos anúncios.' })

const fontes = join(r.raiz, 'pesquisa', 'fontes')
if (!existsSync(fontes)) sair({ ok: false, motivo: 'sem_videos', mensagem: 'Não há pesquisa/fontes/ com vídeos.' })
const videos = []
const varrer = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) varrer(p); else if (['.mp4', '.mov', '.webm', '.m4v'].includes(extname(f).toLowerCase())) videos.push(p) } }
varrer(fontes)
if (!videos.length) sair({ ok: false, motivo: 'sem_videos', mensagem: 'Nenhum vídeo em pesquisa/fontes/.' })

const max = Number(a['max-videos'] || 10)
const tempos = [0, 1, 2, 3, 5, 10, 15, 20, 25, 30]
const feitos = []
for (const v of videos.slice(0, max)) {
  const nome = basename(v, extname(v)).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')
  const pasta = join(r.raiz, 'criativos', 'frames', nome)
  mkdirSync(pasta, { recursive: true })
  const quadros = []
  for (const t of tempos) {
    const saida = join(pasta, `t${String(t).padStart(2, '0')}.jpg`)
    const p = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', v, '-frames:v', '1', '-vf', 'scale=540:-2', saida], { encoding: 'utf8' })
    if (p.status === 0 && existsSync(saida)) quadros.push(saida)
  }
  feitos.push({ video: v, pasta, quadros: quadros.length })
}
sair({ ok: true, videos: feitos, ignorados: Math.max(0, videos.length - max) })
