import path from 'node:path';
import { execute } from './process.mjs';
import { schema, decodeReport, validateReport } from './report.mjs';
import { opencodeInvocation, opencodeVersion } from './opencode.mjs';

export const binaries = { opencode: 'opencode', 'claude-code': 'claude', codex: 'codex', cursor: 'agent', pi: 'pi' };

// Claude Code validates --json-schema itself and rejects a dialect line newer than draft-07.
// The report schema uses only keywords that mean the same without one.
const claudeSchema = structuredClone(schema);
delete claudeSchema.$schema;

export const codexSchema = structuredClone(schema);
const codexFinding = codexSchema.properties.findings.items;
codexFinding.required.push('reproduction');
codexFinding.properties.reproduction.type = ['object', 'null'];

export function selector(text) {
  const split = text.indexOf(':');
  const harness = split < 0 ? text : text.slice(0, split);
  const model = split < 0 ? null : text.slice(split + 1);
  if (!Object.hasOwn(binaries, harness)) throw new Error('unknown harness');
  const modelPattern =
    harness === 'opencode' ? /^[a-zA-Z0-9][a-zA-Z0-9._:/@+#-]*$/ : /^[a-zA-Z0-9][a-zA-Z0-9._:/@+-]*$/;
  if (model !== null && !modelPattern.test(model)) throw new Error('invalid model selector');
  return { harness, model };
}

export async function invocation(peer, { repo, prompt, schemaPath, binaryOverrides = {} }) {
  if (peer.harness === 'opencode') return opencodeInvocation(peer, { repo, prompt, binaryOverrides });
  let args;
  const env = { ...process.env };
  switch (peer.harness) {
    case 'claude-code':
      args = [
        '--print',
        '--output-format',
        'json',
        '--no-session-persistence',
        '--permission-mode',
        'dontAsk',
        '--tools',
        'Read,Grep,Glob',
        '--allowedTools',
        'Read,Grep,Glob',
        '--strict-mcp-config',
        '--mcp-config',
        '{"mcpServers":{}}',
        '--setting-sources',
        'user',
        '--json-schema',
        JSON.stringify(claudeSchema),
      ];
      if (peer.model) args.push('--model', peer.model);
      break;
    case 'codex':
      args = [
        'exec',
        '--json',
        '--sandbox',
        'read-only',
        '-c',
        'approval_policy="never"',
        '--output-schema',
        schemaPath,
      ];
      if (peer.model) args.push('--model', peer.model);
      args.push('-');
      break;
    case 'cursor':
      args = ['--print', '--output-format', 'json', '--mode', 'plan', '--workspace', repo];
      if (peer.model) args.push('--model', peer.model);
      args.push(prompt);
      break;
    case 'pi':
      args = [
        '--mode',
        'json',
        '--no-session',
        '--no-extensions',
        '--no-skills',
        '--no-context-files',
        '--no-mcp',
        '--no-approve',
        '--tools',
        'read,grep,find,ls',
      ];
      if (peer.model) args.push('--model', peer.model);
      break;
  }
  return {
    binary: binaryOverrides[peer.harness] ?? binaries[peer.harness],
    args,
    cwd: path.resolve(repo),
    env,
    input: peer.harness === 'cursor' ? '' : prompt,
  };
}

export async function runPeer(peer, opts) {
  const command = await invocation(peer, opts);
  const result = await execute(command.binary, command.args, {
    cwd: command.cwd,
    env: command.env,
    input: command.input,
    timeoutMs: opts.timeoutMs,
    maxBytes: opts.maxOutputBytes,
  });
  const decoded = decodeReport(result.stdout);
  if (peer.harness === 'codex' && Array.isArray(decoded?.findings)) {
    for (const finding of decoded.findings) {
      if (finding?.reproduction === null) delete finding.reproduction;
    }
  }
  const report = validateReport(decoded, opts.changedPaths);
  // Requested selectors are recorded; no served-model claim is inferred.
  return { harness: peer.harness, requested_model: peer.model, ...command.metadata, report };
}

export async function doctor(binaryOverrides = {}) {
  const entries = await Promise.all(
    Object.entries(binaries).map(async ([harness, binary]) => {
      try {
        if (harness === 'opencode') {
          const metadata = await opencodeVersion(binaryOverrides[harness] ?? binary);
          return {
            harness,
            available: true,
            version: metadata.harness_version,
            generation: metadata.harness_generation,
          };
        }
        const result = await execute(binaryOverrides[harness] ?? binary, ['--version'], {
          timeoutMs: 10_000,
          maxBytes: 8192,
        });
        // Do not forward arbitrary CLI output; retain only a semantic version.
        const version = result.stdout.match(/\b\d+\.\d+\.\d+\b/)?.[0] ?? null;
        return { harness, available: true, version };
      } catch (error) {
        return { harness, available: false, reason: error.kind ?? 'probe-failed' };
      }
    }),
  );
  return { node: process.versions.node, harnesses: entries, model_access_checked: false };
}
