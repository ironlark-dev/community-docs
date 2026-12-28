---
title: "Entities"
description: "Find the page about the entities of a mod and about how its server half changes them."
kind: explanation
area: modding
sidebar:
  order: 70
  label: "Overview"
---

These pages are for a person who makes a mod that adds entities to the world of a session. An entity is an item in the world of a session, for example a block, a container or the body of a player (refer to [Add and remove entities](/modding/world/entities/)). Start with [Declare an entity type](/modding/world/archetypes/).

- [Declare an entity type](/modding/world/archetypes/) — Declare in `mod.toml` the types of entity that the code of a mod adds to the world.
- [Add and remove entities](/modding/world/entities/) — The server half of a mod adds, finds and removes entities, and the gamemode gives a player the control of an entity.
- [Who can change entities](/modding/world/ownership/) — Which mod can change, remove or control an entity, and which refusal a mod gets.
- [Change entity components](/modding/world/components/) — Change a component of an entity in the server half of a mod, for all machines of the session.
- [Make an entity walk](/modding/world/walking-bodies/) — An archetype declares keys that let the engine move its instance on the ground for a player and show an animation for each state.
- [Let players use entities](/modding/world/interaction/) — Make an entity of a mod change when a player looks at it and pushes the key E.
- [React when entities touch](/modding/world/contact/) — Know in the server half of a mod when an item of the world touches an entity of the mod.
- [Find ground and entities](/modding/world/spatial/) — Find the ground below a point and the entities near a point from the server half of a mod.
