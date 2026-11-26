# Former

## Purpose

Former aims to make complete forms easy to define with little configuration. A form definition describes its data, behavior, constraints, validation, and presentation.

This file describes the intended product and its working rules. Read the code to determine which capabilities are implemented. The user sets the scope of each task in conversation.

## Architecture

Former has an installable engine and optional integrations. Users install only the parts their projects need.

- **Engine**: Manages form values, state, behavior, constraints, validation, and submission.
- **Framework integrations**: Connect the engine to a framework's reactivity and lifecycle.
- **UI integrations**: Render form definitions with customizable components, including shadcn or a user's own components.
- **Validation integrations**: Connect validation providers without requiring a specific provider.
- **CLI**: Asks what a project needs and helps install and configure the selected packages.

Keep the engine independent of UI components and specific validation providers. Integrations connect those tools to the engine without making them required dependencies.

## API principles

- Make common forms quick to define with sensible defaults.
- Keep configuration clear and avoid repeating information.
- Use TypeScript to make definitions and values easy to understand and use correctly.
- Allow custom behavior, components, and validation.
- Keep responsibilities clear between the engine and its integrations.
- Do not infer public API names or syntax from this description. Agree on concrete contracts with the user.

## Documentation

- Write repository documentation, code comments, and examples in English.
- Use simple words and short, direct sentences.
- Start prose after a colon with a capital letter. Preserve exact code, commands, URLs, and identifiers.
- Use uppercase Markdown filenames with a lowercase `.md` extension.
- Keep each prose paragraph on one source line. Do not wrap text for visual formatting.
- Keep product context and working rules in this file. Do not add a docs directory, contribution guides, or expanded README documentation.
- Do not record roadmaps, phases, task plans, or discussion history here.
- Update this file when the product direction or working rules change.

## Tooling

Use Bun workspaces and tsdown for ESM builds and TypeScript declarations. Preserve the explicit Bun runtime and native config loader unless a verified change requires otherwise.

For implementation or build changes, run the relevant checks with `bun run typecheck`, `bun run knip`, and `bun run build`. Use `bun run check` for the full configured check. Do not reintroduce test infrastructure unless requested.

Only add official skills published by the maintainers of the relevant tool, when a project task needs them. Do not create custom skills for this project.
