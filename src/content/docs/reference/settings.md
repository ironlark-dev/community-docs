---
kind: reference
area: reference
title: "Player settings"
description: "The file that keeps what a player sets in the game's Escape menu: where it is, every key, and what happens when it cannot be read."
sidebar:
  order: 12
---

What a player sets in the game's Escape menu (mouse, sound, screen) is kept in one
file that belongs to the player, not to any server. The same settings follow them to
every session they join, and an operator's [`server.toml`](/server/configuration/)
never holds them.

| System | File |
|---|---|
| Windows | `%APPDATA%\ironlark-game\settings.toml` |
| Linux | `~/.config/ironlark-game/settings.toml` |
| macOS | `~/Library/Application Support/ironlark-game/settings.toml` |

The menu writes it half a second after the last change, and again when the game
closes. Editing it by hand works too; the game reads it when it starts.

```toml
[mouse]
sensitivity = 0.003
invert_y = false

[display]
mode = "borderless"
vsync = true
fov = 70.0

[audio]
enabled = true
volume = 1.0
muted_mods = ["acme:janitor"]
device = "default:CARD=iD14"

[audio.gain]
effects = 1.0
environment = 1.0
music = 0.8
interface = 1.0
voice = 1.0
```

## `[mouse]`

| Key | Meaning | Range, default |
|---|---|---|
| `sensitivity` | How far the view turns per pixel of mouse travel, in radians. | `0.0005` to `0.01`, default `0.003` |
| `invert_y` | Moving the mouse up looks down. | default `false` |

## `[display]`

| Key | Meaning | Values, default |
|---|---|---|
| `mode` | How the window takes the screen. | `windowed` (default), `borderless` (a window covering the screen, which switches away instantly), `fullscreen` (the display handed to the game alone) |
| `vsync` | Frames wait for the display, so the graphics card does not starve the rest of the machine. The game's `--uncapped` flag turns it off for one run without saving. | default `true` |
| `fov` | The camera's vertical field of view, in degrees. | `40` to `100`, default `45` |

## `[audio]`

| Key | Meaning | Values, default |
|---|---|---|
| `enabled` | Whether mod sound plays at all. `false` opens no output. | default `true` |
| `volume` | The whole mix, on top of each bus's gain. | `0.0` to `2.0`, default `1.0` |
| `muted_mods` | Mods whose sound this machine drops, each `author:mod`. | default empty |
| `device` | The output to play through, by the system's name for it or the name a person reads. Absent, or `default`, is the system's own choice. | default absent |

`[audio.gain]` carries one multiplier per bus: `effects`, `environment`, `music`,
`interface`, `voice`, each `0.0` to `2.0`, default `1.0`.

Turning `enabled` off, or a gain to zero, is the guarantee that nothing is heard.
Muting a mod by name is a convenience: two mods that cooperate can play each other's
sounds and get around it.

On Linux, the menu offers one output per sound card; see
[Sound on Linux](/start/linux/) for when choosing one matters.

## A value out of range, or a file that does not parse

A value outside its range is brought to the nearest end of it. A file that does not
parse never stops the game: it is moved aside as `settings.unreadable.toml` beside
the original, the defaults are used, and the log names both files. A key the game
does not know is ignored, so a file written by a newer version still loads.
