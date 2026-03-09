#!/usr/bin/env node
/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

const fs = require('fs');
const path = require('path');

// Mock yargs to capture the configuration
class YargsCapture {
    constructor() {
        this.commands = {};
        this.currentCommand = null;
        this.globalOptions = {};
    }

    command(cmd, description, builder, handler) {
        const commandName = cmd.split(' ')[0];
        this.commands[commandName] = {
            description,
            fullCommand: cmd,
            options: {},
            subcommands: {}
        };
        this.currentCommand = commandName;
        
        // If builder is a function, call it to capture options
        if (typeof builder === 'function') {
            const subYargs = new YargsCapture();
            builder(subYargs);
            
            // If this captured subcommands, they're nested
            if (Object.keys(subYargs.commands).length > 0) {
                this.commands[commandName].subcommands = subYargs.commands;
            } else {
                this.commands[commandName].options = subYargs.currentOptions || {};
            }
        }
        
        this.currentCommand = null;
        return this;
    }

    options(opts) {
        this.currentOptions = opts;
        if (this.currentCommand && this.commands[this.currentCommand]) {
            this.commands[this.currentCommand].options = opts;
        } else {
            // Global options
            Object.assign(this.globalOptions, opts);
        }
        return this;
    }

    check(fn) {
        // Store validation function if needed
        return this;
    }

    strict() {
        return this;
    }

    help() {
        return this;
    }

    get argv() {
        return {};
    }
}

// Extract CLI data by analyzing the source code
function extractCliData() {
    const cliData = {
        commands: {},
        globalOptions: {}
    };

    // Read the main CLI file to understand the structure
    const cliPath = path.join(__dirname, '../src/spec-node/devContainersSpecCLI.ts');
    
    if (!fs.existsSync(cliPath)) {
        console.error(`CLI file not found: ${cliPath}`);
        return cliData;
    }

    const cliContent = fs.readFileSync(cliPath, 'utf8');
    
    // Extract command registrations
    const commandRegex = /y\.command\(['"]([^'"]+)['"],\s*['"]([^'"]+)['"]/g;
    const optionRegex = /['"]([^'"]+)['"]:\s*\{[^}]*type:\s*['"]([^'"]+)['"][^}]*description:\s*['"]([^'"]+)['"]/g;
    
    let match;
    
    // Extract commands
    while ((match = commandRegex.exec(cliContent)) !== null) {
        const [, commandStr, description] = match;
        const commandName = commandStr.split(' ')[0];
        
        cliData.commands[commandName] = {
            description: description,
            fullCommand: commandStr,
            options: {},
            subcommands: {}
        };
        
        console.log(`Found command: ${commandName} - ${description}`);
    }
    
    // Extract options for each command context
    // This is a simplified extraction - in practice, we'd need more sophisticated parsing
    const optionFunctionRegex = /function\s+(\w+Options)\([^)]*\)\s*\{[^}]*options:\s*\{([^}]+)\}/g;
    
    while ((match = optionFunctionRegex.exec(cliContent)) !== null) {
        const [, functionName, optionsBlock] = match;
        console.log(`Found options function: ${functionName}`);
        
        // Extract individual options from the block
        const individualOptionRegex = /['"]([^'"]+)['"]:\s*\{[^}]*type:\s*['"]([^'"]+)['"][^}]*description:\s*['"]([^'"]+)['"]/g;
        let optionMatch;
        
        while ((optionMatch = individualOptionRegex.exec(optionsBlock)) !== null) {
            const [, optionName, optionType, optionDescription] = optionMatch;
            console.log(`  Option: --${optionName} (${optionType}) - ${optionDescription}`);
        }
    }
    
    return cliData;
}

