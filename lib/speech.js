// Free open-source voices for the anime characters. Uses a text-to-speech program that is installed on the server:
//   Piper (github.com/OHF-Voice/piper1-gpl, github.com/rhasspy/piper)  - natural voices, needs the program + a voice model file
//   eSpeak NG (github.com/espeak-ng/espeak-ng)                        - robotic but tiny: apt install espeak-ng
// The mouth is then moved by the loudness of the real recording (lip sync without any extra program).
const fs = require('fs'), path = require('path');
const { spawn, spawnSync } = require('child_process');
const has = b => { try { return spawnSync(b, ['--version'], { stdio: 'ignore' }).status === 0; } catch { return false; } };
const ok = f => { try { return !!f && fs.statSync(f).isFile(); } catch { return false; } };
function engine(c = {}) { if (ok(c.piperBin) && ok(c.piperModel)) return 'piper'; if (has('espeak-ng')) return 'espeak-ng'; if (has('espeak')) return 'espeak'; return ''; }
const run = (cmd, args, input, ms = 45000) => new Promise((res, rej) => { const p = spawn(cmd, args); let err = ''; p.stderr.on('data', d => { err += d; }); const t = setTimeout(() => { p.kill('SIGKILL'); rej(new Error(cmd + ' took too long')); }, ms); p.on('error', e => { clearTimeout(t); rej(e); }); p.on('close', c => { clearTimeout(t); c === 0 ? res() : rej(new Error(cmd + ': ' + err.slice(0, 160))); }); if (input !== undefined) p.stdin.end(input); });
// speak one line to a WAV file; pitch 20..80 makes each character sound different
async function say(text, c, out, { pitch = 50, lang = 'en' } = {}) {
  const eng = engine(c); if (!eng) throw new Error('No voice program found (install espeak-ng, or set Piper).');
  text = String(text || '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 300); if (!text) throw new Error('empty line');
  if (eng === 'piper') await run(c.piperBin, ['--model', c.piperModel, '--output_file', out], text + '\n'); else await run(eng, ['-v', String(lang || 'en').replace(/[^a-z0-9+-]/gi, '').slice(0, 12) || 'en', '-p', String(Math.min(99, Math.max(0, pitch))), '-s', '160', '-w', out, '--', text]);
  if (!ok(out)) throw new Error('The voice program made no sound.');
  return out;
}
// loudness per video frame (25 per second): { dur, open: [bool] } - the mouth is open while the voice is loud
function envelope(wav) {
  return new Promise((res, rej) => { const p = spawn('ffmpeg', ['-v', 'error', '-i', wav, '-f', 's16le', '-ac', '1', '-ar', '8000', '-']); const ch = []; p.stdout.on('data', d => ch.push(d)); p.on('error', rej);
    p.on('close', () => { const b = Buffer.concat(ch), n = Math.floor(b.length / 2), F = 320, rms = []; for (let i = 0; i + F <= n; i += F) { let s = 0; for (let k = 0; k < F; k++) { const v = b.readInt16LE((i + k) * 2); s += v * v; } rms.push(Math.sqrt(s / F)); }
      const mx = Math.max(1, ...rms); res({ dur: n / 8000, open: rms.map(x => x > mx * 0.18) }); }); });
}
module.exports = { engine, say, envelope };
