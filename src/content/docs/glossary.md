---
title: "Glossary"
description: "Gives the meaning of each word that has a special meaning in the Ironlark documentation."
kind: reference
sidebar:
  order: 20
---

Each entry gives the meaning of one word of the Ironlark documentation. Each entry has a link to the page about that word.

## Account

The account of a person on the Ironlark platform. The launcher and the command-line tool `ironlark-cli` sign in to it (refer to [Sign in to publish](/modding/publish/account/)).

## Act of a player

An act of a player, for example a use of an entity, gives a time on the body that the player controls (refer to [Who can change entities](/modding/world/ownership/)).

## Archetype

A type of entity that a mod declares in its `mod.toml` file. The server half of a mod adds an entity of an archetype to the world with a spawn (refer to [Declare an entity type](/modding/world/archetypes/)).

## Author

The item of an account on the platform with which the account sends its mods to the platform. An account has one author, and its handle is the first part of the ID of each of its mods (refer to [ironlark-cli command line](/reference/cli/)).

## Automatic spawn

While the automatic spawn is on, the host gives a default body to each new player at a random spawn point of the map. The gamemode turns it off and on (refer to [What a gamemode does](/modding/gamemodes/)).

## `baseline` mods

Two mods in `assets/workshop` of the install folder: a map, and a mod with `roles = ["gamemode"]`. The engine enables them in each session when they are installed (refer to [Set mods in server.toml](/server/enabled-mods/)).

## Body

An entity that the engine moves on the ground, for example the default body of a player, or an entity that a player controls (refer to [entity](/reference/entity/)). An instance of an archetype with no `ground` is a body only while a player controls it, and the engine does not move it.

## Bone map

The names that one type of file uses for the bones of a `rig-spec`. A mod declares it in `[[declares.bone-map]]` (refer to [mod.toml keys](/modding/mod/manifest/)).

## Bus

A group of sounds: `effects`, `environment`, `music` or `interface`. On each machine, the configuration file of the player gives a volume for each `bus` (refer to [audio](/reference/audio/)).

## Cause

The source of an `event`, the item that starts hooks: `engine`, `player`, `mod`, `operator` or `platform`. A hook gets it from `cause-of` (refer to [event](/reference/event/)).

## Collider

The shape with which the engine stops bodies and finds touches. The keys `solid`, `interact` and `contact` of an archetype control it (refer to [Declare an entity type](/modding/world/archetypes/)).

## Command-line tool

The program `ironlark-cli`. It makes and compiles mods, sends them to the platform and gets them from the platform (refer to [ironlark-cli command line](/reference/cli/)).

## Component

A set of fields that the engine keeps on an entity. The engine gives three components to entities, `transform`, `material` and `label`, and a mod can declare more (refer to [Change entity components](/modding/world/components/)).

## Configuration file of a player

The file `settings.toml` that keeps the values that a player sets in the menu of `ironlark-game`. Each machine uses the file of that machine (refer to [settings.toml keys](/reference/settings/)).

## Configuration file of a session

The file that selects the mods of a session, its gamemode and its map. The option `--config` gives it, and the default is `config/server.toml` of the install (refer to [server.toml keys](/server/configuration/)).

## Content folder

The folder that contains the folder `workshop` with the mods. A mod is installed when `workshop/<author>/<mod>/` has a `mod.toml` that the engine can read (refer to [Set mods in server.toml](/server/enabled-mods/)).

## Contract

The file `host.wit`: the functions that the engine and a mod give each other. A mod uses the functions of the engine, and the engine starts the hooks of the mod (refer to [Programming languages for mods](/modding/languages/)).

## Control of a body

While a player controls a body, the view and the keys of the player go to that body. A mod gives a player the control of a body with `player.control`, and only the gamemode can use it (refer to [What a gamemode does](/modding/gamemodes/)).

## Control of an input hook

A value `"<device>:<control>"` in `default-bindings` of an input hook, for example `"key:f"`. Only a `key` control starts the input hook (refer to [mod.toml keys](/modding/mod/manifest/)).

## Declaration

A block in `mod.toml` that gives a name to one item of the mod, for example a sound file (refer to [mod.toml names in Rust](/modding/mod/declarations/)).

## Default body

The body that the host gives a player (refer to [spawn](/reference/spawn/)).

## Dependency

A mod that a `[[needs]]` block of a different mod names. The session enables the dependencies of each mod that it enables (refer to [Depend on another mod](/modding/mod/dependencies/)).

## Edge of a push

The value `pressed`, `released` or `interrupted` that the engine gives an input hook for a push of a key (refer to [client-api](/reference/client-api/)).

## Engine

The program `ironlark-game`. The launcher installs it and starts it (refer to [ironlark-game command line](/reference/command-line/)).

## Engine component

A component that the engine gives to entities: `transform`, `material` or `label`. A mod reads and writes an engine component by its name (refer to [Engine components](/reference/components/)).

## Entity

An item in the world of a session, for example a container, a tool or the body of a player. The engine knows each entity by one number (refer to [entity](/reference/entity/)).

## Error code