// Main execution
function main() {
    console.log('Extracting devcontainer CLI data...');
    
    const cliData = extractCliData();
    
    // Create completions directory if it doesn't exist
    const completionsDir = path.join(__dirname, '../completions');
    if (!fs.existsSync(completionsDir)) {
        fs.mkdirSync(completionsDir, { recursive: true });
    }
    
    // Write the extracted data
    const outputPath = path.join(completionsDir, 'cli-data.json');
    fs.writeFileSync(outputPath, JSON.stringify(cliData, null, 2));
    
    console.log(`CLI data extracted to: ${outputPath}`);
    console.log('Commands found:', Object.keys(cliData.commands));
    
    // Also create a basic structure for manual enhancement
    const manualDataPath = path.join(completionsDir, 'cli-data-manual.json');
    const manualData = {
        commands: {
            up: {
                description: "Create and run dev container",
                options: {
                    "docker-path": { type: "string", description: "Docker CLI path" },
                    "docker-compose-path": { type: "string", description: "Docker Compose CLI path" },
                    "workspace-folder": { type: "string", description: "Workspace folder path" },
                    "mount-workspace-git-root": { type: "boolean", description: "Mount workspace git root", default: true },
                    "id-label": { type: "string", description: "Id label (format: name=value)" },
                    "config": { type: "string", description: "Dev container config file path" },
                    "override-config": { type: "string", description: "Override config file path" },
                    "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                    "log-format": { type: "string", description: "Log format", choices: ["text", "json"] },
                    "default-user-env-probe": { type: "string", description: "Default user env probe type" },
                    "remove-existing-container": { type: "boolean", description: "Remove existing container" },
                    "build-no-cache": { type: "boolean", description: "Build with no cache" },
                    "skip-post-commands": { type: "boolean", description: "Skip post commands" },
                    "skip-post-create": { type: "boolean", description: "Skip post create commands" },
                    "skip-post-start": { type: "boolean", description: "Skip post start commands" },
                    "skip-post-attach": { type: "boolean", description: "Skip post attach commands" },
                    "expect-existing-container": { type: "boolean", description: "Expect existing container" },
                    "disable-dev-shm": { type: "boolean", description: "Disable dev shm" },
                    "dry-run": { type: "boolean", description: "Dry run" }
                }
            },
            "set-up": {
                description: "Set up an existing container as a dev container",
                options: {
                    "container-id": { type: "string", description: "Container ID" },
                    "docker-path": { type: "string", description: "Docker CLI path" },
                    "workspace-folder": { type: "string", description: "Workspace folder path" },
                    "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                    "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                }
            },
            build: {
                description: "Build a dev container image",
                options: {
                    "docker-path": { type: "string", description: "Docker CLI path" },
                    "docker-compose-path": { type: "string", description: "Docker Compose CLI path" },
                    "workspace-folder": { type: "string", description: "Workspace folder path" },
                    "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                    "log-format": { type: "string", description: "Log format", choices: ["text", "json"] },
                    "config": { type: "string", description: "Dev container config file path" },
                    "override-config": { type: "string", description: "Override config file path" },
                    "no-cache": { type: "boolean", description: "Build with no cache" },
                    "buildkit": { type: "string", description: "BuildKit setting", choices: ["auto", "never", "always"] }
                }
            },
            "run-user-commands": {
                description: "Run user commands in a container",
                options: {
                    "container-id": { type: "string", description: "Container ID" },
                    "docker-path": { type: "string", description: "Docker CLI path" },
                    "workspace-folder": { type: "string", description: "Workspace folder path" },
                    "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                    "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                }
            },
            "read-configuration": {
                description: "Read configuration",
                options: {
                    "workspace-folder": { type: "string", description: "Workspace folder path" },
                    "config": { type: "string", description: "Dev container config file path" },
                    "override-config": { type: "string", description: "Override config file path" },
                    "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                    "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                }
            },
            outdated: {
                description: "Show current and available versions",
                options: {
                    "workspace-folder": { type: "string", description: "Workspace folder path" },
                    "config": { type: "string", description: "Dev container config file path" },
                    "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                    "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                }
            },
            upgrade: {
                description: "Upgrade lockfile",
                options: {
                    "workspace-folder": { type: "string", description: "Workspace folder path" },
                    "config": { type: "string", description: "Dev container config file path" },
                    "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                    "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                }
            },
            exec: {
                description: "Execute a command in a running dev container",
                options: {
                    "container-id": { type: "string", description: "Container ID" },
                    "workspace-folder": { type: "string", description: "Workspace folder path" },
                    "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                    "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                }
            },
            features: {
                description: "Features commands",
                subcommands: {
                    test: {
                        description: "Test Features",
                        options: {
                            "target": { type: "string", description: "Target feature to test" },
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    },
                    package: {
                        description: "Package Features",
                        options: {
                            "target": { type: "string", description: "Target feature to package", required: true },
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    },
                    publish: {
                        description: "Publish Features",  
                        options: {
                            "target": { type: "string", description: "Target feature to publish", required: true },
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    },
                    info: {
                        description: "Show feature info",
                        options: {
                            "mode": { type: "string", description: "Info mode", required: true },
                            "feature": { type: "string", description: "Feature identifier", required: true },
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    },
                    "resolve-dependencies": {
                        description: "Resolve feature dependencies",
                        options: {
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    },
                    "generate-docs": {
                        description: "Generate feature documentation",
                        options: {
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    }
                }
            },
            templates: {
                description: "Templates commands",
                subcommands: {
                    apply: {
                        description: "Apply a template",
                        options: {
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    },
                    publish: {
                        description: "Publish Templates",
                        options: {
                            "target": { type: "string", description: "Target template to publish", required: true },
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    },
                    metadata: {
                        description: "Show template metadata",
                        options: {
                            "templateId": { type: "string", description: "Template ID", required: true },
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    },
                    "generate-docs": {
                        description: "Generate template documentation",
                        options: {
                            "log-level": { type: "string", description: "Log level", choices: ["trace", "debug", "info", "warn", "error"] },
                            "log-format": { type: "string", description: "Log format", choices: ["text", "json"] }
                        }
                    }
                }
            }
        }
    };
    
    fs.writeFileSync(manualDataPath, JSON.stringify(manualData, null, 2));
    console.log(`Manual CLI data written to: ${manualDataPath}`);
}

main();