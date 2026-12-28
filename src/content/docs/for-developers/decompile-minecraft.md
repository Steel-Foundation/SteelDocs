---
title: How to decompile minecraft
description: How to decompile the game to use as reference.
---

Before the 1.21.11 it was obviouscated code so mapping was needed, but this servers target is >=1.21.11 this
documentation will only help you with these version.

## Requirements

Below there is a command for 1.21.11 and for 26.1 but you can use any version with it.
Use the minecraft launcher (also Prism, etc) create an instance with your target version, next start it this will
download the jar file. This is located depending on the launcher and OS but then you have the jar file you can run one
of the options below.

## There are multiple ways

- using `tools/update-minecraft-src.sh`, our decompile script included in the repo (it uses `GitCraft` behind the scenes). By default it reads the targeted Minecraft version from the `+mc...` suffix of `[workspace.package].version` in `Cargo.toml` and decompiles that version into `minecraft-src/`. Pass `--min-version <version>` to also include every stable version from that version up to the target (useful for diffing vanilla changes across updates). Once `minecraft-src/` is populated, you can also run [`tools/class-flattener`](../tools/class_flattener) to inspect flattened vanilla class hierarchies.

- you can use an online decompiled version, there you can send links to files to other people. The site is: [mcsrc.dev](https://mcsrc.dev) you can use [https://mcsrc.dev/1/26.1] as an alternative

- view the minecraft source code you can do is clone [gitcraft](https://github.com/WinPlay02/GitCraft), and run
  `./gradlew run --args="--only-stable --min-version=1.21.11 --only-unobfuscated"` it will create
  `minecraft-repo-mojmap-unobfuscated-min-1.21.11-stable/minecraft` with all source code

- or you can download the [vinflower.jar](https://github.com/Vineflower/vineflower/releases) and then run this command
  ``java -jar vineflower-1.11.2.jar ./minecraft-26.1-client.jar --folder minecraft_26.1``. That will create a
  folder named `minecraft_26.1`


## Other useful resources
- videos on YouTube which will give you also a good tutorial