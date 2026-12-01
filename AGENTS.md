# Former

## Purpose

Former aims to make complete forms easy to define with little configuration. A form definition describes its data, behavior, constraints, validation, and presentation.

This file describes the intended product and its working rules. Read the code to determine which capabilities are implemented. The user sets the scope of each task in conversation.

## Architecture

The engine lives in `packages/engine` and has package name `@former/engine`. Former has an installable engine and optional integrations. Users install only the parts their projects need.

- **Engine**: Manages form values, state, behavior, constraints, validation, and submission.
- **Framework integrations**: Connect the engine to a framework's reactivity and lifecycle. `packages/adapters/react`, `packages/adapters/vue`, and `packages/adapters/angular` provide optional framework packages.
- **UI integrations**: Render form definitions with customizable components, including shadcn or a user's own components.
- **Validation integrations**: Connect validation providers without requiring a specific provider.
- **CLI**: Asks what a project needs and helps install and configure the selected packages.

Keep the engine independent of UI components and specific validation providers. Integrations connect those tools to the engine without making them required dependencies.

The product will provide a robust component API and a simpler high-level form API through optional integrations. These APIs should make accessible, customizable form rendering easy while keeping the engine headless and usable without UI dependencies. Do not couple engine state or validation to a specific component library.

Former must prioritize interoperability with popular validation providers, framework component libraries, and design systems such as Zod, Valibot, ArkType, shadcn/ui, and user-owned components. Use stable contracts and optional integrations instead of mandatory provider or UI dependencies. Do not claim automatic compatibility with every form library; define and test explicit integration paths for the libraries Former supports.

Validation compatibility is based on Standard Schema v1. A conforming schema can be passed directly without a Former-specific adapter or runtime dependency. Promise support, validation issues, input/output types, and transformed output must be tested. CI tests the declared minimums and latest versions of Zod 3.24.0+, Valibot 1.0.0+, ArkType 2.0.0+, Yup 1.7.0+, and Joi 18.0.0+; the lockfile also pins the current integration-test versions. The compatibility guarantee applies to provider versions in this tested CI matrix; dependency ranges alone do not define supported versions. Add a provider/version to that matrix before documenting it as tested. Libraries without Standard Schema support need an optional adapter with its own tests.

The React adapter's `useForm(definition)` creates one engine instance per mounted hook. The Vue adapter's `useForm(definition)` owns its subscription for the active effect scope. The Angular adapter's `injectForm(definition)` owns its subscription for the active injection context. Each adapter returns engine methods with a framework-reactive `state` snapshot.

## Code style

- Separate logical blocks with blank lines when their responsibilities change, such as setup, checks, updates, and notifications.
- Keep related statements together. Avoid both dense code and a blank line after every statement.
- Prefer small functions with clear names and one responsibility. Extract helpers when they simplify the caller or are reused; avoid unnecessary layers and tiny wrappers.
- Keep state management, subscriptions, and public API composition separate.
- Prefer straightforward control flow and early returns. Avoid nested ternaries and dense expressions when named types or intermediate values read better.
- Add error handling only for a concrete failure that the function should handle. Validate at meaningful boundaries and avoid repeated checks inside trusted code.
- Catch errors only when recovery, useful context, or a defined API contract requires it. Do not silently swallow failures or add fallback behavior without a clear need.
- Preserve behavior when improving readability unless the user requests a behavior change.
- Do not add code comments; express intent through names and structure.

## API principles

- Make common forms quick to define with sensible defaults.
- Keep configuration clear and avoid repeating information.
- Use TypeScript to make definitions and values easy to understand and use correctly.
- Allow custom behavior, components, and validation.
- Keep responsibilities clear between the engine and its integrations.
- Do not infer public API names or syntax from this description. Agree on concrete contracts with the user.

## Source layout

The engine uses three source folders. `definition/definition.ts` owns field and form types, inference, and `defineForm`; `definition/fields.ts` validates field definitions and updates; `definition/prepare.ts` prepares immutable definitions and initial values. `form/` contains the instance, state store, and subscriptions. `validation/run.ts` manages validation runs and state; `validation/errors.ts` maps issues; `validation/types.ts` defines the validation contract. `index.ts` defines package exports.

