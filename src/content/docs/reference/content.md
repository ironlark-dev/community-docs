---
kind: reference
area: reference
title: "content"
description: "A mod gets each model and each set of bones of the mods of the session."
sidebar:
  order: 11
---

The `content` interface gives a mod each model and each `rig-spec` of the session. A mod uses it to find the models of all the mods, for example to show the player a menu of models.

A mod declares a model in a `[[declares.model]]` block of its manifest, and a `rig-spec` in a `[[declares.rig-spec]]` block (refer to [mod.toml keys](/modding/mod/manifest/)). A model comes from a glTF file (`.glb`, `.gltf` or `.vrm`), and an instance of an archetype with a model can show it (refer to [entity](/reference/entity/)). A `rig-spec` is a set of bones that models agree with. It is a standard set that a mod declares, or the bones of one model file.

The interface is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). The two blocks `server-mod` and `client-mod` of the contract import it. Each block is the set of interfaces that one half of a mod can use:

- `server-mod`, for the server half of a mod (the part of the mod that operates on the host). The host is the machine that operates the session for all the players.
- `client-mod`, for the client half of a mod (the part of the mod that operates on each machine of the session, the host too).

On one machine, the two halves get the same records.

## Functions

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `models: func(resume: option<model-id>) -> model-page` | `content::models() -> Vec<Model>` | Each model that the engine can show in this session |
| `rig-specs: func(resume: option<rig-spec-id>) -> rig-spec-page` | `content::rig_specs() -> Vec<RigSpec>` | Each `rig-spec` of this session |

- In a server half, the full path is `ironlark::server::content`. In a client half, it is `ironlark::client::content`. The two paths give the same functions.
- `content`, `Model`, `RigSpec`, `ModelId`, `RigSpecId` and `SourceId` come from `ironlark::server::prelude` and from `ironlark::client::prelude`.
- The functions are not `async`. Thus a call has no `.await`.
- The functions have no refusal. The contract gives them no `result` type. An empty list is not an error.

## Pages of the contract

A function of the contract gives one page of at most 256 records. The Rust function gets each page and gives all the records in one list. Thus a Rust mod does not use `resume`.

| Value | Result |
|---|---|
| `resume` that the mod gives, none | The page starts at the first record. |
| `resume` that the mod gives, a number | The page starts at the first record with a number that is equal to or more than `resume`. |
| `models` or `rig-specs` of the page | At most 256 records, in the sequence of their numbers. |
| `resume` of the page | The number of the first record that is not on the page, or none after the last record. |

The full list has no limit on the count of records.

## Model record

```wit
record model { id: model-id, name: string, rig-spec: rig-spec-id, declared-by: source-id }
```

| In the contract | In the crate | Value |
|---|---|---|
| `id` | `id: ModelId` | The number of the model on this machine, a `u32` |
| `name` | `name: String` | The full name of the model, `<author>:<mod>/model/<id>` |
| `rig-spec` | `rig_spec: RigSpecId` | The number of the `rig-spec` of the model, a `u32` |
| `declared-by` | `declared_by: SourceId` | The number of the mod that declares the model, a `u32` |

- In `name`, `<author>:<mod>` is the ID of the mod that declares the model. `<id>` is the `id` key of the `[[declares.model]]` block.
- `id` is the number that the function `model` of the [resolve](/reference/resolve/) interface gives for `name`. The function `show-model` of the [entity](/reference/entity/) interface uses this number.
- `declared-by` is the number that the function `source` of the `resolve` interface gives for the ID of the mod. The function `own-source` gives the number of the mod that uses it. Thus a mod can find the models that it declares, or the models of one other mod.
- In the crate, `ModelId`, `RigSpecId` and `SourceId` each hold a `u32` that a mod cannot read. A mod compares two numbers of one type with `==`.

The contract tells that the numbers are the numbers of this machine, and the names are the same on each machine. Thus, to identify a model to a different machine, send its `name`, not its `id`. The `resolve` function `model` on that machine gives the number for the name.

## Models in the list

The list contains the models of the `[[declares.model]]` blocks of the enabled mods of the session. An enabled mod is a mod that the session uses. These models are not in the list:

