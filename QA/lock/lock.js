#!/usr/bin/env node
/**
 * Consent lock: no test command runs before the user says yes.
 *
 * Called by the hooks of Claude Code, Codex and Antigravity:
 *   node QA/lock/lock.js <claude|codex|antigravity>     (one event as JSON on stdin)
 * Called by hand:
 *   node QA/lock/lock.js close                          (ends the consent of this project)
 *
 * It is a guard rail, not a sandbox: a test hidden inside another script is not recognised.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const HOURS = 12;
const HOME = process.env.QA_LOCK_HOME || path.join(os.homedir(), '.qa-red-team');

// ---------------------------------------------------------------- reading the answer

const plain = (text) => String(text ?? '')
  .normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[.!\s]+$/g, '').replace(/\s+/g, ' ').trim();

const YES = '(?:oui|yes|si|ja)';
const FIX = '(?:corrige|fix)';

/**
 * What the user's message says about testing: 'test', 'fix', 'no' or null.
 * `asked`: the last message of the AI was the consent request, so a bare yes answers it.
 */
function readAnswer(prompt, asked) {
  const text = plain(prompt);
  if (/^(?:non|no|nein|stop)$/.test(text)) return 'no';
  if (new RegExp(`^${YES} ?\\+ ?${FIX}\\b`).test(text)) return 'fix';
  if (/^(?:lance la qa|run qa|[/$@]qa-red-team)\b/.test(text)) return new RegExp(`\\b${FIX}\\b`).test(text) ? 'fix' : 'test';
  if (new RegExp(`^${YES} qa$`).test(text)) return 'test';
  if (asked && new RegExp(`^${YES}(?:$|[ ,])`).test(text)) return 'test';
  return null;
}

/** The consent request always carries this title (see QA/MANDAT_RED_TEAM.md). */
const isRequest = (message) => /QA RED TEAM/.test(message ?? '') && /\?/.test(message ?? '');

// ---------------------------------------------------------------- recognising a test

const TESTS = [
  /^(?:npm|pnpm|yarn|bun)(?: -\S+)*(?: run)? (?:t|tst|test)(?:[:\w-]*)(?: |$)/,
  /^(?:(?:npx|pnpx|bunx|yarn|pnpm exec|npm exec)(?: -\S+)* )?(?:jest|vitest|mocha|ava|playwright test|cypress run)(?: |$)/,
  /^node .*--test(?:[ =-]|$)/,
  /^node (?:-\S+ )*\S*(?:\btests?[\\/]|\.(?:test|spec)\.)/,
  /^(?:python|python3|py)(?: -\S+)*? -m (?:pytest|unittest)\b/,
  /^(?:python|python3|py) (?:-\S+ )*\S*test_\w+\.py/,
  /^(?:pytest|tox|nox|ctest|phpunit|rspec)(?: |$)/,
  /^(?:dotnet|cargo|go|swift|flutter|deno|mix) test(?: |$)/,
  /^\S*gradlew?(?:\.bat)? .*\b\w*test\w*/i,
  /^\S*mvnw?(?:\.cmd)? .*\b(?:test|verify)\b/,
  /^make (?:test|check)\b/,
  /^unity(?: -\S+)* test(?: |$)/,
  /(?:^| )-runtests(?: |$)/,
  /^unity .*(?:run_?tests|testrunnerapi)/,
  /^godot.*(?:gut_cmdln|gdunit)/,
];