The number `code` in the record `error` that a function gives when the engine does not do the call (refer to [types](/reference/types/)).

## Field

A part of a component. Each field has a name and a value (refer to [entity-reads](/reference/entity-reads/)).

## Frame

One cycle of the work of a machine on its world. A test of the ground or of the entities near a point gives its result in a frame of the host (refer to [Find ground and entities](/modding/world/spatial/)).

## Full name

The name of an item that a mod declares. It starts with the ID of the mod, for example `mirren:doors/sound/door-slam` (refer to [Mod ID and names](/modding/mod/identity/)).

## Gamemode

The one mod of a session that selects which player gets a body, and which body each player controls. It has `roles = ["gamemode"]` in its `mod.toml` (refer to [What a gamemode does](/modding/gamemodes/)).

## Grant

A row in the table `[grants]` of the configuration file of a session. It lets one mod change or remove the entities that other mods added (refer to [Give mods more rights](/server/grants/)).

## Ground step

The part of the engine that moves a body on each tick, 64 times in each second (refer to [Make an entity walk](/modding/world/walking-bodies/)).

## Half

One of the two parts of the code of a mod, each one `.wasm` file. The server half operates on the host only, and the client half on each machine of the session, the host too (refer to [When mod code runs](/modding/lifecycle/)).

## Handle

The name of an author, for example `mirren`. It has 3 to 32 symbols, and it is the handle of one author only (refer to [Publish a mod](/modding/publish/)).

## Hook

A function of the code of a mod that the engine starts at a specified time, for example `init` or `on-tick` (refer to [When mod code runs](/modding/lifecycle/)).

## Host

The machine that operates the world of a session. The other players connect to the host from their machines (refer to [When mod code runs](/modding/lifecycle/)).

## Host identity

The ID of the account of the host. The host gets it with "Copy host identity" in the launcher, and a second player uses it to connect (refer to [Join a game](/start/join/)).

## ID of a mod

The text `<author>:<mod>`, for example `mirren:doors`. On the platform, the author part is the handle of the author of the account (refer to [Mod ID and names](/modding/mod/identity/)).

## ID of an entity

A name that the owner mod gives an entity at its spawn or with `set-id`. Its full form is `<owner>/entity/<id>`, for example `mirren:blocks/entity/block/7` (refer to [entity](/reference/entity/)).

## Input hook

A function of the client half that the engine starts when the player pushes a `key` control of the hook. The engine starts it again at the end of that push, and `mod.toml` declares it in `input-hooks` (refer to [Handle key presses](/modding/presentation/input/)).

## Install folder

The folder of `ironlark-game` if that folder contains a folder `assets`. If not, it is the folder from which you start `ironlark-game` (refer to [server.toml keys](/server/configuration/)).

## Instance

One copy of a half in memory on one machine. An instance of an archetype is an entity of that archetype (refer to [When mod code runs](/modding/lifecycle/)).

## Interface

A group of functions and types of the contract, with one name, for example `entity` or `audio`. Each interface has a page (refer to [Programming languages for mods](/modding/languages/)).

<h2 id="ironlark-std"><code>ironlark:std</code></h2>

A mod in each release of `ironlark-game`, in `assets/workshop/ironlark/std`. It declares state machines, a `rig-spec` and input hooks, and it has no code (refer to [Depend on another mod](/modding/mod/dependencies/)).

## Label

One line of text above an entity. It is the engine component `label` (refer to [Engine components](/reference/components/)).

## Launcher

The program that installs Ironlark and each new version of it, and starts it (refer to [Install Ironlark](/start/install/)).

## Log

The file in which `ironlark-game` writes messages about its operation on one machine (refer to [log](/reference/log/)).

## Log level

The level of a line of the log tells how important the line is. `trace` is the lowest level, and `error` is the highest level (refer to [log](/reference/log/)).

## Manifest

The file `mod.toml` in the folder of a mod, which gives the contents of the mod. The engine reads it before it loads the mod (refer to [mod.toml keys](/modding/mod/manifest/)).

## Map

The world of a session, with its ground and its objects. A map mod gives it, and a map mod is a mod with a file `map.toml` in the same folder as `mod.toml` (refer to [Make a map](/modding/maps/)).

## Mod

A folder of content that the engine loads into a session. A gamemode, a map and a library are all mods (refer to [Make your first mod](/modding/first-mod/)).

## Model

A glTF file (`.glb`) that a mod declares in `[[declares.model]]`. An archetype shows a model or a shape (refer to [mod.toml keys](/modding/mod/manifest/)).

## Out of the session

A half that is out of the session stops on that machine until the session ends. The engine does not load a new instance of it (refer to [Mod limits](/modding/limits/)).

## Owner

The mod that added an entity with a spawn. If no mod did the spawn, the owner is the mod that declares the archetype of the entity (refer to [entity](/reference/entity/)).

## Pack

A mod with `kind = "pack"` that only gives a set of other mods, each with one version. It has no `[declares]`, `roles` or `body-permissions` (refer to [mod.toml keys](/modding/mod/manifest/)).

## Part

An item in the model file of an entity, at a path, for example `body/skin`. The function `part` gives its number (refer to [entity](/reference/entity/)).

