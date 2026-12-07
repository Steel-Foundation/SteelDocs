---
title: FAQ
description: Answers to common questions.
---

Here you will find answers to the most common questions!
:::caution[DISCLAIMER]
Steel is in a pre-alpha state, therefore features and the following answers can change frequently!
:::

## How do I install Steel?

You can find the full guide [here.](../installation)

## Is there an Egg?

Yes, we provide an egg configuration file, you can find more information in our [installation guide.](../installation)

## Where is the jar (\*.jar) file?

Steel is not written in Java, so it doesn't have a jar (\*.jar).\
Don't worry, you can still find Windows, Linux, and Mac executables on our [downloads page](../../download) or [GitHub releases.](https://github.com/Steel-Foundation/SteelMC/releases)

## Will Steel have vanilla parity?

Short and simple: **That is our main goal.**

## Does Steel have plugins, and will my Paper/Bukkit plugin work on Steel?

Not currently. Steel is a work in progress, and plugins are planned but not yet possible.\
In the future, Steel will have its own API, we are looking forward to give it the best parts of Paper/Bukkit and modding APIs!

## In which language will plugins be written?

The main API will be in Rust, but the community can add support for WASM or other technologies to enable more languages.

## Does Steel have mods, and can I use my current ones?

NeoForge/Forge/Fabric mods will not be supported. As with plugins, Steel will use Rust, and the internal functionality will differ, as does what will ultimately be possible to do with it.

## How can I increase my flight speed?

Use the `/fly speed <velocity multiplier>` command, where the velocity multiplier must be a decimal number between 0 and 30.

## Can I integrate steel-worldgen into paper/fabric/etc?

There are some PoCs, and we are happy to help, but the goal of this project is to be a full minecraft server. To integrate Rust with Java, JNI or Panama is needed.

## When I'm flying fast the server keeps pushing me back every few seconds, how can I fix this?

This is happening due to a vanilla gamerule, you can use `/gamerule player_movement_check false` to disable it.

## Why not combine efforts with other Rust rewrites?

Each rewrite has its own vision and management. 4lve was not satisfied with any of them, so he decided to make an open source project to match his vision for how a rust server could be created, with multiple people who had the same vision joining in the following weeks.

## How do I start contributing to Steel?

See [this page.](/for-developers/start-contributing/)

## I have a problem, what should I do?

You can report it on [GitHub](https://github.com/Steel-Foundation/SteelMC/issues), or join our [Discord](/discord) and post it in the bugs channel.

## How can I contact you?

The best way to reach us is our [Discord](/discord). For press, sponsorship or private matters you can also email us at [account@steelmc.dev](mailto:account@steelmc.dev). See the [contact page](/contact/) for details.
