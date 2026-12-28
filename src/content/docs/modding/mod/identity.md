---
title: "Mod ID and names"
description: "Gives the rules for the ID of a mod and for the full names of its declared items, with the messages for an incorrect name."
kind: reference
area: modding
sidebar:
  order: 10
---

The ID of a mod is the text `<author>:<mod>`, for example `mirren:doors`. Each item that a mod declares, for example a sound, has a full name that starts with this ID: `mirren:doors/sound/door-slam`.

Start each part of the ID, before and after the `:`, with a letter. Use only the letters `a` to `z` and the numbers `0` to `9`. Then the engine, the command-line tool `ironlark-cli` and the platform accept the ID. On the platform, the author part has 3 to 32 symbols and the mod part has 1 to 64 symbols (refer to [Publish a mod](/modding/publish/#the-rule-for-a-handle)).

## The two parts of an ID

The engine finds each mod at `workshop/<author>/<mod>/mod.toml` in its content folder, the folder that contains `workshop`. The names of the two folders are the two parts of the ID: the author part `<author>` and the mod part `<mod>`.

- The engine examines only these two levels of folders. A folder without `mod.toml` is not a mod.
- `mod.toml` has no key for the ID. The engine does not load a mod with a `name` key in `[mod]`.
- A new name of a folder gives a new ID and new full names.
- The mods that come with the engine have the author part `ironlark`, for example `ironlark:std`.

## The rule for a part

The engine and the tool use the same rule.

| Rule | Not correct |
|---|---|
| Only the letters `a` to `z`, the numbers `0` to `9` and `-` | `Doors`, `door_lock`, `rp:doors`, a letter that is not ASCII |
| The first symbol is a letter or a number | `-doors` |
| The last symbol is not `-` | `doors-` |
| No `--` | `door--lock` |
| Minimum one symbol | the mod part of `mirren:` |

The engine and the tool have no limit of length.

## The messages for an incorrect part

| Where | Result |
|---|---|
| A folder in `workshop` | The engine does not find the mod. It writes a message at the level `WARN` in its log that starts with `workshop: refusing <path>`. The end of the message is `'<name>': <reason>`. For an incorrect author folder, the engine finds no mod in it. |
| `ironlark-cli mod create`, `mod build` and `mod check` | The tool shows `error: '<name>' is not a usable name: <reason>` and, on the next line, where it found the name. The exit code is 1. `mod create` writes no file. |
| `mod` in a `[[needs]]` block | The engine does not load the mod (refer to [Depend on another mod](/modding/mod/dependencies/)). |

| Defect | `<reason>` of the engine | `<reason>` of the tool |
|---|---|---|
| No symbol | `a name cannot be empty` | `a name cannot be empty` |
| A symbol that is not ASCII | `a name must be ASCII` | `a name is ASCII` |
| A capital letter | `a name must be lowercase` | `a name is lowercase` |
| An incorrect first symbol | `a name must start with a letter or a digit` | `a name starts with a letter or a digit` |
| A different symbol, for example `_` or `:` | `a name may hold only letters, digits and '-'` | ``a name is letters, digits and `-` after the first`` |
| `-` at the end | `a name cannot end with '-'` | ``a name cannot end with `-` `` |
| `--` | `a name cannot hold '--'` | ``a name cannot hold `--` `` |

When a part has two defects, the message gives the first row of the table above that applies.

With the mod part only, `mod create` gets the author part from the `author` key of the configuration of the tool. Its two other messages:

| Input | Message |
|---|---|
| `mirren:doors:extra` | ``error: 'mirren:doors:extra' is not a mod id: write `<author>:<name>`, or `<name>` on its own`` |
| `doors`, with no `author` key and no command window | ``error: no author: write `<author>:<name>`, or set `author` in the configuration`` |

## The parts that stop `ironlark-cli mod build`

The engine accepts these parts.

| Part | Cause and first line of the message |
|---|---|
| A mod part that starts with a number, for example `mirren:4doors` | `mod create` writes the crate name `4doors-server`, and `cargo` does not accept it: ``error: invalid character `4` in package name: `4doors-server`, the name cannot start with a digit`` |
| An author part that starts with a number, for example `4x:doors`, in a mod that has a `protocol.proto` | `protocol.proto` must have the line `package mods.4x_doors;`: `error: <path>/protocol.proto does not compile: expected '.' or ';', but found '0.4'` |
| A part with `-` | `mod build` stops for a second mod. The `protocol.proto` of that second mod has an `import` line for the `protocol.proto` of this mod (refer to [protocol.proto format](/modding/mod/protocol-schema/)). |

## The author part on the platform

`ironlark-cli mod publish` gets the mod part from the name of the folder that contains `mod.toml`. The author part is the handle of your account, the name of its author on the platform (refer to [Sign in to publish](/modding/publish/account/)). Thus the platform gets `acme:doors` from the folder `workshop/mirren/doors/` when your handle is `acme`.

Make the author folder of the mod the same as your handle. The package line of `protocol.proto` contains the author part, and the engine compares it with the ID. If they are different, the engine declares no signal and no request of the mod, and writes this message in its log:

```text
declarations: the schema of 'acme:doors' carries no file packaged 'mods.acme_doors', which is what its install path derives; it packages mods.mirren_doors
```

## The full name of a declared item

A full name has the form `<author>:<mod>/<kind>/<id>`. `<id>` is the `id` of the block in `mod.toml`, or the name that the engine makes from a name in `protocol.proto`.

| `<kind>` | Where the mod declares it |
|---|---|
| `sound`, `model`, `animation`, `rig-spec`, `bone-map`, `state-machine`, `archetype` | The block `[[declares.<kind>]]` |
| `component` | The block `[[declares.component]]`, or a block in the code |
| `hook` | An input hook in `input-hooks` of `[declares.client]` |
| `signal` | A `message` in `protocol.proto` |
| `request` | An `rpc` in `protocol.proto` |
| `entity` | The mod does not declare it. The functions `set-id` and `id` of `spawn-plan` give it (refer to [entity](/reference/entity/)). |

An `id` starts with a letter (refer to [mod.toml keys](/modding/mod/manifest/)).

## The names that a mod writes

| A mod writes | The engine uses |
|---|---|
| A short name, with no `:`, for example `door-slam` | The full name with the ID of the mod that writes it: `mirren:doors/sound/door-slam` |
| A name with `:`, for example `acme:hinges/sound/creak` | The name with no change |

- This rule applies to a name in `mod.toml` and to a name in the code. A short component name that is also the name of an engine component gives the engine component.
- A mod names an item of a different mod only with the full name. In `mod.toml`, that mod must be in a `[[needs]]` block.
- The Rust names that `ironlark::declares!` makes contain only the `<id>` (refer to [mod.toml names in Rust](/modding/mod/declarations/)).

For a name that no mod of the session declares, a function of `resolve` gives the error code 3. The first line is for a short name, the second for a name with `:`:

```text
'<ID>' names the <kind> '<name>', which it does not declare; add it to [declares] in its mod.toml
'<ID>' names the <kind> '<name>', which its owner does not declare; check the name against that mod's mod.toml
```

A model that the engine cannot show and a component give a different text (refer to [resolve](/reference/resolve/)).