## Pipeline

A sequence of steps that a server does automatically, with no person (refer to [Publish automatically](/modding/publish/pipeline/)).

## Platform

The Ironlark servers that keep the accounts, the releases of Ironlark and the mods of authors (refer to [Publish a mod](/modding/publish/)).

## Player

A person in one session, with an account or with no account. The session gives each player a session number (refer to [player](/reference/player/)).

## Protocol schema

The file `protocol.proto` in the folder of `mod.toml`. It declares the signals and the requests of a mod (refer to [protocol.proto format](/modding/mod/protocol-schema/)).

## Refusal

The data that the server half sends for a request when it does not send a reply. The client half gets its text, for example `force is out of range 0..=10` (refer to [Send requests to server code](/modding/messaging/requests/)).

## Relay

A `turn:` server that the platform gives, which transmits the data between two machines when they cannot connect directly. With `--ice-transport-policy relay`, a machine connects only through a relay (refer to [How joining works](/server/connectivity/)).

## Release

One version of Ironlark. The launcher installs each new release (refer to [Install Ironlark](/start/install/)).

## Reply

The data that the server half sends back for a request. The client half waits for the reply or for a refusal (refer to [Send requests to server code](/modding/messaging/requests/)).

## Request

A message that the client half of a mod sends to the server half of the mod that declares the request. The server half sends a reply or a refusal (refer to [Send requests to server code](/modding/messaging/requests/)).

## Resource

A value that the engine keeps for a mod, and that the mod uses only with its methods, for example a `player` (refer to [player](/reference/player/)).

## `rig-spec`

A standard set of bones that a mod declares in `[[declares.rig-spec]]`. The bones come from its glTF file (refer to [mod.toml keys](/modding/mod/manifest/)).

## SDK

The Rust library `ironlark` for the code of a mod. Only Rust has an SDK (refer to [Programming languages for mods](/modding/languages/)).

## Session

The world that one host operates, with the machines that connect to it. On each machine, the session starts when that machine goes into the world, and ends when it goes out (refer to [session](/reference/session/)).

## Session number

The number that the session gives each player. It does not change while the player is in the session (refer to [player](/reference/player/)).

## Session of the command-line tool

The record of a sign-in that `ironlark-cli account signin` keeps on this machine. The commands of the tool send it to the platform (refer to [Sign in to publish](/modding/publish/account/)).

## Shape

A form that the engine makes for an archetype: a `box`, a `sphere`, a `capsule` or a `cylinder`. With a `model`, the shape is the collider, and players see the model (refer to [mod.toml keys](/modding/mod/manifest/)).

## Signal

A message from the code of a mod that tells other code that something occurred. A mod declares its signals in `protocol.proto` (refer to [Send and get signals](/modding/messaging/signals/)).

## Signal bus

The area on one machine where the halves of one side send and get signals. The server halves have one, and the client halves have one (refer to [Mod limits](/modding/limits/)).

## Sound

A sound file that a mod declares in `[[declares.sound]]`. A half plays it one time with the `audio` interface (refer to [Play a sound](/modding/presentation/sound/)).

## Spawn

The operation that adds an entity to the world (refer to [entity](/reference/entity/)).

## Spawn point

A position and a direction that the map gives for a new body (refer to [map-api](/reference/map-api/)).

## State

One name in the set of a state machine, for example `closed` or `open` of a container (refer to [entity-states](/reference/entity-states/)).

## State machine

A set of states that a mod declares, with a start state and the permitted changes from one state to a different state (refer to [entity-states](/reference/entity-states/)).

## Subscription

A record in the engine that a mod gets the subsequent signals with a name (refer to [Send and get signals](/modding/messaging/signals/)).

## Tick

One step of the time of the world, 64 in each second. Each machine counts the ticks of that machine (refer to [When mod code runs](/modding/lifecycle/)).

## Token

A text that the platform makes for your author with `ironlark-cli token create`. The tool reads it from `IRONLARK_AUTHOR_TOKEN` (refer to [Publish automatically](/modding/publish/pipeline/)).

## Touch

A contact between the collider of an entity and a different item. If the archetype of the entity has `contact = true`, the host starts `on_contact` at the start and at the end of each touch (refer to [React when entities touch](/modding/world/contact/)).

## Upload

One operation of `ironlark-cli mod publish` on the platform, from the first file to its result (refer to [Publish a mod](/modding/publish/)).

## Use of an entity

A player uses an entity when the player looks at the entity, pushes the key `E`, and the host accepts the push (refer to [Let players use entities](/modding/world/interaction/)).

## User ID

The ID of an account, a UUID (a 128-bit value). The launcher gives the ID of the account of the host as the "host identity" (refer to [player](/reference/player/)).

## Version

The value of `version` in `[mod]` of `mod.toml`, for example `"1.2.0"`. The platform keeps one version of a mod for each upload that it accepts (refer to [mod.toml keys](/modding/mod/manifest/)).

## World

The ground and the objects of a session, which the map gives. In the contract, a world is the set of interfaces that one half of a mod can use (refer to [Make a map](/modding/maps/)).
