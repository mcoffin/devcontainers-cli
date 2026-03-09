#!/usr/bin/env node
/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

const fs = require('fs');
const path = require('path');

// Load CLI data
function loadCliData() {
    const dataPath = path.join(__dirname, '../completions/cli-data-manual.json');
    if (!fs.existsSync(dataPath)) {
        console.error('CLI data file not found: ' + dataPath);
        process.exit(1);
    }
    return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

// Generate a zsh options block from an options map
function makeZshOptions(options) {
    const parts = [];
    parts.push('    local options');
    parts.push('    options=(');

    const commonOpts = [
        '--docker-path[Docker CLI path]:path:_files -/',
        '--log-level[Log level]:level:(trace debug info warn error)',
        '--log-format[Log format]:format:(text json)',
    ];

    Object.entries(options).forEach(([name, opt]) => {
        let spec = '--' + name + '[' + opt.description + ']';
        if (opt.choices) {
            spec += ':value:(' + opt.choices.join(' ') + ')';
        } else if (opt.type === 'string') {
            spec += ':value:';
        }
        parts.push("        '" + spec + "'");
    });

    parts.push('    )');
    parts.push('    _arguments $options');
    return parts.join('\n');
}

// Generate zsh completion script
function generateZshCompletions(cliData) {
    const lines = [];

    lines.push('#compdef devcontainer');
    lines.push('# devcontainer zsh completion script');
    lines.push('# Generated automatically - DO NOT EDIT');
    lines.push('');
    lines.push('_devcontainer() {');
    lines.push('    local context state state_descr line');
    lines.push('    typeset -A opt_args');
    lines.push('');
    lines.push('    _arguments -C \\');
    lines.push("        '(-h --help)'{-h,--help}'[Show help]' \\");
    lines.push("        '1: :_devcontainer_commands' \\");
    lines.push("        '*::arg:->args'");
    lines.push('');
    lines.push('    case $state in');
    lines.push('        args)');
    lines.push('            case $line[1] in');
    lines.push('                features)');
    lines.push('                    _devcontainer_features_cmds');
    lines.push('                    ;;');
    lines.push('                templates)');
    lines.push('                    _devcontainer_templates_cmds');
    lines.push('                    ;;');
    lines.push('                up)');
    lines.push('                    _devcontainer_up');
    lines.push('                    ;;');
    lines.push('                set-up)');
    lines.push('                    _devcontainer_setup');
    lines.push('                    ;;');
    lines.push('                build)');
    lines.push('                    _devcontainer_build');
    lines.push('                    ;;');
    lines.push('                run-user-commands)');
    lines.push('                    _devcontainer_run_user_commands');
    lines.push('                    ;;');
    lines.push('                read-configuration)');
    lines.push('                    _devcontainer_read_configuration');
    lines.push('                    ;;');
    lines.push('                outdated)');
    lines.push('                    _devcontainer_outdated');
    lines.push('                    ;;');
    lines.push('                upgrade)');
    lines.push('                    _devcontainer_upgrade');
    lines.push('                    ;;');
    lines.push('                exec)');
    lines.push('                    _devcontainer_exec');
    lines.push('                    ;;');
    lines.push('            esac');
    lines.push('            ;;');
    lines.push('    esac');
    lines.push('}');
    lines.push('');

    // Top-level commands list
    lines.push('_devcontainer_commands() {');
    lines.push('    local commands');
    lines.push('    commands=(');
    lines.push("        'up:Create and run dev container'");
    lines.push("        'set-up:Set up an existing container as a dev container'");
    lines.push("        'build:Build a dev container image'");
    lines.push("        'run-user-commands:Run user commands in a container'");
    lines.push("        'read-configuration:Read configuration'");
    lines.push("        'outdated:Show current and available versions'");
    lines.push("        'upgrade:Upgrade lockfile'");
    lines.push("        'features:Features commands'");
    lines.push("        'templates:Templates commands'");
    lines.push("        'exec:Execute a command in a running dev container'");
    lines.push('    )');
    lines.push("    _describe 'command' commands");
    lines.push('}');
    lines.push('');

    // Features subcommand router
    lines.push('_devcontainer_features_cmds() {');
    lines.push('    local context state state_descr line');
    lines.push('    typeset -A opt_args');
    lines.push('    _arguments -C \\');
    lines.push("        '1: :_devcontainer_features_list' \\");
    lines.push("        '*::arg:->args'");
    lines.push('    case $state in');
    lines.push('        args)');
    lines.push('            case $line[1] in');
    lines.push('                test) _devcontainer_features_test ;;');
    lines.push('                package) _devcontainer_features_package ;;');
    lines.push('                publish) _devcontainer_features_publish ;;');
    lines.push('                info) _devcontainer_features_info ;;');
    lines.push('                resolve-dependencies) _devcontainer_features_resolve_dependencies ;;');
    lines.push('                generate-docs) _devcontainer_features_generate_docs ;;');
    lines.push('            esac');
    lines.push('            ;;');
    lines.push('    esac');
    lines.push('}');
    lines.push('');
    lines.push('_devcontainer_features_list() {');
    lines.push('    local commands');
    lines.push('    commands=(');
    lines.push("        'test:Test Features'");
    lines.push("        'package:Package Features'");
    lines.push("        'publish:Package and publish Features'");
    lines.push("        'info:Fetch metadata for a published Feature'");
    lines.push("        'resolve-dependencies:Resolve feature dependency graph'");
    lines.push("        'generate-docs:Generate feature documentation'");
    lines.push('    )');
    lines.push("    _describe 'features command' commands");
    lines.push('}');
    lines.push('');

    // Templates subcommand router
    lines.push('_devcontainer_templates_cmds() {');
    lines.push('    local context state state_descr line');
    lines.push('    typeset -A opt_args');
    lines.push('    _arguments -C \\');
    lines.push("        '1: :_devcontainer_templates_list' \\");
    lines.push("        '*::arg:->args'");
    lines.push('    case $state in');
    lines.push('        args)');
    lines.push('            case $line[1] in');
    lines.push('                apply) _devcontainer_templates_apply ;;');
    lines.push('                publish) _devcontainer_templates_publish ;;');
    lines.push('                metadata) _devcontainer_templates_metadata ;;');
    lines.push('                generate-docs) _devcontainer_templates_generate_docs ;;');
    lines.push('            esac');
    lines.push('            ;;');
    lines.push('    esac');
    lines.push('}');
    lines.push('');
    lines.push('_devcontainer_templates_list() {');
    lines.push('    local commands');
    lines.push('    commands=(');
    lines.push("        'apply:Apply a template to the project'");
    lines.push("        'publish:Package and publish templates'");
    lines.push("        'metadata:Fetch a published Template'");
    lines.push("        'generate-docs:Generate template documentation'");
    lines.push('    )');
    lines.push("    _describe 'templates command' commands");
    lines.push('}');
    lines.push('');

    // Helper to emit a simple command completion function
    function emitCmd(fnName, optSpecs) {
        lines.push(fnName + '() {');
        lines.push('    _arguments \\');
        optSpecs.forEach((spec, i) => {
            const cont = i < optSpecs.length - 1 ? ' \\' : '';
            lines.push("        '" + spec + "'" + cont);
        });
        lines.push('}');
        lines.push('');
    }

    const commonOpts = [
        '--docker-path[Docker CLI path]:path:_files -/',
        '--log-level[Log level]:level:(trace debug info warn error)',
        '--log-format[Log format]:format:(text json)',
    ];

    const workspaceOpts = [
        '--workspace-folder[Workspace folder path]:folder:_files -/',
        '--config[Dev container config file path]:file:_files',
        '--override-config[Override config file path]:file:_files',
        '--docker-path[Docker CLI path]:path:_files -/',
        '--docker-compose-path[Docker Compose CLI path]:path:_files -/',
        '--log-level[Log level]:level:(trace debug info warn error)',
        '--log-format[Log format]:format:(text json)',
    ];

    emitCmd('_devcontainer_up', [
        '--docker-path[Docker CLI path]:path:_files -/',
        '--docker-compose-path[Docker Compose CLI path]:path:_files -/',
        '--workspace-folder[Workspace folder path]:folder:_files -/',
        '--mount-workspace-git-root[Mount workspace git root]',
        '--id-label[Id label (name=value format)]:label:',
        '--config[Dev container config file path]:file:_files',
        '--override-config[Override config file path]:file:_files',
        '--log-level[Log level]:level:(trace debug info warn error)',
        '--log-format[Log format]:format:(text json)',
        '--default-user-env-probe[Default user env probe type]:type:',
        '--remove-existing-container[Remove existing container]',
        '--build-no-cache[Build with no cache]',
        '--skip-post-commands[Skip post commands]',
        '--skip-post-create[Skip post create commands]',
        '--skip-post-start[Skip post start commands]',
        '--skip-post-attach[Skip post attach commands]',
        '--expect-existing-container[Expect existing container]',
        '--disable-dev-shm[Disable /dev/shm]',
        '--dry-run[Dry run only]',
    ]);

    emitCmd('_devcontainer_setup', [
        '--container-id[Container ID]:id:',
        '--docker-path[Docker CLI path]:path:_files -/',
        '--workspace-folder[Workspace folder path]:folder:_files -/',
        '--log-level[Log level]:level:(trace debug info warn error)',
        '--log-format[Log format]:format:(text json)',
    ]);

    emitCmd('_devcontainer_build', [
        '--docker-path[Docker CLI path]:path:_files -/',
        '--docker-compose-path[Docker Compose CLI path]:path:_files -/',
        '--workspace-folder[Workspace folder path]:folder:_files -/',
        '--config[Dev container config file path]:file:_files',
        '--override-config[Override config file path]:file:_files',
        '--log-level[Log level]:level:(trace debug info warn error)',
        '--log-format[Log format]:format:(text json)',
        '--no-cache[Build with no cache]',
        '--buildkit[BuildKit mode]:mode:(auto never always)',
    ]);

    emitCmd('_devcontainer_run_user_commands', [
        '--container-id[Container ID]:id:',
        '--docker-path[Docker CLI path]:path:_files -/',
        '--workspace-folder[Workspace folder path]:folder:_files -/',
        '--log-level[Log level]:level:(trace debug info warn error)',
        '--log-format[Log format]:format:(text json)',
    ]);

    emitCmd('_devcontainer_read_configuration', workspaceOpts);
    emitCmd('_devcontainer_outdated', workspaceOpts);
    emitCmd('_devcontainer_upgrade', workspaceOpts);

    emitCmd('_devcontainer_exec', [
        '--container-id[Container ID]:id:',
        '--workspace-folder[Workspace folder path]:folder:_files -/',
        '--docker-path[Docker CLI path]:path:_files -/',
        '--log-level[Log level]:level:(trace debug info warn error)',
        '--log-format[Log format]:format:(text json)',
    ]);

    // Features subcommands
    emitCmd('_devcontainer_features_test', [
        '--target[Target feature to test]:target:_files -/',
        ...commonOpts,
    ]);
    emitCmd('_devcontainer_features_package', [
        '--target[Target feature to package]:target:_files -/',
        ...commonOpts,
    ]);
    emitCmd('_devcontainer_features_publish', [
        '--target[Target feature to publish]:target:_files -/',
        ...commonOpts,
    ]);
    emitCmd('_devcontainer_features_info', [
        '--mode[Info mode]:mode:',
        '--feature[Feature identifier]:feature:',
        ...commonOpts,
    ]);
    emitCmd('_devcontainer_features_resolve_dependencies', commonOpts);
    emitCmd('_devcontainer_features_generate_docs', commonOpts);

    // Templates subcommands
    emitCmd('_devcontainer_templates_apply', commonOpts);
    emitCmd('_devcontainer_templates_publish', [
        '--target[Target template to publish]:target:_files -/',
        ...commonOpts,
    ]);
    emitCmd('_devcontainer_templates_metadata', [
        '--templateId[Template ID]:template:',
        ...commonOpts,
    ]);
    emitCmd('_devcontainer_templates_generate_docs', commonOpts);

    lines.push('_devcontainer "$@"');

    return lines.join('\n');
}

// Main execution
function main() {
    console.log('Generating zsh completions...');

    const cliData = loadCliData();
    const zshScript = generateZshCompletions(cliData);

    // Ensure completions directory exists
    const completionsDir = path.join(__dirname, '../completions');
    if (!fs.existsSync(completionsDir)) {
        fs.mkdirSync(completionsDir, { recursive: true });
    }

    // Write the zsh completion script
    const outputPath = path.join(completionsDir, '_devcontainer');
    fs.writeFileSync(outputPath, zshScript);

    // Make it executable
    fs.chmodSync(outputPath, 0o755);

    console.log('Zsh completions generated: ' + outputPath);
}

main();