Keep types beside their owning code. Keep definition inference and `defineForm` together in `definition/definition.ts`, and form and validation contracts in their `types.ts` files. Do not create separate `*.types.ts` files. Prefer named types for meaningful concepts, and avoid generic helpers or new files that only add navigation.

## Data model

Fields hold strings, finite numbers, or booleans. A control describes how a value is edited; it does not define validation rules. The `ControlValues` interface maps control names to value types and supports TypeScript declaration merging for custom controls.

Field groups declare nested objects with `{ fields: { ... } }`. Form values preserve that object shape, while field controllers, value methods, visibility rules, and field errors use typed dotted paths such as `profile.email`. Partial batch updates may provide only the nested values they change.

Dynamic groups declare arrays with `{ array: { ... } }`. `form.array(name)` exposes stable item IDs and `append`, `remove(id)`, and `move(id, index)` operations; appended items use the declared fields' initial values. Array fields use typed paths such as `contacts[0].email` and `profile.contacts[0].email`. Reordering preserves item IDs, touched state, validation errors, and server errors by following the moved item. Loaded rows receive IDs when the array controller is first read, invalid submissions touch active array fields, and `setValues` copies supplied values before storing them.

The optional `@former/steps` package provides `createStepForm(form, steps)` and framework bindings from `@former/steps/react`, `@former/steps/vue`, and `@former/steps/angular`. Steps list typed field paths and have unique IDs. `next()` runs full-form validation, blocks on validation or server errors assigned to the active step or form, and allows errors assigned only to later steps; submission always uses the engine's full-form submit behavior.

Without `allowedValues`, a field's initial value infers an editable primitive type. With `allowedValues`, its items define the accepted union and must include the initial value. Built-in controls also restrict the types of allowed values. Custom controls use the initial value type when no allowed values are declared.

Instances copy and freeze their definitions. Value updates are checked before changing state; invalid batch updates leave all values unchanged. State snapshots keep the same reference until values or validation state change. Subscribers run after a change is committed. Nested updates queue their notifications so every listener receives snapshots in order. All subscribers are notified even if one throws, then failures are reported together through `AggregateError`.

## Validation

Pass a Standard Schema v1 schema or a custom validation function through `defineForm({ fields, validation })`. Providers are optional; the engine imports only the Standard Schema types. Zod, Valibot, ArkType, Yup, and Joi work through the same contract, with no provider-specific adapter.

A custom function receives readonly input values and returns `{ value }` or `{ issues }`, synchronously or asynchronously. Schema input must accept the form values. Successful validation returns the provider's inferred output type, which may differ from the editable input. Inference is limited by the types each provider exposes.

Call `await form.validate()` to receive a discriminated result with status `valid`, `invalid`, or `stale`. Valid results include `value`; invalid results include `issues`. Validation never writes transformed output back into fields.

Read `form.getState().validation` for status, `fieldErrors`, and `formErrors`. Status starts at `idle` and becomes `validating`, then `valid` or `invalid`. Paths are grouped by their first segment when it names a field; missing or unknown paths become form errors. Multiple messages are preserved.

Pass Zod, Valibot, ArkType, Yup, or Joi schemas directly as `defineForm({ fields, validation: schema })`. Standard Schema normalizes the result shape and paths, but each provider owns its message wording. Schema input types must accept editable form values. Yup coercion does not always widen its inferred input type; use a schema matching the editable value type or a custom validation function when inference rejects runtime coercion. Joi schemas may need an explicit output type, such as `Joi.object<{ age: number }>({ age: Joi.number() })`. Zod, Valibot, and ArkType output inference and transforms are covered by compile-time integration assertions.

