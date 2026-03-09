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

// Emit a case arm: pattern + command + ';;'
function caseArm(parts, pattern, body) {
    parts.push('        ' + pattern + ')');
    parts.push('            ' + body);
    parts.push('            ;;');
}

// Emit a case block for option values
function optionCaseArm(parts, patterns, body) {
    parts.push('        ' + patterns + ')');
    parts.push('            ' + body);
    parts.push('            return');
    parts.push('            ;;');
}

// Generate bash completion script
function generateBashCompletions(cliData) {
    const parts = [];

    parts.push('#!/bin/bash');
    parts.push('# devcontainer bash completion script');
    parts.push('# Generated automatically - DO NOT EDIT');
    parts.push('');
    parts.push('_devcontainer() {');
    parts.push('    local cur prev words cword');
    parts.push('    _init_completion || return');
    parts.push('');
    parts.push('    local commands="up set-up build run-user-commands read-configuration outdated upgrade features templates exec"');
    parts.push('    local features_commands="test package publish info resolve-dependencies generate-docs"');
    parts.push('    local templates_commands="apply publish metadata generate-docs"');
    parts.push('');
    parts.push('    # Complete the command');
    parts.push('    if [[ $cword -eq 1 ]]; then');
    parts.push('        COMPREPLY=($(compgen -W "$commands" -- "$cur"))');
    parts.push('        return');
    parts.push('    fi');
    parts.push('');
    parts.push('    # Get the command');
    parts.push('    local cmd="${words[1]}"');
    parts.push('');
    parts.push('    # Handle subcommands');
    parts.push('    case "$cmd" in');
    parts.push('        features)');
    parts.push('            if [[ $cword -eq 2 ]]; then');
    parts.push('                COMPREPLY=($(compgen -W "$features_commands" -- "$cur"))');
    parts.push('                return');
    parts.push('            fi');
    parts.push('            local subcmd="${words[2]}"');
    parts.push('            _devcontainer_features_$subcmd');
    parts.push('            return');
    parts.push('            ;;');
    parts.push('        templates)');
    parts.push('            if [[ $cword -eq 2 ]]; then');
    parts.push('                COMPREPLY=($(compgen -W "$templates_commands" -- "$cur"))');
    parts.push('                return');
    parts.push('            fi');
    parts.push('            local subcmd="${words[2]}"');
    parts.push('            _devcontainer_templates_$subcmd');
    parts.push('            return');
    parts.push('            ;;');
    parts.push('    esac');
    parts.push('');
    parts.push('    # Complete options for main commands');
    parts.push('    case "$cmd" in');
    caseArm(parts, 'up', '_devcontainer_up');
    caseArm(parts, 'set-up', '_devcontainer_setup');
    caseArm(parts, 'build', '_devcontainer_build');
    caseArm(parts, '"run-user-commands"', '_devcontainer_run_user_commands');
    caseArm(parts, '"read-configuration"', '_devcontainer_read_configuration');
    caseArm(parts, 'outdated', '_devcontainer_outdated');
    caseArm(parts, 'upgrade', '_devcontainer_upgrade');
    caseArm(parts, 'exec', '_devcontainer_exec');
    parts.push('        *)');
    parts.push('            # Default to file completion');
    parts.push('            COMPREPLY=($(compgen -f -- "$cur"))');
    parts.push('            ;;');
    parts.push('    esac');
    parts.push('}');
    parts.push('');

    // Helper: emit a command completion function
    function emitCmdFn(fnName, options, extraCaseArms) {
        const optStr = options.join(' ');
        parts.push(fnName + '() {');
        parts.push('    local options="' + optStr + '"');
        parts.push('    local log_levels="trace debug info warn error"');
        parts.push('    local log_formats="text json"');
        parts.push('');
        parts.push('    case "$prev" in');
        optionCaseArm(parts, '--log-level', 'COMPREPLY=($(compgen -W "$log_levels" -- "$cur"))');
        optionCaseArm(parts, '--log-format', 'COMPREPLY=($(compgen -W "$log_formats" -- "$cur"))');
        if (extraCaseArms) extraCaseArms(parts);
        parts.push('    esac');
        parts.push('');
        parts.push('    COMPREPLY=($(compgen -W "$options" -- "$cur"))');
        parts.push('}');
        parts.push('');
    }

    const fileCompletion = 'COMPREPLY=($(compgen -f -- "$cur"))';

    emitCmdFn('_devcontainer_up', [
        '--docker-path', '--docker-compose-path', '--workspace-folder',
        '--mount-workspace-git-root', '--id-label', '--config', '--override-config',
        '--log-level', '--log-format', '--default-user-env-probe',
        '--remove-existing-container', '--build-no-cache', '--skip-post-commands',
        '--skip-post-create', '--skip-post-start', '--skip-post-attach',
        '--expect-existing-container', '--disable-dev-shm', '--dry-run',
    ], p => {
        optionCaseArm(p, '--workspace-folder|--config|--override-config|--docker-path|--docker-compose-path', fileCompletion);
    });

    emitCmdFn('_devcontainer_setup', [
        '--container-id', '--docker-path', '--workspace-folder', '--log-level', '--log-format',
    ], p => {
        optionCaseArm(p, '--container-id|--docker-path|--workspace-folder', fileCompletion);
    });

    emitCmdFn('_devcontainer_build', [
        '--docker-path', '--docker-compose-path', '--workspace-folder',
        '--config', '--override-config', '--log-level', '--log-format',
        '--no-cache', '--buildkit',
    ], p => {
        optionCaseArm(p, '--buildkit', 'COMPREPLY=($(compgen -W "auto never always" -- "$cur"))');
        optionCaseArm(p, '--workspace-folder|--config|--override-config|--docker-path|--docker-compose-path', fileCompletion);
    });

    const containerOpts = ['--container-id', '--docker-path', '--workspace-folder', '--log-level', '--log-format'];
    const containerExtra = p => optionCaseArm(p, '--container-id|--docker-path|--workspace-folder', fileCompletion);
    emitCmdFn('_devcontainer_run_user_commands', containerOpts, containerExtra);
    emitCmdFn('_devcontainer_exec', containerOpts, containerExtra);

    const workspaceOpts = ['--workspace-folder', '--config', '--override-config', '--docker-path', '--docker-compose-path', '--log-level', '--log-format'];
    const workspaceExtra = p => optionCaseArm(p, '--workspace-folder|--config|--override-config|--docker-path|--docker-compose-path', fileCompletion);
    emitCmdFn('_devcontainer_read_configuration', workspaceOpts, workspaceExtra);
    emitCmdFn('_devcontainer_outdated', workspaceOpts, workspaceExtra);
    emitCmdFn('_devcontainer_upgrade', workspaceOpts, workspaceExtra);

    // Features subcommands
    const commonOpts = ['--docker-path', '--log-level', '--log-format'];
    const commonExtra = p => optionCaseArm(p, '--docker-path', fileCompletion);
    const targetOpts = ['--target', ...commonOpts];
    const targetExtra = p => {
        optionCaseArm(p, '--target|--docker-path', fileCompletion);
    };

    emitCmdFn('_devcontainer_features_test', targetOpts, targetExtra);
    emitCmdFn('_devcontainer_features_package', targetOpts, targetExtra);
    emitCmdFn('_devcontainer_features_publish', targetOpts, targetExtra);
    emitCmdFn('_devcontainer_features_info', ['--mode', '--feature', ...commonOpts], p => {
        optionCaseArm(p, '--mode|--feature|--docker-path', fileCompletion);
    });
    emitCmdFn('_devcontainer_features_resolve-dependencies', commonOpts, commonExtra);
    emitCmdFn('_devcontainer_features_generate-docs', commonOpts, commonExtra);

    // Templates subcommands
    emitCmdFn('_devcontainer_templates_apply', commonOpts, commonExtra);
    emitCmdFn('_devcontainer_templates_publish', ['--target', ...commonOpts], targetExtra);
    emitCmdFn('_devcontainer_templates_metadata', ['--templateId', ...commonOpts], p => {
        optionCaseArm(p, '--templateId|--docker-path', fileCompletion);
    });
    emitCmdFn('_devcontainer_templates_generate-docs', commonOpts, commonExtra);

    // Register the completion
    parts.push('# Register the completion');
    parts.push('complete -F _devcontainer devcontainer');

    return parts.join('\n');
}

// Main execution
function main() {
    console.log('Generating bash completions...');

    const cliData = loadCliData();
    const bashScript = generateBashCompletions(cliData);

    // Ensure completions directory exists
    const completionsDir = path.join(__dirname, '../completions');
    if (!fs.existsSync(completionsDir)) {
        fs.mkdirSync(completionsDir, { recursive: true });
    }

    // Write the bash completion script
    const outputPath = path.join(completionsDir, 'devcontainer.bash');
    fs.writeFileSync(outputPath, bashScript);

    // Make it executable
    fs.chmodSync(outputPath, 0o755);

    console.log('Bash completions generated: ' + outputPath);
}

main();
