// Acha um navegador Chromium no sistema e tira a foto (PNG) de um HTML local, sem rede e sem login.
// Ordem: --navegador, CHROME_PATH, depois Chrome, Edge, Chromium e Brave nos lugares de costume do macOS,
// do Windows e do Linux. Não usa o Claude in Chrome: abre um perfil novo e vazio (--user-data-dir
// temporário), sem conta, e apaga o perfil no fim. Só módulos nativos do Node.
import { existsSync, mkdtempSync, rmSync, readFileSync, statSync, copyFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir, homedir, platform } from 'node:os'
import { join, delimiter } from 'node:path'
import { pathToFileURL } from 'node:url'

function lugares() {
  const so = platform()
  if (so === 'darwin') {
    const apps = [
      'Google Chrome.app/Contents/MacOS/Google Chrome',
      'Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      'Chromium.app/Contents/MacOS/Chromium',
      'Brave Browser.app/Contents/MacOS/Brave Browser'
    ]
    return apps.flatMap(a => [join('/Applications', a), join(homedir(), 'Applications', a)])
  }
  if (so === 'win32') {
    const bases = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)
    const exes = ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe', 'Chromium\\Application\\chrome.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe']
    return bases.flatMap(b => exes.map(e => join(b, e)))
  }
  const nomes = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser']
  const pastas = String(process.env.PATH || '').split(delimiter).filter(Boolean)
  return [...nomes.flatMap(n => pastas.map(p => join(p, n))), '/snap/bin/chromium']
}

const executavel = p => { try { return !!p && existsSync(p) && statSync(p).isFile() } catch { return false } }

// Devolve { caminho, de } ou { caminho: null, motivo }.
export function acharNavegador({ indicado = null, env = process.env } = {}) {
  if (indicado) return executavel(indicado) ? { caminho: indicado, de: '--navegador' } : { caminho: null, motivo: `não achei o navegador indicado: ${indicado}` }
  if (env.CHROME_PATH) {
    if (executavel(env.CHROME_PATH)) return { caminho: env.CHROME_PATH, de: 'CHROME_PATH' }
    return { caminho: null, motivo: `CHROME_PATH aponta para um arquivo que não existe: ${env.CHROME_PATH}` }
  }
  const achado = lugares().find(executavel)
  return achado ? { caminho: achado, de: 'sistema' } : { caminho: null, motivo: 'nenhum Chrome, Edge, Chromium ou Brave instalado' }
}

export function comoInstalar() {
  const so = platform()
  const onde = so === 'darwin' ? 'Abra https://www.google.com/chrome, baixe, abra o arquivo e arraste o Chrome para a pasta Aplicativos.'
    : so === 'win32' ? 'Abra https://www.google.com/chrome no navegador que você tem, baixe e rode o instalador até o fim.'
    : 'Instale o Chromium pelo gerenciador de pacotes (por exemplo, sudo apt install chromium) ou o Chrome em https://www.google.com/chrome.'
  return `${onde} Não precisa entrar em conta nenhuma. Depois digite /criativos:montar-imagens de novo. Se o Chrome estiver num lugar diferente, diga o caminho na variável CHROME_PATH.`
}

// Largura e altura de um PNG, lidas do cabeçalho IHDR, ou null.
export function tamanhoPng(arquivo) {
  try {
    const b = readFileSync(arquivo)
    if (b.length < 24 || b.toString('hex', 0, 8) !== '89504e470d0a1a0a' || b.toString('ascii', 12, 16) !== 'IHDR') return null
    return { largura: b.readUInt32BE(16), altura: b.readUInt32BE(20) }
  } catch { return null }
}

// Tira a foto do HTML. Devolve { ok, erro }. O navegador grava num arquivo novo, dentro da pasta temporária;
// só um PNG novo do tamanho certo vai para o destino. Um PNG antigo no destino nunca conta como feito agora.
export function renderizar(navegador, html, png, largura, altura, { timeout = 90000 } = {}) {
  const perfil = mkdtempSync(join(tmpdir(), 'montar-imagens-perfil-'))
  const saida = join(perfil, 'foto.png')
  try {
    const args = [
      '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--disable-sync', '--disable-background-networking', '--disable-component-update', '--no-pings',
      '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files',
      `--user-data-dir=${join(perfil, 'perfil')}`, `--window-size=${largura},${altura}`, `--screenshot=${saida}`,
      pathToFileURL(html).href
    ]
    const r = spawnSync(navegador, args, { encoding: 'utf8', timeout })
    if (r.error) return { ok: false, erro: `o navegador não abriu: ${r.error.message}` }
    const t = tamanhoPng(saida)
    if (!t) return { ok: false, erro: `o navegador não gravou o PNG (saída ${r.status})` }
    if (t.largura !== largura || t.altura !== altura) return { ok: false, erro: `PNG com ${t.largura}x${t.altura}, esperado ${largura}x${altura}` }
    copyFileSync(saida, png)
    return { ok: true }
  } finally {
    rmSync(perfil, { recursive: true, force: true })
  }
}
