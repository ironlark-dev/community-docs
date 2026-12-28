---
kind: reference
area: reference
title: "settings.toml keys"
description: "This page gives the location, the keys and the default values of `settings.toml`, the file of the Ironlark menu, and the messages about it."
sidebar:
  order: 3
---

`settings.toml` is the file that keeps the values that a player sets in the menu of `ironlark-game`, the Ironlark program.

Each machine of a session uses the file of that machine. The configuration file of a session, `server.toml`, cannot contain these values (refer to [server.toml keys](/server/configuration/)).

## Location of the file

| System | File |
|---|---|
| Windows | `C:\Users\<name>\AppData\Roaming\ironlark-game\settings.toml` |
| Linux | `$XDG_CONFIG_HOME/ironlark-game/settings.toml` if the value of `XDG_CONFIG_HOME` starts with `/`. If not, `~/.config/ironlark-game/settings.toml`. |

On Windows, `ironlark-game` gets the folder `FOLDERID_RoamingAppData` of the account from Windows. `ironlark-game` does not read the value of `APPDATA`.

## When `ironlark-game` uses the file

| Condition | Result |
|---|---|
| `ironlark-game` starts | It reads the file one time. If there is no file, it uses the default values and does not make the file. |
| A player changes a value in the menu | The change has an effect immediately. The last table in the part `[audio]` of this page gives the keys that are different. `ironlark-game` writes the file 0.5 seconds after the last change. |
| `ironlark-game` closes and a change is not written | It writes the file. |
| A person changes the file while `ironlark-game` operates | `ironlark-game` does not read the file again. The next change in the menu replaces the file with the values that `ironlark-game` keeps in its memory. |

**Exit** in the menu that shows when there is no session closes `ironlark-game` and does not write the file. Thus a change from less than 0.5 seconds before is not in the file.

To open the menu, push Esc in a session.

## Example file

In this file, `muted_mods` and `device` do not have their default values. All other values are the default values. `device = "default"` has the same effect as no `device` key.

```toml
[mouse]
sensitivity = 0.003
invert_y = false

[display]
mode = "windowed"
vsync = true
fov = 45.0

[audio]
enabled = true
volume = 1.0
muted_mods = ["mirren:door"]
device = "default"

[audio.gain]
effects = 1.0
environment = 1.0
music = 1.0
interface = 1.0
voice = 1.0
```

## `[mouse]`

| Key | Value | Default | In the menu | Effect |
|---|---|---|---|---|
| `sensitivity` | A number from `0.0005` to `0.01` | `0.003` | **Controls**, "Mouse sensitivity" | The turn of the view, in radians, for each unit of movement of the pointer device. The player can hold the control "Look around" of the list **Keys**. Then the same value turns the point from which the machine shows the world about the body of the player. The view does not turn. |
| `invert_y` | `true` or `false` | `false` | **Controls**, "Invert vertical look" | `false`: a movement of the pointer device away from the player turns the view up. `true`: the same movement turns the view down. |

The file does not keep the keys of the keyboard and the buttons of the pointer device that operate `ironlark-game` and the mods. The list **Keys** in the **Controls** tab only shows them. A player cannot change them.

## `[display]`

| Key | Value | Default | In the menu | Effect |
|---|---|---|---|---|
| `mode` | `"windowed"`, `"borderless"` or `"fullscreen"` | `"windowed"` | **Display**, "Mode" | `"windowed"` ("Windowed"): a window. `"borderless"` ("Fullscreen window"): a window that fills the screen. `"fullscreen"` ("Fullscreen"): all of the screen, and `ironlark-game` does not change the mode of the screen. |
| `vsync` | `true` or `false` | `true` | **Display**, "Vertical sync" | `true`: `ironlark-game` shows no more frames each second than the display can show |
| `fov` | A number from `40` to `100` | `45` | **Display**, "Field of view" | The vertical field of view, in degrees. The menu sets the value in steps of 1. |

The option `--uncapped` of `ironlark-game` gives the same result as `vsync = false`, for that start only (refer to [ironlark-game command line](/reference/command-line/)).

