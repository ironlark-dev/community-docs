---
title: "Mod files"
description: "Find the page about each file in the folder of a mod."
kind: explanation
area: modding
sidebar:
  order: 60
  label: "Overview"
---

These pages are for a person who writes the files of a mod. The engine finds each mod at `workshop/<author>/<mod>/mod.toml` in its content folder (refer to [Mod ID and names](/modding/mod/identity/)). The folder of the mod `mirren:doors` can contain these files:

```text
workshop/
  mirren/                the author part of the ID
    doors/               the mod part of the ID
      mod.toml           necessary in each mod
      protocol.pb        only in a mod with signals or requests
      doors_server.wasm  the server half
      doors_client.wasm  the client half
```

A map mod also has the file `map.toml` (refer to [map.toml keys](/modding/mod/map-toml/)).

- [Mod ID and names](/modding/mod/identity/) — The rules for the ID of a mod and for the full names of its declared items, with the messages for an incorrect name.
- [mod.toml keys](/modding/mod/manifest/) — Each key of `mod.toml` with its type and its effect.
- [Depend on another mod](/modding/mod/dependencies/) — Write in `mod.toml` each mod that is necessary for your mod, and a session then loads it before your mod.
- [protocol.proto format](/modding/mod/protocol-schema/) — The lines of `protocol.proto` that declare signals and requests, each option and value, the names, and the errors.
- [map.toml keys](/modding/mod/map-toml/) — Each key of `map.toml` with its type and its effect.
- [mod.toml names in Rust](/modding/mod/declarations/) — The Rust names that the macro `ironlark::declares!` makes from the declarations of a mod, and the errors that stop the macro.