- A model of a mod that is not enabled in the session.
- Each model of a file for which the engine cannot use the `rig-spec` or the `bone-map` that a block gives.
- A model of a file that did not load.
- A model of a file that its blocks map to a `rig-spec` or to a `bone-map`, if the file has no bones.
- A model that the engine cannot give a number to.

For each file of the second type, and for each model of the last three types, the engine writes an error in its log.

The engine gives the model numbers from 1, in the sequence of the bytes of the full names of all the declared models. Thus the list is in the sequence of `name`, and some numbers can be missing.

## The `rig-spec` of a model

| The blocks that name the file of the model give | The `rig-spec` of the model |
|---|---|
| `rig-spec` | That `rig-spec` |
| `bone-map` | The `rig-spec` of that `bone-map` |
| No `rig-spec` and no `bone-map` | A `rig-spec` with no name, for the bones of the model file |

All the blocks with one `file.path`, also the `[[declares.animation]]` blocks, use one map for the bones of that file (refer to [mod.toml keys](/modding/mod/manifest/)). Thus the models of one file have the same `rig-spec` number. The contract tells that two models with the same `rig-spec` agree with the same bodies.

## The `rig-spec` record

```wit
record rig-spec { id: rig-spec-id, name: option<string> }
```

| In the contract | In the crate | Value |
|---|---|---|
| `id` | `id: RigSpecId` | The number of the `rig-spec` on this machine, a `u32` |
| `name` | `name: Option<String>` | `<author>:<mod>/rig-spec/<id>` for a `rig-spec` that a mod declares. None for the bones of one model file. |

In `name`, `<id>` is the `id` key of the `[[declares.rig-spec]]` block. The list contains these records, with numbers from 1:

1. Each `rig-spec` that an enabled mod declares, also with no model on it, in the sequence of the bytes of `name`.
2. Then one record with no name for each model file with no `rig-spec` and no `bone-map` in its blocks (refer to [The `rig-spec` of a model](#the-rig-spec-of-a-model)).

A record with no name can have no model in the list, for example when the file did not load.

## Changes to the lists

- The engine makes the two lists when the session starts. The lists contain all their records before the engine starts the first hook of a mod, `init`. A hook is a function of the mod that the engine starts.
- When a mod goes out of the session, the engine removes the models of that mod from the list of models on each machine. For example, the host removes a mod from the session when its server half does not load.
- The list of `rig-spec` records does not change during the session.

A mod that keeps a copy of the list can hold a removed model. For the number of a removed model, `show-model` gives a refusal with the error code 3 (`ErrorKind::NotDeclared` in the crate).

## Examples

This client half writes the count of models and their names on the screen.

- `hooks!` gives the list of the hooks of the client half. The engine starts `init` one time when it loads the half.
- `ui::set_overlay_text` writes the text of this mod on the screen (refer to [ui](/reference/ui/)).

```rust
// `content` and `ui` come from this import.
use ironlark::client::prelude::*;

ironlark::client::hooks!(init);

async fn init() {
    let models = content::models();
    let names: Vec<&str> = models.iter().map(|model| model.name.as_str()).collect();
    let text = format!("{} models: {}", models.len(), names.join(", "));
    ui::set_overlay_text(&text);
}
```

This function of a server half finds the models of the declared `rig-spec` that has the full name `rig_name`, for example `author:mod/rig-spec/walker`. The function compares the full name, thus a short name such as `walker` finds no `rig-spec`.

```rust
// `Model`, `RigSpec` and `content` come from this import.
use ironlark::server::prelude::*;

fn models_for(rig_name: &str) -> Vec<Model> {
    let rig_specs: Vec<RigSpec> = content::rig_specs();
    let Some(rig_spec) = rig_specs
        .iter()
        .find(|rig_spec| rig_spec.name.as_deref() == Some(rig_name))
    else {
        return Vec::new();
    };
    content::models()
        .into_iter()
        .filter(|model| model.rig_spec == rig_spec.id)
        .collect()
}
```

## Related

- [mod.toml keys](/modding/mod/manifest/) gives the blocks that declare a model and a `rig-spec`.
- [resolve](/reference/resolve/) gives the number of a model or of a mod for its name.
- [entity](/reference/entity/) shows a model on a body.