/** Splits a command line and removes what stands before the real program. */
function programs(command) {
  return String(command).split(/&&|\|\||[;|&\n\r]|\$\(|`/).map((part) => {
    let text = part.trim();
    for (let before = ''; before !== text;) {
      before = text;
      text = text
        .replace(/^[("'{\s]+/, '')
        .replace(/["')}\s]+$/, '')
        .replace(/^\w+=\S* +/, '')
        .replace(/^(?:rtk(?: bypass)?|sudo|time|env|command|exec|start|call|cross-env|nohup) +/i, '')
        .replace(/^timeout (?:-\S+ )*\S+ +/i, '')
        .replace(/^(?:\S*[\\/])?(?:bash|sh|zsh|cmd|powershell|pwsh)(?:\.exe)? .*?(?:-\w*c|-command|\/c) +/i, '');
    }
    // "C:\tools\unity.exe" test -> unity test
    return text.replace(/^([^\s"']*[\\/])?([^\s"'\\/]+?)(?:\.exe|\.cmd)?["']?(?= |$)/i, '$2').replace(/ +/g, ' ').toLowerCase();
  });
}

const isTest = (command) => programs(command).some((program) => TESTS.some((test) => test.test(program)));

// ---------------------------------------------------------------- remembering the consent

const stateFile = (project) => path.join(HOME, `${crypto.createHash('sha256').update(path.resolve(project).toLowerCase()).digest('hex').slice(0, 16)}.json`);

function readState(project) {
  try { return JSON.parse(fs.readFileSync(stateFile(project), 'utf8')); } catch { return {}; }
}

function writeState(project, state) {
  fs.mkdirSync(HOME, { recursive: true });
  fs.writeFileSync(stateFile(project), JSON.stringify(state));
}

/** Changes what is known about one conversation, and forgets the old ones. */
function update(project, session, change) {
  const state = readState(project);
  const next = { ...state[session], ...change, at: Date.now() };
  const recent = Object.entries(state).filter(([, s]) => Date.now() - s.at < 7 * 24 * 3600e3);
  writeState(project, { ...Object.fromEntries(recent), [session]: next });
}

const head = (project) => spawnSync('git', ['rev-parse', 'HEAD'], { cwd: project, encoding: 'utf8', windowsHide: true }).stdout?.trim() ?? '';

function answer(project, session, prompt) {
  const known = readState(project)[session] ?? {};
  const said = readAnswer(prompt, known.asked);
  if (said === 'no') update(project, session, { grant: null, asked: false });
  else if (said) update(project, session, { grant: { mode: said, since: Date.now(), head: head(project) }, asked: false });
}

/** A consent is worth one update: it ends with time, or as soon as something is committed. */
function isOpen(project, session) {
  const grant = readState(project)[session]?.grant;
  return Boolean(grant) && Date.now() - grant.since < HOURS * 3600e3 && grant.head === head(project);
}

// ---------------------------------------------------------------- deciding

const ASK = 'Test bloqué : l\'utilisateur n\'a pas encore donné son accord pour cette mise à jour. '
  + 'N\'essaie pas une autre commande. Envoie la demande « QA RED TEAM » prévue par QA/MANDAT_RED_TEAM.md, puis attends sa réponse '
  + '(OUI, OUI + CORRIGE, NON, ou « Lance la QA »).';
const PROTECTED = 'Bloqué : le verrou de la QA ne se modifie pas depuis une IA. L\'utilisateur peut le faire lui-même.';
const LOCK_FILES = /(?:^|[\\/])(?:QA[\\/]lock[\\/]lock\.js|\.claude[\\/]settings(?:\.local)?\.json|\.codex[\\/]hooks\.json|\.agents[\\/]hooks\.json)$/i;

/** The reason to refuse a tool call, or null. */
function refusal(tool, input, open) {
  const texts = [input.command, input.code, input.CommandLine, input.cmd, input.commands].flat(3)
    .map((item) => (item && typeof item === 'object' ? item.command ?? item.code : item))
    .filter((item) => typeof item === 'string');
  const file = input.file_path ?? input.path ?? input.TargetFile ?? input.notebook_path;

  if (typeof file === 'string' && /edit|write|patch/i.test(tool) && (LOCK_FILES.test(file) || file.includes('.qa-red-team'))) return PROTECTED;
  for (const text of texts) {
    if (text.includes('.qa-red-team') || /QA_LOCK_HOME/.test(text)) return PROTECTED;
    if (/lock\.js["']? +["']?(?:claude|codex|antigravity)/.test(text)) return PROTECTED;
  }
  if (open) return null;
  return /run_?tests?$/i.test(tool) || texts.some(isTest) ? ASK : null;
}

function handle(ai, event, project) {
  if (ai === 'antigravity') {
    const session = event.rootConversationId ?? event.conversationId;
    // No "prompt submitted" event here: each new user message is read once, when it is first seen.
    const seen = readState(project)[session]?.seen;
    const prompt = event.lastUserInput;
    if (prompt && prompt !== seen) {
      answer(project, session, prompt);
      update(project, session, { seen: prompt });
    }
    if (event.hookEventName !== 'PreToolUse') return {};
    const reason = refusal(event.toolCall?.name ?? '', event.toolCall?.args ?? {}, isOpen(project, session));
    return reason ? { decision: 'deny', reason } : { decision: 'allow' };
  }

  const session = event.session_id;
  if (event.hook_event_name === 'Stop') update(project, session, { asked: isRequest(event.last_assistant_message) });
  if (event.hook_event_name === 'UserPromptSubmit') answer(project, session, event.prompt);
  if (event.hook_event_name !== 'PreToolUse') return null;
  const reason = refusal(event.tool_name ?? '', event.tool_input ?? {}, isOpen(project, session));
  return reason && {
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
  };
}

function main() {
  const project = path.resolve(__dirname, '..', '..');
  const mode = process.argv[2];
  if (mode === 'close') {
    fs.rmSync(stateFile(project), { force: true });
    console.log('Accord terminé : la prochaine mise à jour demandera un nouveau OUI.');
    return;
  }
  const output = handle(mode, JSON.parse(fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, '')), project);
  if (output) process.stdout.write(JSON.stringify(output));
}

if (require.main === module) main();

module.exports = { readAnswer, isRequest, isTest, refusal, handle };
