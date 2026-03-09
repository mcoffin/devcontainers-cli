# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Build
npm run compile        # Full build (clean + dev compile)
npm run compile-prod   # Minified production build
npm run watch          # Watch mode

# Type checking
npm run type-check

# Linting (zero warnings allowed)
npm run lint

# Tests
npm test                              # All tests
npm run test-container-features      # Container features tests
npm run test-container-features-cli  # Features CLI tests
npm run test-container-templates     # Templates tests

# Pre-commit checks (formatting, copyright headers)
npm run precommit
```

To run a single test file with Mocha:
```bash
npx mocha --require ts-node/register src/test/path/to/test.ts
```

## Architecture

TypeScript CLI tool implementing the [Development Containers Specification](https://containers.dev/). Built with esbuild into a single bundle at `dist/spec-node/devContainersSpecCLI.js`, invoked via the `devcontainer` shebang wrapper.

### Source Layout (`src/`)

- **`spec-node/`** — Node.js CLI layer. Entry point: `devContainersSpecCLI.ts` (yargs command tree). Core provisioning logic in `devContainers.ts`. Container lifecycle split across `singleContainer.ts` and `dockerCompose.ts`. Feature installation in `containerFeatures.ts`. Subcommand groups `featuresCLI/` and `templatesCLI/` handle the `features` and `templates` subcommands respectively.

- **`spec-configuration/`** — Configuration parsing and validation. Handles `devcontainer.json` schema (`configuration.ts`), OCI registry interactions for features/templates (`containerFeaturesOCI.ts`, `containerCollectionsOCI.ts`, `containerTemplatesOCI.ts`), feature dependency ordering (`containerFeaturesOrder.ts`), and lockfile management (`lockfile.ts`).

- **`spec-common/`** — Platform-agnostic utilities shared between Node.js and browser contexts: lifecycle hooks (`injectHeadless.ts`), variable substitution (`variableSubstitution.ts`), CLI host abstraction (`cliHost.ts`), dotfiles (`dotfiles.ts`), shell server (`shellServer.ts`).

- **`spec-utils/`** — Low-level utilities: structured logging with multiple output formats (`log.ts`), HTTP helpers (`httpRequest.ts`), event patterns (`event.ts`), workspace detection (`workspaces.ts`).

### Data Flow

1. CLI parses args via yargs → `devContainersSpecCLI.ts`
2. Configuration resolved from `devcontainer.json` → `spec-configuration/configuration.ts`
3. Features fetched from OCI registries → `spec-configuration/containerFeaturesOCI.ts`
4. Docker/Compose parameters built → `spec-node/utils.ts`
5. Container provisioned → `singleContainer.ts` or `dockerCompose.ts`
6. Lifecycle scripts injected and run → `spec-common/injectHeadless.ts`

### Build System

`esbuild.js` bundles everything into a single CJS file with custom plugins to handle yargs locale files and vm2 compatibility. TypeScript target is `es2021` with `strict` mode enabled.
