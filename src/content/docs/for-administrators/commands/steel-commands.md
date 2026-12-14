---
title: Steel Commands
description: Commands added by Steel that are not part of vanilla Minecraft.
sidebar:
  order: 4
---

Steel adds a small set of commands on top of vanilla Minecraft. For vanilla command syntax and behavior, see the [Minecraft Wiki command list](https://minecraft.wiki/w/Commands#Available_in_Java_Edition).

## Steel-specific commands

| Command | Description | Permission | Default collection |
| --- | --- | --- | --- |
| `/domain` | Opens a GUI for selecting a configured world/domain. | `steel:command.domain` | `minecraft:gamemasters` |
| `/domain <world> [<location>] [<rotation>]` | Teleports the executing player to another configured world/domain, optionally at a specific position and/or rotation. | `steel:command.domain` | `minecraft:gamemasters` |
| `/fly` | Toggles flight for the executing player. | `steel:command.fly` | `minecraft:gamemasters` |
| `/fly target <targets> [<value>]` | Toggles or sets flight for the selected players. | `steel:command.fly` | `minecraft:gamemasters` |
| `/fly speed [<speed>]` | Queries or sets your flying speed multiplier (`0.0` to `30.0`). | `steel:command.fly` | `minecraft:gamemasters` |
| `/fly target <targets> speed [<speed>]` | Queries or sets the selected players' flying speed multiplier (`0.0` to `30.0`). | `steel:command.fly` | `minecraft:gamemasters` |
| `/invsee <target>` | Opens another player's inventory. `steel:command.invsee` grants read-only access. `steel:command.invsee.modify` grants editing access and also satisfies the command access check. The target must be in the same Steel domain and neither player may be switching domains. | `steel:command.invsee`, `steel:command.invsee.modify` | `minecraft:owners` |
| `/perms ...` | Inspects and manages permissions, groups, collections, and metadata. See [Permission Commands](../permissions) for the full command reference. | `steel:command.perms` (plus granular subcommand permissions) | `minecraft:moderators` |

## Notes

- The **Default collection** column shows where Steel places the command's derived permission by default. Actual access depends on the server's permission configuration.
- Permission checks are bypassed for the server console and RCON.
- For the general permission model (keys, groups, collections, contexts, and management authorities), see [Permission Configuration](../../configuration/permissions).