## `[audio]`

| Key | Value | Default | In the menu | Effect |
|---|---|---|---|---|
| `enabled` | `true` or `false` | `true` | None | `false`: `ironlark-game` opens no sound output, and no sound of a mod plays. The sound of a YouTube link on a surface does not change. |
| `volume` | A number from `0` to `2` | `1.0` | **Sound**, "Volume" | The value multiplies the volume of all sounds. `0` stops all sounds of mods. The sound of a YouTube link on a surface does not change. |
| `muted_mods` | A list of mod IDs, each in the form `author:mod` | `[]` | **Sound**, the control of the mod in the list "Mods in this session" | This machine does not play the sounds that the mods in this list play |
| `device` | The system name of an output, or the name that the menu shows | No value | **Sound**, "Device" | The sound output. With no value or `"default"` ("System default"), `ironlark-game` selects the output. |

| Key | When a change has an effect |
|---|---|
| `enabled` | When `ironlark-game` starts |
| `muted_mods` | At the next sound |
| `device` | Immediately. All the sounds that play stop, and `ironlark-game` opens the new output. |

The list `muted_mods` keeps a mod after the session ends. On Linux, the menu shows **System default** and one item for each sound device that has the ALSA name `default:CARD=<name>`. On some systems, for example Debian 13 with the package `pipewire-alsa`, the menu shows only **System default** (refer to [Fix sound on Linux](/start/linux/)).

All the causes that stop a sound on a machine are on a different page (refer to [audio](/reference/audio/#when-a-machine-does-not-play-a-sound)).

## `[audio.gain]`

A `bus` is a group of sounds. A mod selects a `bus` when it plays a sound (refer to [audio](/reference/audio/)). Each key of this table multiplies the volume of one `bus`. Each value is a number from `0` to `2`, and the default is `1.0`. `0` stops all sounds of mods in that `bus`.

The keys are `effects`, `environment`, `music`, `interface` and `voice`. In the **Sound** tab, the control of each key has the same name. No mod can play a sound in the `bus` `voice`.

## Problems with the file

In each condition of this table, `ironlark-game` continues to operate. It writes the messages to its log (refer to [ironlark-game command line](/reference/command-line/)).

| Condition | Result | Message |
|---|---|---|
| `ironlark-game` cannot read the file | The default values. The file stays. | `settings: cannot read <file>: <cause>; using the defaults` |
| The file is not correct TOML, a value has an incorrect type, or `mode` has a value that is not in the list | The default values for all keys. The file gets the name `settings.unreadable.toml` in the same folder. It replaces a file with that name. | `settings: <file> does not parse (<error>); using the defaults, the file is kept as <folder>/settings.unreadable.toml` |
| The same, and the name of the file cannot change | The default values. The file stays. | `settings: <file> does not parse (<error>); using the defaults` |
| A number is out of its range | The nearest limit of the range | None |
| A number is `nan` or `inf` | The default value of that key | None |
| A key or a table that `ironlark-game` does not know | `ironlark-game` ignores it. The next write removes it. | None |
| No output has the name in `device`, or that output does not open | `ironlark-game` selects the output | `no output of this machine's is called that` with the names of all outputs, or `did not open`. Then `taking this machine's own choice instead`. |
| The system gives no folder for configuration files | The default values. Changes in the menu stay until `ironlark-game` closes. | `settings: this machine has no settings directory; changes last until the game closes`, at each write |
| `ironlark-game` cannot write the file | Changes in the menu stay until `ironlark-game` closes | `settings: <cause>; changes last until the game closes` |

This is the message for `sensitivity = "fast"` on Linux, with no time at the start:

```text
WARN ironlark_game::settings::file: settings: /home/mirren/.config/ironlark-game/settings.toml does not parse (TOML parse error at line 2, column 15
  |
2 | sensitivity = "fast"
  |               ^^^^^^
invalid type: string "fast", expected f32
); using the defaults, the file is kept as /home/mirren/.config/ironlark-game/settings.unreadable.toml
```