Use `form.field(name)` for a typed field controller. Its `state` exposes the current `value`, validation and server errors, first error, `invalid`, `touched`, `dirty`, `visible`, and `showError`; its methods set the value, mark it touched, and handle blur. On an invalid submit, all fields become touched so their errors can be displayed. `form.getState().fields[name]` remains available for direct state access. `validateOn: ['change', 'blur']` enables either or both automatic triggers; submit always validates the full form. `validateOnBlur: true` remains supported when `validateOn` is omitted. `validateField(name)` runs the full validator, marks only that field touched, and commits the complete schema result so cross-field and form errors are retained.

Pass `fieldVisibility` predicates to derive each field's `visible` state from readonly current values. Visibility is presentation state only: hidden fields keep their values and interaction state, and validation and submission still include them. Schemas determine whether hidden values are accepted.

`setServerErrors({ fieldErrors, formErrors })` stores server messages separately from validation results. `clearServerErrors(name)` clears one field's messages; calling it without a name clears all server messages. A changed value clears all server errors, and reset clears them as well. Field controller errors combine validation and server messages for display, while `serverErrors` remains separately available on the form snapshot.

`form.initialize(loader)` supports asynchronous initial values without making form creation asynchronous. The loader returns all form values. The latest successful load replaces edits made while it was pending and becomes the new reset baseline. `initialization.status` reports `idle`, `loading`, `ready`, or `error`; loader failures reject and are stored in `initialization.error`. A later initialization or reset makes earlier pending loads stale.

Value setters commit values synchronously and return a promise. The promise resolves with the automatic validation outcome when the `change` trigger is enabled, or with `undefined` otherwise. Await it to observe provider failures from automatic validation. Batch updates run at most one automatic validation.

React and Vue adapters export a headless `Field` component and a typed `useField` helper. The component uses a render prop or slot so applications can supply native inputs, shadcn/ui controls, or their own controlled components. Its bindings provide input props, label relationships, descriptions, and accessible error props. Vue `Field` slot values are unwrapped for direct template binding; `useField` returns computed refs. Vue `Field` also follows reactive name changes so keyed array rows keep binding to their current path. Angular exposes `injectField(form, name)` with signal-backed state and the same accessibility metadata for use in standalone templates and custom controls. No adapter ships visual styles or requires a component library.

For React with shadcn/ui, spread `inputProps` onto the generated `Input` and render the provided label and error relationships: `<Field form={form} name="email">{({ inputProps, labelProps, error, errorProps }) => <><Label {...labelProps}>Email</Label><Input {...inputProps} />{error && <p {...errorProps}>{error}</p>}</>}</Field>`. For Vue, bind the slot's `inputProps` to a control or map its value and events to the component's `modelValue` contract. For Angular, bind `injectField`'s `inputProps()` and `state()` to a control and call `setValue()` for custom value models.

Changed values and reset clear validation state and invalidate pending results. Starting another validation also invalidates the previous run. Stale results never update state. Providers are not cancelled and may continue running. Unchanged value updates preserve validation state and do not trigger automatic validation. State snapshots keep the same reference until values, field interaction state, validation, or submission changes. Validation is manual by default; `validateOn` opts into full-form validation after changes or blur.

Provider exceptions reject validation calls and restore idle state for the current run; they are not converted into user validation errors. Stale provider exceptions return a stale result.

Subscriber exceptions reject the operation that notifies them and are reported after all subscribers run. A failure while notifying the initial `validating` state prevents the provider from running and restores `idle`; a failure while notifying a committed `valid` or `invalid` result does not roll back that result.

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

Use `@/` for internal imports from each package's `src` directory.

Use Bun workspaces and tsdown for ESM builds and TypeScript declarations. Preserve the explicit Bun runtime and native config loader unless a verified change requires otherwise.

Use Vitest for package behavior tests. Prefer deterministic tests of public contracts and edge cases, including concurrency, re-entrancy, failure handling, lifecycle behavior, atomic updates, and snapshot identity. Avoid tests that depend on private implementation details.

For implementation or build changes, run the relevant checks with `bun run typecheck`, `bun run knip`, and `bun run build`. Use `bun run check` for the full configured check.

Only add official skills published by the maintainers of the relevant tool, when a project task needs them. Do not create custom skills for this project.
