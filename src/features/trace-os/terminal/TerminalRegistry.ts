import {
    normalizeVirtualPath,
    VirtualFileSystem,
    type VirtualFsContext,
} from '@/features/trace-os/filesystem/VirtualFileSystem';
import type { WorkstationDefinition } from '@/features/trace-os/types/traceOs';

export interface TerminalCommandContext {
    workstation: WorkstationDefinition;
    cwd: string;
    history: string[];
    fsContext: VirtualFsContext;
}

export interface TerminalCommandResult {
    outputLines: string[];
    nextCwd?: string;
    clearScreen?: boolean;
    openedEvidenceId?: string;
    openedFilePath?: string;
}

export interface TerminalCommandDefinition {
    name: string;
    description: string;
    usage: string;
    execute: (args: string[], ctx: TerminalCommandContext) => TerminalCommandResult;
}

const TERMINAL_COMMANDS: TerminalCommandDefinition[] = [
    {
        name: 'help',
        description: 'List supported simulated TRACE OS terminal commands.',
        usage: 'help',
        execute: () => ({
            outputLines: [
                'TRACE OS Deterministic Terminal (Simulation Mode)',
                'Supported commands:',
                ...TERMINAL_COMMANDS.map((cmd) => `  ${cmd.name.padEnd(10)} - ${cmd.description}`),
                'Note: Host shells, external networking, and arbitrary execution are disabled.',
            ],
        }),
    },
    {
        name: 'clear',
        description: 'Clear terminal output history in the current window.',
        usage: 'clear',
        execute: () => ({
            outputLines: [],
            clearScreen: true,
        }),
    },
    {
        name: 'pwd',
        description: 'Print current virtual working directory.',
        usage: 'pwd',
        execute: (_args, ctx) => ({
            outputLines: [ctx.cwd],
        }),
    },
    {
        name: 'ls',
        description: 'List visible directories and files in a virtual path.',
        usage: 'ls [path]',
        execute: (args, ctx) => {
            const target = args[0]
                ? normalizeVirtualPath(args[0], ctx.cwd, ctx.workstation.homePath)
                : ctx.cwd;
            const node = VirtualFileSystem.getNode(target, ctx.fsContext);
            if (!node) {
                return {
                    outputLines: [`ls: cannot access '${args[0] ?? target}': No such directory`],
                };
            }
            if (node.kind === 'file') {
                return { outputLines: [node.name] };
            }
            const children = VirtualFileSystem.listDirectory(target, ctx.fsContext);
            if (children.length === 0) {
                return { outputLines: ['(empty directory)'] };
            }
            return {
                outputLines: [
                    children.map((c) => (c.kind === 'dir' ? `${c.name}/` : c.name)).join('  '),
                ],
            };
        },
    },
    {
        name: 'cd',
        description: 'Change current virtual directory inside this workstation home.',
        usage: 'cd [path]',
        execute: (args, ctx) => {
            const raw = args[0] ?? ctx.workstation.homePath;
            const next =
                raw === '~'
                    ? ctx.workstation.homePath
                    : normalizeVirtualPath(raw, ctx.cwd, ctx.workstation.homePath);
            const node = VirtualFileSystem.getNode(next, ctx.fsContext);
            if (!node || node.kind !== 'dir') {
                return {
                    outputLines: [`cd: ${raw}: No such virtual directory`],
                };
            }
            return {
                outputLines: [],
                nextCwd: next,
            };
        },
    },
    {
        name: 'cat',
        description: 'Display contents of a synthetic file in the virtual filesystem.',
        usage: 'cat <file>',
        execute: (args, ctx) => {
            if (!args[0]) {
                return { outputLines: ['usage: cat <file>'] };
            }
            const target = normalizeVirtualPath(args[0], ctx.cwd, ctx.workstation.homePath);
            const node = VirtualFileSystem.getNode(target, ctx.fsContext);
            if (!node) {
                return { outputLines: [`cat: ${args[0]}: No such file in virtual workspace`] };
            }
            if (node.kind === 'dir') {
                return { outputLines: [`cat: ${args[0]}: Is a directory`] };
            }
            return {
                outputLines: (node.content ?? '').replace(/\n$/, '').split('\n'),
                openedEvidenceId: node.evidenceId,
                openedFilePath: node.path,
            };
        },
    },
    {
        name: 'whoami',
        description: 'Display current simulated workstation identity.',
        usage: 'whoami',
        execute: (_args, ctx) => ({
            outputLines: [ctx.workstation.userAccountLabel],
        }),
    },
    {
        name: 'date',
        description: 'Display simulated Nova City workstation clock.',
        usage: 'date',
        execute: () => ({
            outputLines: ['Tue Sep 14 09:04:12 NST 2032 (Nova City Simulation)'],
        }),
    },
    {
        name: 'history',
        description: 'Show previously executed simulated commands.',
        usage: 'history',
        execute: (_args, ctx) => ({
            outputLines:
                ctx.history.length === 0
                    ? ['(no commands in history yet)']
                    : ctx.history.map((item, idx) => `${String(idx + 1).padStart(3)}  ${item}`),
        }),
    },
    {
        name: 'echo',
        description: 'Print literal arguments safely to terminal output.',
        usage: 'echo <text>',
        execute: (args) => ({
            outputLines: [args.join(' ')],
        }),
    },
];

export const TERMINAL_COMMANDS_BY_NAME: Record<string, TerminalCommandDefinition> =
    Object.fromEntries(TERMINAL_COMMANDS.map((c) => [c.name, c]));

export function listTerminalCommands(): TerminalCommandDefinition[] {
    return TERMINAL_COMMANDS;
}

export function executeTerminalCommand(
    rawInput: string,
    ctx: TerminalCommandContext,
): TerminalCommandResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
        return { outputLines: [] };
    }

    const parts = trimmed.split(/\s+/);
    const cmdName = parts[0].toLowerCase();
    const args = parts.slice(1);

    const def = TERMINAL_COMMANDS_BY_NAME[cmdName];
    if (!def) {
        return {
            outputLines: [
                `Simulated terminal notice: '${parts[0]}' is not supported in TRACE OS.`,
                `This terminal operates only over your virtual workstation files. Type 'help' for available commands.`,
            ],
        };
    }

    return def.execute(args, ctx);
}
