---
kind: reference
area: reference
title: "ironlark-cli"
description: "Every command, option, configuration key and file of the Ironlark command-line tool, and what it prints."
sidebar:
  order: 11
---

`ironlark-cli` creates, builds, checks, publishes and fetches mods, signs in to the
platform and manages your author and its tokens, and keeps itself current. How to
install it is [The command-line tool](/start/cli/); this page lists everything
it does.

```text
ironlark-cli [OPTIONS] <COMMAND>
```

A command is what you act on, then what to do with it: `mod create`,
`mod build`, `self update`. `ironlark-cli <command> --help` prints the same
facts as this page, for that one command, and ends with a link to its section
here. `man ironlark-cli-<command>`, as in `man ironlark-cli-mod-build`, does
the same once the [manual pages](#self-manual) are installed.

## Options every command takes

- `--config <PATH>` reads this configuration file instead of
  [the default one](#configuration). A file named here must exist.
- `--no-input` never asks for a missing value; it refuses instead. The same
  happens when no terminal is attached.
- `-v` says what is being done: `-v` each step, `-vv` how each value was
  resolved, `-vvv` every item. The long form is `--verbose`.
- `-q` prints failures and nothing else. The long form is `--quiet`.
- `-h` prints help for the command it follows. The long form is `--help`.
- `-V` prints the version. The long form is `--version`.

## mod create

```text
ironlark-cli mod create [AUTHOR:]NAME [OPTIONS]
```

Writes a new mod in `<workshop>/<author>/<name>/`. The directory is the mod's
id, `author:name`; see [Identity](/modding/mod/identity/).

| Argument | What it sets |
|---|---|
| `[AUTHOR:]NAME` | The mod's id. Without an author, the author comes from the configuration, or is asked for. The whole id is asked for when left out. |
| `--realms` | Which halves to write: `server` (the default), `client`, or `server,client`. |
| `--workshop` | The directory `<author>/<name>/` is created under. The default is the current directory. |

It writes:

- `mod.toml` declares the version and one section per half; see
  [The manifest](/modding/mod/manifest/).
- `Cargo.toml` is one cargo workspace for both halves, on the
  [`ironlark`](https://crates.io/crates/ironlark) SDK.
- `.cargo/config.toml` pins the `wasm32-wasip2` target, so a plain
  `cargo build` cannot build for your own machine by mistake.
- `server/` and `client/` are one crate per half, each starting with an
  `init` hook that logs one line.

At a terminal, anything left off the line is asked for, one question at a
time; realms are picked from a list. An author typed there can be remembered in
the configuration. When it is done, the terminal shows:

```text
  A new mod

· author · you
· remember this author in /home/you/.config/ironlark/config.toml · yes
· name · greeter
· realms · server
· create you/greeter · yes

  you/greeter
  ├─ mod.toml
  ├─ Cargo.toml
  ├─ .cargo/
  │  └─ config.toml
  └─ server/
     ├─ Cargo.toml
     └─ src/
        └─ lib.rs

  next, inside you/greeter: ironlark-cli mod build
  a walkthrough: https://docs.ironlark.net/modding/first-mod/
```

It writes all the files or none, and refuses before writing anything when:

- a name breaks [the naming rules](#names);
- the directory already exists and is not empty;
- no author is given, configured or typed.

On success it prints the new mod's directory.

## mod build

```text
ironlark-cli mod build [--path DIR]
```

Builds the mod the current directory is in, or the one at `--path`. It finds
the mod by looking for `mod.toml` here and in every directory above.

1. Checks the toolchain: Rust with the `wasm32-wasip2` target. When it is
   missing, it says which command installs it.
2. Compiles `protocol.proto` into `protocol.pb` beside `mod.toml`, when the mod
   has one; see [The protocol schema](/modding/mod/protocol-schema/). A
   `protocol.pb` left over from a removed schema is deleted.
3. Builds every half in release mode, showing cargo's output.
4. Places each component beside `mod.toml`, where the game opens it:
   `<mod>_server.wasm` and `<mod>_client.wasm`. A `-` in the mod's name becomes
   `_` in these names, so `door-lock` builds `door_lock_server.wasm`.

It prints the path of every component it placed:

```text
/home/you/.ironlark/assets/workshop/you/greeter/greeter_server.wasm
```

## mod check

```text
ironlark-cli mod check [--path DIR]
```

Checks the mod without building it and without changing a file. It fails when:

- `protocol.pb` no longer matches `protocol.proto`: run `mod build`;
- the code is not formatted (`cargo fmt`);
- a lint fires. Lints run for the WebAssembly target, the one the game loads,
  and this is also where the SDK checks the code against `mod.toml`.

It needs the `rustfmt` and `clippy` components besides the target. When all
passes:

```text
you:greeter is ready
```

## mod publish

```text
ironlark-cli mod publish [--content-kind <KIND>]... [--without-content-kind <KIND>]...
```

Publishes the mod the current directory is in; see
[Publish a mod](/start/publish/). The mod is found by its `mod.toml`, here or
in a directory above, and named by its folder; the author is the one the
platform names for the caller; the version is `[mod] version` of `mod.toml`, a
semantic version without build metadata. [`mod files`](#mod-files) shows what a
publish would send, and sends nothing.

`--content-kind <KIND>` gives a type of content that the version contains, for
example `adult`. Give it one time for each type. A version without such content
does not give it. The platform does not accept a type that is not on its list,
and its message gives the types of the list.

The newest version of the mod can have a type that the new version does not
give. Then the platform does not accept the new version, and its message gives
the types. Give each type again with `--content-kind`. If the new version does
not have that content, give `--without-content-kind <KIND>` one time for each
type.

```sh
ironlark-cli mod publish --content-kind adult
ironlark-cli mod publish --without-content-kind adult
```

The caller is the token in `IRONLARK_AUTHOR_TOKEN` when it is set, else the
session `account signin` keeps for the platform.

1. Asks the platform which kinds of file it accepts. A kind this tool cannot
   read refuses before anything is read: update the tool.
2. Reads the folder, never following a link. A file of an accepted kind on a
   path some system would write differently is refused, with the path and the
   rule it breaks.
3. Hashes every file it sends with BLAKE3 and opens an upload with the list.
4. Sends what the platform does not hold yet, four files at once, each send
   tried three times; a file that changes while it is sent is refused. Then
   seals the upload, and sends once more any file the platform says did not
   arrive.
5. Waits for the platform's checks, reading the upload every second, then every
   three seconds.

Standard error carries the progress and each reason of a refusal:

```text
4 files, 341.3 KB; sending 1 file, 461 B (3 already stored)
not sent: .gitignore, Cargo.lock, Cargo.toml, README.md, client/ (6 files),
  protocol.proto, server/ (6 files), target/ (2,118 files)
checking
storing
```

Once the mod's id and version are known, every run ends with one line on
standard output, the verdict, and it agrees with the exit code:

```text
accepted mirren:echo@0.1.1
```

| Exit code | Line | Meaning |
|---|---|---|
| `0` | `accepted <mod_id>@<version>` | Accepted. |
| `1` | `refused <mod_id>@<version>` | Refused: by the platform's checks, or by a rule you can fix, named on standard error with each reason. |
| `2` | `unfinished <mod_id>@<version>` | The tool failed. |
| `3` | `retry <mod_id>@<version>` | The platform said not now: a limit, or a service it needs that did not answer. Nothing happened: run it again later, when standard error says if the platform said when. |
| `3` | `unfinished <mod_id>@<version>` | No answer came, or the platform or the store failed without saying what happened; standard error says to run the same command again, which takes up the upload where it stands; a retry may succeed. |

## mod files

```text
ironlark-cli mod files
```

Shows what a [publish](#mod-publish) of the mod the current directory is in
would send: it asks the platform only which kinds of file it accepts, reads and
hashes the files as a publish does, lists each on standard error with its size
and hash, and prints the hash of their list alone on standard output. A
pipeline compares that hash with a published version's. It changes nothing.

```text
would send 4 files, 341.3 KB:
  echo_client.wasm  170.6 KB  <hash>
  echo_server.wasm  170.6 KB  <hash>
  mod.toml  48 B  <hash>
  protocol.pb  123 B  <hash>
```

| Exit code | Meaning |
|---|---|
| `0` | The files are shown. |
| `1` | Refused: a file the platform would refuse, or a rule you can fix, named on standard error. |
| `2` | The tool failed. |
| `3` | The platform could not be reached or failed; a retry may succeed. |

A file larger than its kind takes, when the platform names a limit for the
kind, is refused before the upload opens.

## mod fetch

```text
ironlark-cli mod fetch <ID>... --content <FOLDER>
```

Fetches published mods into a content folder; see
[Run a server](/start/run-a-server/#fetch-mods-into-a-content-folder). Each id
is `<author>:<name>`, which takes the version the folder already holds, else
the newest version its author offers, or `<author>:<name>@<version>` for exactly
that version; naming a version is how a placed mod moves to another one. The
folder replaces the install's whole content, so it must hold every mod a session
needs. An id without an author, a mod asked twice, or a folder under
`workshop/` that no fetch placed is refused before any call. The
caller is the token in `IRONLARK_AUTHOR_TOKEN` when it is set, else the session
`account signin` keeps.

1. Opens the folder, waiting while another fetch holds it, and settles any mod
   a stopped fetch left half placed, from what is on disk alone.
2. Asks the platform for a plan; any id it cannot give places nothing.
3. Reads every file the cache lacks, at most eight at once, resuming a partial
   file from its length, and proves each against its BLAKE3 hash; a file that
   fails twice stops the run. A read that stalls, slower on average than a low
   floor, is cut and taken up again; one cut three times in a row without
   progress stops the run, keeping what arrived.
4. Places each version not already in place: laid out under `placing/` and
   written to the disk, then moved into `workshop/<author>/<name>/` whole.

Standard error carries the facts:

```text
mirren:echo: taking 0.1.4
fetching 5 files, 20.0 MB (0 already here)
mirren:echo needs ironlark:std ^0.1, which is not in this folder; fetch it too: ironlark-cli mod fetch ironlark:std --content /srv/content
```

A run that finds every file already in the cache prints no `fetching` line. A
version rated above what the account allows places nothing and says how to
raise the level.

and standard output one line, `<n> mods in place (<k> placed now)`, or
`nothing placed`. The versions taken are in `placed-mods.toml` in the folder.

| Exit code | Meaning |
|---|---|
| `0` | Every wanted mod is in place. |
| `1` | Refused: a mod is unavailable or rated above what the account allows, a folder no fetch placed, an id the tool refuses, a link in the folder, a record it cannot read. |
| `2` | The tool failed. |
| `3` | A limit was reached, the platform or the store could not be reached, failed or sent bytes that do not match their name, or a mod was left half placed or its folder is in use; run it again. |

## mod offer

```text
ironlark-cli mod offer <MOD_ID@VERSION>
```

Offers a version of your author again, so a fetch without a number may take it;
see [Publish a mod](/start/publish/#stopping-and-restarting-an-offering). The id names the
version, `<author>:<name>@<version>`; an id without one is refused before any
call. It needs a signed-in account: with only `IRONLARK_AUTHOR_TOKEN` set it is
refused before any call, and with both the session is used. Standard error says
which version a fetch without a number now takes, and when staff withdrew the
version, that nobody can fetch it. Every run ends with one line on standard
output that agrees with the exit code; a refusal says `error:` and its reason on
standard error.

| Exit code | Line | Meaning |
|---|---|---|
| `0` | `offered <mod_id>@<version>` | Offered. |
| `1` | `nothing changed` | Already offered, not your author's version, your author ended by staff, or a rule you can fix. |
| `2` | `unfinished <mod_id>@<version>` | The tool failed. |
| `3` | `retry <mod_id>@<version>` | The platform said not now: a limit, or a service it needs that did not answer. Nothing happened: run it again later. |
| `3` | `unfinished <mod_id>@<version>` | No answer came, or the platform failed without saying what happened: it may or may not have happened, and standard error says to run the same command again, where a refusal that it is already so means it happened. |

## mod stop-offering

```text
ironlark-cli mod stop-offering <MOD_ID@VERSION>
```

Stops offering a version of your author: a fetch without a number no longer
takes it, and one that names it still does. Everything else is as
[`mod offer`](#mod-offer); its done line is `stopped offering
<mod_id>@<version>`.

## mod cache show

```text
ironlark-cli mod cache show
```

Prints where the cache of fetched files is and what it holds, as
`<root>: <n> files, <size>`. The cache is `ironlark/mod-files/` in your cache
folder, shared by every content folder.

## mod cache clear

```text
ironlark-cli mod cache clear
```

Waits for any fetch that uses the cache, saying so on standard error, removes
every cached file, and prints `cleared <root>`. Nothing else removes cached
files.

## upload cancel

```text
ironlark-cli upload cancel [<MOD_ID@VERSION>]
```

Ends the open upload of a version, so it can be published again with other
files: the one named, as in `mirren:echo@0.1.2`, from any directory; without
it, the mod the current directory is in at its `mod.toml` version. It prints
one line:

```text
cancelled mirren:echo@0.1.2
```

or `nothing to cancel for mirren:echo@0.1.2` when no upload of that version is
in flight. Only an open upload can be cancelled: one being checked prints
`retry mirren:echo@0.1.2` and exits `3`, since its checks may still end
either way, and one that ended prints `refused mirren:echo@0.1.2` and exits
`1`. When no answer comes, it prints `unfinished mirren:echo@0.1.2`, exits `3`,
and says on standard error that running it again tells: `nothing to cancel for
mirren:echo@0.1.2` means it happened.

## account signin

```text
ironlark-cli account signin
```

Signs in to the platform named by [`platform`](#configuration); see
[Sign in to the platform](/start/account/). It asks the platform where its
identity service is, says so, then asks for the email and the password at a
terminal, the password unseen. Without a terminal, or with `--no-input`, it
refuses: a pipeline sets [`IRONLARK_AUTHOR_TOKEN`](#configuration) instead.

```text
signed in to https://example.invalid
```

The session is kept in `signin.toml` beside the default configuration file,
whichever file `--config` names, one session per platform. On Linux and macOS
the file is readable by its owner alone, and a file other users can open is
refused with the `chmod 600` that fixes it. A sign-in replaces the session kept
for that platform and ends the one it replaced; when that end fails, it says so
on standard error and keeps the new session. A wrong email or password is told
as `the email or the password is wrong`.

## account show

```text
ironlark-cli account show
```

Shows who the platform takes you for. Signed in:

```text
account  Mirren <mirren@example.invalid>
author   mirren
```

When the platform gives them, two more lines follow: `age      stated` (or
`not stated`), and the types of content that the account accepts:
`allows   adult`, or `allows   no content kind`.

With no author yet, the second line is
``author   none yet; claim one with `ironlark-cli author create <handle>` ``.
With `IRONLARK_AUTHOR_TOKEN` set, it shows the author and the token instead:

```text
author   mirren
token    ci, ends <time>
```

## account state-age

```text
ironlark-cli account state-age [--yes]
```

Records once, on the account, that its holder is an adult; see
[Account](/start/account/#adult-content). Standard error says what it records:

```text
this records on your account that you, its holder, are an adult; the tool has no command to take it back, and it allows no content kind by itself
```

then asks `Record that you are an adult?`; `--yes` answers it where no question
can be asked. Without `--yes` and with no question possible, it refuses and says
why: `--no-input` was given, or there is no terminal to answer at. It adds no
type of content to the account. The type `adult` is possible only after it, with
[`account allow-content-kind`](#account-allow-content-kind). It needs a
signed-in account: with only `IRONLARK_AUTHOR_TOKEN` set it is refused before
any call.

| Exit code | Line | Meaning |
|---|---|---|
| `0` | `stated: adult` | Recorded. |
| `1` | `nothing changed` | Refused for a reason you can act on, or answered no. |
| `2` | `unfinished account state-age` | The tool failed. |
| `3` | `retry account state-age` | The platform said not now. Nothing happened: run it again later. |
| `3` | `unfinished account state-age` | No answer came, or the platform failed without saying what happened: standard error says that `ironlark-cli account show` tells what the account holds now. |

## account allow-content-kind

```text
ironlark-cli account allow-content-kind <KIND>
```

Adds a type of content to the types that the account accepts. Refer to
[Account](/start/account/#adult-content). A new account accepts no type. After
the change, `mod fetch` and the launcher get the versions that contain this
type. Sign in before you use it.

For `adult`, do [`account state-age`](#account-state-age) first. If you did
not, the tool shows "state your age first with `ironlark-cli account
state-age`, then run this command again". The platform does not accept a type
that is not on its list, and its message gives the types of the list.

```sh
ironlark-cli account allow-content-kind adult
```

The lines and exit codes are those of `account state-age`. When the change is
done, the line gives the types that the account accepts, for example
`allows adult`. For exit `3`, the lines are
`retry account allow-content-kind <kind>` and
`unfinished account allow-content-kind <kind>`.

## account block-content-kind

```text
ironlark-cli account block-content-kind <KIND>
```

Removes a type of content from the types that the account accepts. Then
`mod fetch` and the launcher do not get the versions that contain this type.
Sign in before you use it.

```sh
ironlark-cli account block-content-kind adult
```

The lines and exit codes are those of `account state-age`. When the change is
done, the line gives the types that the account accepts, for example
`allows no content kind`. For exit `3`, the lines are
`retry account block-content-kind <kind>` and
`unfinished account block-content-kind <kind>`.

## account signout

```text
ironlark-cli account signout
```

Ends the session at the identity service, then removes it from `signin.toml`:

```text
signed out of https://example.invalid
```

When the identity service does not answer, the session stays, the command exits
`3`, and it can be run again.

## author create

```text
ironlark-cli author create <HANDLE>
```

Claims a handle as the signed-in account's author; see
[Claim your handle](/start/author/). An account holds one author. A handle
follows the rule of [names](#names) and is 3 to 32 characters; one outside the
rule is refused before the platform is asked. The platform refuses a handle
another account holds, one it keeps, and a second author for an account, each
in its own words.

```text
author mirren created
```

## token create

```text
ironlark-cli token create --label <TEXT>
```

Makes a token that acts for your author; see
[Tokens for pipelines](/start/tokens/). The label is lowercase letters, digits
and `-`, at most 40 characters, and unique among your live tokens. The token
alone goes to standard output, once; standard error says when it ends:

```text
token ci ends <time>; it is shown once, so keep it now
```

## token list

```text
ironlark-cli token list
```

Lists your live tokens: label, last four characters, made, ends, last used.

```text
LABEL  LAST FOUR  MADE    ENDS    LAST USED
ci     a3f9       <time>  <time>  never
```

With none, only the headings are printed and standard error says
`no live tokens`.

## token delete

```text
ironlark-cli token delete <LABEL>
```

Deletes a live token; every call that presents it is refused from then on.

```text
token ci deleted
```

`account signin`'s session is what `author create` and the three `token`
commands present. With only `IRONLARK_AUTHOR_TOKEN` set they refuse: a token
cannot manage authors or tokens.

## self update

```text
ironlark-cli self update
```

Replaces the running copy with the newest release for your platform, from
[GitHub](https://github.com/ironlark-dev/ironlark-cli/releases):

1. Refuses, before anything else, a copy anywhere but
   `~/.local/bin/ironlark-cli`, or on Windows
   `%LOCALAPPDATA%\Programs\ironlark-cli\ironlark-cli.exe`, where
   [the install guide](/start/cli/#install-it-by-hand) puts a copy by hand. A
   link sitting there counts as the copy it points to.
2. Refuses a copy another user owns, as when run with `sudo`.
3. Finds the newest release. Already on it, it stops:
   `ironlark-cli <version> is the newest release`.
4. At a terminal, asks before it changes anything.
5. Downloads the program and the release's `B3SUMS`, and refuses a download
   whose BLAKE3 checksum does not match, or a release with no build for your
   platform.
6. Swaps the new copy in, runs it once, and puts the old copy back if it does
   not start. If even that fails, the message names where the old copy is kept.

A refused copy is never touched, and the refusal says how to update it:

| Where the copy is | What it says to run |
|---|---|
| Homebrew | `brew upgrade ironlark-cli` |
| Scoop | `scoop update ironlark-cli` |
| winget | `winget upgrade Ironlark.IronlarkCli` |
| Nix | update the flake or profile that holds it |
| cargo, mise | update it with that tool |
| `/usr`, `/opt` and the other system directories | the package manager that installed it, or the newer package from the release page |
| anywhere else | move it to the place above, or replace it by hand |

Once a day, any command run at a terminal from the copy `self update` would
replace also checks for a newer release and mentions it after its own output.
`check = false` under `[update]` turns that off.

## self completion

```text
ironlark-cli self completion <SHELL>
```

Prints the script that makes a shell complete commands, options and their
values, for `bash`, `zsh`, `fish`, `powershell` or `elvish`. The script asks
the program for the candidates on every Tab, so it always matches the
installed version. The zsh script works both from `~/.zshrc` and from a
completion directory such as `site-functions`.

The Linux packages and Nix install it for bash, zsh and fish. To turn it on
yourself, run the line for your shell once:

| Shell | Line |
|---|---|
| bash | `echo 'eval "$(ironlark-cli self completion bash)"' >> ~/.bashrc` |
| zsh | `echo 'eval "$(ironlark-cli self completion zsh)"' >> ~/.zshrc` |
| fish | `mkdir -p ~/.config/fish/completions; echo 'ironlark-cli self completion fish \| source' > ~/.config/fish/completions/ironlark-cli.fish` |
| PowerShell | `if (!(Test-Path $PROFILE)) { New-Item -Force $PROFILE \| Out-Null }; Add-Content $PROFILE 'ironlark-cli self completion powershell \| Out-String \| Invoke-Expression'` |
| elvish | `mkdir -p ~/.config/elvish; echo 'eval (ironlark-cli self completion elvish \| slurp)' >> ~/.config/elvish/rc.elv` |

Windows PowerShell 5.1 runs no profile until `Set-ExecutionPolicy -Scope
CurrentUser RemoteSigned` allows it.

## self manual

```text
ironlark-cli self manual <DIR>
```

Writes a manual page for every command into `DIR`, creating it when missing,
and prints the path of each: `ironlark-cli.1`, `ironlark-cli-mod-build.1` and
so on. On Linux and macOS, `man` finds pages in `~/.local/share/man/man1` when
`~/.local/bin` is on your `PATH`:

```sh
ironlark-cli self manual ~/.local/share/man/man1
man ironlark-cli-mod-build
```

The Linux packages and Nix install the pages themselves.

## config show

```text
ironlark-cli config show
```

Prints the configuration in use, after the file and the environment are
applied, under the name of the file it came from:

```text
# ~/.config/ironlark/config.toml
author = "you"

[logging]

[update]
check = true
```

## Names

An author and a mod name are lowercase ASCII letters and digits, starting with a
letter or a digit, with single `-` between words.

| Name | Accepted |
|---|---|
| `greeter`, `door-lock`, `2d-physics` | yes |
| `door-` | no: ends with `-` |
| `door--lock` | no: two `-` in a row |
| `Door` | no: uppercase |
| `door_lock` | no: `_` |

## Configuration

The configuration is optional. Without it, every value has a default and an
author is asked for when one is needed.

| System | File |
|---|---|
| Windows | `%APPDATA%\ironlark\config.toml` |
| Linux | `~/.config/ironlark/config.toml` |
| macOS | `~/Library/Application Support/ironlark/config.toml` |

| Key | What it sets | Environment variable |
|---|---|---|
| `author` | The author `mod create` uses when the id has none. | `IRONLARK_AUTHOR` |
| `platform` | The platform `account`, `author`, `token`, `mod publish` and `upload` talk to: `https`, or `http` on this machine's loopback. No default. | |
| `[logging] filter` | A standing diagnostic filter, in `RUST_LOG` syntax. `-v`, `-q` and `RUST_LOG` override it. | `IRONLARK_LOGGING__FILTER` |
| `[update] check` | `false` stops the daily mention of a newer release. Default `true`. | |

```toml
author = "you"

[update]
check = false
```

An environment variable wins over the file. A key the tool does not know is
refused, so a misspelt key cannot be silently ignored.

`IRONLARK_AUTHOR_TOKEN`, set to a token from [`token create`](#token-create),
is what `account show`, `mod publish` and `upload cancel` present instead of
the session `account signin` keeps. It has no key in the file, so a token is
never written to disk by the tool.

## Files it writes

Besides the mods you create and build, and the manual pages `self manual`
writes where you name, and the mods `mod fetch` places with their record
`placed-mods.toml` in the content folder you name, the tool writes:

- the configuration, only when you agree to remember an author;
- `ironlark/signin.toml` in your configuration directory: the session of each
  platform you signed in to, readable by you alone on Linux and macOS, removed
  when the last one signs out;
- `ironlark/mod-files/` in your cache directory: the fetched files by their
  hash, the proof and use records `proven.toml` and `used.toml`, and two lock
  files; only `mod cache clear` removes them;
- `ironlark/cli-update.toml` in your cache directory (`%LOCALAPPDATA%` on
  Windows, `~/.cache` on Linux, `~/Library/Caches` on macOS): when it last
  looked for a newer release, and what it found.

## Output and exit codes

The result goes to standard output: the directory a mod was created in, the
components that were placed. Questions, progress and errors go to standard
error, so the result can be read by a script.

An error names what is wrong and where to change it:

```text
error: 'door-' is not a usable name: a name cannot end with `-`
  at the command line
```

| Exit code | Meaning |
|---|---|
| `0` | Done. |
| `1` | Refused: something you can fix, named in the message. |
| `2` | The tool failed. |
| `3` | A service could not be reached, failed or asked to wait: the release server, the platform, its identity service or the store; a retry may succeed. |
